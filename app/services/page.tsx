import type { Metadata } from "next";
import { LuCpu, LuMessageCircle, LuTrainFront, LuWrench } from "react-icons/lu";
import ComingSoon from "@/components/ComingSoon";
import { fmt } from "@/lib/i18n/format";
import { getDictionary } from "@/lib/i18n/server";
import { getSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";
import { supportLink } from "@/lib/whatsapp";
import { abs, LdJson } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [{ t }, s] = await Promise.all([getDictionary(), getSettings()]);
  if (!s.servicesEnabled) return { title: t.x.soon.title, robots: { index: false } };
  const x = t.x.services;
  const og = { title: x.metaTitle, description: x.metaDescription, images: [{ url: "/img/og-services.png", width: 1200, height: 630 }] };
  return {
    title: x.metaTitle,
    description: x.metaDescription,
    alternates: { canonical: "/services" },
    openGraph: { type: "website", siteName: "Netrixo", ...og },
    twitter: { card: "summary_large_image", ...og },
  };
}

type Key = "explain" | "hardware" | "assembly" | "simulation" | "maintenance";

export default async function ServicesPage() {
  const [{ t }, s] = await Promise.all([getDictionary(), getSettings()]);
  if (!s.servicesEnabled) return <ComingSoon />;
  const x = t.x.services;

  // The owner's order. Assembly and simulation are the ones running today, so they carry the visual weight.
  const cards: { key: Key; open: boolean; lead?: boolean; wide?: boolean }[] = [
    { key: "explain", open: true },
    { key: "hardware", open: false },
    { key: "assembly", open: true, lead: true },
    { key: "simulation", open: true, lead: true },
    { key: "maintenance", open: s.maintenanceServiceEnabled, wide: true },
  ];
  const ask = supportLink(s.supportWhatsapp, x.prefillGeneral);

  // Service entries for the open services only, with no price (there is none) and no address.
  const ld = cards
    .filter((c) => c.open)
    .map((c) => ({
      "@context": "https://schema.org",
      "@type": "Service",
      name: x.items[c.key].title,
      description: x.items[c.key].text,
      provider: { "@type": "Organization", name: "Netrixo", url: abs("/") },
      areaServed: { "@type": "City", name: "Aswan" },
      url: abs("/services"),
    }));

  return (
    <>
      <LdJson data={ld} />
      <section className="bg-brand text-white">
        <div className="container py-12 sm:py-16 lg:py-20">
          <h1 className="font-display font-semibold text-[30px] sm:text-[42px] lg:text-[50px] leading-[1.25] max-w-[22ch]">
            {x.titleA}
            <span className="block text-white/70">{x.titleB}</span>
          </h1>
          <p className="mt-8 sm:mt-10 max-w-[46ch] border-s-4 border-copper-light ps-5 font-display text-xl sm:text-2xl lg:text-[28px] font-medium leading-[1.55] text-copper-light">
            {x.simLine}
          </p>
        </div>
      </section>

      <section className="container py-12 sm:py-16" aria-labelledby="svc-cards">
        <h2 id="svc-cards" className="sr-only">{x.cardsTitle}</h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {cards.map(({ key, open, lead, wide }) => {
            const item = x.items[key];
            const href = open ? supportLink(s.supportWhatsapp, fmt(x.prefill, { service: item.title })) : null;
            return (
              <li
                key={key}
                className={cn(
                  "flex flex-col rounded-[16px] border p-6",
                  lead ? "bg-solder-mid text-white border-solder-mid sm:p-8" : "bg-white border-line",
                  wide && "sm:col-span-2",
                  !open && "bg-paper border-dashed text-ink-mute"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className={cn("font-display font-semibold leading-snug", lead ? "text-2xl sm:text-[26px]" : "text-xl")}>{item.title}</h3>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-3 py-1 text-[13px] font-medium",
                      open ? (lead ? "bg-white/15 text-white" : "bg-brand-tint text-brand") : "bg-copper-tint text-copper-dark"
                    )}
                  >
                    {open ? x.open : x.soon}
                  </span>
                </div>
                {open && item.text && <p className={cn("mt-3 leading-7", lead ? "text-white/80 text-[17px]" : "text-ink-soft")}>{item.text}</p>}
                {href && (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn("mt-auto pt-6 self-start", "inline-flex items-center gap-2 font-medium", lead ? "text-copper-tint underline decoration-copper-light underline-offset-4 hover:text-white" : "text-brand hover:text-copper")}
                  >
                    <LuMessageCircle className="h-[18px] w-[18px]" /> {x.ask}
                  </a>
                )}
              </li>
            );
          })}
        </ul>
        <p className="mt-6 text-ink-soft">
          {x.allProjects} <b className="font-semibold text-ink">{x.principle}</b>
        </p>
      </section>

      <section className="bg-paper py-12 sm:py-16" aria-labelledby="svc-steps">
        <div className="container">
          <h2 id="svc-steps" className="font-display text-[26px] sm:text-[32px] font-semibold">{x.stepsTitle}</h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {x.steps.map((step, i) => (
              <li key={i} className="flex gap-4 lg:flex-col lg:gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand font-display font-semibold text-white" aria-hidden>
                  {i + 1}
                </span>
                <p className="leading-7 text-ink">{step}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container py-12 sm:py-16">
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="flex gap-4 rounded-[16px] border border-line bg-white p-6 sm:p-8">
            <LuTrainFront className="h-7 w-7 shrink-0 text-copper" aria-hidden />
            <p className="font-display text-lg sm:text-xl leading-8">{x.cairo}</p>
          </div>
          <div className="flex flex-col items-start gap-5 rounded-[16px] bg-ink p-6 sm:p-8 text-white">
            <div className="flex gap-4">
              <span className="flex shrink-0 gap-1 text-copper-light" aria-hidden><LuCpu className="h-7 w-7" /><LuWrench className="h-7 w-7" /></span>
              <p className="font-display text-lg sm:text-xl leading-8">{x.support}</p>
            </div>
            {ask && (
              <a href={ask} target="_blank" rel="noopener noreferrer" className="btn-copper h-12 px-6 text-base inline-flex items-center gap-2">
                <LuMessageCircle className="h-5 w-5" /> {x.supportCta}
              </a>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
