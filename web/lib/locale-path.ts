import { routing } from "@/i18n/routing";

/** Build a URL path for a locale. The default locale has no prefix ("as-needed" routing). */
export function localePath(locale: string, path: string): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  if (locale === routing.defaultLocale) return clean;
  return clean === "/" ? `/${locale}` : `/${locale}${clean}`;
}

/** Remove a leading locale segment from a pathname, whatever the locale. */
export function stripLocale(pathname: string): string {
  const match = pathname.match(new RegExp(`^/(${routing.locales.join("|")})(?=/|$)`));
  const rest = match ? pathname.slice(match[0].length) : pathname;
  return rest === "" ? "/" : rest;
}
