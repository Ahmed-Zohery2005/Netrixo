"use server";

import { tradersOpen } from "@/lib/sections";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSettings } from "@/lib/settings";
import { GOVERNORATES } from "@/lib/governorates";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { notifyTeam } from "@/lib/notify";
import { rateLimit } from "@/lib/rate-limit";
import { isStoredImageUrl } from "@/lib/uploads";
import { randomSuffix, slugify } from "@/lib/utils";

export type SellerFormState = { ok?: boolean; error?: string };

export async function applySeller(_: SellerFormState, formData: FormData): Promise<SellerFormState> {
  const { t } = await getDictionary();
  const user = await getCurrentUser();
  if (!user) return { error: t.sell.loginFirst };
  if (!(await tradersOpen())) return { error: t.x.soon.title };
  if (!(await rateLimit(`apply-seller:${user.id}`, 5, 60 * 60_000))) return { error: t.checkout.errors.rate };

  const parsed = z
    .object({
      storeName: z.string().trim().min(2, t.common.required).max(80),
      phone: z.string().trim().regex(/^(\+?20)?0?1[0125]\d{8}$/, t.checkout.errors.phone),
      city: z.string().trim().min(2, t.checkout.errors.city).max(80),
      focus: z.enum(["HARDWARE", "STUDY", "STYLE"]),
      description: z.string().trim().max(1500).optional(),
    })
    .safeParse({
      storeName: formData.get("storeName"),
      phone: String(formData.get("phone") ?? "").replace(/\s/g, ""),
      city: formData.get("city"),
      focus: formData.get("focus"),
      description: formData.get("description") || undefined,
    });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;

  const existing = await prisma.seller.findUnique({ where: { userId: user.id } });
  if (existing && (existing.status === "APPROVED" || existing.status === "SUSPENDED")) return { error: t.common.somethingWrong };

  let slug = slugify(d.storeName) || `store-${randomSuffix()}`;
  const taken = await prisma.seller.findUnique({ where: { slug } });
  if (taken && taken.userId !== user.id) slug = `${slug}-${randomSuffix(4)}`;

  if (existing) {
    await prisma.seller.update({
      where: { id: existing.id },
      data: { storeName: d.storeName, phone: d.phone, city: d.city, focus: d.focus, description: d.description, status: "PENDING", rejectionReason: null, slug: existing.slug },
    });
  } else {
    await prisma.seller.create({
      data: { userId: user.id, storeName: d.storeName, slug, phone: d.phone, city: d.city, focus: d.focus, description: d.description, commissionRate: (await getSettings()).defaultCommission },
    });
  }
  await notifyTeam("SELLERS", "sellerApplied", { store: d.storeName }, "/admin/sellers");
  revalidatePath("/sell");
  return { ok: true };
}

export async function updateStore(_: SellerFormState, formData: FormData): Promise<SellerFormState> {
  const { t } = await getDictionary();
  const user = await getCurrentUser();
  if (!user || !(await tradersOpen())) return { error: t.errors.unauthorized };
  const seller = await prisma.seller.findUnique({ where: { userId: user.id } });
  if (!seller || seller.status !== "APPROVED") return { error: t.errors.unauthorized };
  const parsed = z
    .object({
      storeName: z.string().trim().min(2).max(80),
      phone: z.string().trim().min(8).max(20),
      city: z.string().trim().min(2).max(80),
      description: z.string().trim().max(1500).optional(),
      logo: z.string().trim().max(190).refine(isStoredImageUrl, "invalid image").optional(),
      governorate: z.enum(GOVERNORATES).optional(),
      pickupAddress: z.string().trim().max(400).optional(),
      payoutMethod: z.enum(["INSTAPAY", "WALLET", "BANK", "CASH"]).optional(),
      payoutDetails: z.string().trim().max(300).optional(),
    })
    .safeParse({
      storeName: formData.get("storeName"),
      phone: formData.get("phone"),
      city: formData.get("city"),
      description: formData.get("description") || undefined,
      logo: formData.get("logo") || undefined,
      governorate: formData.get("governorate") || undefined,
      pickupAddress: formData.get("pickupAddress") || undefined,
      payoutMethod: formData.get("payoutMethod") || undefined,
      payoutDetails: formData.get("payoutDetails") || undefined,
    });
  if (!parsed.success) return { error: t.common.somethingWrong };
  await prisma.seller.update({
    where: { id: seller.id },
    data: {
      ...parsed.data,
      logo: parsed.data.logo ?? null,
      governorate: parsed.data.governorate ?? null,
      pickupAddress: parsed.data.pickupAddress ?? null,
      payoutMethod: parsed.data.payoutMethod ?? null,
      payoutDetails: parsed.data.payoutDetails ?? null,
    },
  });
  revalidatePath("/seller/settings");
  revalidatePath(`/store/${seller.slug}`);
  return { ok: true };
}
