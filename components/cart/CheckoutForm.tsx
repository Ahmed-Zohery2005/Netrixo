"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import { LuBanknote, LuCheck, LuMapPin, LuMessageCircle, LuPlus, LuSmartphone, LuTicket, LuX, LuZap } from "react-icons/lu";
import CopyField from "@/components/CopyField";
import { placeOrder, previewCoupon, type PlaceOrderState } from "@/app/actions/orders";
import GovernorateOptions from "@/components/GovernorateOptions";
import { useI18n } from "@/components/providers/I18nProvider";
import { GOVERNORATES, isServed, SHIP_GOV_KEY } from "@/lib/governorates";
import { useHydrated } from "@/lib/hooks";
import { fmt } from "@/lib/i18n/format";
import { formatPrice } from "@/lib/money";
import { cartSubtotal, useCart } from "@/lib/stores/cart";
import { cn } from "@/lib/utils";

type Method = "COD" | "INSTAPAY" | "WALLET";
type SavedAddress = { id: string; label: string; fullName: string; phone: string; governorate: string; city: string; address: string; notes: string };

type Props = {
  shippingFee: number;
  freeThreshold: number;
  rates: Partial<Record<string, number>>;
  payments: readonly Method[];
  instapay: string;
  wallet: string;
  /** Support WhatsApp in international form; empty hides the "agree with us on WhatsApp" link. */
  whatsapp: string;
  signedIn: boolean;
  addresses: SavedAddress[];
  defaults: { fullName: string; email: string; phone: string };
};

