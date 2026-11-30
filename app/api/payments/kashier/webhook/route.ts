import { getKashierTestConfig, verifyKashierWebhookSignature } from "../../../../lib/kashier";

export async function POST(request: Request) {
  const rawBody = await request.text();
  let payload: unknown;

  try {
    payload = JSON.parse(rawBody);
  } catch {
    return new Response(null, { status: 400 });
  }

  try {
    const config = getKashierTestConfig();
    const valid = verifyKashierWebhookSignature(payload, request.headers.get("x-kashier-signature"), config.apiKey);
    return new Response(null, { status: valid ? 200 : 401 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
