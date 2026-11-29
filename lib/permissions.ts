export const PERMISSIONS = ["ORDERS", "DELIVERY", "PRODUCTS", "SELLERS", "CUSTOMERS", "REPORTS", "FINANCE", "COUPONS", "RETURNS"] as const;
export type Permission = (typeof PERMISSIONS)[number];

export type AccessUser = { role: string; permissions?: unknown };

export function permissionsOf(user: AccessUser | null | undefined): Permission[] {
  if (!user) return [];
  if (user.role === "OWNER") return [...PERMISSIONS];
  if (user.role !== "STAFF" || !Array.isArray(user.permissions)) return [];
  return (user.permissions as unknown[]).filter((p): p is Permission => PERMISSIONS.includes(p as Permission));
}

export function can(user: AccessUser | null | undefined, perm: Permission) {
  return permissionsOf(user).includes(perm);
}

export function isTeam(user: AccessUser | null | undefined) {
  return !!user && (user.role === "OWNER" || user.role === "STAFF");
}
