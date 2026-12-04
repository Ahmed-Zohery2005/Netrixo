"use client";

import { useI18n } from "@/components/providers/I18nProvider";
import { GOVERNORATES, isServed } from "@/lib/governorates";

/** Governorate <option>s: the served ones first, the rest grouped and labelled as "message us first". */
export default function GovernorateOptions() {
  const { t } = useI18n();
  const name = (g: string) => t.governorates[(GOVERNORATES as readonly string[]).indexOf(g)] ?? g;
  return (
    <>
      {GOVERNORATES.filter(isServed).map((g) => <option key={g} value={g}>{name(g)}</option>)}
      <optgroup label={t.x.orderx.otherGovGroup}>
        {GOVERNORATES.filter((g) => !isServed(g)).map((g) => <option key={g} value={g}>{name(g)}</option>)}
      </optgroup>
    </>
  );
}
