"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";

export async function subscribe(_: unknown, formData: FormData): Promise<{ status: "idle" | "ok" | "invalid" }> {
  const parsed = z.string().trim().toLowerCase().email().max(190).safeParse(formData.get("email"));
  if (!parsed.success) return { status: "invalid" };
  const ip = (await headers()).get("x-forwarded-for") ?? "local";
  if (!(await rateLimit(`nl:${ip}`, 5, 60_000))) return { status: "invalid" };
  await prisma.subscriber.upsert({ where: { email: parsed.data }, update: {}, create: { email: parsed.data } });
  return { status: "ok" };
}
