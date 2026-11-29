import { requireTeam } from "@/lib/auth";
import { LuTrash2 } from "react-icons/lu";
import { deleteCategory } from "@/app/actions/admin";
import CategoryForm from "@/components/admin/CategoryForm";
import CategoryIcon from "@/components/CategoryIcon";
import ActionButton from "@/components/dashboard/ActionButton";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";

export default async function AdminCategories() {
  await requireTeam("PRODUCTS");
  const { t } = await getDictionary();
  const categories = await prisma.category.findMany({
    orderBy: [{ group: "asc" }, { sortOrder: "asc" }],
    include: { _count: { select: { products: true } } },
  });
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold">{t.dashboard.categories}</h1>
      <section className="panel p-5">
        <h2 className="font-display font-medium mb-3">{t.dashboard.newCategory}</h2>
        <CategoryForm />
      </section>
      {(["HARDWARE", "STUDY", "STYLE"] as const).map((g) => (
        <section key={g} className="panel">
          <h2 className="font-display font-medium p-4 border-b border-line">{t.groups[g]}</h2>
          <ul className="divide-y divide-line">
            {categories.filter((c) => c.group === g).map((c) => {
              const names = (c.names as Record<string, string>) ?? {};
              return (
                <li key={c.id} className="p-3 flex items-center gap-3">
                  <CategoryIcon name={c.icon} className="h-5 w-5 text-solder shrink-0" />
                  <div className="flex-1">
                    <CategoryForm compact values={{ id: c.id, name: c.name, nameEn: names.en ?? "", slug: c.slug, group: c.group, icon: c.icon ?? "", sortOrder: c.sortOrder }} />
                  </div>
                  <span className="text-sm text-ink-mute w-12 text-center" title={t.dashboard.productsCount}>{c._count.products}</span>
                  <ActionButton action={deleteCategory.bind(null, c.id)} confirm={t.dashboard.confirmDelete} className="text-sale">
                    <LuTrash2 className="h-4 w-4" />
                  </ActionButton>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
