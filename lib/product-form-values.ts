import type { ProductFormValues } from "@/components/dashboard/ProductForm";

type Row = {
  id: string; title: string; description: string; translations: unknown; price: number; compareAtPrice: number | null;
  stock: number; categoryId: string; brand: string | null; sku: string | null; tags: string | null; mainImage: string;
  images: unknown; specs: unknown; featured: boolean; status: "DRAFT" | "PENDING" | "APPROVED" | "REJECTED";
  condition: "NEW" | "USED"; conditionNote: string | null;
};

export const emptyProduct: ProductFormValues = {
  title: "", titleEn: "", description: "", descriptionEn: "", price: "", compareAtPrice: "", stock: "", categoryId: "",
  brand: "", sku: "", tags: "", images: [], specs: [], featured: false, status: "APPROVED", condition: "NEW", conditionNote: "",
};

export function toFormValues(p: Row): ProductFormValues {
  const tr = (p.translations as { en?: { title?: string; description?: string } } | null) ?? {};
  const images = Array.isArray(p.images) ? (p.images as string[]) : [];
  const specs = Array.isArray(p.specs) ? (p.specs as { key: string; keyEn?: string; value: string }[]) : [];
  return {
    id: p.id, title: p.title, titleEn: tr.en?.title ?? "", description: p.description, descriptionEn: tr.en?.description ?? "",
    price: p.price, compareAtPrice: p.compareAtPrice ?? "", stock: p.stock, categoryId: p.categoryId, brand: p.brand ?? "",
    sku: p.sku ?? "", tags: p.tags ?? "", images: [p.mainImage, ...images.filter((i) => i !== p.mainImage)], specs,
    featured: p.featured, status: p.status, condition: p.condition, conditionNote: p.conditionNote ?? "",
  };
}
