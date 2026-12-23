"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "./language";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

type PromptKind = "install" | "ios";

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
      setDeferredPrompt(event as BeforeInstallPromptEvent);
      setKind("install");
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setKind(null);
      window.localStorage.removeItem(DISMISSAL_KEY);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    if (isIos()) setKind("ios");

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  if (!kind) return null;

  const dismiss = () => {
    window.localStorage.setItem(DISMISSAL_KEY, "1");
    setDeferredPrompt(null);
    setKind(null);
  };

  const install = async () => {
    if (!deferredPrompt) return;
    const prompt = deferredPrompt;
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
        <strong>{kind === "ios" ? t("Add AlpNile to your Home Screen") : t("Install AlpNile app")}</strong>
        <span>{kind === "ios" ? t("On iPhone, tap Share, then Add to Home Screen.") : t("Keep AlpNile ready for faster access to Egypt.")}</span>
      </div>
      {kind === "install" && <button type="button" className="pwa-install-prompt-action" onClick={() => void install()}>{t("Install")}</button>}
      <button type="button" className="pwa-install-prompt-close" onClick={dismiss} aria-label={t("Not now")}>×</button>
    </aside>
  );
}
