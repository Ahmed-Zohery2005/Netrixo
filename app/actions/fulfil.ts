"use server";

import { tradersOpen } from "@/lib/sections";
import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import { getFreshUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { notify, notifyTeam } from "@/lib/notify";
import { can } from "@/lib/permissions";
import { readiness, recalcOrder, restock } from "@/lib/order-logic";

type Result = { ok: boolean };
const NEXT: Record<string, string[]> = { PENDING: ["PREPARING", "READY", "CANCELLED"], PREPARING: ["READY", "CANCELLED"], READY: ["PREPARING"] };

/**
 * Moves one order line through PENDING → PREPARING → READY, or cancels it when it can't be supplied.
 * Sellers act on their own lines; the team (ORDERS) acts on Netrixo's own lines and can override any line.
 */
export async function setItemStatus(itemId: string, status: "PREPARING" | "READY" | "CANCELLED", reason?: string): Promise<Result> {
  const user = await getFreshUser();
  if (!user) return { ok: false };
  const item = await prisma.orderItem.findUnique({
    where: { id: itemId },
    include: { order: true, seller: { select: { id: true, userId: true, storeName: true, status: true } } },
  });
  if (!item) return { ok: false };
  const isSeller = !!item.seller && item.seller.userId === user.id && item.seller.status === "APPROVED" && (await tradersOpen());
  // Same bar as assertPermission: a team member without 2FA has no admin powers.
  const isTeam = user.totpEnabled && can(user, "ORDERS");
  if (!isSeller && !isTeam) return { ok: false };
  if (!["PENDING", "CONFIRMED"].includes(item.order.status) || !NEXT[item.status]?.includes(status)) return { ok: false };

  const why = (reason ?? "").trim().slice(0, 300);
  if (status === "CANCELLED" && why.length < 3) return { ok: false };

  await prisma.$transaction(async (tx) => {
    await tx.orderItem.update({
      where: { id: itemId },
      data: { status, readyAt: status === "READY" ? new Date() : null, cancelReason: status === "CANCELLED" ? why : null },
    });
    if (status === "CANCELLED") {
      await restock(tx, [{ productId: item.productId, quantity: item.quantity }]);
      const live = await tx.orderItem.count({ where: { orderId: item.orderId, status: { not: "CANCELLED" } } });
      if (live === 0) {
        await tx.order.update({ where: { id: item.orderId }, data: { status: "CANCELLED", cancelledAt: new Date(), cancelReason: why, deliveryStage: "UNASSIGNED", courierId: null } });
        const red = await tx.couponRedemption.findUnique({ where: { orderId: item.orderId } });
        if (red) {
          await tx.couponRedemption.delete({ where: { id: red.id } });
          await tx.coupon.update({ where: { id: red.couponId }, data: { usedCount: { decrement: 1 } } });
        }
      } else {
        await recalcOrder(tx, item.orderId);
      }
    }
  });

  const order = item.order;
  const items = await prisma.orderItem.findMany({ where: { orderId: order.id }, select: { status: true } });
  const ready = readiness(items);
  if (status === "READY" && item.seller) {
    await notifyTeam("ORDERS", "itemReady", { number: order.number, store: item.seller.storeName }, `/admin/orders/${order.id}`);
  }
  if (status === "READY" && ready.allReady) {
    await notifyTeam("DELIVERY", "allReady", { number: order.number }, `/admin/orders/${order.id}`);
    if (order.courierId) await notify(order.courierId, "allReady", { number: order.number }, "/courier/deliveries");
  }
  if (status === "CANCELLED") {
    if (order.userId) await notify(order.userId, "itemCancelled", { number: order.number, title: item.title, reason: why }, `/order/${order.number}`);
    await notifyTeam("ORDERS", "itemCancelled", { number: order.number, title: item.title, reason: why }, `/admin/orders/${order.id}`);
  }
  await audit(user.id, `item.${status.toLowerCase()}`, itemId, { number: order.number, title: item.title, reason: why || undefined });
  revalidatePath("/seller/orders");
  revalidatePath(`/admin/orders/${order.id}`);
  revalidatePath(`/order/${order.number}`);
  revalidatePath("/courier/deliveries");
  return { ok: true };
}
