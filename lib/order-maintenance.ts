import "server-only";
import { prisma } from "@/lib/db";
import { releaseCoupon, restock } from "@/lib/order-logic";
import { notify, notifyTeam } from "@/lib/notify";

/**
 * Releases transfer orders that were never paid.
 *
 * Stock is taken the moment an order is placed, so an unpaid transfer holds
 * goods nobody can buy. Once the payment window passes with no reference sent,
 * the order is cancelled, the quantities go back on sale and the discount code
 * is handed back to the customer.
 *
 * Orders whose reference is waiting for review are left alone: a human decides
 * those. Bounded per run so one sweep can never turn into a long job.
 */
export async function releaseExpiredOrders(limit = 25): Promise<number> {
  let due;
  try {
    due = await prisma.order.findMany({
      where: {
        status: "PENDING",
        paymentMethod: { not: "COD" },
        paymentStatus: "UNPAID",
        paymentDueAt: { lt: new Date() },
      },
      include: { items: true },
      orderBy: { paymentDueAt: "asc" },
      take: limit,
    });
  } catch (e) {
    console.error("releaseExpiredOrders: could not read due orders", e);
    return 0;
  }
  if (due.length === 0) return 0;

  let released = 0;
  const notifyIds: string[] = [];
  for (const order of due) {
    try {
      await prisma.$transaction(async (tx) => {
        // Claim the order first with a conditional update. Two runs at once (a double cron fire, or the cron
        // and a page sweep) both try this; the row lock lets exactly one win, so stock is returned once.
        const claimed = await tx.order.updateMany({
          where: { id: order.id, status: "PENDING", paymentStatus: "UNPAID" },
          data: { status: "CANCELLED", cancelledAt: new Date(), cancelReason: "PAYMENT_WINDOW_PASSED" },
        });
        if (claimed.count !== 1) return;
        await restock(tx, order.items);
        await releaseCoupon(tx, order.id);
        await tx.orderItem.updateMany({ where: { orderId: order.id }, data: { status: "CANCELLED" } });
        await tx.deliveryOffer.updateMany({ where: { orderId: order.id, status: { in: ["PENDING", "ACCEPTED"] } }, data: { status: "REJECTED" } });
        await tx.order.update({
          where: { id: order.id },
          data: {
            deliveryStage: "UNASSIGNED",
            courierId: null,
            courierFee: null,
            proposedShipping: null,
          },
        });
        released++;
        notifyIds.push(order.id);
      });
    } catch (e) {
      console.error(`releaseExpiredOrders: ${order.number} failed`, e);
      continue;
    }
    if (!notifyIds.includes(order.id)) continue; // another run released it; it sends the notices
    await Promise.allSettled([
      order.userId ? notify(order.userId, "paymentExpired", { number: order.number }, `/order/${order.number}`) : Promise.resolve(),
      notifyTeam("ORDERS", "paymentExpired", { number: order.number }, `/admin/orders/${order.id}`),
    ]);
  }
  return released;
}

/**
 * Cheap opportunistic sweep: a handful at a time, from flows customers already
 * trigger, so an active store keeps itself tidy between scheduled runs.
 */
export async function sweepQuietly() {
  try {
    await releaseExpiredOrders(5);
  } catch {
    /* never let housekeeping break the page the customer asked for */
  }
}
