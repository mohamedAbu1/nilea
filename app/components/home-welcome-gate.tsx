"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * A light first-visit introduction. It deliberately does not block the page,
 * trap focus, or prevent a visitor from reaching the main navigation and hero.
 */
export function HomeWelcomeGate() {
  const pathname = usePathname() || "/";
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (pathname !== "/") {
      setIsVisible(false);
      return;
    }
    try {
      setIsVisible(window.localStorage.getItem("alpnile-welcome-seen") !== "true");
    } catch {
      setIsVisible(false);
    }
  }, [pathname]);

  if (!isVisible || pathname !== "/") return null;

  const dismiss = () => {
    try {
      window.localStorage.setItem("alpnile-welcome-seen", "true");
    } catch {
      // Storage restrictions should never prevent dismissal.
    }
    setIsVisible(false);
  };

  return (
    <aside className="home-welcome-strip" aria-label="Welcome to AlpNile">
      <span className="home-welcome-strip-mark" aria-hidden="true">✦</span>
      <p><strong>Welcome to AlpNile.</strong> Thoughtful routes, stays and local moments across Egypt.</p>
      <a href="#categories" onClick={dismiss}>Explore the collection</a>
      <button type="button" onClick={dismiss} aria-label="Dismiss welcome message">×</button>
    </aside>
  );
}
