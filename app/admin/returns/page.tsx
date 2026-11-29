import Link from "next/link";
import { reviewReturnForm } from "@/app/actions/returns";
import ActionForm from "@/components/dashboard/ActionForm";
import { requireTeam } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";
import { formatDate, formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";

const NEXT: Record<string, ("APPROVED" | "REJECTED" | "RECEIVED" | "REFUNDED")[]> = {
  REQUESTED: ["APPROVED", "REJECTED"],
  APPROVED: ["RECEIVED", "REJECTED"],
  RECEIVED: ["REFUNDED"],
};

/** The line's share of the order after its discount code, so a refund never exceeds what was actually paid for it. */
function suggestedRefund(line: number, subtotal: number, discount: number) {
  if (subtotal <= 0 || discount <= 0) return line;
  return Math.round(line * (1 - discount / subtotal));
}

export default async function AdminReturns({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireTeam("RETURNS");
  const { t, locale } = await getDictionary();
  const r = t.x.returns;
  const sp = await searchParams;
  const open = sp.status !== "closed";
  const list = await prisma.returnRequest.findMany({
    where: open ? { status: { in: ["REQUESTED", "APPROVED", "RECEIVED"] } } : { status: { in: ["REJECTED", "REFUNDED"] } },
    orderBy: { createdAt: open ? "asc" : "desc" },
    take: 100,
    include: {
      order: { select: { id: true, number: true, fullName: true, phone: true, paymentMethod: true, subtotal: true, discount: true } },
      orderItem: { select: { title: true, image: true, price: true, seller: { select: { storeName: true } } } },
    },
  });
  const label = { APPROVED: r.approve, REJECTED: r.reject, RECEIVED: r.receive, REFUNDED: r.refund };
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold">{r.title}</h1>
        <div className="flex gap-1 rounded-[10px] bg-paper p-1 text-sm">
          <Link href="/admin/returns" className={cn("px-3 py-1.5 rounded-md", open && "bg-white shadow-sm font-medium")}>{r.statuses.REQUESTED}</Link>
          <Link href="/admin/returns?status=closed" className={cn("px-3 py-1.5 rounded-md", !open && "bg-white shadow-sm font-medium")}>{r.statuses.REFUNDED} / {r.statuses.REJECTED}</Link>
        </div>
      </div>
      {list.length === 0 && <p className="panel p-6 text-ink-soft">{r.empty}</p>}
      {list.map((x) => (
        <article key={x.id} className="panel p-5">
          <div className="flex flex-wrap gap-4">
            <img src={x.orderItem.image} alt="" className="h-16 w-16 rounded-lg object-cover border border-line" />
            <div className="flex-1 min-w-[220px]">
              <p className="font-medium">{x.orderItem.title}</p>
              <p className="text-sm text-ink-soft mt-0.5">
                {r.quantity}: {x.quantity} · {formatPrice(x.orderItem.price * x.quantity, locale)} · {x.orderItem.seller?.storeName ?? "Netrixo"}
              </p>
              <p className="text-sm mt-1">
                <Link href={`/admin/orders/${x.order.id}`} className="link mono" dir="ltr">{x.order.number}</Link>
                <span className="text-ink-mute"> · {x.order.fullName} · <span dir="ltr">{x.order.phone}</span> · {formatDate(x.createdAt, locale, true)}</span>
              </p>
              <p className="mt-2 text-[15px]"><span className="font-medium">{r.reasons[x.reason as keyof typeof r.reasons] ?? x.reason}</span>{x.details && <span className="text-ink-soft">: {x.details}</span>}</p>
              {x.staffNote && <p className="mt-1 text-sm text-ink-mute">{r.note}: {x.staffNote}</p>}
            </div>
            <span className="badge h-fit bg-copper-tint text-copper-dark">{r.statuses[x.status]}{x.refundAmount != null && ` · ${formatPrice(x.refundAmount, locale)}`}</span>
          </div>
          {NEXT[x.status] && (
            <div className="mt-4 pt-4 border-t border-line flex flex-wrap gap-3">
              {NEXT[x.status].map((n) => (
                <ActionForm key={n} action={reviewReturnForm} success={r.statuses[n]} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="id" value={x.id} />
                  <input type="hidden" name="next" value={n} />
                  {n === "REFUNDED" && (
                    <div>
                      <label className="label text-xs" htmlFor={`amt-${x.id}`}>{r.refundAmount}</label>
                      <input id={`amt-${x.id}`} name="amount" type="number" min={0} max={x.orderItem.price * x.quantity} defaultValue={suggestedRefund(x.orderItem.price * x.quantity, x.order.subtotal, x.order.discount)} className="field h-9 w-32" />
                    </div>
                  )}
                  {(n === "REJECTED" || n === "APPROVED") && <input name="note" placeholder={r.note} maxLength={500} className="field h-9 w-56" />}
                  <button className={cn("btn-sm", n === "REJECTED" ? "btn-ghost text-sale" : "btn-primary")}>{label[n]}</button>
                </ActionForm>
              ))}
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
