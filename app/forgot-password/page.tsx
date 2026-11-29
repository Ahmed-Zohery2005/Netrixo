import type { Metadata } from "next";
import AuthShell from "@/components/auth/AuthShell";
import { ForgotForm } from "@/components/auth/ResetForms";
import { getDictionary } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.x.reset.title, robots: { index: false } };
}

export default async function ForgotPasswordPage() {
  const { t } = await getDictionary();
  return (
    <AuthShell title={t.x.reset.title} text={t.x.reset.text}>
      <ForgotForm />
    </AuthShell>
  );
}
