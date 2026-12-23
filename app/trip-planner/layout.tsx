import type { Metadata } from "next";
import { localeAlternates } from "../lib/seo";

export const metadata: Metadata = {
  title: "Plan a personalized Egypt trip",
  description: "Shape a personalized Egypt itinerary around your time, pace and curiosity.",
  alternates: { canonical: "/trip-planner", languages: localeAlternates("/trip-planner") },
};

export default function TripPlannerLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
