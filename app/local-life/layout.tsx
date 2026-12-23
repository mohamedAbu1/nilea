import type { Metadata } from "next";
import { localeAlternates } from "../lib/seo";

export const metadata: Metadata = {
  title: "Egyptian local life and objects to carry home",
  description: "Meet Egypt through local food, everyday rituals, neighbourhood stories and small experiences beyond the usual route.",
  alternates: { canonical: "/local-life", languages: localeAlternates("/local-life") },
};

export default function LocalLifeLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
