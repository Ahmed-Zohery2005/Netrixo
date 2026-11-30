import "server-only";
import type { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/db";
import { lineSplit } from "@/lib/order-logic";
import { getSettings } from "@/lib/settings";

const OPEN_RETURN = ["REQUESTED", "APPROVED", "RECEIVED"] as const;

/** Either the shared client or an open transaction, so a caller can read inside a lock. */
type Db = Prisma.TransactionClient | typeof prisma;

/**
 * A seller's money: nets of delivered lines become available once the return window has passed
 * and no return is open on them. Payouts already sent are subtracted.
 */
export async function sellerBalance(sellerId: string, db: Db = prisma) {
  const [settings, items, paid] = await Promise.all([
    getSettings(),
    db.orderItem.findMany({
      where: { sellerId, order: { status: { not: "CANCELLED" } } },
      include: { order: { select: { status: true, deliveredAt: true, number: true } }, returns: { select: { status: true } } },
    }),
    db.payout.aggregate({ where: { sellerId, target: "SELLER" }, _sum: { amount: true } }),
  ]);
  const windowMs = settings.returnWindowDays * 86_400_000;
  let earned = 0;
  let pending = 0;
  let matured = 0;
  for (const i of items) {
    const { net } = lineSplit(i);
    if (net <= 0) continue;
    const delivered = i.order.status === "DELIVERED" && i.order.deliveredAt;
    const hasOpenReturn = i.returns.some((r) => (OPEN_RETURN as readonly string[]).includes(r.status));
    if (delivered) earned += net;
    if (delivered && !hasOpenReturn && Date.now() - i.order.deliveredAt!.getTime() >= windowMs) matured += net;
    else pending += net;
  }
  const paidOut = paid._sum.amount ?? 0;
  return { earned, pending, paid: paidOut, available: Math.max(0, matured - paidOut) };
}

export async function courierBalance(userId: string, db: Db = prisma) {
  const [orders, trips, paid] = await Promise.all([
    db.order.findMany({ where: { courierId: userId, status: "DELIVERED" }, select: { courierFee: true } }),
    // Trips that ended without a handover are still owed their agreed share.
    db.order.aggregate({ where: { courierId: userId, courierCompensation: { gt: 0 } }, _sum: { courierCompensation: true } }),
    db.payout.aggregate({ where: { courierId: userId, target: "COURIER" }, _sum: { amount: true } }),
  ]);
  const delivered = orders.reduce((s, o) => s + (o.courierFee ?? 0), 0);
  const compensation = trips._sum.courierCompensation ?? 0;
  const earned = delivered + compensation;
  const paidOut = paid._sum.amount ?? 0;
  return { earned, compensation, deliveries: orders.length, paid: paidOut, available: Math.max(0, earned - paidOut) };
}

/** Store-level money over delivered orders. `since` limits by delivery date. */
export async function storeSummary(since: Date | null) {
  const orders = await prisma.order.findMany({
    where: { status: "DELIVERED", ...(since ? { deliveredAt: { gte: since } } : {}) },
    select: { total: true, subtotal: true, discount: true, shipping: true, courierFee: true, refunded: true, items: true },
  });
  let sales = 0, commissions = 0, ownSales = 0, shippingIn = 0, courierCost = 0, discounts = 0, refunds = 0, collected = 0, sellerNets = 0;
  for (const o of orders) {
    collected += o.total;
    shippingIn += o.shipping;
    courierCost += o.courierFee ?? 0;
    discounts += o.discount;
    refunds += o.refunded;
    for (const i of o.items) {
      const s = lineSplit(i);
      sales += s.gross;
      if (i.sellerId) {
        commissions += s.commission;
        sellerNets += s.net;
      } else ownSales += s.gross;
    }
  }
  const [cash, sellers, couriers] = await Promise.all([
    prisma.order.aggregate({ where: { status: "DELIVERED", paymentMethod: "COD", cashRemitted: false }, _sum: { total: true }, _count: true }),
    prisma.seller.findMany({ where: { status: { in: ["APPROVED", "SUSPENDED"] } }, select: { id: true } }),
    prisma.courier.findMany({ select: { userId: true } }),
  ]);
  const sellerDue = (await Promise.all(sellers.map((s) => sellerBalance(s.id)))).reduce((s, b) => s + b.available, 0);
  const courierDue = (await Promise.all(couriers.map((c) => courierBalance(c.userId)))).reduce((s, b) => s + b.available, 0);
  return {
    orders: orders.length,
    sales,
    commissions,
    ownSales,
    shippingIn,
    courierCost,
    discounts,
    refunds,
    net: collected - refunds - sellerNets - courierCost,
    cashWithCouriers: cash._sum.total ?? 0,
    cashOrders: cash._count,
    sellerDue,
    courierDue,
  };
}
