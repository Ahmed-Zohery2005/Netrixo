import type { Metadata } from "next";
import CartView from "@/components/cart/CartView";
import { getDictionary } from "@/lib/i18n/server";
import { getSettings } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.cart.title, robots: { index: false } };
}

export default async function CartPage() {
  const storeConfig = await getSettings();
  const { t } = await getDictionary();
  return (
    <div className="container pt-8">
      <h1 className="font-display text-3xl font-semibold mb-6">{t.cart.title}</h1>
      <CartView
        shippingFee={storeConfig.shippingFee}
        freeThreshold={storeConfig.freeShippingThreshold}
        rates={storeConfig.shippingRates as Record<string, number>}
      />
    </div>
  );
}
