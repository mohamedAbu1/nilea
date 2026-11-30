import { createHmac, timingSafeEqual } from "node:crypto";

const DEFAULT_TEST_API_BASE_URL = "https://test-api.kashier.io";

type KashierConfig = {
  apiKey: string;
  secretKey: string;
  merchantId: string;
  apiBaseUrl: string;
};

export type KashierPaymentSession = {
  sessionId: string;
  sessionUrl: string;
  order: string;
};

export function getKashierTestConfig(): KashierConfig {
  const apiKey = process.env.KASHIER_TEST_API_KEY?.trim();
  const secretKey = process.env.KASHIER_TEST_SECRET_KEY?.trim();
  const merchantId = process.env.KASHIER_TEST_MERCHANT_ID?.trim();

  if (!apiKey || !secretKey || !merchantId) {
    throw new Error("Kashier test credentials are not configured on the server.");
  }

  return {
    apiKey,
    secretKey,
    merchantId,
    apiBaseUrl: (process.env.KASHIER_TEST_API_BASE_URL || DEFAULT_TEST_API_BASE_URL).replace(/\/$/, ""),
  };
}
export function resolveTestSiteUrl(request: Request) {
  const requestOrigin = request.headers.get("origin") || new URL(request.url).origin;
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

  // During local development, the browser origin keeps merchantRedirect on localhost
  // even when .env.local contains the production site URL.
  if (process.env.NODE_ENV === "development") return requestOrigin.replace(/\/$/, "");
  return (configuredUrl || requestOrigin).replace(/\/$/, "");
}

export function verifyKashierWebhookSignature(payload: unknown, receivedSignature: string | null, paymentApiKey: string) {
  if (!receivedSignature || !payload || typeof payload !== "object") return false;

  const root = payload as { data?: unknown };
  if (!root.data || typeof root.data !== "object") return false;

  const data = root.data as Record<string, unknown>;
  const signatureKeys = Array.isArray(data.signatureKeys)
    ? data.signatureKeys.filter((key): key is string => typeof key === "string").sort()
    : [];

  if (!signatureKeys.length) return false;

  const signaturePayload = signatureKeys
    .map((key) => `${key}=${encodeURIComponent(String(data[key] ?? ""))}`)
    .join("&");
  const expected = createHmac("sha256", paymentApiKey).update(signaturePayload).digest("hex");

  const received = Buffer.from(receivedSignature, "utf8");
  const expectedBuffer = Buffer.from(expected, "utf8");
  return received.length === expectedBuffer.length && timingSafeEqual(received, expectedBuffer);
}

