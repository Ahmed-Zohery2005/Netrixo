"use server";

import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { PASSWORD_MIN_TEAM } from "@/lib/auth";
import { hashToken } from "@/lib/crypto";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { mailEnabled, sendMail, siteUrl } from "@/lib/mail";
import { fmt } from "@/lib/i18n/format";
import { rateLimit } from "@/lib/rate-limit";

export type ResetState = { ok?: boolean; error?: string };

export async function requestPasswordReset(_: ResetState, formData: FormData): Promise<ResetState> {
  const { t } = await getDictionary();
  if (!mailEnabled()) return { error: t.x.reset.mailOff };
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!z.string().email().safeParse(email).success) return { error: t.checkout.errors.email };
  if (!(await rateLimit(`reset:${ip}`, 5, 60 * 60_000)) || !(await rateLimit(`reset:${email}`, 3, 60 * 60_000))) return { ok: true };
  const user = await prisma.user.findUnique({ where: { email } });
  if (user) {
    const token = randomBytes(32).toString("base64url");
    await prisma.passwordReset.deleteMany({ where: { userId: user.id } });
    await prisma.passwordReset.create({ data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + 30 * 60_000) } });
    await sendMail(user.email, t.x.mail.resetSubject, fmt(t.x.mail.resetBody, { link: siteUrl(`/reset-password?token=${token}`) }));
    await audit(user.id, "auth.reset_requested", user.id, {}, ip);
  }
  // Same answer whether or not the account exists.
  return { ok: true };
}

export async function resetPassword(_: ResetState, formData: FormData): Promise<ResetState> {
  const { t } = await getDictionary();
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password !== confirm) return { error: t.x.reset.mismatch };
  const row = token.length > 20 ? await prisma.passwordReset.findUnique({ where: { tokenHash: hashToken(token) }, include: { user: true } }) : null;
  if (!row || row.usedAt || row.expiresAt < new Date()) return { error: t.x.reset.invalid };
  const team = row.user.role === "OWNER" || row.user.role === "STAFF";
  const strong = /[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password);
  if (password.length > 200 || password.length < (team ? PASSWORD_MIN_TEAM : 8) || (team && !strong)) {
    return { error: team ? t.security.passwordRule : t.auth.weak };
  }
  await prisma.$transaction([
    prisma.user.update({
      where: { id: row.userId },
      data: { password: await bcrypt.hash(password, 12), sessionVersion: { increment: 1 }, failedLogins: 0, lockedUntil: null },
    }),
    prisma.passwordReset.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
  ]);
  await audit(row.userId, "auth.password_reset", row.userId);
  return { ok: true };
}
