import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/db";
import type { Governorate } from "@/lib/governorates";

export type StoreSettings = {
  shippingFee: number;
  freeShippingThreshold: number;
  /** Optional per-governorate delivery fee; falls back to shippingFee. */
  shippingRates: Partial<Record<Governorate, number>>;
  returnWindowDays: number;
  defaultCommission: number;
  /** Hours a transfer order may wait for payment before its stock is released. */
  paymentWindowHours: number;
  /** Share of the courier fee paid for a trip that ended without a handover (%). */
  failedDeliveryShare: number;
  /** Refused deliveries on one phone number before cash on delivery is withdrawn from it. */
  codMaxFailures: number;
  /** Remaining quantity that counts as running low. */
  lowStockThreshold: number;
  codEnabled: boolean;
  instapayEnabled: boolean;
  walletEnabled: boolean;
  instapayHandle: string;
  walletNumber: string;
  supportPhone: string;
  supportWhatsapp: string;
  supportEmail: string;
  warehouseAddress: string;
  announcement: string;
  /** Section switches. Closing one hides it everywhere and its URLs show a "coming soon" page; nothing is deleted. */
  servicesEnabled: boolean;
  maintenanceServiceEnabled: boolean;
  tradersEnabled: boolean;
  hardwareEnabled: boolean;
  studyEnabled: boolean;
  styleEnabled: boolean;
};

/**
 * The real contact numbers live in environment variables (NEXT_PUBLIC_SUPPORT_WHATSAPP,
 * NEXT_PUBLIC_INSTAPAY_HANDLE, NEXT_PUBLIC_WALLET_NUMBER, NEXT_PUBLIC_SUPPORT_EMAIL), so they are right
 * in one place. Empty means "not configured": the matching button or line is hidden, never faked.
 */
const env = (v: string | undefined) => (v ?? "").trim();
const whatsapp = env(process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP).replace(/\D/g, "");
export const ENV_CONTACT = {
  supportWhatsapp: whatsapp,
  // The call number is the WhatsApp number unless a separate one is given.
  supportPhone: env(process.env.NEXT_PUBLIC_SUPPORT_PHONE) || (whatsapp.startsWith("20") ? `0${whatsapp.slice(2)}` : whatsapp),
  supportEmail: env(process.env.NEXT_PUBLIC_SUPPORT_EMAIL),
  instapayHandle: env(process.env.NEXT_PUBLIC_INSTAPAY_HANDLE),
  walletNumber: env(process.env.NEXT_PUBLIC_WALLET_NUMBER),
};
export type ContactKey = keyof typeof ENV_CONTACT;
export const CONTACT_KEYS = Object.keys(ENV_CONTACT) as ContactKey[];

/** Values that were once shipped as defaults and never reached anyone. Treated as empty wherever they turn up. */
const PLACEHOLDER = /^(\+?20 ?100 ?000 ?0000|201000000000|01000000000)$|@netrixo\.com$/i;
const real = (v: unknown) => (typeof v === "string" && !PLACEHOLDER.test(v.trim()) ? v.trim() : "");

export const DEFAULT_SETTINGS: StoreSettings = {
  shippingFee: Number(process.env.SHIPPING_FEE ?? 60),
  freeShippingThreshold: Number(process.env.FREE_SHIPPING_THRESHOLD ?? 1500),
  shippingRates: {},
  returnWindowDays: 14,
  defaultCommission: 10,
  paymentWindowHours: 12,
  failedDeliveryShare: 50,
  codMaxFailures: 2,
  lowStockThreshold: 3,
  codEnabled: true,
  // Transfers stay off until the owner enters real InstaPay / wallet details, so nobody is shown a placeholder account.
  instapayEnabled: !!ENV_CONTACT.instapayHandle,
  walletEnabled: !!ENV_CONTACT.walletNumber,
  instapayHandle: ENV_CONTACT.instapayHandle,
  walletNumber: ENV_CONTACT.walletNumber,
  supportPhone: ENV_CONTACT.supportPhone,
  supportWhatsapp: ENV_CONTACT.supportWhatsapp,
  supportEmail: ENV_CONTACT.supportEmail,
  warehouseAddress: process.env.WAREHOUSE_ADDRESS ?? "",
  announcement: "",
  servicesEnabled: true,
  maintenanceServiceEnabled: false,
  tradersEnabled: true,
  hardwareEnabled: true,
  studyEnabled: true,
  styleEnabled: true,
};

export const SETTINGS_KEY = "store";

export const getSettings = cache(async (): Promise<StoreSettings> => {
  try {
    const row = await prisma.setting.findUnique({ where: { key: SETTINGS_KEY } });
    const saved = (row?.value ?? {}) as Partial<StoreSettings>;
    const merged: StoreSettings = { ...DEFAULT_SETTINGS, ...saved, shippingRates: { ...(saved.shippingRates ?? {}) } };
    // An environment value always wins; otherwise a saved value is used only if it is not an old placeholder.
    for (const k of CONTACT_KEYS) merged[k] = ENV_CONTACT[k] || real(saved[k]);
    return merged;
  } catch {
    return DEFAULT_SETTINGS;
  }
});

/** Delivery fee the customer pays for a cart, before any courier quote. */
export function shippingFor(subtotal: number, s: StoreSettings, governorate?: string | null) {
  if (subtotal <= 0) return 0;
  if (s.freeShippingThreshold > 0 && subtotal >= s.freeShippingThreshold) return 0;
  const rate = governorate ? s.shippingRates[governorate as Governorate] : undefined;
  return typeof rate === "number" ? rate : s.shippingFee;
}

export function enabledPayments(s: StoreSettings) {
  return (["COD", "INSTAPAY", "WALLET"] as const).filter((m) =>
    m === "COD" ? s.codEnabled : m === "INSTAPAY" ? s.instapayEnabled && !!s.instapayHandle : s.walletEnabled && !!s.walletNumber
  );
}

/** When a transfer order placed now must be paid by. */
export function paymentDeadline(s: StoreSettings, from = new Date()) {
  const hours = Math.max(1, Math.min(168, s.paymentWindowHours || 12));
  return new Date(from.getTime() + hours * 3_600_000);
}

/** What a courier is owed for a trip that ended without a handover. */
export function failedTripFee(courierFee: number | null | undefined, s: StoreSettings) {
  if (!courierFee || courierFee <= 0) return 0;
  const share = Math.max(0, Math.min(100, s.failedDeliveryShare ?? 0));
  return Math.round((courierFee * share) / 100);
}

/** tel: link in international form, e.g. 01204477748 → tel:+201204477748. */
export function telHref(phone: string) {
  const d = phone.replace(/[^\d+]/g, "");
  if (d.startsWith("+")) return `tel:${d}`;
  if (d.startsWith("0")) return `tel:+20${d.slice(1)}`;
  return `tel:+${d}`;
}
