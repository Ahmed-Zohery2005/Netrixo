"use server";

import { tradersOpen } from "@/lib/sections";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { assertPermission, getCurrentUser, getFreshUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { GOVERNORATES } from "@/lib/governorates";
import { getDictionary } from "@/lib/i18n/server";
import { notify, notifyTeam } from "@/lib/notify";
import { guestOrderNumber } from "@/lib/order-access";
import { rateLimit } from "@/lib/rate-limit";
import { orderTotal, readiness, releaseCoupon, restock } from "@/lib/order-logic";
import { failedTripFee, getSettings } from "@/lib/settings";
import { sendMail, siteUrl } from "@/lib/mail";
import { fmt } from "@/lib/i18n/format";

type Result = { ok: boolean; error?: string };

function refresh(orderId?: string, number?: string) {
  revalidatePath("/admin/orders");
  if (orderId) revalidatePath(`/admin/orders/${orderId}`);
  if (number) revalidatePath(`/order/${number}`);
  revalidatePath("/courier");
  revalidatePath("/courier/deliveries");
}

function asList(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

const fee = z.coerce.number().int().min(0).max(100_000);

/* ---------------- courier applications ---------------- */

export type CourierFormState = { ok?: boolean; error?: string };

export async function applyCourier(_: CourierFormState, formData: FormData): Promise<CourierFormState> {
  const { t } = await getDictionary();
  const user = await getCurrentUser();
  if (!user) return { error: t.sell.loginFirst };
  if (user.role === "OWNER" || user.role === "STAFF" || user.role === "SELLER") return { error: t.common.somethingWrong };
  if (!(await tradersOpen())) return { error: t.x.soon.title };
  if (!(await rateLimit(`apply-courier:${user.id}`, 5, 60 * 60_000))) return { error: t.checkout.errors.rate };

  const parsed = z
    .object({
      phone: z.string().trim().regex(/^(\+?20)?0?1[0125]\d{8}$/, t.checkout.errors.phone),
      vehicle: z.enum(["MOTORCYCLE", "CAR", "BICYCLE", "VAN"]),
      city: z.string().trim().min(2, t.checkout.errors.city).max(80),
      governorates: z.array(z.enum(GOVERNORATES)).min(1, t.checkout.errors.governorate).max(27),
    })
    .safeParse({
      phone: String(formData.get("phone") ?? "").replace(/\s/g, ""),
      vehicle: formData.get("vehicle"),
      city: formData.get("city"),
      governorates: formData.getAll("governorates"),
    });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const existing = await prisma.courier.findUnique({ where: { userId: user.id } });
  if (existing && (existing.status === "APPROVED" || existing.status === "SUSPENDED")) return { error: t.common.somethingWrong };
  const data = { ...parsed.data, status: "PENDING" as const, rejectionReason: null };
  if (existing) await prisma.courier.update({ where: { id: existing.id }, data });
  else await prisma.courier.create({ data: { ...data, userId: user.id } });

  await notifyTeam("DELIVERY", "courierApplied", { name: user.name ?? user.email ?? "" }, "/admin/couriers");
  revalidatePath("/deliver");
  return { ok: true };
}

export async function setCourierStatus(id: string, status: "APPROVED" | "REJECTED" | "SUSPENDED", reason?: string): Promise<Result> {
  const me = await assertPermission("DELIVERY");
  if (!["APPROVED", "REJECTED", "SUSPENDED"].includes(status)) return { ok: false };
  const courier = await prisma.courier.findUnique({ where: { id }, include: { user: true } });
  if (!courier) return { ok: false };
  await prisma.$transaction(async (tx) => {
    await tx.courier.update({ where: { id }, data: { status, rejectionReason: status === "REJECTED" ? (reason || "").slice(0, 500) || null : null } });
    if (courier.user.role === "CUSTOMER" || courier.user.role === "COURIER") {
      await tx.user.update({ where: { id: courier.userId }, data: { role: status === "APPROVED" ? "COURIER" : "CUSTOMER" } });
    }
  });
  const key = status === "APPROVED" ? "courierApproved" : status === "REJECTED" ? "courierRejected" : "courierSuspended";
  await notify(courier.userId, key, { reason: reason || "—" }, status === "APPROVED" ? "/courier" : "/deliver");
  await audit(me.id, `courier.${status.toLowerCase()}`, id, { email: courier.user.email, reason });
  revalidatePath("/admin/couriers");
  return { ok: true };
}

export async function toggleInHouse(id: string): Promise<Result> {
  const me = await assertPermission("DELIVERY");
  const c = await prisma.courier.findUnique({ where: { id } });
  if (!c) return { ok: false };
  await prisma.courier.update({ where: { id }, data: { inHouse: !c.inHouse } });
  await audit(me.id, "courier.in_house", id, { value: !c.inHouse });
  revalidatePath("/admin/couriers");
  return { ok: true };
}

/* ---------------- team: delivery decisions ---------------- */

async function loadOpenableOrder(orderId: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.status === "CANCELLED" || order.status === "DELIVERED") return null;
  return order;
}

export async function openForOffers(orderId: string): Promise<Result> {
  const me = await assertPermission("DELIVERY");
  const order = await loadOpenableOrder(orderId);
  if (!order || !["UNASSIGNED", "FAILED"].includes(order.deliveryStage)) return { ok: false };
  await prisma.order.update({
    where: { id: orderId },
    data: { deliveryStage: "OPEN", courierId: null, courierFee: null, proposedShipping: null, ...(order.status === "PENDING" ? { status: "CONFIRMED" } : {}) },
  });

  const couriers = await prisma.courier.findMany({ where: { status: "APPROVED" }, select: { userId: true, governorates: true } });
  const targets = couriers.filter((c) => asList(c.governorates).includes(order.governorate)).map((c) => c.userId);
  await notify(targets, "deliveryOpen", { number: order.number, area: order.governorate }, "/courier");
  await audit(me.id, "delivery.open", orderId, { number: order.number });
  refresh(orderId, order.number);
  return { ok: true };
}

export async function closeOffers(orderId: string): Promise<Result> {
  const me = await assertPermission("DELIVERY");
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.deliveryStage !== "OPEN") return { ok: false };
  await prisma.$transaction([
    prisma.order.update({ where: { id: orderId }, data: { deliveryStage: "UNASSIGNED" } }),
    prisma.deliveryOffer.updateMany({ where: { orderId, status: "PENDING" }, data: { status: "REJECTED" } }),
  ]);
  await audit(me.id, "delivery.close", orderId, { number: order.number });
  refresh(orderId, order.number);
  return { ok: true };
}

