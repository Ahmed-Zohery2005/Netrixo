import credits from "@/prisma/seed-data/photo-credits.json";

/** Store photos come from Unsplash (Unsplash License: free for commercial use, no attribution required — credited anyway). */
export type PhotoCredit = { file: string; photo: string; author: string; id: string };
export const UNSPLASH_LICENSE = "https://unsplash.com/license";
export const photoCredits = credits as PhotoCredit[];

export function creditFor(imageUrl: string): (PhotoCredit & { name: string }) | null {
  const m = imageUrl.match(/^\/img\/photos\/([^/?#]+)$/);
  if (!m) return null;
  const c = photoCredits.find((x) => x.file === m[1]);
  return c ? { ...c, name: authorName(c.author) } : null;
}

export function authorName(url: string) {
  return "@" + (url.split("/@")[1] ?? "unsplash");
}
