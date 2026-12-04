import { normalizePhone } from "@/lib/order-logic";

/**
 * WhatsApp is how Egyptian customers actually read a message, and a guest
 * order has no account to receive an in-app notification. Until a sending
 * service is connected, the team opens a ready-written chat in one tap — the
 * customer hears about every step from day one instead of nothing at all.
 */

/** Egyptian local number to the international form wa.me expects. */
export function waNumber(phone: string) {
  const local = normalizePhone(phone);
  if (/^01\d{9}$/.test(local)) return `20${local.slice(1)}`;
  const digits = local.replace(/\D/g, "");
  return digits.startsWith("20") ? digits : digits;
}

export function waLink(phone: string, message: string) {
  return `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(message)}`;
}

export type OrderMessageKind = "confirmed" | "preparing" | "onTheWay" | "delivered" | "cancelled" | "payment" | "missed";

export type WaTemplates = {
  confirmed: string;
  preparing: string;
  onTheWay: string;
  delivered: string;
  cancelled: string;
  payment: string;
  missed: string;
};

/** The store's own chat link (support number from settings), or null when no number is configured, so callers hide the button. */
export function supportLink(number: string | null | undefined, message?: string) {
  const digits = (number ?? "").replace(/\D/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}
