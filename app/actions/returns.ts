"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { assertPermission, getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { notify, notifyTeam } from "@/lib/notify";
import { headers } from "next/headers";
import { guestOrderNumber } from "@/lib/order-access";
import { rateLimit } from "@/lib/rate-limit";
import { getSettings } from "@/lib/settings";

const RETURN_REASONS = ["DAMAGED", "WRONG_ITEM", "NOT_AS_DESCRIBED", "CHANGED_MIND", "OTHER"] as const;
export type ReturnFormState = { ok?: boolean; error?: string };

export async function requestReturn(_: ReturnFormState, formData: FormData): Promise<ReturnFormState> {
  const { t } = await getDictionary();
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!(await rateLimit(`return:${ip}`, 10, 10 * 60_000))) return { error: t.checkout.errors.rate };
  const parsed = z
    .object({
      number: z.string().min(3).max(40),
      itemId: z.string().min(1),
      quantity: z.coerce.number().int().min(1).max(50),
      reason: z.enum(RETURN_REASONS),
      details: z.string().trim().max(1000).optional(),
    })
    .safeParse({
      number: formData.get("number"),
      itemId: formData.get("itemId"),
      quantity: formData.get("quantity"),
      reason: formData.get("reason"),
      details: (formData.get("details") as string) || undefined,
    });
  if (!parsed.success) return { error: t.common.somethingWrong };
  const d = parsed.data;
  const [user, guest, settings] = await Promise.all([getCurrentUser(), guestOrderNumber(), getSettings()]);
  const order = await prisma.order.findUnique({ where: { number: d.number }, include: { items: true, returns: true } });
  if (!order) return { error: t.common.somethingWrong };
  const allowed = (user && order.userId === user.id) || guest === order.number;
  if (!allowed) return { error: t.errors.unauthorized };
  if (order.status !== "DELIVERED" || !order.deliveredAt) return { error: t.common.somethingWrong };
  if (Date.now() - order.deliveredAt.getTime() > settings.returnWindowDays * 86_400_000) return { error: t.x.returns.expired };
  const item = order.items.find((i) => i.id === d.itemId);
  if (!item || item.status === "CANCELLED") return { error: t.common.somethingWrong };
  const open = order.returns.filter((r) => r.orderItemId === item.id && ["REQUESTED", "APPROVED", "RECEIVED"].includes(r.status));
  if (open.length > 0) return { error: t.x.returns.alreadyOpen };
  if (d.quantity > item.quantity - item.returnedQty) return { error: t.common.somethingWrong };

  await prisma.returnRequest.create({
    data: { orderId: order.id, orderItemId: item.id, userId: user?.id, quantity: d.quantity, reason: d.reason, details: d.details },
  });
  await notifyTeam("RETURNS", "returnRequested", { number: order.number, title: item.title, qty: d.quantity }, "/admin/returns");
  if (item.sellerId) {
    const seller = await prisma.seller.findUnique({ where: { id: item.sellerId }, select: { userId: true } });
    if (seller) await notify(seller.userId, "returnRequested", { number: order.number, title: item.title, qty: d.quantity }, "/seller/orders");
  }
  revalidatePath(`/order/${order.number}`);
  return { ok: true };
}

const FLOW: Record<string, string[]> = { REQUESTED: ["APPROVED", "REJECTED"], APPROVED: ["RECEIVED", "REJECTED"], RECEIVED: ["REFUNDED"] };

export async function reviewReturn(id: string, next: "APPROVED" | "REJECTED" | "RECEIVED" | "REFUNDED", formData: FormData) {
  const me = await assertPermission("RETURNS");
  const r = await prisma.returnRequest.findUnique({ where: { id }, include: { order: true, orderItem: true } });
  if (!r || !FLOW[r.status]?.includes(next)) return { ok: false };
  const note = String(formData.get("note") ?? "").trim().slice(0, 500) || null;
  const maxRefund = r.orderItem.price * r.quantity;
  const amount = next === "REFUNDED" ? Math.max(0, Math.min(maxRefund, Math.round(Number(formData.get("amount") ?? maxRefund)) || 0)) : null;

  const money = { refunded: { from: r.order.refunded, to: r.order.refunded }, paymentStatus: { from: r.order.paymentStatus as string, to: r.order.paymentStatus as string } };
  await prisma.$transaction(async (tx) => {
    await tx.returnRequest.update({ where: { id }, data: { status: next, staffNote: note ?? r.staffNote, ...(amount != null ? { refundAmount: amount } : {}) } });
    if (next === "REFUNDED") {
      await tx.orderItem.update({ where: { id: r.orderItemId }, data: { returnedQty: { increment: r.quantity } } });
      if (r.orderItem.productId) {
        await tx.product.updateMany({ where: { id: r.orderItem.productId }, data: { stock: { increment: r.quantity }, soldCount: { decrement: r.quantity } } });
      }
      const order = await tx.order.update({ where: { id: r.orderId }, data: { refunded: { increment: amount ?? 0 } } });
      money.refunded.to = order.refunded;
      if (order.refunded >= order.total - order.shipping) {
        await tx.order.update({ where: { id: r.orderId }, data: { paymentStatus: "REFUNDED" } });
        money.paymentStatus.to = "REFUNDED";
      }
    }
  });

  if (r.userId) await notify(r.userId, "returnUpdated", { number: r.order.number, status: next, note: note ?? "" }, `/order/${r.order.number}`);
  if (r.orderItem.sellerId && (next === "APPROVED" || next === "REFUNDED")) {
    const seller = await prisma.seller.findUnique({ where: { id: r.orderItem.sellerId }, select: { userId: true } });
    if (seller) await notify(seller.userId, "returnUpdated", { number: r.order.number, status: next, note: r.orderItem.title }, "/seller/earnings");
  }
  await audit(me.id, `return.${next.toLowerCase()}`, id, { number: r.order.number, amount, ...(next === "REFUNDED" ? money : {}) });
  revalidatePath("/admin/returns");
  revalidatePath(`/order/${r.order.number}`);
  return { ok: true };
}

/** Form wrapper: the review form posts `id` and `next` along with the note / amount. */
export async function reviewReturnForm(_: ReturnFormState, formData: FormData): Promise<ReturnFormState> {
  const id = String(formData.get("id") ?? "");
  const next = String(formData.get("next") ?? "") as "APPROVED" | "REJECTED" | "RECEIVED" | "REFUNDED";
  if (!["APPROVED", "REJECTED", "RECEIVED", "REFUNDED"].includes(next)) return { ok: false };
  const res = await reviewReturn(id, next, formData);
  if (!res.ok) {
    const { t } = await getDictionary();
    return { error: t.common.somethingWrong };
  }
  return { ok: true };
}
