"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertOwner, assertPermission } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { notify } from "@/lib/notify";
import { slugify } from "@/lib/utils";
import { releaseCoupon, restock } from "@/lib/order-logic";
import { sendMail, siteUrl } from "@/lib/mail";
import { fmt } from "@/lib/i18n/format";

/* sellers */
export async function setSellerStatus(id: string, status: "APPROVED" | "REJECTED" | "SUSPENDED", reason?: string) {
  const me = await assertPermission("SELLERS");
  if (!["APPROVED", "REJECTED", "SUSPENDED"].includes(status)) return { ok: false };
  const seller = await prisma.seller.findUnique({ where: { id } });
  if (!seller) return { ok: false };
  await prisma.$transaction(async (tx) => {
    await tx.seller.update({
      where: { id },
      data: { status, rejectionReason: status === "REJECTED" ? (reason || "").slice(0, 500) || null : null },
    });
    const user = await tx.user.findUnique({ where: { id: seller.userId } });
    if (user && (user.role === "CUSTOMER" || user.role === "SELLER")) {
      await tx.user.update({ where: { id: user.id }, data: { role: status === "APPROVED" ? "SELLER" : "CUSTOMER" } });
    }
  });
  if (status === "APPROVED") await notify(seller.userId, "sellerApproved", { store: seller.storeName }, "/seller");
  if (status === "REJECTED") await notify(seller.userId, "sellerRejected", { reason: reason || "—" }, "/sell");
  if (status === "SUSPENDED") await notify(seller.userId, "sellerSuspended", {}, "/sell");
  await audit(me.id, `seller.${status.toLowerCase()}`, seller.id, { store: seller.storeName, reason });
  revalidatePath("/admin/sellers");
  revalidatePath("/admin");
  revalidatePath("/shop");
  revalidatePath("/");
  return { ok: true };
}

export async function setCommission(id: string, value?: string) {
  const me = await assertPermission("SELLERS");
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > 90) return { ok: false };
  const before = await prisma.seller.findUnique({ where: { id }, select: { commissionRate: true } });
  if (!before) return { ok: false };
  await prisma.seller.update({ where: { id }, data: { commissionRate: Math.round(n) } });
  await audit(me.id, "seller.commission", id, { commissionRate: { from: before.commissionRate, to: Math.round(n) } });
  revalidatePath("/admin/sellers");
  return { ok: true };
}

/* orders */
const STATUSES = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