/** Direct assignment: the team sets both prices, no customer approval needed. */
export async function assignCourier(orderId: string, formData: FormData): Promise<Result> {
  const me = await assertPermission("DELIVERY");
  const parsed = z
    .object({ courierId: z.string().min(1), courierFee: fee, customerFee: fee })
    .safeParse({ courierId: formData.get("courierId"), courierFee: formData.get("courierFee"), customerFee: formData.get("customerFee") });
  if (!parsed.success) return { ok: false };
  const order = await loadOpenableOrder(orderId);
  if (!order || ["PICKED_UP", "DELIVERED"].includes(order.deliveryStage)) return { ok: false };
  const courier = await prisma.courier.findUnique({ where: { userId: parsed.data.courierId } });
  if (!courier || courier.status !== "APPROVED") return { ok: false };

  await prisma.$transaction([
    prisma.order.update({
      where: { id: orderId },
      data: {
        deliveryStage: "AWAITING_COURIER",
        ...(order.status === "PENDING" ? { status: "CONFIRMED" as const } : {}),
        courierId: courier.userId,
        courierFee: parsed.data.courierFee,
        shipping: parsed.data.customerFee,
        total: orderTotal(order.subtotal, order.discount, parsed.data.customerFee),
        proposedShipping: null,
      },
    }),
    prisma.deliveryOffer.updateMany({ where: { orderId, status: "PENDING" }, data: { status: "REJECTED" } }),
  ]);
  if (order.courierId && order.courierId !== courier.userId) {
    await notify(order.courierId, "offerRejected", { number: order.number }, "/courier/deliveries");
  }
  await notify(courier.userId, "deliveryAssigned", { number: order.number, price: `${parsed.data.courierFee} EGP` }, "/courier/deliveries");
  await audit(me.id, "delivery.assign", orderId, {
    number: order.number,
    courier: courier.userId,
    courierFee: { from: order.courierFee, to: parsed.data.courierFee },
    shipping: { from: order.shipping, to: parsed.data.customerFee },
    total: { from: order.total, to: orderTotal(order.subtotal, order.discount, parsed.data.customerFee) },
  });
  refresh(orderId, order.number);
  return { ok: true };
}

