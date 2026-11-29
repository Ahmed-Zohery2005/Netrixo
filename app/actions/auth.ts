"use server";

import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { rateLimit } from "@/lib/rate-limit";

export type RegisterState = { ok?: boolean; error?: string; email?: string };

export async function registerUser(_: RegisterState, formData: FormData): Promise<RegisterState> {
  const { t } = await getDictionary();
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!(await rateLimit(`register:${ip}`, 5, 60 * 60_000))) return { error: t.checkout.errors.rate };

  const parsed = z
    .object({
      name: z.string().trim().min(2, t.checkout.errors.name).max(120),
      email: z.string().trim().toLowerCase().email(t.checkout.errors.email).max(190),
      password: z.string().min(8, t.auth.weak).max(200),
    })
    .safeParse({ name: formData.get("name"), email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? t.common.somethingWrong };

  const exists = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (exists) return { error: t.auth.exists };

  await prisma.user.create({
    data: { name: parsed.data.name, email: parsed.data.email, password: await bcrypt.hash(parsed.data.password, 12) },
  });
  return { ok: true, email: parsed.data.email };
}
