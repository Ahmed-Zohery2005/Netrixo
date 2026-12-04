import "dotenv/config";
import bcrypt from "bcryptjs";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";

type SeedCategory = { slug: string; group: "HARDWARE" | "STUDY" | "STYLE"; name: string; names: Record<string, string>; icon: string; image: string; sortOrder: number };
type SeedProduct = {
  slug: string; category: string; price: number; compareAtPrice: number | null; stock: number; sku: string; brand: string | null; featured: boolean;
  title: string; description: string; translations: Record<string, { title: string; description: string }>;
  specs: { key: string; keyEn: string; value: string }[]; tags: string; image: string;
};

if (!process.env.DATABASE_URL) {
  console.log("seed: DATABASE_URL is not set, skipping.");
  process.exit(0);
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const ifEmpty = process.argv.includes("--if-empty");
const dataDir = join(process.cwd(), "prisma", "seed-data");
const categories: SeedCategory[] = JSON.parse(readFileSync(join(dataDir, "categories.json"), "utf8"));
const products: SeedProduct[] = JSON.parse(readFileSync(join(dataDir, "products.json"), "utf8"));

/** Creates the owner account from OWNER_EMAIL / OWNER_PASSWORD the first time only. */
async function ensureOwner() {
  if (await prisma.user.findFirst({ where: { role: "OWNER" } })) return;
  const email = (process.env.OWNER_EMAIL ?? "").trim().toLowerCase();
  const password = process.env.OWNER_PASSWORD ?? "";
  if (!email || password.length < 12) {
    console.log("No owner yet. Set OWNER_EMAIL and OWNER_PASSWORD (12+ characters) and redeploy, or run: npm run create-owner");
    return;
  }
  const hash = await bcrypt.hash(password, 12);
  await prisma.user.upsert({
    where: { email },
    update: { role: "OWNER", password: hash },
    create: { email, name: process.env.OWNER_NAME ?? "Owner", password: hash, role: "OWNER" },
  });
  console.log(`Owner created: ${email}. Sign in, then turn on 2-step verification.`);
}

async function main() {
  await ensureOwner();
  if (ifEmpty && (await prisma.category.count()) > 0) {
    console.log("seed: catalogue already present, skipping.");
    return;
  }

  const categoryIds = new Map<string, string>();
  for (const c of categories) {
    const data = { name: c.name, names: c.names, group: c.group, icon: c.icon, image: c.image, sortOrder: c.sortOrder };
    const row = await prisma.category.upsert({ where: { slug: c.slug }, update: data, create: { slug: c.slug, ...data } });
    categoryIds.set(c.slug, row.id);
  }
  console.log(`Categories: ${categories.length}`);

  // Optional demo seller so the seller dashboard can be tried right away.
  let demoSellerId: string | null = null;
  if (process.env.SEED_DEMO_SELLER === "true") {
    const sellerUser = await prisma.user.upsert({
      where: { email: "seller@netrixo.test" },
      update: {},
      create: { email: "seller@netrixo.test", name: "Demo Seller", password: await bcrypt.hash("Seller12345", 12), role: "SELLER" },
    });
    const seller = await prisma.seller.upsert({
      where: { userId: sellerUser.id },
      update: {},
      create: {
        userId: sellerUser.id, storeName: "Demo Maker Store", slug: "demo-maker-store", phone: "01000000000", city: "Aswan", governorate: "Aswan",
        pickupAddress: "Aswan, Corniche El Nil", focus: "HARDWARE", description: "Demo store used to try the seller dashboard.", status: "APPROVED",
      },
    });
    demoSellerId = seller.id;
    console.log("Demo seller: seller@netrixo.test / Seller12345");
  }

  const demoSlugs = new Set(["arduino-sensors-kit", "bme680-environment-sensor", "arcade-buttons-8", "stepper-motor-geared", "phone-case-carbon"]);
  for (const p of products) {
    const categoryId = categoryIds.get(p.category);
    if (!categoryId) throw new Error(`Unknown category ${p.category}`);
    const data = {
      title: p.title,
      description: p.description,
      translations: p.translations,
      price: p.price,
      compareAtPrice: p.compareAtPrice,
      stock: p.stock,
      sku: p.sku,
      brand: p.brand,
      featured: p.featured,
      mainImage: p.image,
      images: [],
      specs: p.specs,
      tags: p.tags,
      status: "APPROVED" as const,
      categoryId,
      sellerId: demoSellerId && demoSlugs.has(p.slug) ? demoSellerId : null,
    };
    await prisma.product.upsert({ where: { slug: p.slug }, update: data, create: { slug: p.slug, ...data } });
  }
  console.log(`Products: ${products.length}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
