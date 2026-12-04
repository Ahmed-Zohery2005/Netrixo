import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { guestOrderNumber } from "@/lib/order-access";
import { rateLimit } from "@/lib/rate-limit";
import { MAX_UPLOAD_BYTES, RECEIPT_PREFIX, sniffReceipt } from "@/lib/uploads";

export const runtime = "nodejs";

/**
 * Transfer receipts (image or PDF, size-capped). Stored privately in the database
 * and served only through /api/receipt/[id] to the order's customer and the team.
 *
 * The product upload route is for the team and approved sellers; a customer
 * paying by transfer is usually neither, and is often not signed in at all.
 * This accepts one image from whoever can already open that order — the signed
 * guest token or the account that placed it — and only while the order is
 * actually waiting to be paid.
 */
export async function POST(req: Request) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!(await rateLimit(`receipt:${ip}`, 12, 10 * 60_000))) {
    return NextResponse.json({ error: "rate" }, { status: 429 });
  }

  const form = await req.formData();
  const number = String(form.get("number") ?? "").trim().slice(0, 40);
  const file = form.get("file");
  if (!number || !(file instanceof File)) return NextResponse.json({ error: "bad request" }, { status: 400 });

  const [user, guest] = await Promise.all([getCurrentUser(), guestOrderNumber()]);
  const order = await prisma.order.findUnique({
    where: { number },
    select: { id: true, userId: true, number: true, status: true, paymentMethod: true, paymentStatus: true, paymentDueAt: true },
  });
  if (!order) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const mine = (user && order.userId === user.id) || guest === order.number;
  if (!mine) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const open =
    order.status !== "CANCELLED" &&
    order.paymentMethod !== "COD" &&
    ["UNPAID", "PENDING_REVIEW"].includes(order.paymentStatus) &&
    (!order.paymentDueAt || order.paymentDueAt.getTime() >= Date.now());
  if (!open) return NextResponse.json({ error: "closed" }, { status: 409 });

  if (file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ error: "too large" }, { status: 413 });
  const buf = Buffer.from(await file.arrayBuffer());
  if (buf.length > MAX_UPLOAD_BYTES) return NextResponse.json({ error: "too large" }, { status: 413 });
  // Type comes from the file's bytes, never from its name or the browser's claim.
  const kind = sniffReceipt(buf);
  if (!kind) return NextResponse.json({ error: "unsupported type" }, { status: 415 });
  if ((await prisma.paymentReceipt.count({ where: { orderId: order.id } })) >= 5) return NextResponse.json({ error: "limit" }, { status: 429 });

  const saved = await prisma.paymentReceipt.create({ data: { orderId: order.id, mime: kind.mime, size: buf.length, data: buf }, select: { id: true } });
  return NextResponse.json({ url: `${RECEIPT_PREFIX}${saved.id}` });
}