export async function approveOffer(offerId: string, formData: FormData): Promise<Result> {
  const me = await assertPermission("DELIVERY");
  const customerFee = fee.safeParse(formData.get("customerFee"));
  if (!customerFee.success) return { ok: false };
  const offer = await prisma.deliveryOffer.findUnique({ where: { id: offerId }, include: { order: true } });
  if (!offer || offer.status !== "PENDING" || offer.order.deliveryStage !== "OPEN" || offer.order.status === "CANCELLED") return { ok: false };
  const order = offer.order;
  const needsCustomer = customerFee.data > order.shipping;

  await prisma.$transaction([
    prisma.deliveryOffer.update({ where: { id: offerId }, data: { status: "ACCEPTED" } }),
    prisma.deliveryOffer.updateMany({ where: { orderId: order.id, status: "PENDING", id: { not: offerId } }, data: { status: "REJECTED" } }),
    prisma.order.update({
      where: { id: order.id },
      data: needsCustomer
        ? { deliveryStage: "AWAITING_CUSTOMER", courierId: offer.courierId, courierFee: offer.price, proposedShipping: customerFee.data }
        : {
            deliveryStage: "ASSIGNED",
            courierId: offer.courierId,
            courierFee: offer.price,
            proposedShipping: null,
            shipping: customerFee.data,
            total: orderTotal(order.subtotal, order.discount, customerFee.data),
          },
    }),
  ]);

  const others = await prisma.deliveryOffer.findMany({ where: { orderId: order.id, status: "REJECTED", id: { not: offerId } }, select: { courierId: true } });
  await notify(others.map((o) => o.courierId), "offerRejected", { number: order.number }, "/courier");
  if (needsCustomer) {
    if (order.userId) await notify(order.userId, "feeApproval", { number: order.number, price: `${customerFee.data} EGP` }, `/order/${order.number}`);
  } else {
    await notify(offer.courierId, "offerAccepted", { number: order.number }, "/courier/deliveries");
  }
  await audit(me.id, "delivery.approve_offer", order.id, {
    number: order.number,
    courierFee: { from: order.courierFee, to: offer.price },
    shipping: needsCustomer ? { from: order.shipping, proposed: customerFee.data } : { from: order.shipping, to: customerFee.data },
  });
  refresh(order.id, order.number);
  return { ok: true };
}

export async function rejectOffer(offerId: string): Promise<Result> {
  const me = await assertPermission("DELIVERY");
  const offer = await prisma.deliveryOffer.findUnique({ where: { id: offerId }, include: { order: true } });
  if (!offer || offer.status !== "PENDING") return { ok: false };
  await prisma.deliveryOffer.update({ where: { id: offerId }, data: { status: "REJECTED" } });
  await notify(offer.courierId, "offerRejected", { number: offer.order.number }, "/courier");
  await audit(me.id, "delivery.reject_offer", offer.orderId, { number: offer.order.number, price: offer.price });
  refresh(offer.orderId, offer.order.number);
  return { ok: true };
}

