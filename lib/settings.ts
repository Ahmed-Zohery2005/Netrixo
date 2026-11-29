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
};

export const DEFAULT_SETTINGS: StoreSettings = {
  shippingFee: Number(process.env.SHIPPING_FEE ?? 60),
  freeShippingThreshold: Number(process.env.FREE_SHIPPING_THRESHOLD ?? 1500),
  shippingRates: {},
  returnWindowDays: 14,
  defaultCommission: 10,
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
