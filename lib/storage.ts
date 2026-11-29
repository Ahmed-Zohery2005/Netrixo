import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { UPLOAD_ROOT } from "@/lib/uploads";

/**
 * Stores an uploaded image and returns its public URL.
 * On Vercel (BLOB_READ_WRITE_TOKEN set) files go to Vercel Blob; elsewhere to UPLOAD_DIR on disk.
 */
export async function storeImage(buf: Buffer, ext: string, mime: string): Promise<string> {
  const now = new Date();
  const sub = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}`;
  const name = `${randomBytes(12).toString("hex")}.${ext}`;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import("@vercel/blob");
    const res = await put(`uploads/${sub}/${name}`, buf, { access: "public", contentType: mime, addRandomSuffix: false });
    return res.url;
  }
  const dir = path.join(UPLOAD_ROOT, sub);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), buf);
  return `/uploads/${sub}/${name}`;
}

/** Accepts image URLs produced by storeImage or shipped with the site. */
export function isStoredImageUrl(url: string) {
  return url.startsWith("/uploads/") || url.startsWith("/img/") || /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//.test(url);
}