export async function unassignCourier(orderId: string): Promise<Result> {
  const me = await assertPermission("DELIVERY");
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || !order.courierId || ["DELIVERED"].includes(order.deliveryStage)) return { ok: false };
  await prisma.$transaction([
    prisma.order.update({ where: { id: orderId }, data: { deliveryStage: "UNASSIGNED", courierId: null, courierFee: null, proposedShipping: null } }),
    prisma.deliveryOffer.updateMany({ where: { orderId, status: { in: ["PENDING", "ACCEPTED"] } }, data: { status: "REJECTED" } }),
  ]);
  await notify(order.courierId, "offerRejected", { number: order.number }, "/courier/deliveries");
  await audit(me.id, "delivery.unassign", orderId, { number: order.number });
  refresh(orderId, order.number);
  return { ok: true };
}

/* ---------------- customer: approve the delivery fee ---------------- */

export async function respondToFee(orderNumber: string, approve: boolean): Promise<Result> {
  const [user, guest] = await Promise.all([getCurrentUser(), guestOrderNumber()]);
  const order = await prisma.order.findUnique({ where: { number: orderNumber } });
  if (!order) return { ok: false };
  const allowed = (user && order.userId === user.id) || guest === order.number;
  if (!allowed || order.deliveryStage !== "AWAITING_CUSTOMER" || order.proposedShipping == null || !order.courierId) return { ok: false };

  if (approve) {
    await prisma.order.update({
      where: { id: order.id },
      data: { deliveryStage: "ASSIGNED", shipping: order.proposedShipping, total: orderTotal(order.subtotal, order.discount, order.proposedShipping), proposedShipping: null },
    });
    await notify(order.courierId, "offerAccepted", { number: order.number }, "/courier/deliveries");
    await notifyTeam("DELIVERY", "feeApproved", { number: order.number }, `/admin/orders/${order.id}`);
  } else {
    await prisma.$transaction([
      prisma.order.update({ where: { id: order.id }, data: { deliveryStage: "OPEN", courierId: null, courierFee: null, proposedShipping: null } }),
      prisma.deliveryOffer.updateMany({ where: { orderId: order.id, status: "ACCEPTED" }, data: { status: "REJECTED" } }),
    ]);
    await notify(order.courierId, "offerRejected", { number: order.number }, "/courier");
    await notifyTeam("DELIVERY", "feeDeclined", { number: order.number }, `/admin/orders/${order.id}`);
  }
  await audit(user?.id ?? null, approve ? "delivery.customer_approved" : "delivery.customer_declined", order.id, { number: order.number });
  refresh(order.id, order.number);
  return { ok: true };
}

/* ---------------- courier actions ---------------- */

async function currentCourier() {
  const user = await getFreshUser();
  if (!user) return null;
  const courier = await prisma.courier.findUnique({ where: { userId: user.id } });
  if (!courier || courier.status !== "APPROVED") return null;
  // Same rule as the courier layout: outside couriers stop when the programme is closed; in-house couriers carry on.
  if (!courier.inHouse && user.role === "COURIER" && !(await tradersOpen())) return null;
  return { user, courier };
}

export async function submitOffer(_: CourierFormState, formData: FormData): Promise<CourierFormState> {
  const { t } = await getDictionary();
  const me = await currentCourier();
  if (!me) return { error: t.errors.unauthorized };
  if (!(await rateLimit(`offer:${me.user.id}`, 60, 10 * 60_000))) return { error: t.checkout.errors.rate };
  const parsed = z
    .object({ orderId: z.string().min(1), price: z.coerce.number().int().min(1).max(100_000), note: z.string().trim().max(300).optional() })
    .safeParse({ orderId: formData.get("orderId"), price: formData.get("price"), note: formData.get("note") || undefined });
  if (!parsed.success) return { error: t.common.somethingWrong };
  const order = await prisma.order.findUnique({ where: { id: parsed.data.orderId } });
  if (!order || order.deliveryStage !== "OPEN" || order.status === "CANCELLED" || !asList(me.courier.governorates).includes(order.governorate)) {
    return { error: t.common.somethingWrong };
  }
  await prisma.deliveryOffer.upsert({
    where: { orderId_courierId: { orderId: order.id, courierId: me.user.id } },
    update: { price: parsed.data.price, note: parsed.data.note, status: "PENDING" },
    create: { orderId: order.id, courierId: me.user.id, price: parsed.data.price, note: parsed.data.note },
  });
  await notifyTeam("DELIVERY", "offerReceived", { name: me.user.name, price: `${parsed.data.price} EGP`, number: order.number }, `/admin/orders/${order.id}`);
  refresh(order.id);
  return { ok: true };
}

