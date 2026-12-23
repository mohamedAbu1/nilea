import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTourDetail, getTourSlugs } from "../../lib/tour-details";
import { absoluteUrl, localeAlternates, serializeJsonLd, truncateSeoText } from "../../lib/seo";
import TourDetailClient from "./tour-detail-client";

export async function generateStaticParams() {
  return getTourSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const tour = getTourDetail(slug);
  const description = tour ? truncateSeoText(tour.description) : "Explore a considered Egypt journey with AlpNile.";
  return {
    title: tour ? truncateSeoText(tour.name, 58) : "Journey details",
    description,
    alternates: { canonical: `/tours-experiences/${encodeURIComponent(slug)}`, languages: localeAlternates(`/tours-experiences/${encodeURIComponent(slug)}`) },
    openGraph: tour ? { type: "article", title: tour.name, description, url: `/tours-experiences/${encodeURIComponent(slug)}`, images: [{ url: tour.image, alt: tour.name }] } : undefined,
  };
}

export default async function TourDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tour = getTourDetail(slug);
  if (!tour) notFound();
  const description = truncateSeoText(tour.description);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    "@id": absoluteUrl(`/tours-experiences/${encodeURIComponent(slug)}`),
    name: tour.name,
    description,
    image: [absoluteUrl(tour.image)],
    touristType: "Cultural and leisure travelers",
    provider: { "@type": "TravelAgency", name: "AlpNile", url: absoluteUrl("/") },
    itinerary: tour.itinerary.flatMap((day) => day.activities.map((activity) => activity.title)),
    offers: {
      "@type": "Offer",
      price: tour.priceFrom,
      priceCurrency: tour.currency,
      availability: "https://schema.org/InStock",
      url: absoluteUrl(`/tours-experiences/${encodeURIComponent(slug)}`),
    },
  };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
    <TourDetailClient tour={tour} />
  </>;
}
