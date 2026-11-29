"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function toggleWishlist(productId: string) {
  const user = await getCurrentUser();
  if (!user) return { ok: false as const, on: false };
  const existing = await prisma.wishlistItem.findUnique({ where: { userId_productId: { userId: user.id, productId } } });
  if (existing) {
    await prisma.wishlistItem.delete({ where: { id: existing.id } });
  } else {
    const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
    if (!product) return { ok: false as const, on: false };
    await prisma.wishlistItem.create({ data: { userId: user.id, productId } });
  }
  revalidatePath("/wishlist");
  return { ok: true as const, on: !existing };
}
