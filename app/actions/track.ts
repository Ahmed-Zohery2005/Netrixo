"use server";

import { headers } from "next/headers";
import { grantOrderAccess } from "@/lib/order-access";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { normalizePhone } from "@/lib/order-logic";
import { rateLimit } from "@/lib/rate-limit";

export async function trackOrder(_: { error?: boolean }, formData: FormData): Promise<{ error?: boolean }> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!(await rateLimit(`track:${ip}`, 10, 10 * 60_000))) return { error: true };
  const number = String(formData.get("number") ?? "").trim().toUpperCase().slice(0, 40);
  const phone = normalizePhone(String(formData.get("phone") ?? ""));
  if (!number || !phone) return { error: true };
  // Also limited per order number, so guessing phones for one order from many addresses goes nowhere.
  // Every failure gives the same answer: it never says whether the number or the phone was wrong.
  if (!(await rateLimit(`track-n:${number}`, 5, 15 * 60_000))) return { error: true };
  const order = await prisma.order.findFirst({ where: { number, phone }, select: { number: true } });
  if (!order) return { error: true };
  await grantOrderAccess(order.number);
  redirect(`/order/${order.number}`);
}
