"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

const schema = z.object({
  productId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1500).optional(),
});

export async function submitReview(_: unknown, formData: FormData): Promise<{ status: "idle" | "ok" | "error" | "forbidden" }> {
  const user = await getCurrentUser();
  if (!user) return { status: "forbidden" };
  const parsed = schema.safeParse({
    productId: formData.get("productId"),
    rating: formData.get("rating"),
    comment: formData.get("comment") || undefined,
  });
  if (!parsed.success) return { status: "error" };
  const { productId, rating, comment } = parsed.data;

  const bought = await prisma.orderItem.findFirst({
    where: { productId, order: { userId: user.id, status: "DELIVERED" } },
    select: { id: true },
  });
  if (!bought) return { status: "forbidden" };

  await prisma.review.upsert({
    where: { userId_productId: { userId: user.id, productId } },
    update: { rating, comment },
    create: { userId: user.id, productId, rating, comment },
  });
  const agg = await prisma.review.aggregate({ where: { productId }, _avg: { rating: true }, _count: true });
  const product = await prisma.product.update({
    where: { id: productId },
    data: { rating: agg._avg.rating ?? 0, ratingCount: agg._count },
    select: { slug: true },
  });
  revalidatePath(`/product/${product.slug}`);
  return { status: "ok" };
}