export async function setOrderStatus(id: string, status: (typeof STATUSES)[number], reason?: string) {
  const me = await assertPermission("ORDERS");
  if (!STATUSES.includes(status)) return { ok: false };
  const order = await prisma.order.findUnique({ where: { id }, include: { items: true } });
  if (!order || order.status === status) return { ok: true };
  // A cancelled order is final: its stock, discount code and items were already released.
  if (order.status === "CANCELLED") return { ok: false };
  if (status === "DELIVERED" && order.status !== "SHIPPED" && order.deliveryStage !== "PICKED_UP") {
    const ready = order.items.filter((i) => i.status !== "CANCELLED").every((i) => i.status === "READY");
    if (!ready) return { ok: false };
  }
  const now = new Date();
  await prisma.$transaction(async (tx) => {
    if (status === "CANCELLED") {
      await restock(tx, order.items);
      await releaseCoupon(tx, id);
      await tx.orderItem.updateMany({ where: { orderId: id }, data: { status: "CANCELLED" } });
      await tx.deliveryOffer.updateMany({ where: { orderId: id, status: { in: ["PENDING", "ACCEPTED"] } }, data: { status: "REJECTED" } });
    }
    await tx.order.update({
      where: { id },
      data: {
        status,
        ...(status === "CANCELLED"
          ? { cancelledAt: now, cancelReason: (reason || "").slice(0, 300) || null, deliveryStage: "UNASSIGNED", courierId: null, courierFee: null, proposedShipping: null }
          : {}),
        ...(status === "DELIVERED"
          ? { deliveredAt: now, deliveryStage: "DELIVERED", ...(order.paymentMethod === "COD" ? { paymentStatus: "PAID" as const, paidAt: now } : {}) }
          : {}),
      },
    });
  });
  if (order.userId) await notify(order.userId, "orderStatus", { number: order.number, status }, `/order/${order.number}`);
  if (status === "CANCELLED") {
    if (order.courierId) await notify(order.courierId, "orderStatus", { number: order.number, status }, "/courier");
    const sellers = await prisma.seller.findMany({ where: { id: { in: order.items.map((i) => i.sellerId).filter((x): x is string => !!x) } }, select: { userId: true } });
    await notify(sellers.map((x) => x.userId), "orderCancelled", { number: order.number, reason: reason || "—" }, "/seller/orders");
  }
  const { t } = await getDictionary();
  const label = t.order.statuses[status];
  await sendMail(order.email, fmt(t.x.mail.statusSubject, { number: order.number, status: label }), fmt(t.x.mail.statusBody, { name: order.fullName.split(" ")[0], number: order.number, status: label, link: siteUrl(`/track?n=${order.number}`) }));
  await audit(me.id, "order.status", order.id, { number: order.number, from: order.status, to: status, reason });
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${id}`);
  revalidatePath("/admin");
  return { ok: true };
}

/* categories */
export type CategoryState = { ok?: boolean; error?: string };

export async function saveCategory(_: CategoryState, formData: FormData): Promise<CategoryState> {
  const { t } = await getDictionary();
  let me;
  try {
    me = await assertPermission("PRODUCTS");
  } catch {
    return { error: t.errors.unauthorized };
  }
  const parsed = z
    .object({
      id: z.string().optional(),
      name: z.string().trim().min(2).max(80),
      nameEn: z.string().trim().min(2).max(80),
      slug: z.string().trim().max(80).optional(),
      group: z.enum(["HARDWARE", "STUDY", "STYLE"]),
      icon: z.string().trim().max(30).optional(),
      sortOrder: z.coerce.number().int().min(0).max(999).default(0),
    })
    .safeParse({
      id: formData.get("id") || undefined,
      name: formData.get("name"),
      nameEn: formData.get("nameEn"),
      slug: formData.get("slug") || undefined,
      group: formData.get("group"),
      icon: formData.get("icon") || undefined,
      sortOrder: formData.get("sortOrder") || 0,
    });
  if (!parsed.success) return { error: t.common.somethingWrong };
  const d = parsed.data;
  const slug = slugify(d.slug || d.nameEn);
  if (!slug) return { error: t.common.somethingWrong };
  const clash = await prisma.category.findUnique({ where: { slug } });
  if (clash && clash.id !== d.id) return { error: `${t.dashboard.slug}: ${slug}` };

  const existing = d.id ? await prisma.category.findUnique({ where: { id: d.id } }) : null;
  const names = { ...((existing?.names as Record<string, string>) ?? {}), ar: d.name, en: d.nameEn };
  const data = { name: d.name, names, slug, group: d.group, icon: d.icon ?? null, sortOrder: d.sortOrder };
  if (existing) await prisma.category.update({ where: { id: existing.id }, data });
  else await prisma.category.create({ data });
  await audit(me.id, existing ? "category.update" : "category.create", slug);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteCategory(id: string) {
  const { t } = await getDictionary();
  const me = await assertPermission("PRODUCTS");
  const count = await prisma.product.count({ where: { categoryId: id } });
  if (count > 0) return { ok: false, error: t.dashboard.categoryInUse };
  await prisma.category.delete({ where: { id } });
  await audit(me.id, "category.delete", id);
  revalidatePath("/", "layout");
  return { ok: true };
}

/* customers */
export async function setUserBlocked(id: string, blocked: boolean) {
  const me = await assertPermission("CUSTOMERS");
  const target = await prisma.user.findUnique({ where: { id } });
  if (!target || target.role === "OWNER" || target.role === "STAFF") return { ok: false };
  await prisma.user.update({
    where: { id },
    data: blocked
      ? { lockedUntil: new Date("2999-01-01"), sessionVersion: { increment: 1 } }
      : { lockedUntil: null, failedLogins: 0 },
  });
  await audit(me.id, blocked ? "user.block" : "user.unblock", id, { email: target.email });
  revalidatePath("/admin/users");
  return { ok: true };
}
