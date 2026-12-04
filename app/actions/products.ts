"use server";

import { tradersOpen } from "@/lib/sections";
import { revalidatePath } from "next/cache";
import type { ProductActionState } from "@/components/dashboard/ProductForm";
import { assertPermission, getCurrentUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { notify, notifyTeam } from "@/lib/notify";
import { parseProductForm, productData } from "@/lib/product-input";
import { randomSuffix, slugify } from "@/lib/utils";

async function uniqueSlug(base: string, excludeId?: string) {
  const root = slugify(base) || `product-${randomSuffix()}`;
  let slug = root;
  for (let i = 0; i < 5; i++) {
    const hit = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
    if (!hit || hit.id === excludeId) return slug;
    slug = `${root}-${randomSuffix(4)}`;
  }
  return `${root}-${Date.now().toString(36)}`;
}

function revalidateCatalog(slug?: string) {
  revalidatePath("/");
  revalidatePath("/shop");
  if (slug) revalidatePath(`/product/${slug}`);
}

/* ---------------- seller ---------------- */

export async function saveSellerProduct(_: ProductActionState, formData: FormData): Promise<ProductActionState> {
  const { t } = await getDictionary();
  const user = await getCurrentUser();
  if (!user || !(await tradersOpen())) return { error: t.errors.unauthorized };
  const seller = await prisma.seller.findUnique({ where: { userId: user.id } });
  if (!seller || seller.status !== "APPROVED") return { error: t.errors.unauthorized };

  const parsed = parseProductForm(formData);
  if (!parsed.success) return { error: `${t.common.somethingWrong} (${parsed.error.issues[0].path.join(".")})` };
  const data = productData(parsed.data);
  const id = formData.get("id") ? String(formData.get("id")) : undefined;

  if (id) {
    const existing = await prisma.product.findFirst({ where: { id, sellerId: seller.id } });
    if (!existing) return { error: t.errors.unauthorized };
    const contentChanged =
      existing.title !== data.title ||
      existing.description !== data.description ||
      existing.mainImage !== data.mainImage ||
      JSON.stringify(existing.images ?? []) !== JSON.stringify(data.images) ||
      existing.categoryId !== data.categoryId ||
      JSON.stringify(existing.translations ?? null) !== JSON.stringify(data.translations ?? null);
    const status = contentChanged || existing.status === "REJECTED" ? "PENDING" : existing.status;
    await prisma.product.update({ where: { id }, data: { ...data, status, rejectionReason: status === "PENDING" ? null : existing.rejectionReason } });
    if (status === "PENDING" && existing.status !== "PENDING") {
      await notifyTeam("PRODUCTS", "productPending", { title: data.title, store: seller.storeName }, "/admin/products?status=PENDING");
    }
    revalidateCatalog(existing.slug);
    revalidatePath("/seller/products");
    return { ok: true, id, message: status === "PENDING" ? t.dashboard.form.submitted : t.dashboard.form.saved };
  }

  const slug = await uniqueSlug(parsed.data.titleEn || parsed.data.title);
  const created = await prisma.product.create({ data: { ...data, slug, sellerId: seller.id, status: "PENDING" } });
  await notifyTeam("PRODUCTS", "productPending", { title: data.title, store: seller.storeName }, "/admin/products?status=PENDING");
  revalidatePath("/seller/products");
  return { ok: true, id: created.id, message: t.dashboard.form.submitted };
}

export async function deleteSellerProduct(id: string) {
  const user = await getCurrentUser();
  if (!user || !(await tradersOpen())) return { ok: false };
  const seller = await prisma.seller.findUnique({ where: { userId: user.id } });
  if (!seller) return { ok: false };
  const product = await prisma.product.findFirst({ where: { id, sellerId: seller.id } });
  if (!product) return { ok: false };
  const ordered = await prisma.orderItem.count({ where: { productId: id } });
  if (ordered > 0) {
    await prisma.product.update({ where: { id }, data: { status: "DRAFT", stock: 0 } });
  } else {
    await prisma.product.delete({ where: { id } });
  }
  revalidateCatalog(product.slug);
  revalidatePath("/seller/products");
  return { ok: true };
}

/* ---------------- admin ---------------- */

export async function saveAdminProduct(_: ProductActionState, formData: FormData): Promise<ProductActionState> {
  const { t } = await getDictionary();
  let me;
  try {
    me = await assertPermission("PRODUCTS");
  } catch {
    return { error: t.errors.unauthorized };
  }
  const parsed = parseProductForm(formData);
  if (!parsed.success) return { error: `${t.common.somethingWrong} (${parsed.error.issues[0].path.join(".")})` };
  const data = productData(parsed.data);
  const statusRaw = String(formData.get("status") ?? "APPROVED");
  const status = (["DRAFT", "PENDING", "APPROVED", "REJECTED"] as const).find((s) => s === statusRaw) ?? "APPROVED";
  const featured = formData.get("featured") === "on";
  const id = formData.get("id") ? String(formData.get("id")) : undefined;

  if (id) {
    const existing = await prisma.product.findUnique({ where: { id }, include: { seller: true } });
    if (!existing) return { error: t.common.somethingWrong };
    await prisma.product.update({ where: { id }, data: { ...data, status, featured } });
    if (existing.seller && existing.status !== "APPROVED" && status === "APPROVED") {
      await notify(existing.seller.userId, "productApproved", { title: data.title }, `/product/${existing.slug}`);
    }
    await audit(me.id, "product.update", id, { title: data.title, status });
    revalidateCatalog(existing.slug);
    revalidatePath("/admin/products");
    return { ok: true, id };
  }
  const slug = await uniqueSlug(parsed.data.titleEn || parsed.data.title);
  const created = await prisma.product.create({ data: { ...data, slug, status, featured } });
  await audit(me.id, "product.create", created.id, { title: data.title });
  revalidateCatalog();
  revalidatePath("/admin/products");
  return { ok: true, id: created.id };
}

export async function reviewProduct(id: string, decision: "APPROVED" | "REJECTED", reason?: string) {
  const me = await assertPermission("PRODUCTS");
  const p = await prisma.product.update({
    where: { id },
    data: { status: decision, rejectionReason: decision === "REJECTED" ? (reason || "").slice(0, 500) || null : null },
    include: { seller: true },
  });
  if (p.seller) {
    if (decision === "APPROVED") await notify(p.seller.userId, "productApproved", { title: p.title }, `/product/${p.slug}`);
    else await notify(p.seller.userId, "productRejected", { title: p.title, reason: reason || "—" }, `/seller/products/${p.id}`);
  }
  await audit(me.id, `product.${decision.toLowerCase()}`, p.id, { title: p.title, reason });
  revalidateCatalog(p.slug);
  revalidatePath("/admin/products");
  revalidatePath("/admin");
  return { ok: true };
}

export async function toggleFeatured(id: string) {
  const me = await assertPermission("PRODUCTS");
  const p = await prisma.product.findUnique({ where: { id }, select: { featured: true, slug: true } });
  if (!p) return { ok: false };
  await prisma.product.update({ where: { id }, data: { featured: !p.featured } });
  revalidateCatalog(p.slug);
  revalidatePath("/admin/products");
  return { ok: true };
}

export async function deleteProductAdmin(id: string) {
  const me = await assertPermission("PRODUCTS");
  const p = await prisma.product.findUnique({ where: { id } });
  if (!p) return { ok: false };
  const ordered = await prisma.orderItem.count({ where: { productId: id } });
  if (ordered > 0) await prisma.product.update({ where: { id }, data: { status: "DRAFT", stock: 0 } });
  else await prisma.product.delete({ where: { id } });
  await audit(me.id, "product.delete", id, { title: p.title });
  revalidateCatalog(p.slug);
  revalidatePath("/admin/products");
  return { ok: true };
}
