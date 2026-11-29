import { NextResponse } from "next/server";
import { getFreshUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { storeImage } from "@/lib/storage";
import { MAX_UPLOAD_BYTES, sniffImage } from "@/lib/uploads";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const user = await getFreshUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!(can(user, "PRODUCTS") && user.totpEnabled)) {
    const seller = await prisma.seller.findUnique({ where: { userId: user.id }, select: { status: true } });
    if (!seller || seller.status !== "APPROVED") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  if (!(await rateLimit(`upload:${user.id}`, 60, 10 * 60_000))) return NextResponse.json({ error: "rate" }, { status: 429 });

  const form = await req.formData();
  const files = form.getAll("files").filter((f): f is File => f instanceof File).slice(0, 6);
  if (files.length === 0) return NextResponse.json({ error: "no files" }, { status: 400 });

  const urls: string[] = [];
  for (const file of files) {
    if (file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ error: "too large" }, { status: 413 });
    const buf = Buffer.from(await file.arrayBuffer());
    const kind = sniffImage(buf);
    if (!kind) return NextResponse.json({ error: "unsupported type" }, { status: 415 });
    urls.push(await storeImage(buf, kind.ext, kind.mime));
  }
  return NextResponse.json({ urls });
}
