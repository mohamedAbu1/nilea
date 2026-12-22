import "server-only";

import { randomUUID } from "node:crypto";

type PayPalApiResponse = {
  id?: unknown;
  status?: unknown;
  message?: unknown;
  name?: unknown;
  access_token?: unknown;
  details?: Array<{ description?: unknown; issue?: unknown }>;
  purchase_units?: Array<{
    reference_id?: unknown;
    custom_id?: unknown;
    amount?: { currency_code?: unknown; value?: unknown };
    payments?: { captures?: Array<{ id?: unknown; status?: unknown; amount?: { currency_code?: unknown; value?: unknown } }> };
  }>;
};

function getPayPalBaseUrl() {
  return process.env.PAYPAL_ENV?.trim().toLowerCase() === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";
}

function getPayPalCredentials() {
  const clientId = process.env.PAYPAL_CLIENT_ID?.trim();
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) throw new Error("PayPal is not configured. Add PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET to the server environment.");
  return { clientId, clientSecret };
}

async function getAccessToken() {
  const { clientId, clientSecret } = getPayPalCredentials();
  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const response = await fetch(`${getPayPalBaseUrl()}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "Accept-Language": "en_US",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });
  const result = await response.json().catch(() => null) as PayPalApiResponse | null;
  if (!response.ok || typeof result?.access_token !== "string") {
    throw new Error("PayPal authentication failed. Check the PayPal credentials and environment.");
  }
  return result.access_token;
}

function getApiError(result: PayPalApiResponse | null, fallback: string) {
  const detail = result?.details?.find((item) => typeof item.description === "string" || typeof item.issue === "string");
  if (typeof detail?.description === "string") return detail.description;
  if (typeof detail?.issue === "string") return detail.issue;
  if (typeof result?.message === "string") return result.message;
  if (typeof result?.name === "string") return result.name;
  return fallback;
}

async function paypalRequest(path: string, init: RequestInit = {}) {
  const accessToken = await getAccessToken();
  const response = await fetch(`${getPayPalBaseUrl()}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
      Prefer: "return=representation",
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });
  const result = await response.json().catch(() => null) as PayPalApiResponse | null;
  if (!response.ok) throw new Error(getApiError(result, "PayPal could not complete the payment request."));
  return result ?? {};
}

export async function createPayPalOrder(input: {
  amount: number;
  currency: string;
  description: string;
  bookingId: string;
}) {
  const result = await paypalRequest("/v2/checkout/orders", {
    method: "POST",
    headers: { "PayPal-Request-Id": randomUUID() },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [{
        reference_id: input.bookingId,
        custom_id: input.bookingId,
        description: input.description.slice(0, 127),
        amount: { currency_code: input.currency, value: input.amount.toFixed(2) },
      }],
    }),
  });
  if (typeof result.id !== "string") throw new Error("PayPal returned an invalid order.");
  return result;
}

export async function getPayPalOrder(orderId: string) {
  return paypalRequest(`/v2/checkout/orders/${encodeURIComponent(orderId)}`, { method: "GET" });
}

export async function capturePayPalOrder(orderId: string) {
  return paypalRequest(`/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
    method: "POST",
    headers: { "PayPal-Request-Id": randomUUID() },
    body: "{}",
  });
}

export function getPayPalCapture(result: PayPalApiResponse) {
  return result.purchase_units?.[0]?.payments?.captures?.[0] ?? null;
}

