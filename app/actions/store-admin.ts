"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { assertOwner, assertPermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { GOVERNORATES } from "@/lib/governorates";
import { getDictionary } from "@/lib/i18n/server";
import { notify } from "@/lib/notify";
import { CONTACT_KEYS, ENV_CONTACT, getSettings, SETTINGS_KEY, type StoreSettings } from "@/lib/settings";
import { courierBalance, sellerBalance } from "@/lib/finance";

export type FormState = { ok?: boolean; error?: string };

class PayoutError extends Error {}

/* ---------- discount codes ---------- */

export async function saveCoupon(_: FormState, formData: FormData): Promise<FormState> {
  const me = await assertPermission("COUPONS");
  const { t } = await getDictionary();
  const optInt = z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().int().min(0).max(1_000_000).optional());
  const optDate = z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.date().optional());
  const parsed = z
    .object({
      code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/),
      type: z.enum(["PERCENT", "FIXED"]),
      value: z.coerce.number().int().min(1).max(1_000_000),
      minSubtotal: optInt,
      maxDiscount: optInt,
      usageLimit: optInt,
      perUserLimit: z.coerce.number().int().min(1).max(100),
      startsAt: optDate,
      endsAt: optDate,
      note: z.string().trim().max(200).optional(),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: t.common.somethingWrong };
  const d = parsed.data;
  if (d.type === "PERCENT" && d.value > 90) return { error: t.common.somethingWrong };
  const exists = await prisma.coupon.findUnique({ where: { code: d.code } });
  if (exists) return { error: t.x.couponsAdmin.exists };
  const c = await prisma.coupon.create({
    data: { ...d, minSubtotal: d.minSubtotal ?? 0, note: d.note || null },
  });
  await audit(me.id, "coupon.create", c.id, { code: c.code, type: c.type, value: c.value });
  revalidatePath("/admin/coupons");
  return { ok: true };
}

export async function toggleCoupon(id: string) {
  const me = await assertPermission("COUPONS");
  const c = await prisma.coupon.findUnique({ where: { id } });
  if (!c) return { ok: false };
  await prisma.coupon.update({ where: { id }, data: { active: !c.active } });
  await audit(me.id, c.active ? "coupon.disable" : "coupon.enable", id, { code: c.code });
  revalidatePath("/admin/coupons");
  return { ok: true };
}

/* ---------- store settings (owner only) ---------- */

const SWITCHES = ["servicesEnabled", "maintenanceServiceEnabled", "tradersEnabled", "hardwareEnabled", "studyEnabled", "styleEnabled"] as const;

export async function saveSettings(_: FormState, formData: FormData): Promise<FormState> {
  const me = await assertOwner();
  const { t } = await getDictionary();
  const num = (max: number) => z.coerce.number().int().min(0).max(max);
  const parsed = z
    .object({
      shippingFee: num(10_000),
      freeShippingThreshold: num(1_000_000),
      returnWindowDays: num(90),
      defaultCommission: num(90),
      paymentWindowHours: z.coerce.number().int().min(1).max(168),
      failedDeliveryShare: num(100),
      codMaxFailures: num(20),
      lowStockThreshold: num(1000),
      codEnabled: z.boolean(),
      instapayEnabled: z.boolean(),
      walletEnabled: z.boolean(),
      instapayHandle: z.string().trim().max(80),
      walletNumber: z.string().trim().max(30),
      supportPhone: z.string().trim().max(30),
      supportWhatsapp: z.union([z.literal(""), z.string().trim().regex(/^\d{8,15}$/)]),
      supportEmail: z.union([z.literal(""), z.string().trim().email().max(120)]),
      warehouseAddress: z.string().trim().max(300),
      announcement: z.string().trim().max(160),
      servicesEnabled: z.boolean(),
      maintenanceServiceEnabled: z.boolean(),
      tradersEnabled: z.boolean(),
      hardwareEnabled: z.boolean(),
      studyEnabled: z.boolean(),
      styleEnabled: z.boolean(),
    })
    .safeParse({
      ...Object.fromEntries(formData),
      // Locked (environment) contact fields are not posted; fill them so validation sees the real value.
      ...Object.fromEntries(CONTACT_KEYS.map((k) => [k, ENV_CONTACT[k] || String(formData.get(k) ?? "")])),
      codEnabled: formData.get("codEnabled") === "on",
      instapayEnabled: formData.get("instapayEnabled") === "on",
      walletEnabled: formData.get("walletEnabled") === "on",
      ...Object.fromEntries(SWITCHES.map((k) => [k, formData.get(k) === "on"])),
    });
  if (!parsed.success) return { error: `${t.common.somethingWrong} (${parsed.error.issues[0].path.join(".")})` };
  if (!parsed.data.codEnabled && !parsed.data.instapayEnabled && !parsed.data.walletEnabled) return { error: t.common.somethingWrong };
  if (/@netrixo\.com$/i.test(parsed.data.supportEmail)) return { error: `${t.common.somethingWrong} (${t.x.settings.email})` };
  if (parsed.data.instapayEnabled && parsed.data.instapayHandle.length < 3) return { error: `${t.common.somethingWrong} (${t.x.settings.instapayHandle})` };
  if (parsed.data.walletEnabled && parsed.data.walletNumber.length < 8) return { error: `${t.common.somethingWrong} (${t.x.settings.walletNumber})` };
  const rates: StoreSettings["shippingRates"] = {};
  for (const g of GOVERNORATES) {
    const v = String(formData.get(`rate_${g}`) ?? "").trim();
    if (v === "") continue;
    const n = Number(v);
    if (Number.isInteger(n) && n >= 0 && n <= 10_000) rates[g] = n;
  }
  const value: StoreSettings = { ...parsed.data, shippingRates: rates };
  const before = await getSettings();
  await prisma.setting.upsert({ where: { key: SETTINGS_KEY }, update: { value }, create: { key: SETTINGS_KEY, value } });
  // Record what actually changed, before and after, so a switch flipped or a fee changed can be traced.
  const changed = Object.fromEntries(
    (Object.keys(value) as (keyof StoreSettings)[])
      .filter((k) => JSON.stringify(before[k]) !== JSON.stringify(value[k]))
      .map((k) => [k, { from: before[k], to: value[k] }])
  );
  await audit(me.id, "settings.update", SETTINGS_KEY, changed);
  revalidatePath("/", "layout");
  return { ok: true };
}

