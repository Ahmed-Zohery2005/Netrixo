import "server-only";
import { prisma } from "@/lib/db";

/**
 * Fixed-window rate limiter stored in the database, so limits hold across
 * every serverless instance. Returns true while the caller is under `limit`.
 */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  try {
    const rows = await prisma.$queryRaw<{ count: number }[]>`
      INSERT INTO "RateLimit" ("key", "count", "resetAt")
      VALUES (${key}, 1, NOW() + (${windowMs} * INTERVAL '1 millisecond'))
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "RateLimit"."resetAt" < NOW() THEN 1 ELSE "RateLimit"."count" + 1 END,
        "resetAt" = CASE WHEN "RateLimit"."resetAt" < NOW() THEN NOW() + (${windowMs} * INTERVAL '1 millisecond') ELSE "RateLimit"."resetAt" END
      RETURNING "count"`;
    if (Math.random() < 0.01) {
      await prisma.rateLimit.deleteMany({ where: { resetAt: { lt: new Date(Date.now() - 86_400_000) } } });
    }
    return (rows[0]?.count ?? 1) <= limit;
  } catch (e) {
    console.error("rateLimit failed", e);
    return true;
  }
}
