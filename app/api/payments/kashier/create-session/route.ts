import { randomUUID } from "node:crypto";
import { getKashierTestConfig, resolveTestSiteUrl } from "../../../../lib/kashier";

type CreateSessionBody = {
  amount?: unknown;
  email?: unknown;
  description?: unknown;
  returnPath?: unknown;
};

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}
export async function POST(request: Request) {
  let body: CreateSessionBody;
  try {
    body = (await request.json()) as CreateSessionBody;
  } catch {
    return jsonError("Invalid request body.", 400);
  }

  const amount = typeof body.amount === "number" ? body.amount : Number(body.amount);
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const requestedDescription = typeof body.description === "string" ? body.description.trim().replace(/[\r\n]+/g, " ").slice(0, 120) : "";
  const requestedReturnPath = typeof body.returnPath === "string" ? body.returnPath.trim() : "";
  const returnPath = requestedReturnPath.startsWith("/") && !requestedReturnPath.startsWith("//") ? requestedReturnPath : "/test-payment";

  if (!Number.isFinite(amount) || amount < 0.01 || amount > 1000000) {
    return jsonError("Enter a test amount between 0.01 and 1,000,000 EGP.", 400);
  }

  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return jsonError("Enter a valid customer email.", 400);
  }

  try {
    const config = getKashierTestConfig();
    const order = `ALPNILE-TEST-${Date.now()}-${randomUUID().slice(0, 8).toUpperCase()}`;
    const webhookUrl = process.env.KASHIER_TEST_WEBHOOK_URL?.trim();
    const payload = {
      amount: amount.toFixed(2),
      currency: "EGP",
      order,
      merchantRedirect: `${resolveTestSiteUrl(request)}${returnPath}`,
      display: "en",
      type: "one-time",
      allowedMethods: "card,wallet",
      merchantId: config.merchantId,
      description: requestedDescription || `AlpNile test payment ${order}`,
      customer: { email, reference: order },
      enable3DS: true,
      ...(webhookUrl?.startsWith("https://") ? { serverWebhook: webhookUrl } : {}),
    };

    const response = await fetch(`${config.apiBaseUrl}/v3/payment/sessions`, {
      method: "POST",
      headers: {
        Authorization: config.secretKey,
        "api-key": config.apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    const result = (await response.json().catch(() => null)) as { sessionUrl?: unknown; _id?: unknown; message?: unknown } | null;
    if (!response.ok || typeof result?.sessionUrl !== "string" || typeof result?._id !== "string") {
      return jsonError(typeof result?.message === "string" ? result.message : "Kashier could not create the test payment session.", response.ok ? 502 : response.status);
    }

    return Response.json({ sessionId: result._id, sessionUrl: result.sessionUrl, order });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Kashier test mode is not configured.";
    return jsonError(message, 503);
  }
}

