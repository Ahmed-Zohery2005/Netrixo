import { notFound } from "next/navigation";
import { saveSellerProduct } from "@/app/actions/products";
import ProductForm from "@/components/dashboard/ProductForm";
import { ProductStatusBadge } from "@/components/dashboard/ProductStatusBadge";
import { requireApprovedSeller } from "@/lib/auth";
import { categoryName } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { toFormValues } from "@/lib/product-form-values";
import { getCategories } from "@/lib/queries";

export default async function EditSellerProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { seller } = await requireApprovedSeller();
  const { t, locale } = await getDictionary();
  const product = await prisma.product.findFirst({ where: { id, sellerId: seller.id } });
  if (!product) notFound();
  const categories = (await getCategories()).map((c) => ({ id: c.id, name: categoryName(c, locale), group: c.group }));
  return (
    <div>
      <div className="flex items-center gap-3 mb-5">
        <h1 className="font-display text-2xl font-semibold">{t.common.edit}</h1>
        <ProductStatusBadge status={product.status} t={t} />
      </div>
      {product.status === "REJECTED" && product.rejectionReason && (
        <p className="panel p-4 mb-5 text-sm bg-sale/5 border-sale/20 text-sale">{t.dashboard.rejectReason}: {product.rejectionReason}</p>
      )}
      <ProductForm values={toFormValues(product)} categories={categories} action={saveSellerProduct} backHref="/seller/products" />
    </div>
  );
}
