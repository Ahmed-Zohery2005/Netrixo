import { saveSellerProduct } from "@/app/actions/products";
import ProductForm from "@/components/dashboard/ProductForm";
import { requireApprovedSeller } from "@/lib/auth";
import { categoryName } from "@/lib/catalog";
import { getDictionary } from "@/lib/i18n/server";
import { emptyProduct } from "@/lib/product-form-values";
import { getCategories } from "@/lib/queries";

export default async function NewSellerProduct() {
  await requireApprovedSeller();
  const { t, locale } = await getDictionary();
  const categories = (await getCategories()).map((c) => ({ id: c.id, name: categoryName(c, locale), group: c.group }));
  return (
    <div>
      <h1 className="font-display text-2xl font-semibold mb-5">{t.dashboard.addProduct}</h1>
      <ProductForm values={emptyProduct} categories={categories} action={saveSellerProduct} backHref="/seller/products" />
    </div>
  );
}
