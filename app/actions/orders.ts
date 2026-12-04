"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { assertPermission, getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/format";
import { notify, notifyTeam } from "@/lib/notify";
import { productText } from "@/lib/catalog";
import { rateLimit } from "@/lib/rate-limit";
import { groupOpen } from "@/lib/sections";
import { enabledPayments, getSettings, paymentDeadline, shippingFor } from "@/lib/settings";
import { sweepQuietly } from "@/lib/order-maintenance";
import { orderNumber } from "@/lib/utils";
import { GOVERNORATES } from "@/lib/governorates";
import { checkCoupon, EG_PHONE, normalizePhone, orderTotal, releaseCoupon, restock } from "@/lib/order-logic";
import { grantOrderAccess, guestOrderNumber } from "@/lib/order-access";
import type { Locale } from "@/lib/i18n/config";
import { formatPrice } from "@/lib/money";
import { RECEIPT_PREFIX } from "@/lib/uploads";
import { sendMail, siteUrl } from "@/lib/mail";

class OrderError extends Error {}

export type PlaceOrderState = {
  ok?: boolean;
  number?: string;
  fieldErrors?: Partial<Record<"fullName" | "phone" | "email" | "governorate" | "city" | "address", string>>;
  error?: string;
};

async function clientIp() {
  return (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}

function couponMessage(t: Awaited<ReturnType<typeof getDictionary>>["t"], reason: string, min: number | undefined, locale: Awaited<ReturnType<typeof getDictionary>>["locale"]) {
  const m = t.x.coupon;
  if (reason === "min") return fmt(m.min, { amount: formatPrice(min ?? 0, locale) });
  return (m as Record<string, string>)[reason] ?? m.invalid;
}

/** Checkout preview: validates a code against the cart subtotal without reserving it. */
export async function previewCoupon(code: string, subtotal: number): Promise<{ ok: boolean; discount?: number; code?: string; message: string }> {
  const { t, locale } = await getDictionary();
  if (!(await rateLimit(`coupon:${await clientIp()}`, 20, 10 * 60_000))) return { ok: false, message: t.checkout.errors.rate };
  const user = await getCurrentUser();
  const res = await checkCoupon(code, Math.max(0, Math.floor(subtotal)), null, user?.id ?? null);
  if (!res.ok) return { ok: false, message: couponMessage(t, res.reason, res.min, locale) };
  return { ok: true, discount: res.discount, code: res.code, message: fmt(t.x.coupon.applied, { code: res.code }) };
}

export async function placeOrder(_: PlaceOrderState, formData: FormData): Promise<PlaceOrderState> {
  const { t, locale } = await getDictionary();
  if (!(await rateLimit(`order:${await clientIp()}`, 6, 60_000))) return { error: t.checkout.errors.rate };
  await sweepQuietly();
  const settings = await getSettings();
  const payments = enabledPayments(settings);

  const schema = z.object({
    fullName: z.string().trim().min(3, t.checkout.errors.name).max(120),
    phone: z.string().transform(normalizePhone).pipe(z.string().regex(EG_PHONE, t.checkout.errors.phone)),
    email: z.string().trim().toLowerCase().email(t.checkout.errors.email).max(190),
    governorate: z.enum(GOVERNORATES, { errorMap: () => ({ message: t.checkout.errors.governorate }) }),
    city: z.string().trim().min(2, t.checkout.errors.city).max(80),
    address: z.string().trim().min(8, t.checkout.errors.address).max(500),
    notes: z.string().trim().max(500).optional(),
    paymentMethod: z.enum(["COD", "INSTAPAY", "WALLET"]),
    paymentRef: z.string().trim().max(60).optional(),
    coupon: z.string().trim().max(40).optional(),
    saveAddress: z.boolean(),
    items: z.array(z.object({ id: z.string().min(1), quantity: z.number().int().min(1).max(50) })).min(1).max(50),
  });

  // Cap the payload before zod sees it: server actions accept megabytes, and a
  // huge array would be walked element by element before the .max(50) applies.
  let items: unknown = [];
  const rawItems = String(formData.get("items") ?? "[]");
  if (rawItems.length <= 20_000) {
    try {
      const parsedItems: unknown = JSON.parse(rawItems);
      if (Array.isArray(parsedItems) && parsedItems.length <= 50) items = parsedItems;
    } catch {
      items = [];
    }
  }
  const parsed = schema.safeParse({
    fullName: formData.get("fullName") ?? "",
    phone: formData.get("phone") ?? "",
    email: formData.get("email") ?? "",
    governorate: formData.get("governorate") ?? "",
    city: formData.get("city") ?? "",
    address: formData.get("address") ?? "",
    notes: (formData.get("notes") as string) || undefined,
    paymentMethod: formData.get("paymentMethod") ?? "COD",
    paymentRef: (formData.get("paymentRef") as string) || undefined,
    coupon: (formData.get("coupon") as string) || undefined,
    saveAddress: formData.get("saveAddress") === "on",
    items,
  });

  if (!parsed.success) {
    const fieldErrors: PlaceOrderState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof NonNullable<PlaceOrderState["fieldErrors"]>;
      if (key === ("items" as string)) return { error: t.checkout.errors.empty };
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { fieldErrors };
  }
  const data = parsed.data;
  if (!payments.includes(data.paymentMethod)) return { error: t.common.somethingWrong };
  if (data.paymentMethod === "COD" && settings.codMaxFailures > 0) {
    const refused = await prisma.order.count({
      where: { phone: data.phone, status: "CANCELLED", deliveryAttempts: { gt: 0 } },
    });
    if (refused >= settings.codMaxFailures) return { error: t.x.orderx.codBlocked };
  }
  const user = await getCurrentUser();

  const merged = new Map<string, number>();
  for (const i of data.items) merged.set(i.id, (merged.get(i.id) ?? 0) + i.quantity);

  try {
    const result = await prisma.$transaction(async (tx) => {
      const products = await tx.product.findMany({
        where: { id: { in: [...merged.keys()] } },
        include: { seller: { select: { id: true, status: true, userId: true, commissionRate: true } }, category: { select: { group: true } } },
      });
      const lines = [...merged.entries()].map(([id, quantity]) => {
        const p = products.find((x) => x.id === id);
        const title = p ? productText(p, locale).title : "";
        // A product in a closed section can't be bought, even from a cart filled before it closed.
        if (!p || p.status !== "APPROVED" || (p.seller && p.seller.status !== "APPROVED") || !groupOpen(settings, p.category.group)) {
          throw new OrderError(fmt(t.checkout.errors.unavailable, { title: title || "—" }));
        }
        if (p.stock <= 0) throw new OrderError(fmt(t.checkout.errors.unavailable, { title }));
        if (p.stock < quantity) throw new OrderError(fmt(t.checkout.errors.stock, { title, count: p.stock }));
        return { p, quantity, title: p.title };
      });

      for (const l of lines) {
        const res = await tx.product.updateMany({
          where: { id: l.p.id, stock: { gte: l.quantity } },
          data: { stock: { decrement: l.quantity }, soldCount: { increment: l.quantity } },
        });
        if (res.count !== 1) throw new OrderError(fmt(t.checkout.errors.stock, { title: l.title, count: 0 }));
      }

      const subtotal = lines.reduce((s, l) => s + l.p.price * l.quantity, 0);
      let discount = 0;
      let coupon: { id: string; code: string } | null = null;
      if (data.coupon) {
        const c = await checkCoupon(data.coupon, subtotal, data.phone, user?.id ?? null, tx);
        if (!c.ok) throw new OrderError(couponMessage(t, c.reason, c.min, locale));
        discount = c.discount;
        coupon = { id: c.couponId, code: c.code };
        const bumped = await tx.coupon.update({ where: { id: c.couponId }, data: { usedCount: { increment: 1 } } });
        if (bumped.usageLimit != null && bumped.usedCount > bumped.usageLimit) throw new OrderError(t.x.coupon.used);
      }
      const shipping = shippingFor(subtotal, settings, data.governorate);
      const created = await tx.order.create({
        data: {
          number: orderNumber(),
          userId: user?.id,
          fullName: data.fullName,
          phone: data.phone,
          email: data.email,
          governorate: data.governorate,
          city: data.city,
          address: data.address,
          notes: data.notes,
          paymentMethod: data.paymentMethod,
          paymentDueAt: data.paymentMethod === "COD" ? null : paymentDeadline(settings),
          // A transfer entered with its reference waits for the team (never auto-cancelled); without one it stays UNPAID.
          ...(data.paymentMethod !== "COD" && (data.paymentRef?.length ?? 0) >= 4 ? { paymentRef: data.paymentRef, paymentStatus: "PENDING_REVIEW" as const } : {}),
          subtotal,
          discount,
          couponCode: coupon?.code,
          shipping,
          total: orderTotal(subtotal, discount, shipping),
          items: {
            create: lines.map((l) => ({
              productId: l.p.id,
              sellerId: l.p.sellerId,
              title: l.title,
              image: l.p.mainImage,
              price: l.p.price,
              quantity: l.quantity,
              condition: l.p.condition,
              commissionRate: l.p.seller ? l.p.seller.commissionRate : 0,
            })),
          },
        },
      });
      if (coupon) {
        await tx.couponRedemption.create({ data: { couponId: coupon.id, orderId: created.id, phone: data.phone, userId: user?.id, amount: discount } });
      }
      if (user && data.saveAddress) {
        const count = await tx.address.count({ where: { userId: user.id } });
        const exists = await tx.address.findFirst({ where: { userId: user.id, address: data.address, governorate: data.governorate } });
        if (!exists && count < 10) {
          await tx.address.create({
            data: { userId: user.id, label: data.city, fullName: data.fullName, phone: data.phone, governorate: data.governorate, city: data.city, address: data.address, isDefault: count === 0 },
          });
        }
      }
      const sellerUsers = lines.map((l) => l.p.seller?.userId).filter((x): x is string => !!x);
      return { order: created, sellerUsers };
    });

    const { order: created, sellerUsers } = result;
    await grantOrderAccess(created.number);

    await Promise.allSettled([
      user ? notify(user.id, "orderPlaced", { number: created.number }, `/order/${created.number}`) : Promise.resolve(),
      notify(sellerUsers, "newOrderSeller", { number: created.number }, "/seller/orders"),
      notifyTeam("ORDERS", "newOrderAdmin", { number: created.number, name: created.fullName, total: `${created.total} EGP` }, `/admin/orders/${created.id}`),
      created.paymentRef ? notifyTeam("ORDERS", "paymentSubmitted", { number: created.number, ref: created.paymentRef }, `/admin/orders/${created.id}`) : Promise.resolve(),
      sendMail(
        created.email,
        fmt(t.x.mail.placedSubject, { number: created.number }),
        fmt(t.x.mail.placedBody, { name: created.fullName.split(" ")[0], number: created.number, total: formatPrice(created.total, locale), link: siteUrl(`/track?n=${created.number}`) })
      ),
      warnLowStock(merged, settings.lowStockThreshold, locale),
    ]);

    return { ok: true, number: created.number };
  } catch (e) {
    if (!(e instanceof OrderError)) console.error("placeOrder failed", e);
    return { error: e instanceof OrderError ? e.message : t.common.somethingWrong };
  }
}

async function ownsOrder(number: string) {
  const [user, guest] = await Promise.all([getCurrentUser(), guestOrderNumber()]);
  const order = await prisma.order.findUnique({ where: { number }, include: { items: true } });
  if (!order) return null;
  const allowed = (user && order.userId === user.id) || guest === order.number;
  return allowed ? { order, user } : null;
}

/** Customer cancels before pickup. Stock and the discount code are released. */
export async function cancelOrder(number: string, reason?: string): Promise<{ ok: boolean; error?: string }> {
  const { t } = await getDictionary();
  if (!(await rateLimit(`cancel:${await clientIp()}`, 10, 10 * 60_000))) return { ok: false, error: t.checkout.errors.rate };
  const own = await ownsOrder(number);
  if (!own) return { ok: false };
  const { order, user } = own;
  if (!["PENDING", "CONFIRMED"].includes(order.status) || ["PICKED_UP", "DELIVERED"].includes(order.deliveryStage)) {
    return { ok: false, error: t.x.orderx.cannotCancel };
  }
  const why = (reason ?? "").trim().slice(0, 300);
  await prisma.$transaction(async (tx) => {
    await restock(tx, order.items);
    await releaseCoupon(tx, order.id);
    await tx.orderItem.updateMany({ where: { orderId: order.id }, data: { status: "CANCELLED" } });
    await tx.deliveryOffer.updateMany({ where: { orderId: order.id, status: { in: ["PENDING", "ACCEPTED"] } }, data: { status: "REJECTED" } });
    await tx.order.update({
      where: { id: order.id },
      data: { status: "CANCELLED", cancelledAt: new Date(), cancelReason: why || null, deliveryStage: "UNASSIGNED", courierId: null, courierFee: null, proposedShipping: null },
    });
  });
  const sellers = await prisma.seller.findMany({ where: { id: { in: order.items.map((i) => i.sellerId).filter((x): x is string => !!x) } }, select: { userId: true } });
  await Promise.allSettled([
    notify(sellers.map((s) => s.userId), "orderCancelled", { number: order.number, reason: why || "—" }, "/seller/orders"),
    order.courierId ? notify(order.courierId, "orderCancelled", { number: order.number, reason: why || "—" }, "/courier/deliveries") : Promise.resolve(),
    notifyTeam("ORDERS", "orderCancelled", { number: order.number, reason: why || "—" }, `/admin/orders/${order.id}`),
  ]);
  await audit(user?.id ?? null, "order.cancelled_by_customer", order.id, { number: order.number, reason: why });
  revalidatePath(`/order/${order.number}`);
  revalidatePath("/account");
  return { ok: true };
}

/** Customer sends the InstaPay / wallet transfer reference. */
export async function submitPaymentRef(number: string, ref: string, proof?: string): Promise<{ ok: boolean; error?: string }> {
  const { t } = await getDictionary();
  if (!(await rateLimit(`payref:${await clientIp()}`, 10, 10 * 60_000))) return { ok: false };
  const own = await ownsOrder(number);
  if (!own) return { ok: false };
  const clean = ref.trim().slice(0, 80);
  const { order } = own;
  if (clean.length < 4 || order.paymentMethod === "COD" || !["UNPAID", "PENDING_REVIEW"].includes(order.paymentStatus) || order.status === "CANCELLED") return { ok: false };
  if (order.paymentDueAt && order.paymentDueAt.getTime() < Date.now()) return { ok: false, error: t.x.orderx.payWindowOver };
  // Only a receipt uploaded for this very order can be attached to it.
  const receiptId = proof?.startsWith(RECEIPT_PREFIX) ? proof.slice(RECEIPT_PREFIX.length, RECEIPT_PREFIX.length + 40) : null;
  const image = receiptId && (await prisma.paymentReceipt.count({ where: { id: receiptId, orderId: order.id } })) > 0 ? `${RECEIPT_PREFIX}${receiptId}` : undefined;
  await prisma.order.update({
    where: { id: order.id },
    data: { paymentRef: clean, paymentStatus: "PENDING_REVIEW", ...(image ? { paymentProof: image } : {}) },
  });
  await notifyTeam("ORDERS", "paymentSubmitted", { number: order.number, ref: clean }, `/admin/orders/${order.id}`);
  revalidatePath(`/order/${order.number}`);
  return { ok: true };
}

/** Team confirms or rejects a transfer, or records a refund. */
export async function reviewPayment(orderId: string, decision: "PAID" | "UNPAID" | "REFUNDED"): Promise<{ ok: boolean }> {
  const me = await assertPermission("ORDERS");
  if (!["PAID", "UNPAID", "REFUNDED"].includes(decision)) return { ok: false };
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false };
  const settings = await getSettings();
  await prisma.order.update({
    where: { id: orderId },
    data: {
      paymentStatus: decision,
      paidAt: decision === "PAID" ? new Date() : order.paidAt,
      ...(decision === "PAID" ? { status: order.status === "PENDING" ? "CONFIRMED" : order.status, paymentDueAt: null } : {}),
      // A refused reference gives the customer another window instead of a dead order.
      ...(decision === "UNPAID" && order.paymentMethod !== "COD" && order.status === "PENDING"
        ? { paymentDueAt: paymentDeadline(settings) }
        : {}),
    },
  });
  if (decision === "PAID" && order.userId) await notify(order.userId, "paymentConfirmed", { number: order.number }, `/order/${order.number}`);
  await audit(me.id, `payment.${decision.toLowerCase()}`, orderId, {
    number: order.number,
    ref: order.paymentRef,
    total: order.total,
    paymentStatus: { from: order.paymentStatus, to: decision },
  });
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath(`/order/${order.number}`);
  return { ok: true };
}

