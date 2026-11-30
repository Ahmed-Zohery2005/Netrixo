import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * Guest access to an order.
 *
 * A customer who checks out without an account still has to reach their order
 * page, cancel it, send a payment reference and open a return. That used to be
 * granted by a cookie holding the order number in the clear, which anyone can
 * send themselves — a cookie is client data, not a secret the server issued.
 * The number is now carried with an HMAC over it, so only this server can mint
 * a value the check accepts.
 */

const COOKIE = "nx_last_order";
const MAX_AGE = 60 * 60 * 24 * 30;

function sign(number: string) {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET is not set");
  return createHmac("sha256", secret).update(`order-access:${number}`).digest("base64url");
}

function tokenFor(number: string) {
  return `${number}.${sign(number)}`;
}

/** The order number this browser may act on, or null. */
export function orderFromToken(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const cut = raw.lastIndexOf(".");
  if (cut <= 0) return null;
  const number = raw.slice(0, cut);
  const given = Buffer.from(raw.slice(cut + 1));
  const expected = Buffer.from(sign(number));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  return number;
}

/** Reads the signed cookie. Returns null when it is missing, altered or forged. */
export async function guestOrderNumber(): Promise<string | null> {
  return orderFromToken((await cookies()).get(COOKIE)?.value);
}

/** Grants this browser access to one order after checkout or a successful track lookup. */
export async function grantOrderAccess(number: string) {
  (await cookies()).set(COOKIE, tokenFor(number), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
    secure: process.env.NODE_ENV === "production",
  });
}
