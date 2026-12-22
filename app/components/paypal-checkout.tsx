"use client";

import { useEffect, useId, useState } from "react";

type PayPalButtonInstance = {
  isEligible?: () => boolean;
  render: (selector: string) => Promise<void>;
};

type PayPalNamespace = {
  Buttons: (options: {
    style?: { layout?: "vertical"; color?: "gold"; shape?: "rect"; label?: "paypal" };
    createOrder: () => Promise<string>;
    onApprove: (data: { orderID: string }) => Promise<void>;
    onCancel?: () => void;
    onError?: (error: unknown) => void;
  }) => PayPalButtonInstance;
};

declare global {
  interface Window {
    paypal?: PayPalNamespace;
    __alpnilePayPalSdk?: Promise<void>;
  }
}

function loadPayPalSdk(clientId: string) {
  if (typeof window === "undefined") return Promise.reject(new Error("PayPal is only available in the browser."));
  if (window.paypal) return Promise.resolve();
  if (window.__alpnilePayPalSdk) return window.__alpnilePayPalSdk;

  window.__alpnilePayPalSdk = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-alpnile-paypal-sdk="true"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("PayPal could not load.")), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}&currency=USD&intent=capture&components=buttons`;
    script.async = true;
    script.dataset.alpnilePaypalSdk = "true";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("PayPal could not load."));
    document.head.appendChild(script);
  });
  return window.__alpnilePayPalSdk;
}

export function PayPalCheckout({
  bookingId,
  tourSlug,
  onSuccess,
}: {
  bookingId: string;
  tourSlug: string;
  onSuccess: (result: { orderId: string; captureId?: string | null }) => void;
}) {
  const clientId = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID?.trim() ?? "";
  const containerId = `paypal-button-${useId().replace(/:/g, "")}`;
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "capturing" | "error">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!clientId) {
      setStatus("error");
      setError("PayPal is not configured yet. Add NEXT_PUBLIC_PAYPAL_CLIENT_ID to the public environment.");
      return;
    }

    let active = true;
    setStatus("loading");
    setError("");
    void loadPayPalSdk(clientId)
      .then(() => {
        if (!active || !window.paypal) return;
        const buttons = window.paypal.Buttons({
          style: { layout: "vertical", color: "gold", shape: "rect", label: "paypal" },
          createOrder: async () => {
            const response = await fetch("/api/payments/paypal/create-order", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              credentials: "same-origin",
              body: JSON.stringify({ bookingId, tourSlug }),
            });
            const result = await response.json().catch(() => null) as { id?: string; error?: string } | null;
            if (!response.ok || !result?.id) throw new Error(result?.error || "PayPal could not create the order.");
            return result.id;
          },
          onApprove: async (data) => {
            if (!active) return;
            setStatus("capturing");
            const response = await fetch("/api/payments/paypal/capture-order", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              credentials: "same-origin",
              body: JSON.stringify({ bookingId, orderId: data.orderID }),
            });
            const result = await response.json().catch(() => null) as { data?: { orderId?: string; captureId?: string | null }; error?: string } | null;
            if (!response.ok || !result?.data?.orderId) throw new Error(result?.error || "PayPal could not confirm the payment.");
            onSuccess({ orderId: result.data.orderId, captureId: result.data.captureId });
          },
          onCancel: () => {
            if (active) setStatus("ready");
          },
          onError: (value) => {
            if (!active) return;
            setStatus("error");
            setError(value instanceof Error ? value.message : "PayPal could not complete the payment.");
          },
        });

        if (buttons.isEligible && !buttons.isEligible()) {
          setStatus("error");
          setError("PayPal is not available for this browser or account.");
          return;
        }
        void buttons.render(`#${containerId}`).then(() => {
          if (active) setStatus("ready");
        }).catch((value: unknown) => {
          if (!active) return;
          setStatus("error");
          setError(value instanceof Error ? value.message : "PayPal could not render the payment button.");
        });
      })
      .catch((value: unknown) => {
        if (!active) return;
        setStatus("error");
        setError(value instanceof Error ? value.message : "PayPal could not load.");
      });

    return () => { active = false; };
  }, [bookingId, clientId, containerId, onSuccess, tourSlug]);

  return (
    <div className="paypal-checkout-box">
      <div id={containerId} className="paypal-button-container" />
      {status === "loading" && <p className="paypal-checkout-status" role="status">Loading PayPal securely…</p>}
      {status === "capturing" && <p className="paypal-checkout-status" role="status">Confirming your payment…</p>}
      {error && <p className="tour-detail-error" role="alert">{error}</p>}
    </div>
  );
}

