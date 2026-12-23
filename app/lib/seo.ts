export const SITE_URL = "https://alpnile.com";
export const SITE_NAME = "AlpNile";
export const SITE_DESCRIPTION =
  "Plan thoughtful Egypt journeys with AlpNile: local experiences, Nile stays, private cars, destinations and direct support.";
export const SITE_SOCIAL_IMAGE = "/alpnile-social-cover.webp";

export const SITE_KEYWORDS = [
  "Egypt travel",
  "Egypt tours",
  "Nile cruises",
  "Luxor tours",
  "Aswan tours",
  "Cairo experiences",
  "Egypt stays",
  "Egypt villas",
  "private cars in Egypt",
  "AlpNile",
] as const;

export const SITE_SOCIAL_LINKS = [
  "https://www.instagram.com/alpnile/",
  "https://www.facebook.com/profile.php?id=61596060581090",
  "https://www.tiktok.com/@alpnile",
] as const;

export const SITE_LOCALES = ["en", "ar", "es", "fr", "it", "zh", "de", "pl", "cs"] as const;
export type SiteLocale = (typeof SITE_LOCALES)[number];

export function localeAlternates(path: string) {
  return Object.fromEntries(SITE_LOCALES.map((locale) => [locale, locale === "en" ? path : `/${locale}${path === "/" ? "" : path}`]));
}

export function absoluteUrl(path: string) {
  return new URL(path, SITE_URL).toString();
}

/** Remove markup and whitespace that should never reach a meta tag or JSON-LD field. */
export function cleanSeoText(value: string) {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

/** Keep search snippets readable without cutting a word in half. */
export function truncateSeoText(value: string, maxLength = 155) {
  const clean = cleanSeoText(value);
  if (clean.length <= maxLength) return clean;
  const shortened = clean.slice(0, maxLength - 1).replace(/\s+\S*$/, "").trim();
  return `${shortened}…`;
}

export function serializeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