/** Finance: the courier handed over the cash collected for a delivered COD order. */
export async function markRemitted(orderId: string): Promise<{ ok: boolean }> {
  const me = await assertPermission("FINANCE");
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.status !== "DELIVERED" || order.paymentMethod !== "COD" || order.cashRemitted) return { ok: false };
  await prisma.order.update({ where: { id: orderId }, data: { cashRemitted: true, remittedAt: new Date() } });
  await audit(me.id, "finance.cash_remitted", orderId, { number: order.number, total: order.total });
  revalidatePath("/admin/finance");
  revalidatePath(`/admin/orders/${orderId}`);
  return { ok: true };
}

/**
 * Tells the team and the vendor the moment a line drops to the warning level.
 * Only on the order that crosses it, so a popular item does not send the same
 * warning with every sale afterwards.
 */
async function warnLowStock(sold: Map<string, number>, threshold: number, locale: Locale) {
  if (threshold <= 0 || sold.size === 0) return;
  const products = await prisma.product.findMany({
    where: { id: { in: [...sold.keys()] }, stock: { lte: threshold } },
    select: { id: true, stock: true, title: true, translations: true, sellerId: true },
  });
  for (const product of products) {
    const qty = sold.get(product.id) ?? 0;
    if (product.stock + qty <= threshold) continue; // it was already low before this order
    const vars = { title: productText(product, locale).title, count: product.stock };
    const seller = product.sellerId
      ? await prisma.seller.findUnique({ where: { id: product.sellerId }, select: { userId: true } })
      : null;
    await Promise.allSettled([
      notifyTeam("PRODUCTS", "lowStock", vars, `/admin/products`),
      seller ? notify(seller.userId, "lowStock", vars, "/seller/products") : Promise.resolve(),
    ]);
  }
}
