import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { defaultLocale, isLocale, LOCALE_COOKIE, type Locale } from "./config";
import { dictionaries } from "./dictionaries";

export const getLocale = cache(async (): Promise<Locale> => {
  const store = await cookies();
  const fromCookie = store.get(LOCALE_COOKIE)?.value;
  // An explicit choice (the language control) wins; otherwise Arabic, whatever language the browser asks for.
  return isLocale(fromCookie) ? fromCookie : defaultLocale;
});

export const getDictionary = cache(async () => {
  const locale = await getLocale();
  return { locale, t: dictionaries[locale] };
});
