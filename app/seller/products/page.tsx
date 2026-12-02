import Link from "next/link";
import { LuPencil, LuPlus, LuTrash2 } from "react-icons/lu";
import { deleteSellerProduct } from "@/app/actions/products";
import ActionButton from "@/components/dashboard/ActionButton";
import { ProductStatusBadge } from "@/components/dashboard/ProductStatusBadge";
import { requireApprovedSeller } from "@/lib/auth";
import { categoryName } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { formatPrice } from "@/lib/money";

export default async function SellerProducts() {
  const { seller } = await requireApprovedSeller();
  const { t, locale } = await getDictionary();
  const products = await prisma.product.findMany({
    where: { sellerId: seller.id },
    orderBy: { updatedAt: "desc" },
    include: { category: true },
  });

  return (
    <div>
      <div className="flex items-center justify-between gap-4 mb-5">
        <h1 className="font-display text-2xl font-semibold">{t.dashboard.products}</h1>
        <Link href="/seller/products/new" className="btn-primary btn-sm"><LuPlus className="h-4 w-4" /> {t.dashboard.addProduct}</Link>
      </div>
      {products.length === 0 ? (
        <div className="panel p-10 text-center">
          <p className="text-ink-soft">{t.dashboard.noData}</p>
          <Link href="/seller/products/new" className="btn-primary mt-4">{t.dashboard.addProduct}</Link>
        </div>
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full text-[15px]">
            <thead className="text-sm text-ink-mute text-start">
              <tr className="border-b border-line">
                <th className="p-3 text-start font-medium">{t.dashboard.products}</th>
                <th className="p-3 text-start font-medium">{t.dashboard.form.price}</th>
                <th className="p-3 text-start font-medium">{t.dashboard.form.stock}</th>
                <th className="p-3 text-start font-medium">{t.common.status}</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {products.map((p) => (
                <tr key={p.id} className="align-middle">
                  <td className="p-3">
                    <div className="flex items-center gap-3 min-w-[240px]">
                      <img src={p.mainImage} alt="" className="h-12 w-12 rounded-lg object-cover border border-line" />
                      <div className="min-w-0">
                        <p className="font-medium truncate max-w-[320px]">{p.title}</p>
                        <p className="text-xs text-ink-mute">{categoryName(p.category, locale)}{p.condition === "USED" ? ` · ${t.x.condition.usedBadge}` : ""}</p>
                        {p.status === "REJECTED" && p.rejectionReason && <p className="text-xs text-sale mt-0.5">{p.rejectionReason}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="p-3 whitespace-nowrap">{formatPrice(p.price, locale)}</td>
                  <td className={`p-3 ${p.stock <= 5 ? "text-sale font-medium" : ""}`}>{p.stock}</td>
                  <td className="p-3"><ProductStatusBadge status={p.status} t={t} /></td>
                  <td className="p-3">
                    <div className="flex gap-2 justify-end">
                      <Link href={`/seller/products/${p.id}`} className="btn-ghost btn-sm" aria-label={t.common.edit}><LuPencil className="h-4 w-4" /></Link>
                      <ActionButton action={deleteSellerProduct.bind(null, p.id)} confirm={t.dashboard.confirmDelete} success={t.dashboard.form.deleted} className="text-sale">
                        <LuTrash2 className="h-4 w-4" />
                      </ActionButton>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
