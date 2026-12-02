"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { LuImagePlus, LuPlus, LuTrash2, LuX } from "react-icons/lu";
import { useI18n } from "@/components/providers/I18nProvider";
import { cn } from "@/lib/utils";

export type ProductFormValues = {
  id?: string;
  title: string;
  titleEn: string;
  description: string;
  descriptionEn: string;
  price: number | "";
  compareAtPrice: number | "";
  stock: number | "";
  categoryId: string;
  brand: string;
  sku: string;
  tags: string;
  images: string[];
  specs: { key: string; keyEn?: string; value: string }[];
  featured?: boolean;
  status?: "DRAFT" | "PENDING" | "APPROVED" | "REJECTED";
  condition: "NEW" | "USED";
  conditionNote: string;
};

export type ProductActionState = { ok?: boolean; error?: string; id?: string; message?: string };

export default function ProductForm({
  values,
  categories,
  action,
  admin = false,
  backHref,
}: {
  values: ProductFormValues;
  categories: { id: string; name: string; group: string }[];
  action: (state: ProductActionState, formData: FormData) => Promise<ProductActionState>;
  admin?: boolean;
  backHref: string;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const f = t.dashboard.form;
  const cx = t.x.condition;
  const [condition, setCondition] = useState<"NEW" | "USED">(values.condition);
  const [images, setImages] = useState<string[]>(values.images);
  const [specs, setSpecs] = useState(values.specs.length ? values.specs : [{ key: "", value: "" }]);
  const [url, setUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [state, formAction, pending] = useActionState<ProductActionState, FormData>(action, {});

  useEffect(() => {
    if (state.ok) {
      toast.success(state.message || f.saved);
      router.push(backHref);
      router.refresh();
    } else if (state.error) {
      toast.error(state.error);
    }
  }, [state, router, backHref, f.saved]);

  const upload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const fd = new FormData();
    Array.from(files).slice(0, 6 - images.length).forEach((file) => fd.append("files", file));
    setUploading(true);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "upload failed");
      setImages((prev) => [...prev, ...data.urls].slice(0, 6));
    } catch {
      toast.error(t.common.somethingWrong);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const groups = ["HARDWARE", "STUDY", "STYLE"] as const;

  return (
    <form action={formAction} className="grid xl:grid-cols-[1fr_340px] gap-5 items-start">
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <input type="hidden" name="images" value={JSON.stringify(images)} />
      <input type="hidden" name="specs" value={JSON.stringify(specs)} />

      <div className="space-y-5">
        <section className="panel p-5 grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label" htmlFor="title">{f.title}</label>
            <input id="title" name="title" defaultValue={values.title} required minLength={3} maxLength={180} className="field h-11" dir="rtl" />
          </div>
          <div>
            <label className="label" htmlFor="titleEn">{f.titleEn} <span className="text-ink-mute">({t.common.optional})</span></label>
            <input id="titleEn" name="titleEn" defaultValue={values.titleEn} maxLength={180} className="field h-11" dir="ltr" />
          </div>
          <div>
            <label className="label" htmlFor="description">{f.description}</label>
            <textarea id="description" name="description" defaultValue={values.description} required minLength={10} rows={6} className="field" dir="rtl" />
          </div>
          <div>
            <label className="label" htmlFor="descriptionEn">{f.descriptionEn} <span className="text-ink-mute">({t.common.optional})</span></label>
            <textarea id="descriptionEn" name="descriptionEn" defaultValue={values.descriptionEn} rows={6} className="field" dir="ltr" />
          </div>
        </section>

        <section className="panel p-5">
          <h2 className="font-display font-medium">{f.images}</h2>
          <p className="text-sm text-ink-mute mt-1">{f.imagesHint}</p>
          <div className="mt-4 grid grid-cols-3 sm:grid-cols-6 gap-3">
            {images.map((src, i) => (
              <div key={src + i} className={cn("relative aspect-square rounded-[10px] overflow-hidden border", i === 0 ? "border-brand border-2" : "border-line")}>
                <img src={src} alt="" className="h-full w-full object-cover" />
                <button type="button" onClick={() => setImages(images.filter((_, j) => j !== i))} className="absolute top-1 end-1 h-6 w-6 rounded-full bg-ink/80 text-white grid place-items-center" aria-label={t.common.delete}>
                  <LuX className="h-3.5 w-3.5" />
                </button>
                {i > 0 && (
                  <button type="button" onClick={() => setImages([src, ...images.filter((_, j) => j !== i)])} className="absolute bottom-1 start-1 text-[10px] rounded bg-white/90 px-1.5 py-0.5">
                    1
                  </button>
                )}
              </div>
            ))}
            {images.length < 6 && (
              <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="aspect-square rounded-[10px] border-2 border-dashed border-line grid place-items-center text-ink-mute hover:border-brand hover:text-brand">
                <span className="flex flex-col items-center gap-1 text-xs">
                  <LuImagePlus className="h-6 w-6" />
                  {uploading ? t.common.loading : f.upload}
                </span>
              </button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => upload(e.target.files)} />
          <div className="mt-4 flex gap-2">
            <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder={f.imageUrl} aria-label={f.imageUrl} dir="ltr" className="field h-10 text-sm flex-1" />
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => {
                const v = url.trim();
                if (/^https:\/\/\S+$/.test(v) && images.length < 6) {
                  setImages([...images, v]);
                  setUrl("");
                }
              }}
            >
              {f.addUrl}
            </button>
          </div>
        </section>

        <section className="panel p-5">
          <h2 className="font-display font-medium mb-3">{f.specs}</h2>
          <div className="space-y-2">
            {specs.map((s, i) => (
              <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                <input value={s.key} onChange={(e) => setSpecs(specs.map((x, j) => (j === i ? { ...x, key: e.target.value } : x)))} placeholder={f.specKey} aria-label={f.specKey} className="field h-10 text-sm" />
                <input value={s.value} onChange={(e) => setSpecs(specs.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} placeholder={f.specValue} aria-label={f.specValue} className="field h-10 text-sm" />
                <button type="button" onClick={() => setSpecs(specs.filter((_, j) => j !== i))} className="h-10 w-10 grid place-items-center rounded-[10px] border border-line text-ink-mute hover:text-sale" aria-label={t.common.delete}>
                  <LuTrash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => setSpecs([...specs, { key: "", value: "" }])} className="btn-ghost btn-sm mt-3">
            <LuPlus className="h-4 w-4" /> {f.addSpec}
          </button>
        </section>
      </div>

      <aside className="space-y-5 xl:sticky xl:top-6">
        <section className="panel p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="price">{f.price}</label>
              <input id="price" name="price" type="number" min={1} defaultValue={values.price} required className="field h-11" dir="ltr" />
            </div>
            <div>
              <label className="label" htmlFor="compareAtPrice">{f.compareAtPrice}</label>
              <input id="compareAtPrice" name="compareAtPrice" type="number" min={0} defaultValue={values.compareAtPrice} className="field h-11" dir="ltr" />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="condition">{cx.label}</label>
            <select id="condition" name="condition" value={condition} onChange={(e) => setCondition(e.target.value as "NEW" | "USED")} className="field h-11">
              <option value="NEW">{cx.NEW}</option>
              <option value="USED">{cx.USED}</option>
            </select>
            {condition === "USED" && (
              <div className="mt-3">
                <label className="label" htmlFor="conditionNote">{cx.note}</label>
                <textarea id="conditionNote" name="conditionNote" rows={3} defaultValue={values.conditionNote} required minLength={10} maxLength={500} placeholder={cx.notePlaceholder} className="field" />
                <p className="mt-1 text-xs text-ink-mute">{cx.noteHint}</p>
              </div>
            )}
          </div>
          <div>
            <label className="label" htmlFor="stock">{f.stock}</label>
            <input id="stock" name="stock" type="number" min={0} defaultValue={values.stock} required className="field h-11" dir="ltr" />
          </div>
          <div>
            <label className="label" htmlFor="categoryId">{f.category}</label>
            <select id="categoryId" name="categoryId" defaultValue={values.categoryId} required className="field h-11">
              <option value="" disabled>—</option>
              {groups.map((g) => (
                <optgroup key={g} label={t.groups[g]}>
                  {categories.filter((c) => c.group === g).map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="brand">{f.brand}</label>
              <input id="brand" name="brand" defaultValue={values.brand} className="field h-11" />
            </div>
            <div>
              <label className="label" htmlFor="sku">{f.sku}</label>
              <input id="sku" name="sku" defaultValue={values.sku} className="field h-11" dir="ltr" />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="tags">{f.tags}</label>
            <input id="tags" name="tags" defaultValue={values.tags} className="field h-11" />
            <p className="mt-1 text-xs text-ink-mute">{f.tagsHint}</p>
          </div>
          {admin && (
            <>
              <div>
                <label className="label" htmlFor="status">{f.status}</label>
                <select id="status" name="status" defaultValue={values.status ?? "APPROVED"} className="field h-11">
                  {(["APPROVED", "PENDING", "REJECTED", "DRAFT"] as const).map((s) => (
                    <option key={s} value={s}>{t.dashboard.productStatus[s]}</option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 text-[15px]">
                <input type="checkbox" name="featured" defaultChecked={values.featured} className="rounded border-line text-brand focus:ring-brand" />
                {t.dashboard.feature}
              </label>
            </>
          )}
        </section>
        {!admin && <p className="text-sm text-ink-soft panel p-4 bg-copper-tint border-copper/20">{f.reviewNote}</p>}
        <div className="flex gap-2">
          <button className="btn-primary flex-1 h-12" disabled={pending || uploading || images.length === 0}>
            {pending ? t.common.saving : t.common.save}
          </button>
          <button type="button" onClick={() => router.push(backHref)} className="btn-ghost h-12">{t.common.cancel}</button>
        </div>
      </aside>
    </form>
  );
}
