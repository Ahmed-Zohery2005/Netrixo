import { LuMessageCircle } from "react-icons/lu";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { fmt } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/config";
import { formatDate, formatPrice } from "@/lib/money";
import { waLink, type OrderMessageKind } from "@/lib/whatsapp";

type Order = {
  number: string;
  fullName: string;
  phone: string;
  total: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  paymentDueAt: Date | null;
  cancelReason: string | null;
  deliveryStage: string;
};

/** Only the messages that make sense for where this order actually is. */
function kindsFor(order: Order): OrderMessageKind[] {
  if (order.status === "CANCELLED") return ["cancelled"];
  const list: OrderMessageKind[] = [];
  if (order.paymentMethod !== "COD" && order.paymentStatus === "UNPAID") list.push("payment");
  if (order.status === "DELIVERED") return ["delivered"];
  // The courier could not hand it over: ask when to come back, nothing else fits.
  if (order.deliveryStage === "FAILED") return ["missed"];
  list.push("confirmed", "preparing", "onTheWay");
  return list;
}

export default function WhatsappActions({
  order, t, locale, base, payTarget,
}: {
  order: Order;
  t: Dictionary;
  locale: Locale;
  base: string;
  payTarget: string;
}) {
  const w = t.x.whatsapp;
  const vars = {
    name: order.fullName.split(" ")[0],
    number: order.number,
    total: formatPrice(order.total, locale),
    link: `${base}/order/${order.number}`,
    reason: order.cancelReason ?? "",
    target: payTarget,
    due: order.paymentDueAt ? formatDate(order.paymentDueAt, locale) : "",
  };

  return (
    <section className="panel p-4">
      <h2 className="font-display font-medium text-lg">{w.title}</h2>
      <p className="text-xs text-ink-mute mt-1 mb-3">{w.hint}</p>
      <div className="flex flex-wrap gap-2">
        {kindsFor(order).map((kind) => (
          <a
            key={kind}
            href={waLink(order.phone, fmt(w.templates[kind], vars))}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ghost btn-sm gap-1.5"
          >
            <LuMessageCircle className="h-4 w-4 text-ok" />
            {w.kinds[kind]}
          </a>
        ))}
      </div>
    </section>
  );
}
