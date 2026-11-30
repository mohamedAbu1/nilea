import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Kashier test payment",
  description: "Private test-mode checkout for AlpNile.",
  robots: { index: false, follow: false },
};

export default function TestPaymentLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
