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
  instapayEnabled: !!process.env.NEXT_PUBLIC_INSTAPAY_HANDLE,
  walletEnabled: !!process.env.NEXT_PUBLIC_WALLET_NUMBER,
  instapayHandle: process.env.NEXT_PUBLIC_INSTAPAY_HANDLE ?? "",
  walletNumber: process.env.NEXT_PUBLIC_WALLET_NUMBER ?? "",
  supportPhone: process.env.NEXT_PUBLIC_SUPPORT_PHONE ?? "+20 100 000 0000",
  supportWhatsapp: process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP ?? "201000000000",
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "support@netrixo.com",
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
    return { ...DEFAULT_SETTINGS, ...saved, shippingRates: { ...(saved.shippingRates ?? {}) } };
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
