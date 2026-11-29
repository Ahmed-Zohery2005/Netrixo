import { setItemStatus } from "@/app/actions/fulfil";
import ActionButton from "@/components/dashboard/ActionButton";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";

/** Prepare / ready / can't-supply buttons for one order line (seller's own lines or the team). */
export default function ItemFulfilControls({ id, status, orderStatus, t }: { id: string; status: string; orderStatus: string; t: Dictionary }) {
  if (!["PENDING", "CONFIRMED"].includes(orderStatus) || status === "CANCELLED") return null;
  const f = t.x.fulfil;
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {status === "PENDING" && <ActionButton action={setItemStatus.bind(null, id, "PREPARING")}>{f.prepare}</ActionButton>}
      {(status === "PENDING" || status === "PREPARING") && (
        <ActionButton action={setItemStatus.bind(null, id, "READY")} className="btn-primary btn-sm" success={t.x.orderx.itemStatuses.READY}>{f.ready}</ActionButton>
      )}
      {status === "READY" && <ActionButton action={setItemStatus.bind(null, id, "PREPARING")}>{t.x.orderx.itemStatuses.PREPARING}</ActionButton>}
      {status !== "READY" && (
        <ActionButton action={setItemStatus.bind(null, id, "CANCELLED")} prompt={f.cancelReason} className="text-sale">{f.cancelItem}</ActionButton>
      )}
    </div>
  );
}
