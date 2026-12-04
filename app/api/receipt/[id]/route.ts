import { NextResponse } from "next/server";
import { getFreshUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { guestOrderNumber } from "@/lib/order-access";
import { can } from "@/lib/permissions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);

/**
 * Serves a transfer receipt to the customer who placed the order (account or guest token)
 * and to team members with the orders permission. Everyone else gets a 404, so the route
 * does not even confirm that a receipt exists.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const receipt = await prisma.paymentReceipt.findUnique({
    where: { id: id.slice(0, 40) },
    select: { mime: true, data: true, order: { select: { number: true, userId: true } } },
  });
  const notFound = () => new NextResponse("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  if (!receipt || !ALLOWED.has(receipt.mime)) return notFound();

  const [user, guest] = await Promise.all([getFreshUser(), guestOrderNumber()]);
  const team = !!user && user.totpEnabled && can(user, "ORDERS");
  const owner = (!!user && receipt.order.userId === user.id) || guest === receipt.order.number;
  if (!team && !owner) return notFound();

  const pdf = receipt.mime === "application/pdf";
  return new NextResponse(new Uint8Array(receipt.data), {
    headers: {
      "Content-Type": receipt.mime,
      // Images open in the tab; a PDF downloads, so no document from a customer ever runs inside the site.
      "Content-Disposition": `${pdf ? "attachment" : "inline"}; filename="receipt-${receipt.order.number}.${pdf ? "pdf" : receipt.mime.split("/")[1]}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
      "Referrer-Policy": "no-referrer",
    },
  });
}
