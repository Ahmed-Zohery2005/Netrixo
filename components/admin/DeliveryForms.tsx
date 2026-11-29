"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import toast from "react-hot-toast";
import { approveOffer, assignCourier } from "@/app/actions/delivery";
import { useI18n } from "@/components/providers/I18nProvider";

export function ApproveOfferForm({ offerId, defaultFee }: { offerId: string; defaultFee: number }) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <form
      className="flex items-end gap-2"
      action={(fd) =>
        start(async () => {
          const res = await approveOffer(offerId, fd);
          if (res.ok) toast.success(t.delivery.stageUpdated);
          else toast.error(t.common.somethingWrong);
          router.refresh();
        })
      }
    >
      <label className="text-xs text-ink-mute">
        {t.delivery.customerFee}
        <input name="customerFee" type="number" min={0} defaultValue={defaultFee} className="field h-9 text-sm w-28 mt-1" dir="ltr" />
      </label>
      <button className="btn-primary btn-sm h-9" disabled={pending}>{t.delivery.approveOffer}</button>
    </form>
  );
}

export function AssignCourierForm({
  orderId,
  couriers,
  defaultCustomerFee,
}: {
  orderId: string;
  couriers: { userId: string; name: string; inHouse: boolean; covers: boolean }[];
  defaultCustomerFee: number;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  if (couriers.length === 0) return <p className="text-sm text-ink-mute">{t.dashboard.noData}</p>;
  return (
    <form
      className="grid sm:grid-cols-[1fr_130px_150px_auto] gap-2 items-end"
      action={(fd) =>
        start(async () => {
          const res = await assignCourier(orderId, fd);
          if (res.ok) toast.success(t.delivery.stageUpdated);
          else toast.error(t.common.somethingWrong);
          router.refresh();
        })
      }
    >
      <label className="text-xs text-ink-mute">
        {t.delivery.chooseCourier}
        <select name="courierId" required className="field h-10 text-sm mt-1">
          {couriers.map((c) => (
            <option key={c.userId} value={c.userId}>
              {c.name}{c.inHouse ? ` · ${t.delivery.inHouse}` : ""}{c.covers ? "" : " ⚠"}
            </option>
          ))}
        </select>
      </label>
      <label className="text-xs text-ink-mute">
        {t.delivery.courierFee}
        <input name="courierFee" type="number" min={0} required className="field h-10 text-sm mt-1" dir="ltr" />
      </label>
      <label className="text-xs text-ink-mute">
        {t.delivery.customerFee}
        <input name="customerFee" type="number" min={0} required defaultValue={defaultCustomerFee} className="field h-10 text-sm mt-1" dir="ltr" />
      </label>
      <button className="btn-dark btn-sm h-10" disabled={pending}>{t.delivery.assign}</button>
    </form>
  );
}
