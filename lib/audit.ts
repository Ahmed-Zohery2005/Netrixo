import "server-only";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";

export async function clientIp() {
  try {
    const h = await headers();
    return (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "").trim() || null;
  } catch {
    return null;
  }
}

export async function audit(actorId: string | null | undefined, action: string, target?: string | null, meta?: Record<string, unknown>, ip?: string | null) {
  try {
    await prisma.auditLog.create({
      data: { actorId: actorId ?? null, action, target: target ?? null, meta: (meta ?? undefined) as object | undefined, ip: ip ?? (await clientIp()) },
    });
  } catch (e) {
    console.error("audit failed", e);
  }
}
