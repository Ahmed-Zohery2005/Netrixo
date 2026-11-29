"use server";

import bcrypt from "bcryptjs";
import QRCode from "qrcode";
import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import { getFreshUser } from "@/lib/auth";
import { decrypt, encrypt, hashToken, newRecoveryCodes, newTotpSecret, verifyTotp } from "@/lib/crypto";
import { prisma } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";

export async function startTotpSetup() {
  const user = await getFreshUser();
  if (!user || user.totpEnabled) return { ok: false as const };
  const secret = newTotpSecret();
  await prisma.user.update({ where: { id: user.id }, data: { totpSecret: encrypt(secret) } });
  const uri = `otpauth://totp/${encodeURIComponent(`Netrixo:${user.email}`)}?secret=${secret}&issuer=Netrixo&algorithm=SHA1&digits=6&period=30`;
  const qr = await QRCode.toDataURL(uri, { margin: 1, width: 220 });
  return { ok: true as const, secret, qr };
}

export async function confirmTotp(code: string) {
  const user = await getFreshUser();
  if (!user || user.totpEnabled) return { ok: false as const };
  if (!(await rateLimit(`totp:${user.id}`, 10, 10 * 60_000))) return { ok: false as const };
  const row = await prisma.user.findUnique({ where: { id: user.id }, select: { totpSecret: true } });
  if (!row?.totpSecret || !verifyTotp(decrypt(row.totpSecret), code)) return { ok: false as const };
  const codes = newRecoveryCodes();
  await prisma.user.update({
    where: { id: user.id },
    data: { totpEnabled: true, recoveryCodes: codes.map((c) => hashToken(c)) },
  });
  await audit(user.id, "security.2fa_enabled", user.id);
  revalidatePath("/account/security");
  return { ok: true as const, codes };
}

export async function regenerateRecoveryCodes(code: string) {
  const user = await getFreshUser();
  if (!user || !user.totpEnabled) return { ok: false as const };
  const row = await prisma.user.findUnique({ where: { id: user.id }, select: { totpSecret: true } });
  if (!row?.totpSecret || !verifyTotp(decrypt(row.totpSecret), code)) return { ok: false as const };
  const codes = newRecoveryCodes();
  await prisma.user.update({ where: { id: user.id }, data: { recoveryCodes: codes.map((c) => hashToken(c)) } });
  await audit(user.id, "security.recovery_regenerated", user.id);
  return { ok: true as const, codes };
}

export async function disableTotp(password: string, code: string) {
  const user = await getFreshUser();
  if (!user || !user.totpEnabled || user.role === "OWNER") return { ok: false as const };
  if (!(await rateLimit(`totp-off:${user.id}`, 5, 10 * 60_000))) return { ok: false as const };
  const row = await prisma.user.findUnique({ where: { id: user.id } });
  if (!row?.totpSecret || !(await bcrypt.compare(password, row.password)) || !verifyTotp(decrypt(row.totpSecret), code)) {
    return { ok: false as const };
  }
  await prisma.user.update({
    where: { id: user.id },
    data: { totpEnabled: false, totpSecret: null, recoveryCodes: [], sessionVersion: { increment: 1 } },
  });
  await audit(user.id, "security.2fa_disabled", user.id);
  return { ok: true as const };
}

export async function signOutEverywhere() {
  const user = await getFreshUser();
  if (!user) return { ok: false as const };
  await prisma.user.update({ where: { id: user.id }, data: { sessionVersion: { increment: 1 } } });
  await audit(user.id, "security.sign_out_all", user.id);
  return { ok: true as const };
}
