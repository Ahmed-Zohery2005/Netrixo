import "server-only";
import type { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/db";

type Tx = Prisma.TransactionClient;

export function orderTotal(subtotal: number, discount: number, shipping: number) {
  return Math.max(0, subtotal - Math.min(discount, subtotal)) + shipping;
}

type ItemLike = { price: number; quantity: number; returnedQty: number; commissionRate: number; status: string; sellerId: string | null };

/** Money split of one order line after returns. Cancelled lines earn nothing. */
export function lineSplit(i: ItemLike) {
  if (i.status === "CANCELLED") return { gross: 0, commission: 0, net: 0 };
  const qty = Math.max(0, i.quantity - i.returnedQty);
  const gross = i.price * qty;
  const commission = i.sellerId ? Math.round((gross * i.commissionRate) / 100) : gross;
  return { gross, commission, net: gross - commission };
}

export function readiness(items: { status: string }[]) {
  const live = items.filter((i) => i.status !== "CANCELLED");
  const waiting = live.filter((i) => i.status !== "READY").length;
  return { allReady: live.length > 0 && waiting === 0, waiting, live: live.length };
}

/** Puts the remaining quantity of each line back on sale. */
export async function restock(tx: Tx, items: { productId: string | null; quantity: number; returnedQty?: number; status?: string }[]) {
  for (const i of items) {
    if (!i.productId || i.status === "CANCELLED") continue;
    const qty = i.quantity - (i.returnedQty ?? 0);
    if (qty <= 0) continue;
    await tx.product.updateMany({ where: { id: i.productId }, data: { stock: { increment: qty }, soldCount: { decrement: qty } } });
  }
}

export async function releaseCoupon(tx: Tx, orderId: string) {
  const r = await tx.couponRedemption.findUnique({ where: { orderId } });
  if (!r) return;
  await tx.couponRedemption.delete({ where: { id: r.id } });
  await tx.coupon.update({ where: { id: r.couponId }, data: { usedCount: { decrement: 1 } } });
}

export type CouponCheck =
  | { ok: true; couponId: string; code: string; discount: number }
  | { ok: false; reason: "invalid" | "expired" | "notStarted" | "min" | "used" | "usedByYou"; min?: number };

export async function checkCoupon(rawCode: string, subtotal: number, phone?: string | null, userId?: string | null, db: Tx | typeof prisma = prisma): Promise<CouponCheck> {
  const code = rawCode.trim().toUpperCase();
  if (!code || code.length > 40) return { ok: false, reason: "invalid" };
  const c = await db.coupon.findUnique({ where: { code } });
  if (!c || !c.active) return { ok: false, reason: "invalid" };
  const now = new Date();
  if (c.startsAt && c.startsAt > now) return { ok: false, reason: "notStarted" };
  if (c.endsAt && c.endsAt < now) return { ok: false, reason: "expired" };
  if (subtotal < c.minSubtotal) return { ok: false, reason: "min", min: c.minSubtotal };
  if (c.usageLimit != null && c.usedCount >= c.usageLimit) return { ok: false, reason: "used" };
  if (phone || userId) {
    const mine = await db.couponRedemption.count({
      where: { couponId: c.id, OR: [...(phone ? [{ phone }] : []), ...(userId ? [{ userId }] : [])] },
    });
    if (mine >= c.perUserLimit) return { ok: false, reason: "usedByYou" };
  }
  let discount = c.type === "PERCENT" ? Math.floor((subtotal * c.value) / 100) : c.value;
  if (c.maxDiscount != null) discount = Math.min(discount, c.maxDiscount);
  discount = Math.max(0, Math.min(discount, subtotal));
  return { ok: true, couponId: c.id, code: c.code, discount };
}

/** Recomputes subtotal/total after a line is cancelled; re-validates the coupon against the new subtotal. */
export async function recalcOrder(tx: Tx, orderId: string) {
  const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true, redemption: { include: { coupon: true } } } });
  const subtotal = order.items.filter((i) => i.status !== "CANCELLED").reduce((s, i) => s + i.price * i.quantity, 0);
  let discount = order.discount;
  if (order.redemption) {
    const c = order.redemption.coupon;
    // A code earned by a 500-pound basket should not survive the basket
    // shrinking to 100: re-check its own condition, not just its arithmetic.
    if (c.minSubtotal > 0 && subtotal < c.minSubtotal) {
      discount = 0;
      await tx.couponRedemption.update({ where: { id: order.redemption.id }, data: { amount: 0 } });
    } else {
      discount = c.type === "PERCENT" ? Math.floor((subtotal * c.value) / 100) : c.value;
      if (c.maxDiscount != null) discount = Math.min(discount, c.maxDiscount);
      discount = Math.max(0, Math.min(discount, subtotal));
      await tx.couponRedemption.update({ where: { id: order.redemption.id }, data: { amount: discount } });
    }
  }
  return tx.order.update({ where: { id: orderId }, data: { subtotal, discount, total: orderTotal(subtotal, discount, order.shipping) } });
}

export function normalizePhone(raw: string) {
  let p = raw.replace(/[\s\-()]/g, "").replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  if (p.startsWith("+20")) p = "0" + p.slice(3);
  else if (p.startsWith("0020")) p = "0" + p.slice(4);
  else if (p.startsWith("20") && p.length === 12) p = "0" + p.slice(2);
  return p;
}

export const EG_PHONE = /^01[0125]\d{8}$/;
