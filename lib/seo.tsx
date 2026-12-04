import { siteUrl } from "@/lib/site";
import type { StoreSettings } from "@/lib/settings";
import { telHref } from "@/lib/settings";

/** Absolute URL for structured data. */
export const abs = (path: string) => (path.startsWith("http") ? path : `${siteUrl()}${path}`);

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: abs(it.path) })),
  };
}

/** Organization + WebSite. Contact comes only from configured values; there is never an address. */
export function siteLd(s: StoreSettings, name: string, description: string) {
  const contact = s.supportPhone || s.supportEmail
    ? [{ "@type": "ContactPoint", contactType: "customer support", ...(s.supportPhone ? { telephone: telHref(s.supportPhone).slice(4) } : {}), ...(s.supportEmail ? { email: s.supportEmail } : {}), areaServed: "EG", availableLanguage: ["ar", "en"] }]
    : undefined;
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "Netrixo",
      alternateName: name,
      url: abs("/"),
      logo: abs("/apple-touch-icon.png"),
      description,
      ...(contact ? { contactPoint: contact } : {}),
      ...(s.supportWhatsapp ? { sameAs: [`https://wa.me/${s.supportWhatsapp}`] } : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "Netrixo",
      url: abs("/"),
      potentialAction: { "@type": "SearchAction", target: `${abs("/shop")}?q={search_term_string}`, "query-input": "required name=search_term_string" },
    },
  ];
}

export function LdJson({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
