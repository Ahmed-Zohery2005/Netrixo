import Link from "next/link";
import { LuMessageCircle } from "react-icons/lu";
import { getDictionary } from "@/lib/i18n/server";
import { getSettings } from "@/lib/settings";

/** What a closed section's URL shows instead of a 404. Server-rendered; nothing of the section leaks into it. */
export default async function ComingSoon() {
  const [{ t }, s] = await Promise.all([getDictionary(), getSettings()]);
  const x = t.x.soon;
  return (
    <div className="container py-20 sm:py-28 text-center">
      <h1 className="font-display text-3xl sm:text-4xl font-semibold">{x.title}</h1>
      <p className="mt-3 text-ink-soft max-w-md mx-auto leading-7">{x.text}</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        {s.supportWhatsapp && (
          <a href={`https://wa.me/${s.supportWhatsapp}`} target="_blank" rel="noopener noreferrer" className="btn-primary inline-flex items-center gap-2">
            <LuMessageCircle className="h-4 w-4" /> {x.ask}
          </a>
        )}
        <Link href="/" className="btn-ghost">{x.home}</Link>
      </div>
    </div>
  );
}