/* ---------- payouts ---------- */

export async function recordPayout(_: FormState, formData: FormData): Promise<FormState> {
  const me = await assertPermission("FINANCE");
  const { t } = await getDictionary();
  const parsed = z
    .object({
      target: z.enum(["SELLER", "COURIER"]),
      targetId: z.string().min(1),
      amount: z.coerce.number().int().min(1).max(10_000_000),
      method: z.enum(["INSTAPAY", "WALLET", "BANK", "CASH"]),
      reference: z.string().trim().max(80).optional(),
      note: z.string().trim().max(300).optional(),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: t.common.somethingWrong };
  const d = parsed.data;
  // Checking the balance and writing the payout has to be one serialised step.
  // Read-then-write let two quick submissions both see the same balance and pay
  // it out twice, so the row is locked for the length of the transaction.
  let notifyUser: string | null = null;
  let balanceBefore = 0;
  let p: { id: string };
  try {
    p = await prisma.$transaction(async (tx) => {
      let available: number;
      if (d.target === "SELLER") {
        const locked = await tx.$queryRaw<{ id: string; userId: string }[]>`SELECT "id", "userId" FROM "Seller" WHERE "id" = ${d.targetId} FOR UPDATE`;
        if (locked.length === 0) throw new PayoutError(t.common.somethingWrong);
        notifyUser = locked[0].userId;
        available = (await sellerBalance(d.targetId, tx)).available;
      } else {
        const locked = await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "Courier" WHERE "userId" = ${d.targetId} FOR UPDATE`;
        if (locked.length === 0) throw new PayoutError(t.common.somethingWrong);
        notifyUser = d.targetId;
        available = (await courierBalance(d.targetId, tx)).available;
      }
      if (d.amount > available) throw new PayoutError(t.x.finance.exceeds);
      balanceBefore = available;
      return tx.payout.create({
        data: {
          target: d.target,
          sellerId: d.target === "SELLER" ? d.targetId : null,
          courierId: d.target === "COURIER" ? d.targetId : null,
          amount: d.amount,
          method: d.method,
          reference: d.reference || null,
          note: d.note || null,
          createdById: me.id,
        },
        select: { id: true },
      });
    });
  } catch (e) {
    if (e instanceof PayoutError) return { error: e.message };
    throw e;
  }
  if (notifyUser) await notify(notifyUser, "payoutSent", { amount: `${d.amount} EGP`, method: d.method, ref: d.reference ?? "" }, d.target === "SELLER" ? "/seller/earnings" : "/courier/earnings");
  await audit(me.id, "finance.payout", p.id, {
    target: d.target,
    targetId: d.targetId,
    amount: d.amount,
    method: d.method,
    reference: d.reference || null,
    available: { from: balanceBefore, to: balanceBefore - d.amount },
  });
  revalidatePath("/admin/finance");
  return { ok: true };
}
