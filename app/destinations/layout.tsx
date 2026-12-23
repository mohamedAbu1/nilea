import type { Metadata } from "next";
import { localeAlternates } from "../lib/seo";

export const metadata: Metadata = {
  title: "Egypt destinations, from Cairo to the Nile",
  description: "Explore seven unforgettable Egyptian destinations, from Cairo and the Nile to the Mediterranean and Red Sea.",
  alternates: { canonical: "/destinations", languages: localeAlternates("/destinations") },
};

export default function DestinationsLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
