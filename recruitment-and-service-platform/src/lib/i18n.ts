import { cache } from "react";
import { cookies } from "next/headers";
import { dicts, type Locale } from "./dict";

export const LANG_COOKIE = "lang";

export const getLocale = cache(async (): Promise<Locale> => {
  const value = (await cookies()).get(LANG_COOKIE)?.value;
  return value === "mg" ? "mg" : "fr";
});

export async function getT() {
  const locale = await getLocale();
  return { locale, t: dicts[locale] };
}
