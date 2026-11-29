"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";

export async function trackOrder(_: { error?: boolean }, formData: FormData): Promise<{ error?: boolean }> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!(await rateLimit(`track:${ip}`, 10, 10 * 60_000))) return { error: true };
  const number = String(formData.get("number") ?? "").trim().toUpperCase().slice(0, 40);
  let phone = String(formData.get("phone") ?? "").replace(/[\s\-()]/g, "");
  if (phone.startsWith("+20")) phone = "0" + phone.slice(3);
  if (!number || !phone) return { error: true };
  const order = await prisma.order.findFirst({ where: { number, phone }, select: { number: true } });
  if (!order) return { error: true };
  (await cookies()).set("nx_last_order", order.number, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30, secure: process.env.NODE_ENV === "production",
  });
  redirect(`/order/${order.number}`);
}
