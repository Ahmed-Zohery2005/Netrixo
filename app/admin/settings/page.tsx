import { redirect } from "next/navigation";
import { saveSettings } from "@/app/actions/store-admin";
import ActionForm from "@/components/dashboard/ActionForm";
import { requireTeam } from "@/lib/auth";
import { GOVERNORATES } from "@/lib/governorates";
import { getDictionary } from "@/lib/i18n/server";
import { ENV_CONTACT, getSettings, type ContactKey } from "@/lib/settings";

const SWITCHES = ["servicesEnabled", "maintenanceServiceEnabled", "hardwareEnabled", "studyEnabled", "styleEnabled", "tradersEnabled"] as const;

export default async function AdminSettings() {
  const user = await requireTeam();
  if (user.role !== "OWNER") redirect("/admin");
  const [{ t }, s] = await Promise.all([getDictionary(), getSettings()]);
  const x = t.x.settings;
  const text = (name: keyof typeof s, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label className="label" htmlFor={`s-${name}`}>{label}</label>
      <input id={`s-${name}`} name={name} defaultValue={String(s[name] ?? "")} className="field h-10" {...props} />
    </div>
  );
  // A contact value set in the environment wins over this form, so it is shown locked.
  const contact = (name: ContactKey, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) =>
    ENV_CONTACT[name] ? (
      <div>
        <label className="label" htmlFor={`s-${name}`}>{label}</label>
        <input id={`s-${name}`} value={ENV_CONTACT[name]} disabled readOnly className="field h-10 bg-paper text-ink-mute" dir="ltr" aria-describedby="env-hint" />
      </div>
    ) : (
      text(name, label, props)
    );
  const check = (name: (typeof SWITCHES)[number] | "codEnabled" | "instapayEnabled" | "walletEnabled", label: string) => (
    <label className="flex items-center gap-2 rounded-[10px] border border-line px-3 h-10">
      <input type="checkbox" name={name} defaultChecked={s[name]} className="h-4 w-4 accent-[#0D3A2C]" /> {label}
    </label>
  );
  return (
    <div>
      <h1 className="font-display text-2xl font-semibold mb-5">{x.title}</h1>
      <ActionForm action={saveSettings} success={x.saved} reset={false} className="space-y-5">
        <section className="panel p-5">
          <h2 className="font-display text-lg font-medium mb-1">{x.sections}</h2>
          <p className="text-sm text-ink-mute mb-4">{x.sectionsHint}</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {SWITCHES.map((k) => <div key={k}>{check(k, x[k])}</div>)}
          </div>
        </section>
        <section className="panel p-5">
          <h2 className="font-display text-lg font-medium mb-1">{x.policies}</h2>
          <p className="text-sm text-ink-mute mb-4">{x.policiesHint}</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {text("paymentWindowHours", x.paymentWindow, { type: "number", min: 1, max: 168, required: true })}
            {text("failedDeliveryShare", x.failedShare, { type: "number", min: 0, max: 100, required: true })}
            {text("codMaxFailures", x.codMaxFailures, { type: "number", min: 0, max: 20, required: true })}
            {text("lowStockThreshold", x.lowStock, { type: "number", min: 0, max: 1000, required: true })}
          </div>
        </section>
        <section className="panel p-5">
          <h2 className="font-display text-lg font-medium mb-4">{x.shipping}</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {text("shippingFee", x.shippingFee, { type: "number", min: 0, required: true })}
            {text("freeShippingThreshold", x.freeOver, { type: "number", min: 0, required: true })}
            {text("returnWindowDays", x.returns, { type: "number", min: 0, max: 90, required: true })}
            {text("defaultCommission", x.commission, { type: "number", min: 0, max: 90, required: true })}
          </div>
          <details className="mt-5">
            <summary className="cursor-pointer font-medium">{x.rates}</summary>
            <p className="text-sm text-ink-mute mt-1">{x.ratesHint}</p>
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {GOVERNORATES.map((g, i) => (
                <div key={g}>
                  <label className="label text-xs" htmlFor={`rate-${g}`}>{t.governorates[i] ?? g}</label>
                  <input id={`rate-${g}`} name={`rate_${g}`} type="number" min={0} defaultValue={s.shippingRates[g] ?? ""} placeholder={String(s.shippingFee)} className="field h-9" />
                </div>
              ))}
            </div>
          </details>
        </section>
        <section className="panel p-5">
          <h2 className="font-display text-lg font-medium mb-4">{x.payments}</h2>
          <div className="grid sm:grid-cols-3 gap-3">
            {check("codEnabled", x.cod)}
            {check("instapayEnabled", x.instapay)}
            {check("walletEnabled", x.wallet)}
          </div>
          <div className="grid sm:grid-cols-2 gap-4 mt-4">
            {contact("instapayHandle", x.instapayHandle, { dir: "ltr" })}
            {contact("walletNumber", x.walletNumber, { dir: "ltr" })}
          </div>
        </section>
        <section className="panel p-5">
          <h2 className="font-display text-lg font-medium mb-4">{x.contact}</h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {contact("supportPhone", x.phone, { dir: "ltr" })}
            {contact("supportWhatsapp", x.whatsapp, { dir: "ltr", pattern: "\\d{8,15}" })}
            {contact("supportEmail", x.email, { type: "email", dir: "ltr" })}
          </div>
          {Object.values(ENV_CONTACT).some(Boolean) && <p id="env-hint" className="mt-3 text-sm text-ink-mute">{x.envLocked}</p>}
          <div className="grid gap-4 mt-4">
            {text("warehouseAddress", x.warehouse)}
            {text("announcement", x.announcement, { maxLength: 160 })}
          </div>
        </section>
        <button className="btn-primary h-11">{x.save}</button>
      </ActionForm>
    </div>
  );
}
