import type { Metadata } from "next";
import { localeAlternates } from "../lib/seo";

export const metadata: Metadata = {
  title: "About AlpNile and thoughtful Egypt travel",
  description: "The thinking, care and curiosity behind AlpNile's Egypt journeys.",
  alternates: { canonical: "/about", languages: localeAlternates("/about") },
};

export default function AboutLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
