import { requireTeam } from "@/lib/auth";
import { saveAdminProduct } from "@/app/actions/products";
import ProductForm from "@/components/dashboard/ProductForm";
import { categoryName } from "@/lib/catalog";
import { getDictionary } from "@/lib/i18n/server";
import { emptyProduct } from "@/lib/product-form-values";
import { getCategories } from "@/lib/queries";

export default async function AdminNewProduct() {
  await requireTeam("PRODUCTS");
  const { t, locale } = await getDictionary();
  const categories = (await getCategories()).map((c) => ({ id: c.id, name: categoryName(c, locale), group: c.group }));
  return (
    <div>
      <h1 className="font-display text-2xl font-semibold mb-5">{t.dashboard.addProduct}</h1>
      <ProductForm values={emptyProduct} categories={categories} action={saveAdminProduct} admin backHref="/admin/products" />
    </div>
  );
}
