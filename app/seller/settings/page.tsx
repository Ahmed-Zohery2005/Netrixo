import StoreSettingsForm from "@/components/seller/StoreSettingsForm";
import { requireApprovedSeller } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/server";

export default async function SellerSettings() {
  const { seller } = await requireApprovedSeller();
  const { t } = await getDictionary();
  return (
    <div>
      <h1 className="font-display text-2xl font-semibold mb-5">{t.dashboard.settings}</h1>
      <StoreSettingsForm v={{ storeName: seller.storeName, phone: seller.phone, city: seller.city, description: seller.description ?? "", logo: seller.logo ?? "", slug: seller.slug, governorate: seller.governorate ?? "", pickupAddress: seller.pickupAddress ?? "", payoutMethod: seller.payoutMethod ?? "", payoutDetails: seller.payoutDetails ?? "" }} />
    </div>
  );
}
