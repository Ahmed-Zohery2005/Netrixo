"use client";

import { useActionState, useEffect, useRef } from "react";
import toast from "react-hot-toast";
import { saveCategory, type CategoryState } from "@/app/actions/admin";
import { useI18n } from "@/components/providers/I18nProvider";

type Values = { id?: string; name: string; nameEn: string; slug: string; group: string; icon: string; sortOrder: number };

export default function CategoryForm({ values, compact = false }: { values?: Values; compact?: boolean }) {
  const { t } = useI18n();
  const ref = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<CategoryState, FormData>(saveCategory, {});
  useEffect(() => {
    if (state.ok) {
      toast.success(t.dashboard.categorySaved);
      if (!values?.id) ref.current?.reset();
    } else if (state.error) toast.error(state.error);
  }, [state, t, values?.id]);
  const v = values ?? { name: "", nameEn: "", slug: "", group: "HARDWARE", icon: "", sortOrder: 0 };

  return (
    <form ref={ref} action={action} className={compact ? "grid grid-cols-2 md:grid-cols-[1fr_1fr_1fr_140px_90px_auto] gap-2 items-end" : "grid sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_160px_100px_auto] gap-3 items-end"}>
      {v.id && <input type="hidden" name="id" value={v.id} />}
      <input type="hidden" name="icon" value={v.icon} />
      <div>
        {!compact && <label className="label">{t.dashboard.categoryName}</label>}
        <input name="name" defaultValue={v.name} required className="field h-10 text-sm" dir="rtl" aria-label={t.dashboard.categoryName} />
      </div>
      <div>
        {!compact && <label className="label">{t.dashboard.categoryNameEn}</label>}
        <input name="nameEn" defaultValue={v.nameEn} required className="field h-10 text-sm" dir="ltr" aria-label={t.dashboard.categoryNameEn} />
      </div>
      <div>
        {!compact && <label className="label">{t.dashboard.slug}</label>}
        <input name="slug" defaultValue={v.slug} className="field h-10 text-sm" dir="ltr" aria-label={t.dashboard.slug} />
      </div>
      <div>
        {!compact && <label className="label">{t.dashboard.group}</label>}
        <select name="group" defaultValue={v.group} className="field h-10 text-sm" aria-label={t.dashboard.group}>
          {(["HARDWARE", "STUDY", "STYLE"] as const).map((g) => <option key={g} value={g}>{t.groups[g]}</option>)}
        </select>
      </div>
      <div>
        {!compact && <label className="label">{t.dashboard.sortOrder}</label>}
        <input name="sortOrder" type="number" min={0} defaultValue={v.sortOrder} className="field h-10 text-sm" aria-label={t.dashboard.sortOrder} />
      </div>
      <button className="btn-dark btn-sm h-10" disabled={pending}>{t.common.save}</button>
    </form>
  );
}
