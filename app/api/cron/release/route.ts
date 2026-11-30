import { NextResponse } from "next/server";
import { releaseExpiredOrders } from "@/lib/order-maintenance";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Scheduled housekeeping. Vercel sends `Authorization: Bearer <CRON_SECRET>`
 * when that variable is set; without it the route still only cancels orders
 * whose payment window has genuinely passed, so there is nothing to abuse.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const released = await releaseExpiredOrders(100);
  return NextResponse.json({ released });
}