export async function withdrawOffer(orderId: string): Promise<Result> {
  const me = await currentCourier();
  if (!me) return { ok: false };
  await prisma.deliveryOffer.updateMany({ where: { orderId, courierId: me.user.id, status: "PENDING" }, data: { status: "WITHDRAWN" } });
  refresh(orderId);
  return { ok: true };
}

export async function respondToAssignment(orderId: string, accept: boolean): Promise<Result> {
  const me = await currentCourier();
  if (!me) return { ok: false };
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.courierId !== me.user.id || order.deliveryStage !== "AWAITING_COURIER") return { ok: false };
  if (accept) {
    await prisma.order.update({ where: { id: orderId }, data: { deliveryStage: "ASSIGNED" } });
  } else {
    await prisma.order.update({ where: { id: orderId }, data: { deliveryStage: "UNASSIGNED", courierId: null, courierFee: null } });
    await notifyTeam("DELIVERY", "courierDeclined", { name: me.user.name, number: order.number }, `/admin/orders/${order.id}`);
  }
  await audit(me.user.id, accept ? "delivery.courier_accepted" : "delivery.courier_declined", orderId, { number: order.number });
  refresh(orderId, order.number);
  return { ok: true };
}

export async function updateDelivery(orderId: string, stage: "PICKED_UP" | "DELIVERED" | "FAILED", reason?: string): Promise<Result> {
  const me = await currentCourier();
  if (!me) return { ok: false };
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: { select: { status: true } } } });
  if (!order || order.courierId !== me.user.id || order.status === "CANCELLED") return { ok: false };
  const allowedFrom: Record<string, string[]> = { PICKED_UP: ["ASSIGNED"], DELIVERED: ["PICKED_UP"], FAILED: ["ASSIGNED", "PICKED_UP"] };
  if (!allowedFrom[stage]?.includes(order.deliveryStage)) return { ok: false };
  if (stage === "PICKED_UP" && !readiness(order.items).allReady) {
    const { t } = await getDictionary();
    return { ok: false, error: t.x.orderx.notReady };
  }

  const status = stage === "PICKED_UP" ? "SHIPPED" : stage === "DELIVERED" ? "DELIVERED" : order.status;
  const now = new Date();
  const why = (reason || "").trim().slice(0, 300);
  // A trip that ends without a handover still cost the courier time and fuel,
  // so the store's share is worked out once, here, instead of being argued later.
  const compensation = stage === "FAILED" ? failedTripFee(order.courierFee, await getSettings()) : 0;
  await prisma.order.update({
    where: { id: orderId },
    data: {
      deliveryStage: stage,
      status,
      ...(stage === "DELIVERED" ? { deliveredAt: now, ...(order.paymentMethod === "COD" ? { paymentStatus: "PAID" as const, paidAt: now } : {}) } : {}),
      ...(stage === "FAILED"
        ? {
            deliveryAttempts: { increment: 1 },
            failureReason: why || null,
            ...(compensation > 0 ? { courierCompensation: { increment: compensation } } : {}),
          }
        : {}),
    },
  });

  if (stage === "PICKED_UP" && order.userId) await notify(order.userId, "pickedUp", { number: order.number }, `/order/${order.number}`);
  if (stage === "DELIVERED") {
    if (order.userId) await notify(order.userId, "orderStatus", { number: order.number, status: "DELIVERED" }, `/order/${order.number}`);
    await notifyTeam("ORDERS", "deliveryDone", { number: order.number, name: me.user.name }, `/admin/orders/${order.id}`);
  }
  if (stage === "FAILED") {
    await notifyTeam("DELIVERY", "deliveryFailed", { number: order.number, reason: why || "—" }, `/admin/orders/${order.id}`);
  }
  if (stage !== "FAILED") {
    const { t } = await getDictionary();
    const label = t.order.statuses[status as keyof typeof t.order.statuses];
    await sendMail(order.email, fmt(t.x.mail.statusSubject, { number: order.number, status: label }), fmt(t.x.mail.statusBody, { name: order.fullName.split(" ")[0], number: order.number, status: label, link: siteUrl(`/track?n=${order.number}`) }));
  }
  await audit(me.user.id, `delivery.${stage.toLowerCase()}`, orderId, { number: order.number, reason });
  refresh(orderId, order.number);
  return { ok: true };
}

