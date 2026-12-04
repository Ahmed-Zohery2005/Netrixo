import "server-only";
import type { CategoryGroup, Prisma } from "@/lib/generated/prisma/client";
import { getSettings, type StoreSettings } from "@/lib/settings";

/**
 * Section switches (admin → settings). A closed section is hidden from menus and the homepage,
 * its URLs render the "coming soon" page, and its actions refuse on the server. Nothing is deleted.
 */
export const GROUP_SWITCH: Record<CategoryGroup, "hardwareEnabled" | "studyEnabled" | "styleEnabled"> = {
  HARDWARE: "hardwareEnabled",
  STUDY: "studyEnabled",
  STYLE: "styleEnabled",
};

export function groupOpen(s: StoreSettings, group: CategoryGroup | string | null | undefined) {
  if (!group) return true;
  const key = GROUP_SWITCH[group as CategoryGroup];
  return key ? s[key] !== false : true;
}

export function openGroups(s: StoreSettings): CategoryGroup[] {
  return (Object.keys(GROUP_SWITCH) as CategoryGroup[]).filter((g) => groupOpen(s, g));
}

/** Product filter that keeps only products whose category sits in an open section. */
export function openProductWhere(s: StoreSettings): Prisma.ProductWhereInput {
  const groups = openGroups(s);
  return groups.length === 3 ? {} : { category: { group: { in: groups } } };
}

/** For server actions: the seller/courier programme is checked on the server, so a hidden button is never the only control. */
export async function tradersOpen() {
  return (await getSettings()).tradersEnabled;
}
