import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBazaarProduct, getBazaarSlugs, getProductGallery } from "../catalog";
import { absoluteUrl, localeAlternates, serializeJsonLd, truncateSeoText } from "../../lib/seo";
import ProductDetailClient from "./product-detail-client";

export async function generateStaticParams() {
  return getBazaarSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = getBazaarProduct(slug);
  const description = product ? truncateSeoText(product.description) : "Explore a handmade object from the AlpNile bazaar.";
  return {
    title: product?.name ?? "Product details",
    description,
    alternates: { canonical: `/market/${encodeURIComponent(slug)}`, languages: localeAlternates(`/market/${encodeURIComponent(slug)}`) },
    openGraph: product ? { type: "website", title: product.name, description, url: `/market/${encodeURIComponent(slug)}`, images: [{ url: product.image, alt: product.name }] } : undefined,
  };
}

export default async function BazaarProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = getBazaarProduct(slug);
  if (!product) notFound();
  const description = truncateSeoText(product.description);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": absoluteUrl(`/market/${encodeURIComponent(slug)}`),
    name: product.name,
    description,
    image: [absoluteUrl(product.image)],
    category: product.category,
    material: product.material,
    brand: { "@type": "Brand", name: "AlpNile" },
    offers: {
      "@type": "Offer",
      price: product.price,
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      url: absoluteUrl(`/market/${encodeURIComponent(slug)}`),
    },
  };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
    <ProductDetailClient product={product} gallery={getProductGallery(product.slug)} />
  </>;
}
