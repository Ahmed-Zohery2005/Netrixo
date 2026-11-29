"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { GOVERNORATES } from "@/lib/governorates";
import { getDictionary } from "@/lib/i18n/server";
import { EG_PHONE, normalizePhone } from "@/lib/order-logic";

export type AddressState = { ok?: boolean; error?: string };

export async function saveAddress(_: AddressState, formData: FormData): Promise<AddressState> {
  const user = await requireUser("/account/addresses");
  const { t } = await getDictionary();
  const parsed = z
    .object({
      id: z.string().optional(),
      label: z.string().trim().min(1).max(40),
      fullName: z.string().trim().min(3, t.checkout.errors.name).max(120),
      phone: z.string().transform(normalizePhone).pipe(z.string().regex(EG_PHONE, t.checkout.errors.phone)),
      governorate: z.enum(GOVERNORATES, { errorMap: () => ({ message: t.checkout.errors.governorate }) }),
      city: z.string().trim().min(2, t.checkout.errors.city).max(80),
      address: z.string().trim().min(8, t.checkout.errors.address).max(500),
      notes: z.string().trim().max(300).optional(),
      isDefault: z.boolean(),
    })
    .safeParse({
      id: (formData.get("id") as string) || undefined,
      label: formData.get("label") || t.x.addresses.newOne,
      fullName: formData.get("fullName"),
      phone: formData.get("phone") ?? "",
      governorate: formData.get("governorate"),
      city: formData.get("city"),
      address: formData.get("address"),
      notes: (formData.get("notes") as string) || undefined,
      isDefault: formData.get("isDefault") === "on",
    });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, ...data } = parsed.data;
  const count = await prisma.address.count({ where: { userId: user.id } });
  if (!id && count >= 10) return { error: t.x.addresses.limit };
  await prisma.$transaction(async (tx) => {
    if (data.isDefault || count === 0) await tx.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
    if (id) {
      const res = await tx.address.updateMany({ where: { id, userId: user.id }, data: { ...data, isDefault: data.isDefault } });
      if (res.count !== 1) throw new Error("not found");
    } else {
      await tx.address.create({ data: { ...data, userId: user.id, isDefault: data.isDefault || count === 0 } });
    }
  });
  revalidatePath("/account/addresses");
  return { ok: true };
}

export async function deleteAddress(id: string) {
  const user = await requireUser("/account/addresses");
  await prisma.address.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/account/addresses");
  return { ok: true };
}

export async function makeDefaultAddress(id: string) {
  const user = await requireUser("/account/addresses");
  await prisma.$transaction([
    prisma.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } }),
    prisma.address.updateMany({ where: { id, userId: user.id }, data: { isDefault: true } }),
  ]);
  revalidatePath("/account/addresses");
  return { ok: true };
}
