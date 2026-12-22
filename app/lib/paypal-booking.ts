import "server-only";

import { getTourDetail } from "./tour-details";

const supportedCurrencies = new Set(["USD", "EUR", "GBP", "AUD", "CAD", "JPY"]);

export function normalizeBookingDate(value: string | Date | null | undefined) {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? "" : value.toISOString().slice(0, 10);
  }
  const text = String(value ?? "").trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString().slice(0, 10);
}

function getDailyPrice(tour: { priceFrom: number; slug: string }, date: string) {
  const seed = [...`${tour.slug}:${date}`].reduce((total, character) => total + character.charCodeAt(0), 0);
  return Math.max(0, tour.priceFrom + ((seed % 3) - 1) * 5);
}

export function getPayPalBookingSummary(tourSlug: string, startDate: string, guests: number) {
  const tour = getTourDetail(tourSlug);
  if (!tour) throw new Error("The selected experience could not be found.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) throw new Error("A valid booking date is required.");
  if (!Number.isInteger(guests) || guests < 1 || guests > 8) throw new Error("The number of guests is invalid.");

  const currency = tour.currency.trim().toUpperCase();
  if (!supportedCurrencies.has(currency)) throw new Error(`PayPal does not support ${currency} for this experience.`);

  const baseAmount = getDailyPrice(tour, startDate) * guests;
  const serviceFee = Math.round(baseAmount * 0.05);
  return {
    tour,
    currency,
    amount: baseAmount + serviceFee,
    baseAmount,
    serviceFee,
  };
}

export function amountsMatch(left: unknown, right: number) {
  return typeof left === "string" && Number.isFinite(Number(left)) && Math.abs(Number(left) - right) < 0.005;
}

