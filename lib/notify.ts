import "server-only";
import { prisma } from "@/lib/db";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { fmt } from "@/lib/i18n/format";
import { governorateLabel } from "@/lib/governorates";
import { can, type Permission } from "@/lib/permissions";

export type NotifyKey =
  | "sellerApplied" | "sellerApproved" | "sellerRejected" | "sellerSuspended"
  | "productPending" | "productApproved" | "productRejected"
  | "orderPlaced" | "orderStatus" | "newOrderSeller" | "newOrderAdmin"
  | "courierApplied" | "courierApproved" | "courierRejected" | "courierSuspended"
  | "deliveryOpen" | "offerReceived" | "offerAccepted" | "offerRejected" | "deliveryAssigned" | "courierDeclined"
  | "feeApproval" | "feeApproved" | "feeDeclined" | "pickedUp" | "deliveryDone" | "deliveryFailed"
  | "newSignIn" | "teamAdded" | "permissionsChanged"
  | "itemReady" | "itemCancelled" | "allReady" | "returnRequested" | "returnUpdated"
  | "paymentSubmitted" | "paymentConfirmed" | "orderCancelled" | "payoutSent"
  | "paymentExpired" | "deliveryReturned" | "lowStock";

type Vars = Record<string, string | number>;

export async function notify(userIds: string[] | string, key: NotifyKey, vars: Vars = {}, link?: string) {
  const ids = Array.from(new Set(Array.isArray(userIds) ? userIds : [userIds])).filter(Boolean);
  if (ids.length === 0) return;
  await prisma.notification.createMany({
    data: ids.map((userId) => ({ userId, title: key, message: JSON.stringify(vars), link })),
  });
}

/** Notifies the owner and every staff member holding the permission. */
export async function notifyTeam(perm: Permission, key: NotifyKey, vars: Vars = {}, link?: string) {
  const team = await prisma.user.findMany({ where: { role: { in: ["OWNER", "STAFF"] } }, select: { id: true, role: true, permissions: true } });
  await notify(team.filter((u) => can(u, perm)).map((u) => u.id), key, vars, link);
}

export function renderNotification(n: { title: string; message: string }, t: Dictionary) {
  const notifyDict = { ...(t.notify as Record<string, string>), ...(t.x.notify as Record<string, string>) };
  let vars: Vars = {};
  try {
    vars = JSON.parse(n.message);
  } catch {
    return { title: n.title, body: n.message };
  }
  if (typeof vars.area === "string") vars.area = governorateLabel(vars.area, t.governorates);
  if (typeof vars.status === "string" && vars.status in t.order.statuses) {
    vars.status = t.order.statuses[vars.status as keyof typeof t.order.statuses];
  } else if (typeof vars.status === "string" && vars.status in t.x.returns.statuses) {
    vars.status = t.x.returns.statuses[vars.status as keyof typeof t.x.returns.statuses];
  }
  if (typeof vars.method === "string" && vars.method in t.x.finance.methods) {
    vars.method = t.x.finance.methods[vars.method as keyof typeof t.x.finance.methods];
  }
  const title = notifyDict[n.title] ? fmt(notifyDict[n.title], vars) : n.title;
  const bodyTpl = notifyDict[`${n.title}Text`];
  return { title, body: bodyTpl ? fmt(bodyTpl, vars) : "" };
}