export default function CheckoutForm({ shippingFee, freeThreshold, rates, payments, instapay, wallet, whatsapp, signedIn, addresses, defaults }: Props) {
  const { t, locale } = useI18n();
  const x = t.x;
  const ready = useHydrated();
  const router = useRouter();
  const { lines, clear } = useCart();
  const [payment, setPayment] = useState<Method>(payments[0] ?? "COD");
  const [state, action, pending] = useActionState<PlaceOrderState, FormData>(placeOrder, {});
  const [picked, setPicked] = useState<string>(addresses[0]?.id ?? "new");
  const chosen = addresses.find((a) => a.id === picked) ?? null;
  const [gov, setGov] = useState<string>(chosen?.governorate ?? "");
  // Carry over whatever they picked in the cart, so the delivery fee they were
  // shown there is the one they see here.
  useEffect(() => {
    if (gov) return;
    try {
      const saved = localStorage.getItem(SHIP_GOV_KEY);
      if (saved && GOVERNORATES.includes(saved as (typeof GOVERNORATES)[number])) setGov(saved);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [code, setCode] = useState("");
  const [coupon, setCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [checking, startCheck] = useTransition();

  useEffect(() => {
    if (state.ok && state.number) {
      clear();
      router.replace(`/order/${state.number}?placed=1`);
    }
  }, [state, clear, router]);

  const subtotal = cartSubtotal(lines);

  // A coupon is checked against the subtotal it was applied to; if the cart changes, drop it so the shopper re-applies.
  const [appliedFor, setAppliedFor] = useState(0);
  useEffect(() => {
    if (coupon && appliedFor !== subtotal) {
      setCoupon(null);
      setCouponMsg(null);
    }
  }, [subtotal, coupon, appliedFor]);

  if (!ready) return <div className="h-96 panel animate-pulse" />;
  if (lines.length === 0 && !state.ok) {
    return (
      <div className="panel p-10 text-center">
        <p className="font-display text-xl">{t.cart.empty}</p>
        <Link href="/shop" className="btn-primary mt-5">{t.cart.continue}</Link>
      </div>
    );
  }

  const rate = gov ? rates[gov] : undefined;
  const shipping = freeThreshold > 0 && subtotal >= freeThreshold ? 0 : typeof rate === "number" ? rate : shippingFee;
  const discount = coupon ? Math.min(coupon.discount, subtotal) : 0;
  // Until a governorate is picked the delivery fee is unknown, so it stays out of the total.
  const shippingKnown = !!gov || shipping === 0;
  const total = Math.max(0, subtotal - discount) + (shippingKnown ? shipping : 0);
  const err = state.fieldErrors ?? {};
  const field = (name: keyof NonNullable<PlaceOrderState["fieldErrors"]>) =>
    err[name] ? <p className="mt-1 text-sm text-sale">{err[name]}</p> : null;

  const allMethods = [
    { id: "COD" as const, icon: LuBanknote, title: t.checkout.cod, text: t.checkout.codText },
    { id: "INSTAPAY" as const, icon: LuZap, title: t.checkout.instapay, text: fmt(t.checkout.instapayText, { handle: instapay }) },
    { id: "WALLET" as const, icon: LuSmartphone, title: t.checkout.wallet, text: fmt(t.checkout.walletText, { number: wallet }) },
  ];
  const methods = allMethods.filter((m) => payments.includes(m.id));

  const applyCoupon = () => {
    const value = code.trim();
    if (!value) return;
    startCheck(async () => {
      const res = await previewCoupon(value, subtotal);
      setCouponMsg({ ok: res.ok, text: res.message });
      if (res.ok && res.code) {
        setCoupon({ code: res.code, discount: res.discount ?? 0 });
        setAppliedFor(subtotal);
      } else setCoupon(null);
    });
  };

  const a = chosen;
  return (
    <form action={action} className="grid lg:grid-cols-[1fr_380px] gap-6 items-start" noValidate>
      <input type="hidden" name="items" value={JSON.stringify(lines.map((l) => ({ id: l.id, quantity: l.quantity })))} />
      <input type="hidden" name="paymentMethod" value={payment} />
      <input type="hidden" name="coupon" value={coupon?.code ?? ""} />
      <div className="space-y-5">
        {!signedIn && (
          <p className="panel p-4 text-sm text-ink-soft">
            {t.auth.haveAccount}{" "}
            <Link href="/login?callbackUrl=/checkout" className="link">{t.nav.login}</Link>
          </p>
        )}

        {addresses.length > 0 && (
          <section className="panel p-5">
            <h2 className="font-display text-lg font-medium mb-4">{x.addresses.choose}</h2>
            <div className="grid sm:grid-cols-2 gap-3" role="radiogroup">
              {addresses.map((ad) => (
                <button
                  key={ad.id}
                  type="button"
                  role="radio"
                  aria-checked={picked === ad.id}
                  onClick={() => { setPicked(ad.id); setGov(ad.governorate); }}
                  className={cn("text-start rounded-[12px] border p-4 transition-colors", picked === ad.id ? "border-brand bg-brand-tint" : "border-line hover:border-ink/30")}
                >
                  <span className="flex items-center gap-2 font-medium"><LuMapPin className="h-4 w-4 text-copper" />{ad.label}</span>
                  <span className="block text-sm text-ink-soft mt-1 line-clamp-2">{ad.fullName}، {ad.address}، {ad.city}</span>
                </button>
              ))}
              <button
                type="button"
                role="radio"
                aria-checked={picked === "new"}
                onClick={() => { setPicked("new"); setGov(""); }}
                className={cn("flex items-center gap-2 rounded-[12px] border border-dashed p-4 font-medium", picked === "new" ? "border-brand bg-brand-tint" : "border-line hover:border-ink/30")}
              >
                <LuPlus className="h-4 w-4" /> {x.addresses.newOne}
              </button>
            </div>
          </section>
        )}

        {/* key forces the inputs to take the chosen address as their new defaults */}
        <div key={picked} className="space-y-5">
          <section className="panel p-5">
            <h2 className="font-display text-lg font-medium mb-4">{t.checkout.contact}</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="label" htmlFor="fullName">{t.checkout.fullName}</label>
                <input id="fullName" name="fullName" defaultValue={a?.fullName ?? defaults.fullName} autoComplete="name" className="field h-11" required />
                {field("fullName")}
              </div>
              <div>
                <label className="label" htmlFor="phone">{t.checkout.phone}</label>
                <input id="phone" name="phone" type="tel" inputMode="tel" dir="ltr" defaultValue={a?.phone ?? defaults.phone} autoComplete="tel" placeholder="01xxxxxxxxx" className="field h-11 text-start" required />
                {field("phone")}
              </div>
              <div>
                <label className="label" htmlFor="email">{t.checkout.email}</label>
                <input id="email" name="email" type="email" dir="ltr" defaultValue={defaults.email} autoComplete="email" className="field h-11 text-start" required />
                {field("email")}
              </div>
            </div>
          </section>

          <section className="panel p-5">
            <h2 className="font-display text-lg font-medium mb-4">{t.checkout.address}</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label" htmlFor="governorate">{t.checkout.governorate}</label>
                <select id="governorate" name="governorate" className="field h-11" value={gov} onChange={(e) => setGov(e.target.value)} required>
                  <option value="" disabled>{t.checkout.chooseGovernorate}</option>
                  <GovernorateOptions />
                </select>
                {gov && !isServed(gov) && <p className="mt-1 text-xs text-copper-dark">{x.orderx.otherGov}</p>}
                {field("governorate")}
              </div>
              <div>
                <label className="label" htmlFor="city">{t.checkout.city}</label>
                <input id="city" name="city" defaultValue={a?.city ?? ""} autoComplete="address-level2" className="field h-11" required />
                {field("city")}
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="address">{t.checkout.street}</label>
                <textarea id="address" name="address" rows={2} defaultValue={a?.address ?? ""} autoComplete="street-address" className="field" required />
                {field("address")}
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="notes">{t.checkout.notes} <span className="text-ink-mute">({t.common.optional})</span></label>
                <input id="notes" name="notes" defaultValue={a?.notes ?? ""} placeholder={t.checkout.notesPlaceholder} className="field h-11" />
              </div>
              {signedIn && !a && (
                <label className="sm:col-span-2 flex items-center gap-2 text-sm">
                  <input type="checkbox" name="saveAddress" defaultChecked className="h-4 w-4 accent-[#0D3A2C]" />
                  {x.addresses.saveIt}
                </label>
              )}
            </div>
          </section>
        </div>

        <section className="panel p-5">
          <h2 className="font-display text-lg font-medium mb-4">{t.checkout.payment}</h2>
          <div className="grid gap-3" role="radiogroup">
            {methods.map((m) => (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={payment === m.id}
                onClick={() => setPayment(m.id)}
                className={cn(
                  "flex items-start gap-3 text-start rounded-[12px] border p-4 transition-colors",
                  payment === m.id ? "border-brand bg-brand-tint" : "border-line hover:border-ink/30"
                )}
              >
                <span className={cn("mt-0.5 h-5 w-5 rounded-full border-2 grid place-items-center shrink-0", payment === m.id ? "border-brand" : "border-line")}>
                  {payment === m.id && <span className="h-2.5 w-2.5 rounded-full bg-brand" />}
                </span>
                <m.icon className="h-5 w-5 mt-0.5 text-copper shrink-0" />
                <span>
                  <span className="block font-medium">{m.title}</span>
                  <span className="block text-sm text-ink-soft mt-0.5">{m.text}</span>
                </span>
              </button>
            ))}
          </div>
          {payment !== "COD" && (
            <div className="mt-4 grid gap-3 rounded-[12px] bg-copper-tint/60 p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <CopyField label={x.orderx.sendTo} value={payment === "INSTAPAY" ? instapay : wallet} copy={x.orderx.copy} copied={x.orderx.copied} ltr />
                {shippingKnown && <CopyField label={x.orderx.amount} value={String(total)} copy={x.orderx.copy} copied={x.orderx.copied} ltr />}
              </div>
              <div>
                <label className="label" htmlFor="co-ref">{x.payment.ref}</label>
                <input id="co-ref" name="paymentRef" maxLength={60} dir="ltr" className="field h-11" aria-describedby="co-ref-hint" autoComplete="off" />
                <p id="co-ref-hint" className="mt-1 text-xs text-ink-mute">{x.orderx.refLater}</p>
              </div>
            </div>
          )}
          {whatsapp && (
            <a
              href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(x.services.prefillGeneral)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-brand hover:text-copper"
            >
              <LuMessageCircle className="h-4 w-4" /> {x.orderx.agreeOnWhatsapp}
            </a>
          )}
        </section>
      </div>

      <aside className="panel p-5 lg:sticky lg:top-[calc(var(--hdr,164px)+12px)] lg:transition-[top] lg:duration-300">
        <h2 className="font-display text-lg font-medium mb-4">{t.checkout.summary}</h2>
        <ul className="space-y-3 max-h-72 overflow-y-auto">
          {lines.map((l) => (
            <li key={l.id} className="flex gap-3">
              <div className="relative shrink-0">
                <img src={l.image} alt="" className="h-14 w-14 rounded-lg object-cover border border-line" />
                <span className="absolute -top-1.5 -end-1.5 h-5 min-w-5 px-1 rounded-full bg-ink text-white text-[11px] grid place-items-center">{l.quantity}</span>
              </div>
              <p className="flex-1 text-sm leading-snug line-clamp-2">{l.title}</p>
              <p className="text-sm font-medium whitespace-nowrap">{formatPrice(l.price * l.quantity, locale)}</p>
            </li>
          ))}
        </ul>

        <div className="mt-4 pt-4 border-t border-line">
          <label className="label" htmlFor="coupon-code">{x.coupon.label}</label>
          {coupon ? (
            <div className="flex items-center justify-between rounded-[10px] bg-brand-tint px-3 h-11 text-sm">
              <span className="flex items-center gap-2 font-medium"><LuCheck className="h-4 w-4 text-ok" /><span className="mono">{coupon.code}</span></span>
              <button type="button" onClick={() => { setCoupon(null); setCouponMsg(null); setCode(""); }} className="flex items-center gap-1 text-ink-soft hover:text-sale">
                <LuX className="h-4 w-4" /> {x.coupon.remove}
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <div className="relative flex-1">
                <LuTicket className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-mute" />
                <input
                  id="coupon-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyCoupon(); } }}
                  placeholder={x.coupon.placeholder}
                  dir="ltr"
                  className="field h-11 ps-9 mono uppercase"
                  maxLength={40}
                />
              </div>
              <button type="button" onClick={applyCoupon} disabled={checking || !code.trim()} className="btn-outline h-11 px-4">{x.coupon.apply}</button>
            </div>
          )}
          {couponMsg && <p className={cn("mt-1.5 text-sm", couponMsg.ok ? "text-ok" : "text-sale")}>{couponMsg.text}</p>}
        </div>

        <dl className="mt-4 pt-4 border-t border-line space-y-2 text-[15px]">
          <div className="flex justify-between"><dt className="text-ink-soft">{t.cart.subtotal}</dt><dd>{formatPrice(subtotal, locale)}</dd></div>
          {discount > 0 && (
            <div className="flex justify-between text-ok"><dt>{x.coupon.discount}</dt><dd>−{formatPrice(discount, locale)}</dd></div>
          )}
          <div className="flex justify-between">
            <dt className="text-ink-soft">{t.cart.shipping}</dt>
            <dd>{!shippingKnown ? <span className="text-ink-mute text-sm">{x.orderx.shipAfterGov}</span> : shipping === 0 ? t.cart.free : formatPrice(shipping, locale)}</dd>
          </div>
          <div className="flex justify-between pt-2 text-lg"><dt className="font-display font-medium">{t.cart.total}</dt><dd className="font-display font-semibold">{formatPrice(total, locale)}{!shippingKnown && <span className="ms-1 text-sm font-normal text-ink-mute">+ {t.cart.shipping}</span>}</dd></div>
        </dl>
        {state.error && <p className="mt-4 text-sm text-sale rounded-lg bg-sale/5 p-3">{state.error}</p>}
        <button className="btn-primary w-full h-12 mt-4 text-base" disabled={pending || methods.length === 0}>
          {pending ? t.checkout.placing : t.checkout.placeOrder}
        </button>
        <p className="mt-3 text-xs text-ink-mute leading-5">
          {t.checkout.agree} <Link href="/terms" className="link">{t.footer.terms}</Link>
        </p>
      </aside>
    </form>
  );
}
