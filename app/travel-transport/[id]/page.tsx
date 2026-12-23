import type { Metadata } from "next";
import { notFound } from "next/navigation";
import VehicleDetailClient from "./vehicle-detail-client";
import { getVehicle, vehicles } from "../vehicle-data";
import { absoluteUrl, localeAlternates, serializeJsonLd, truncateSeoText } from "../../lib/seo";

export function generateStaticParams() {
  return vehicles.map((vehicle) => ({ id: vehicle.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const vehicle = getVehicle(id);
  if (!vehicle) return { title: "Vehicle not found" };
  const description = truncateSeoText(`${vehicle.description} Request this vehicle for your Egypt route with AlpNile.`);
  return {
    title: vehicle.name,
    description,
    alternates: { canonical: `/travel-transport/${encodeURIComponent(id)}`, languages: localeAlternates(`/travel-transport/${encodeURIComponent(id)}`) },
    openGraph: { type: "website", title: vehicle.name, description, url: `/travel-transport/${encodeURIComponent(id)}`, images: vehicle.images[0] ? [{ url: vehicle.images[0].src, alt: vehicle.name }] : undefined },
  };
}

export default async function VehicleDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const vehicle = getVehicle(id);
  if (!vehicle) notFound();
  const description = truncateSeoText(`${vehicle.description} Request this vehicle for your Egypt route with AlpNile.`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Vehicle",
    "@id": absoluteUrl(`/travel-transport/${encodeURIComponent(id)}`),
    name: vehicle.name,
    description,
    image: vehicle.images.map((image) => absoluteUrl(image.src)),
    brand: { "@type": "Brand", name: "AlpNile" },
    vehicleConfiguration: vehicle.category,
    offers: {
      "@type": "Offer",
      price: vehicle.price,
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      url: absoluteUrl(`/travel-transport/${encodeURIComponent(id)}`),
    },
  };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
    <VehicleDetailClient vehicle={vehicle} />
  </>;
}
