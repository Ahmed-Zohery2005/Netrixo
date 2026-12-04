import { preload } from "react-dom";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { getServerSession } from "next-auth";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import Providers from "@/components/providers/Providers";
import { authOptions } from "@/lib/auth";
import { localeMeta } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/server";
import { siteUrl } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  const base = siteUrl();
  return {
    metadataBase: new URL(base),
    title: { default: t.meta.title, template: "%s | Netrixo" },
    description: t.meta.description,
    applicationName: "Netrixo",
    icons: { icon: [{ url: "/favicon.svg", type: "image/svg+xml" }, { url: "/favicon.ico" }], apple: "/apple-touch-icon.png" },
    manifest: "/manifest.webmanifest",
    openGraph: { type: "website", siteName: "Netrixo", title: t.meta.title, description: t.meta.description, images: ["/img/og.png"] },
    twitter: { card: "summary_large_image", title: t.meta.title, description: t.meta.description, images: ["/img/og.png"] },
  };
}

export const viewport: Viewport = { themeColor: "#0D3A2C", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [{ locale, t }, session] = await Promise.all([getDictionary(), getServerSession(authOptions)]);
  // The first screen is Arabic text in Readex Pro; fetch it with the HTML instead of after the CSS.
  preload("/fonts/readex-pro-arabic-wght-normal.woff2", { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  preload("/fonts/readex-pro-latin-wght-normal.woff2", { as: "font", type: "font/woff2", crossOrigin: "anonymous" });

  return (
    <html lang={locale} dir={localeMeta[locale].dir}>
      <body className="min-h-screen flex flex-col">
        <Providers session={session} locale={locale} t={t}>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-50 btn-primary">
            {t.common.home}
          </a>
          <Header />
          <main id="main" className="flex-1">
            {children}
          </main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
