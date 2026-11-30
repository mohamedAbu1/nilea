"use client";

import { useEffect, useState, type FormEvent } from "react";

type SessionState = {
  sessionId: string;
  sessionUrl: string;
  order: string;
};

type VerificationState = {
  status?: string;
  data?: { status?: string; amount?: string; currency?: string; merchantOrderId?: string };
};

export default function TestPaymentPage() {
  const [email, setEmail] = useState("");
  const [amount, setAmount] = useState("10");
  const [session, setSession] = useState<SessionState | null>(null);
  const [verification, setVerification] = useState<VerificationState | null>(null);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!session) return;

    let active = true;
    const handleMessage = async (event: MessageEvent) => {
      if (event.origin !== "https://payments.kashier.io" || !event.data || typeof event.data !== "object") return;

      const message = event.data.message;
      if (message === "contentLoaded") {
        setStatus("checkout-ready");
      } else if (message === "closeIframe") {
        setStatus("checkout-closed");
      } else if (message === "paymentSuccess") {
        setStatus("verifying");
        const response = await fetch(`/api/payments/kashier/verify?sessionId=${encodeURIComponent(session.sessionId)}`, { cache: "no-store" });
        const result = (await response.json().catch(() => null)) as VerificationState | { error?: string } | null;
        if (!active) return;
        if (!response.ok || !result || "error" in result) {
          setError((result && "error" in result && result.error) || "The payment was not verified yet.");
          setStatus("error");
          return;
        }
        setVerification(result as VerificationState);
        setStatus("verified");
      } else if (message === "urlRedirection") {
        const redirectUrl = event.data.params?.redirectUrl;
        if (typeof redirectUrl !== "string") return;
        const target = new URL(redirectUrl, window.location.origin);
        if (target.origin === window.location.origin) window.location.assign(target.toString());
      }
    };

    window.addEventListener("message", handleMessage);
    return () => {
      active = false;
      window.removeEventListener("message", handleMessage);
    };
  }, [session]);

  const createSession = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setVerification(null);
    setStatus("creating");

    try {
      const response = await fetch("/api/payments/kashier/create-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount, email }),
      });
      const result = (await response.json().catch(() => null)) as SessionState & { error?: string } | null;
      if (!response.ok || !result?.sessionUrl || !result.sessionId) throw new Error(result?.error || "Could not create a test payment session.");
      setSession({ sessionId: result.sessionId, sessionUrl: result.sessionUrl, order: result.order });
      setStatus("loading-checkout");
    } catch (value) {
      setError(value instanceof Error ? value.message : "Could not create a test payment session.");
      setStatus("error");
    }
  };

  const reset = () => {
    setSession(null);
    setVerification(null);
    setError("");
    setStatus("idle");
  };

  const verifiedStatus = verification?.data?.status || verification?.status || "UNKNOWN";

  return (
    <main className="kashier-test-page">
      <div className="kashier-test-orbit kashier-test-orbit-one" aria-hidden="true" />
      <div className="kashier-test-orbit kashier-test-orbit-two" aria-hidden="true" />
      <section className="kashier-test-shell" aria-labelledby="kashier-test-title">
        <div className="kashier-test-heading">
          <div>
            <p className="kashier-test-eyebrow">ALPNILE / KASHIER TEST MODE</p>
            <h1 id="kashier-test-title">Test a payment safely.</h1>
            <p>Create a Kashier test session in EGP and verify the result on the server. No real money moves in test mode.</p>
          </div>
          <span className="kashier-test-badge">TEST</span>
        </div>

        {!session ? (
          <form className="kashier-test-form" onSubmit={createSession}>
            <label>
              Test amount (EGP)
              <input value={amount} onChange={(event) => setAmount(event.target.value)} inputMode="decimal" min="0.01" step="0.01" required />
            </label>
            <label>
              Customer email
              <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" autoComplete="email" placeholder="customer@example.com" required />
            </label>
            <button className="kashier-test-button" type="submit" disabled={status === "creating"}>
              {status === "creating" ? "Preparing checkout…" : "Open test checkout"}
            </button>
            {error && <p className="kashier-test-error" role="alert">{error}</p>}
          </form>
        ) : (
          <div className="kashier-test-checkout-wrap">
            <div className="kashier-test-status" role="status">
              <span>{status === "verified" ? `Verified: ${verifiedStatus}` : status.replaceAll("-", " ")}</span>
              <small>Order: {session.order}</small>
            </div>
            <iframe className="kashier-test-frame" title="Kashier test checkout" src={session.sessionUrl} allow="payment *" />
            {status === "verifying" && <p className="kashier-test-note">Payment response received. Confirming it with Kashier…</p>}
            {status === "verified" && <p className="kashier-test-success">The server confirmed the test session. Check the Kashier test dashboard for the transaction.</p>}
            {error && <p className="kashier-test-error" role="alert">{error}</p>}
            <button className="kashier-test-secondary" type="button" onClick={reset}>Start another test</button>
          </div>
        )}

        <aside className="kashier-test-help">
          <strong>Test card</strong>
          <span>5123 4500 0000 0008</span>
          <span>Expiry: 06/25 · CVV: 100</span>
          <small>Use only Kashier test credentials and test card data here.</small>
        </aside>
      </section>
    </main>
  );
}
