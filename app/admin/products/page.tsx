import { requireTeam } from "@/lib/auth";
import Link from "next/link";
import { LuCheck, LuPencil, LuPlus, LuStar, LuTrash2, LuX } from "react-icons/lu";
import { deleteProductAdmin, reviewProduct, toggleFeatured } from "@/app/actions/products";
import ActionButton from "@/components/dashboard/ActionButton";
import { ProductStatusBadge } from "@/components/dashboard/ProductStatusBadge";
import Pagination from "@/components/Pagination";
import { categoryName } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import type { Prisma } from "@/lib/generated/prisma/client";
import { getDictionary } from "@/lib/i18n/server";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";

const STATUSES = ["PENDING", "APPROVED", "REJECTED", "DRAFT"] as const;

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string; stock?: string }> }) {
  await requireTeam("PRODUCTS");
  const sp = await searchParams;
  const { t, locale } = await getDictionary();
  const status = STATUSES.find((s) => s === sp.status);
  const q = (sp.q ?? "").trim();
  const page = Math.max(1, Number(sp.page) || 1);
  const { lowStockThreshold } = await getSettings();
  const where: Prisma.ProductWhereInput = {
    ...(status ? { status } : {}),
    ...(sp.stock === "low" ? { stock: { lte: lowStockThreshold } } : {}),
    ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" as const } }, { slug: { contains: q, mode: "insensitive" as const } }, { sku: { contains: q, mode: "insensitive" as const } }, { brand: { contains: q, mode: "insensitive" as const } }] } : {}),
  };
  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy: status === "PENDING" ? { updatedAt: "asc" } : { updatedAt: "desc" },
      take: 30,
      skip: (page - 1) * 30,
      include: { category: true, seller: { select: { storeName: true } } },
    }),
  ]);
  const href = (p: number) => `/admin/products?${new URLSearchParams({ ...(status ? { status } : {}), ...(q ? { q } : {}), page: String(p) })}`;

  return (
    <div>
      <div className="flex items-center justify-between gap-4 mb-4">
        <h1 className="font-display text-2xl font-semibold">{t.dashboard.products}</h1>
        <Link href="/admin/products/new" className="btn-primary btn-sm"><LuPlus className="h-4 w-4" /> {t.dashboard.addProduct}</Link>
      </div>
      <div className="flex flex-wrap gap-2 mb-4">
        <Link href="/admin/products" className={cn("chip", !status ? "bg-ink text-white border-ink" : "border-line bg-white")}>{t.dashboard.filterAll}</Link>
        {STATUSES.map((s) => (
          <Link key={s} href={`/admin/products?status=${s}`} className={cn("chip", status === s ? "bg-ink text-white border-ink" : "border-line bg-white")}>
            {t.dashboard.productStatus[s]}
          </Link>
        ))}
        <form className="ms-auto" action="/admin/products">
          {status && <input type="hidden" name="status" value={status} />}
          <input name="q" type="search" aria-label={t.common.search} defaultValue={q} placeholder={t.common.search} className="field h-9 text-sm w-56" />
        </form>
      </div>
      <div className="panel overflow-x-auto">
        <table className="w-full text-[15px]">
          <thead className="text-sm text-ink-mute">
            <tr className="border-b border-line">
              <th className="p-3 text-start font-medium">{t.dashboard.products}</th>
              <th className="p-3 text-start font-medium">{t.dashboard.form.seller}</th>
              <th className="p-3 text-start font-medium">{t.dashboard.form.price}</th>
              <th className="p-3 text-start font-medium">{t.dashboard.form.stock}</th>
              <th className="p-3 text-start font-medium">{t.common.status}</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="p-3">
                  <div className="flex items-center gap-3 min-w-[260px]">
                    <img src={p.mainImage} alt="" className="h-12 w-12 rounded-lg object-cover border border-line" />
                    <div className="min-w-0">
                      <Link href={`/product/${p.slug}`} className="font-medium truncate block max-w-[300px] hover:text-brand">{p.title}</Link>
                      <p className="text-xs text-ink-mute">{categoryName(p.category, locale)}{p.featured ? ` · ${t.dashboard.featured}` : ""}{p.condition === "USED" ? ` · ${t.x.condition.usedBadge}` : ""}</p>
                    </div>
                  </div>
                </td>
                <td className="p-3 text-sm">{p.seller?.storeName ?? "Netrixo"}</td>
                <td className="p-3 whitespace-nowrap">{formatPrice(p.price, locale)}</td>
                <td className={cn("p-3", p.stock <= lowStockThreshold && "text-sale font-medium")}>{p.stock}</td>
                <td className="p-3"><ProductStatusBadge status={p.status} t={t} /></td>
                <td className="p-3">
                  <div className="flex gap-1.5 justify-end">
                    {p.status !== "APPROVED" && (
                      <ActionButton action={reviewProduct.bind(null, p.id, "APPROVED")} success={t.dashboard.approved} className="text-ok" >
                        <LuCheck className="h-4 w-4" /> {t.dashboard.approve}
                      </ActionButton>
                    )}
                    {p.status === "PENDING" && (
                      <ActionButton action={async (reason) => { "use server"; return reviewProduct(p.id, "REJECTED", reason); }} prompt={t.dashboard.rejectReason} success={t.dashboard.rejected} className="text-sale">
                        <LuX className="h-4 w-4" /> {t.dashboard.reject}
                      </ActionButton>
                    )}
                    <ActionButton action={toggleFeatured.bind(null, p.id)} className={p.featured ? "text-copper" : ""}>
                      <LuStar className={cn("h-4 w-4", p.featured && "fill-copper")} />
                    </ActionButton>
                    <Link href={`/admin/products/${p.id}`} className="btn-ghost btn-sm" aria-label={t.common.edit}><LuPencil className="h-4 w-4" /></Link>
                    <ActionButton action={deleteProductAdmin.bind(null, p.id)} confirm={t.dashboard.confirmDelete} className="text-sale">
                      <LuTrash2 className="h-4 w-4" />
                    </ActionButton>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {products.length === 0 && <p className="p-8 text-center text-ink-soft">{t.dashboard.noData}</p>}
      </div>
      <Pagination page={page} pages={Math.max(1, Math.ceil(total / 30))} hrefFor={href} t={t} />
    </div>
  );
}
