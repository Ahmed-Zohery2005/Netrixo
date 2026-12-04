import path from "node:path";

export const UPLOAD_ROOT = path.resolve(process.env.UPLOAD_DIR || "./uploads");
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export function sniffImage(buf: Buffer): { ext: string; mime: string } | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: "png", mime: "image/png" };
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return { ext: "webp", mime: "image/webp" };
  if (buf.subarray(0, 3).toString("ascii") === "GIF") return { ext: "gif", mime: "image/gif" };
  return null;
}

/** Receipts may also be a PDF (a bank or wallet app export). */
export function sniffReceipt(buf: Buffer): { ext: string; mime: string } | null {
  if (buf.length >= 5 && buf.subarray(0, 5).toString("ascii") === "%PDF-") return { ext: "pdf", mime: "application/pdf" };
  const img = sniffImage(buf);
  return img && img.mime !== "image/gif" ? img : null;
}

/** Receipts are referenced as receipt:<id> on the order, never by a public URL. */
export const RECEIPT_PREFIX = "receipt:";

export const MIME_BY_EXT: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif" };

/**
 * Images the store itself serves: an upload, a file shipped with the site, or
 * our Vercel Blob bucket. Anything else would let a seller point the catalogue
 * at a host we do not control, which leaks every visitor's IP to that host and
 * lets the picture be swapped after a product has been approved.
 */
export function isStoredImageUrl(url: string) {
  return (
    url.startsWith("/uploads/") ||
    url.startsWith("/img/") ||
    /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/[^\s]*$/.test(url)
  );
}
