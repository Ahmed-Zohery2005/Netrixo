import type { Metadata } from "next";
import CheckoutForm from "@/components/cart/CheckoutForm";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { enabledPayments, getSettings } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.checkout.title, robots: { index: false } };
}

export default async function CheckoutPage() {
  const [{ t }, user, settings] = await Promise.all([getDictionary(), getCurrentUser(), getSettings()]);
  const [profile, addresses] = user
    ? await Promise.all([
        prisma.user.findUnique({ where: { id: user.id }, select: { name: true, email: true, phone: true } }),
        prisma.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }] }),
      ])
    : [null, []];
  return (
    <div className="container pt-8">
      <h1 className="font-display text-3xl font-semibold mb-6">{t.checkout.title}</h1>
      <CheckoutForm
        shippingFee={settings.shippingFee}
        freeThreshold={settings.freeShippingThreshold}
        rates={settings.shippingRates}
        payments={enabledPayments(settings)}
        instapay={settings.instapayHandle}
        wallet={settings.walletNumber}
        whatsapp={settings.supportWhatsapp}
        signedIn={!!user}
        addresses={addresses.map((a) => ({ id: a.id, label: a.label, fullName: a.fullName, phone: a.phone, governorate: a.governorate, city: a.city, address: a.address, notes: a.notes ?? "" }))}
        defaults={{ fullName: profile?.name ?? "", email: profile?.email ?? "", phone: profile?.phone ?? "" }}
      />
    </div>
  );
}
