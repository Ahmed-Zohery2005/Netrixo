import type { Metadata } from "next";
import Link from "next/link";
import AuthShell from "@/components/auth/AuthShell";
import { ResetForm } from "@/components/auth/ResetForms";
import { getDictionary } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.x.reset.newTitle, robots: { index: false } };
}

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const { t } = await getDictionary();
  return (
    <AuthShell title={t.x.reset.newTitle} text="">
      {token && token.length >= 20 ? (
        <ResetForm token={token} />
      ) : (
        <p className="text-[15px]">{t.x.reset.invalid} <Link href="/forgot-password" className="link">{t.x.reset.send}</Link></p>
      )}
    </AuthShell>
  );
}
