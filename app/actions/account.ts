"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser, PASSWORD_MIN_TEAM } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";

export type FormState = { ok?: boolean; error?: string; signedOut?: boolean };

export async function updateProfile(_: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  const { t } = await getDictionary();
  if (!user) return { error: t.errors.unauthorized };
  const parsed = z
    .object({ name: z.string().trim().min(2, t.checkout.errors.name).max(120), phone: z.string().trim().max(20).optional() })
    .safeParse({ name: formData.get("name"), phone: formData.get("phone") || undefined });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await prisma.user.update({ where: { id: user.id }, data: { name: parsed.data.name, phone: parsed.data.phone ?? null } });
  revalidatePath("/account");
  return { ok: true };
}

export async function changePassword(_: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  const { t } = await getDictionary();
  if (!user) return { error: t.errors.unauthorized };
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  const row = await prisma.user.findUnique({ where: { id: user.id } });
  if (!row) return { error: t.errors.unauthorized };
  const min = row.role === "OWNER" || row.role === "STAFF" ? PASSWORD_MIN_TEAM : 8;
  if (next.length < min || next.length > 200) return { error: min > 8 ? t.security.passwordRule : t.auth.weak };
  if (!(await rateLimit(`pw:${user.id}`, 5, 15 * 60_000))) return { error: t.checkout.errors.rate };
  if (!(await bcrypt.compare(current, row.password))) return { error: t.account.wrongPassword };
  await prisma.user.update({
    where: { id: user.id },
    data: { password: await bcrypt.hash(next, 12), sessionVersion: { increment: 1 } },
  });
  await audit(user.id, "security.password_changed", user.id);
  return { ok: true, signedOut: true };
}

export async function markNotificationsRead() {
  const user = await getCurrentUser();
  if (!user) return;
  await prisma.notification.updateMany({ where: { userId: user.id, isRead: false }, data: { isRead: true } });
  revalidatePath("/notifications");
  revalidatePath("/", "layout");
}
