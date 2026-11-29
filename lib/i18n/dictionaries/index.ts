import type { Locale } from "../config";
import { ar } from "./ar";
import { de } from "./de";
import { en, type Dictionary } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { tr } from "./tr";
import { xAr } from "./x-ar";
import { xDe } from "./x-de";
import { mergeX, xEn } from "./x-en";
import { xEs } from "./x-es";
import { xFr } from "./x-fr";
import { xTr } from "./x-tr";

export const dictionaries: Record<Locale, Dictionary> = {
  ar: { ...ar, x: xAr },
  en: { ...en, x: xEn },
  fr: { ...fr, x: mergeX(xEn, xFr) },
  es: { ...es, x: mergeX(xEn, xEs) },
  de: { ...de, x: mergeX(xEn, xDe) },
  tr: { ...tr, x: mergeX(xEn, xTr) },
};
export type { Dictionary };
