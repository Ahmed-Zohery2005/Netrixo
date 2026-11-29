import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { defaultLocale, isLocale, LOCALE_COOKIE, matchLocale, type Locale } from "./config";
import { dictionaries } from "./dictionaries";

export const getLocale = cache(async (): Promise<Locale> => {
  const store = await cookies();
  const fromCookie = store.get(LOCALE_COOKIE)?.value;
  if (isLocale(fromCookie)) return fromCookie;
  const h = await headers();
  return matchLocale(h.get("accept-language")) ?? defaultLocale;
});

export const getDictionary = cache(async () => {
  const locale = await getLocale();
  return { locale, t: dictionaries[locale] };
});
