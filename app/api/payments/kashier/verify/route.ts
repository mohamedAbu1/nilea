import { getKashierTestConfig } from "../../../../lib/kashier";

export async function GET(request: Request) {
  const sessionId = new URL(request.url).searchParams.get("sessionId")?.trim();
  if (!sessionId || !/^[a-zA-Z0-9_-]+$/.test(sessionId)) {
    return Response.json({ error: "A valid Kashier session ID is required." }, { status: 400 });
  }

  try {
    const config = getKashierTestConfig();
    const response = await fetch(`${config.apiBaseUrl}/v3/payment/sessions/${encodeURIComponent(sessionId)}/payment`, {
      headers: { Authorization: config.secretKey },
      cache: "no-store",
    });
    const result = await response.json().catch(() => null);
    return Response.json(result ?? { error: "Kashier returned an unreadable response." }, { status: response.ok ? 200 : response.status });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not verify the Kashier session.";
    return Response.json({ error: message }, { status: 503 });
  }
}
