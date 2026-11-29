"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import toast from "react-hot-toast";
import { setOrderStatus } from "@/app/actions/admin";
import { useI18n } from "@/components/providers/I18nProvider";

const STATUSES = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"] as const;

export default function OrderStatusControl({ id, status }: { id: string; status: (typeof STATUSES)[number] }) {
  const { t } = useI18n();
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [pending, start] = useTransition();
  return (
    <div className="flex gap-2">
      <select value={value} onChange={(e) => setValue(e.target.value as typeof value)} className="field h-10 text-sm">
        {STATUSES.map((s) => <option key={s} value={s}>{t.order.statuses[s]}</option>)}
      </select>
      <button
        type="button"
        className="btn-dark btn-sm h-10"
        disabled={pending || value === status}
        onClick={() =>
          start(async () => {
            const res = await setOrderStatus(id, value);
            if (res.ok) {
              toast.success(t.dashboard.statusUpdated);
              router.refresh();
            } else toast.error(t.common.somethingWrong);
          })
        }
      >
        {t.dashboard.updateStatus}
      </button>
    </div>
  );
}
