"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { assertOwner, PASSWORD_MIN_TEAM } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { notify } from "@/lib/notify";
import { PERMISSIONS } from "@/lib/permissions";

export type TeamState = { ok?: boolean; error?: string };

function perms(formData: FormData) {
  return formData.getAll("permissions").map(String).filter((p) => (PERMISSIONS as readonly string[]).includes(p));
}

export async function addTeamMember(_: TeamState, formData: FormData): Promise<TeamState> {
  const { t } = await getDictionary();
  let me;
  try {
    me = await assertOwner();
  } catch {
    return { error: t.errors.unauthorized };
  }
  const parsed = z
    .object({
      name: z.string().trim().min(2, t.checkout.errors.name).max(120),
      email: z.string().trim().toLowerCase().email(t.checkout.errors.email).max(190),
      password: z.string().max(200).optional(),
    })
    .safeParse({ name: formData.get("name"), email: formData.get("email"), password: formData.get("password") || undefined });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const permissions = perms(formData);
  const { name, email, password } = parsed.data;
  if (password && password.length < PASSWORD_MIN_TEAM) return { error: t.security.passwordRule };

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    if (existing.role !== "CUSTOMER") return { error: t.team.exists };
    await prisma.user.update({
      where: { id: existing.id },
      data: {
        role: "STAFF",
        permissions,
        ...(password ? { password: await bcrypt.hash(password, 12) } : {}),
        sessionVersion: { increment: 1 },
      },
    });
    await notify(existing.id, "teamAdded", {}, "/account/security");
    await audit(me.id, "team.add", existing.id, { email, permissions });
  } else {
    if (!password) return { error: t.security.passwordRule };
    const created = await prisma.user.create({
      data: { name, email, password: await bcrypt.hash(password, 12), role: "STAFF", permissions },
    });
    await notify(created.id, "teamAdded", {}, "/account/security");
    await audit(me.id, "team.create", created.id, { email, permissions });
  }
  revalidatePath("/admin/team");
  return { ok: true };
}

export async function updateTeamPermissions(id: string, formData: FormData) {
  const me = await assertOwner();
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user || user.role !== "STAFF") return { ok: false };
  const permissions = perms(formData);
  await prisma.user.update({ where: { id }, data: { permissions } });
  await notify(id, "permissionsChanged", {}, "/admin");
  await audit(me.id, "team.permissions", id, { email: user.email, permissions });
  revalidatePath("/admin/team");
  return { ok: true };
}

export async function removeTeamMember(id: string) {
  const me = await assertOwner();
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user || user.role !== "STAFF") return { ok: false };
  await prisma.user.update({ where: { id }, data: { role: "CUSTOMER", permissions: [], sessionVersion: { increment: 1 } } });
  await audit(me.id, "team.remove", id, { email: user.email });
  revalidatePath("/admin/team");
  return { ok: true };
}

export async function resetTeamTwoFactor(id: string) {
  const me = await assertOwner();
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user || user.role !== "STAFF") return { ok: false };
  await prisma.user.update({
    where: { id },
    data: { totpEnabled: false, totpSecret: null, recoveryCodes: [], sessionVersion: { increment: 1 } },
  });
  await audit(me.id, "team.reset_2fa", id, { email: user.email });
  revalidatePath("/admin/team");
  return { ok: true };
}
