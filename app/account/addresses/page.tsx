import type { Metadata } from "next";
import Link from "next/link";
import AddressBook from "@/components/account/AddressBook";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.x.addresses.title, robots: { index: false } };
}

export default async function AddressesPage() {
  const user = await requireUser("/account/addresses");
  const { t } = await getDictionary();
  const list = await prisma.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] });
  return (
    <div className="container pt-8 max-w-4xl">
      <Link href="/account" className="text-sm text-ink-mute hover:text-ink">{t.account.title}</Link>
      <h1 className="font-display text-3xl font-semibold mb-6">{t.x.addresses.title}</h1>
      <AddressBook addresses={list.map((a) => ({ id: a.id, label: a.label, fullName: a.fullName, phone: a.phone, governorate: a.governorate, city: a.city, address: a.address, notes: a.notes ?? "", isDefault: a.isDefault }))} />
    </div>
  );
}
