"use client";

import { SessionProvider } from "next-auth/react";
import type { Session } from "next-auth";
import { Toaster } from "react-hot-toast";
import { I18nProvider } from "./I18nProvider";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import type { Locale } from "@/lib/i18n/config";

export default function Providers({
  session,
  locale,
  t,
  children,
}: {
  session: Session | null;
  locale: Locale;
  t: Dictionary;
  children: React.ReactNode;
}) {
  return (
    <SessionProvider session={session} refetchOnWindowFocus={false}>
      <I18nProvider locale={locale} t={t}>
        {children}
        <Toaster
          position="bottom-center"
          // Lifts above the product page buy bar when it is showing (see BuyBox).
          containerStyle={{ bottom: "calc(16px + var(--buybar, 0px))" }}
          toastOptions={{
            style: { fontFamily: "inherit", borderRadius: 10, background: "#141A24", color: "#fff", fontSize: 14 },
          }}
        />
      </I18nProvider>
    </SessionProvider>
  );
}
