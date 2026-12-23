"use client";

import { useEffect, useRef, useState } from "react";
import { useLanguage } from "./language";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

type PromptKind = "install" | "ios" | "manual";

const DISMISSAL_KEY = "alpnile-pwa-install-dismissed";

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches
    || (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function isIos() {
  return /iPad|iPhone|iPod/.test(window.navigator.userAgent)
    || (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
}

export default function PwaInstallPrompt() {
  const { t } = useLanguage();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [kind, setKind] = useState<PromptKind | null>(null);
  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const registerServiceWorker = async () => {
      if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
      try {
        await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
      } catch (error) {
        console.warn("AlpNile service worker registration failed", error);
      }
    };

    void registerServiceWorker();

    if (isStandalone() || window.localStorage.getItem(DISMISSAL_KEY) === "1") return undefined;

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      const prompt = event as BeforeInstallPromptEvent;
      deferredPromptRef.current = prompt;
      setDeferredPrompt(prompt);
      setKind("install");
    };

    const handleAppInstalled = () => {
      deferredPromptRef.current = null;
      setDeferredPrompt(null);
      setKind(null);
      window.localStorage.removeItem(DISMISSAL_KEY);
    };

    const handleInstallRequest = () => {
      const prompt = deferredPromptRef.current;
      if (prompt) {
        deferredPromptRef.current = null;
        setDeferredPrompt(null);
        setKind(null);
        void (async () => {
          await prompt.prompt();
          const choice = await prompt.userChoice;
          if (choice.outcome === "dismissed") window.localStorage.setItem(DISMISSAL_KEY, "1");
        })();
        return;
      }
      setKind(isIos() ? "ios" : "manual");
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    window.addEventListener("alpnile:request-install", handleInstallRequest);

    if (isIos()) setKind("ios");

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
      window.removeEventListener("alpnile:request-install", handleInstallRequest);
    };
  }, []);

  if (!kind) return null;

  const dismiss = () => {
    window.localStorage.setItem(DISMISSAL_KEY, "1");
    deferredPromptRef.current = null;
    setDeferredPrompt(null);
    setKind(null);
  };

  const install = async () => {
    if (!deferredPrompt) return;
    const prompt = deferredPrompt;
    deferredPromptRef.current = null;
    setDeferredPrompt(null);
    setKind(null);
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice.outcome === "dismissed") window.localStorage.setItem(DISMISSAL_KEY, "1");
  };

  return (
    <aside className="pwa-install-prompt" role="dialog" aria-label={t("Install AlpNile app")}>
      <div className="pwa-install-prompt-mark" aria-hidden="true">✦</div>
      <div className="pwa-install-prompt-copy">
        <strong>{kind === "ios" ? t("Add AlpNile to your Home Screen") : kind === "manual" ? t("Add AlpNile from your browser menu") : t("Install AlpNile app")}</strong>
        <span>{kind === "ios" ? t("On iPhone, tap Share, then Add to Home Screen.") : kind === "manual" ? t("Choose Add to Home Screen to install AlpNile.") : t("Keep AlpNile ready for faster access to Egypt.")}</span>
      </div>
      {kind === "install" && <button type="button" className="pwa-install-prompt-action" onClick={() => void install()}>{t("Install")}</button>}
      <button type="button" className="pwa-install-prompt-close" onClick={dismiss} aria-label={t("Not now")}>×</button>
    </aside>
  );
}