/* ---------------- courier profile ---------------- */

export async function updateCourierPayout(details: string): Promise<Result> {
  const me = await currentCourier();
  if (!me) return { ok: false };
  await prisma.courier.update({ where: { id: me.courier.id }, data: { payoutDetails: details.trim().slice(0, 300) || null } });
  revalidatePath("/courier/earnings");
  return { ok: true };
}

/* ---------------- after a failed delivery ---------------- */

/** Send the same courier out again. Used when nobody answered the door. */
export async function retryDelivery(orderId: string): Promise<Result> {
  const me = await assertPermission("DELIVERY");
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.deliveryStage !== "FAILED" || !order.courierId || order.status === "CANCELLED") return { ok: false };
  // SHIPPED means the goods are already in the courier's hands.
  const back = order.status === "SHIPPED" ? "PICKED_UP" : "ASSIGNED";
  await prisma.order.update({ where: { id: orderId }, data: { deliveryStage: back } });
  await notify(order.courierId, "deliveryAssigned", { number: order.number, price: `${order.courierFee ?? 0} EGP` }, "/courier/deliveries");
  if (order.userId) await notify(order.userId, "orderStatus", { number: order.number, status: order.status }, `/order/${order.number}`);
  await audit(me.id, "delivery.retry", orderId, { number: order.number, attempts: order.deliveryAttempts });
  refresh(orderId, order.number);
  return { ok: true };
}

/**
 * The goods come back to the store and the order is closed.
 * Quantities go back on sale and the discount code returns to the customer;
 * whatever the courier is owed for the wasted trip stays recorded on the order.
 */
export async function returnToStore(orderId: string, reason?: string): Promise<Result> {
  const me = await assertPermission("DELIVERY");
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order || order.status === "CANCELLED" || order.deliveryStage === "DELIVERED") return { ok: false };
  const why = (reason || "").trim().slice(0, 300) || order.failureReason || "";

  await prisma.$transaction(async (tx) => {
    await restock(tx, order.items);
    await releaseCoupon(tx, order.id);
    await tx.orderItem.updateMany({ where: { orderId }, data: { status: "CANCELLED" } });
    await tx.deliveryOffer.updateMany({ where: { orderId, status: { in: ["PENDING", "ACCEPTED"] } }, data: { status: "REJECTED" } });
    await tx.order.update({
      where: { id: orderId },
      data: {
        status: "CANCELLED",
        cancelledAt: new Date(),
        cancelReason: why || null,
        deliveryStage: "UNASSIGNED",
        proposedShipping: null,
        // courierId and courierCompensation stay: the trip still has to be paid.
      },
    });
  });

  const sellers = await prisma.seller.findMany({
    where: { id: { in: order.items.map((i) => i.sellerId).filter((x): x is string => !!x) } },
    select: { userId: true },
  });
  await Promise.allSettled([
    order.userId ? notify(order.userId, "deliveryReturned", { number: order.number, reason: why || "—" }, `/order/${order.number}`) : Promise.resolve(),
    notify(sellers.map((x) => x.userId), "orderCancelled", { number: order.number, reason: why || "—" }, "/seller/orders"),
    order.courierId ? notify(order.courierId, "orderCancelled", { number: order.number, reason: why || "—" }, "/courier/deliveries") : Promise.resolve(),
  ]);
  await audit(me.id, "delivery.returned_to_store", orderId, { number: order.number, reason: why, attempts: order.deliveryAttempts });
  refresh(orderId, order.number);
  return { ok: true };
}
