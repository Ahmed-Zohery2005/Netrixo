import { requireTeam } from "@/lib/auth";
import { notFound } from "next/navigation";
import { saveAdminProduct } from "@/app/actions/products";
import ProductForm from "@/components/dashboard/ProductForm";
import { categoryName } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { toFormValues } from "@/lib/product-form-values";
import { getCategories } from "@/lib/queries";

export default async function AdminEditProduct({ params }: { params: Promise<{ id: string }> }) {
  await requireTeam("PRODUCTS");
  const { id } = await params;
  const { t, locale } = await getDictionary();
  const product = await prisma.product.findUnique({ where: { id }, include: { seller: { select: { storeName: true } } } });
  if (!product) notFound();
  const categories = (await getCategories()).map((c) => ({ id: c.id, name: categoryName(c, locale), group: c.group }));
  return (
    <div>
      <h1 className="font-display text-2xl font-semibold">{t.common.edit}</h1>
      <p className="text-sm text-ink-mute mb-5">{t.dashboard.form.seller}: {product.seller?.storeName ?? "Netrixo"}</p>
      <ProductForm values={toFormValues(product)} categories={categories} action={saveAdminProduct} admin backHref="/admin/products" />
    </div>
  );
}
