"use client";

import Script from "next/script";

interface SnapPayCallbacks {
  readonly onSuccess?: () => void;
  readonly onPending?: () => void;
  readonly onError?: () => void;
  readonly onClose?: () => void;
}

declare global {
  interface Window {
    snap?: {
      pay: (token: string, callbacks?: SnapPayCallbacks) => void;
    };
  }
}

interface MidtransSnapScriptProps {
  readonly clientKey: string;
  readonly isProduction: boolean;
}

/**
 * Loads Midtrans Snap.js so payments open cleanly inside an embedded popup
 * on our own storefront domain without redirecting customers away.
 */
export function MidtransSnapScript({
  clientKey,
  isProduction,
}: MidtransSnapScriptProps) {
  if (!clientKey) return null;

  const src = isProduction
    ? "https://app.midtrans.com/snap/snap.js"
    : "https://app.sandbox.midtrans.com/snap/snap.js";

  return (
    <Script
      src={src}
      data-client-key={clientKey}
      strategy="afterInteractive"
    />
  );
}

export function openMidtransSnapPopup(
  snapToken: string | undefined | null,
  callbacks: SnapPayCallbacks
): boolean {
  if (!snapToken || typeof window === "undefined" || !window.snap?.pay) {
    return false;
  }
  window.snap.pay(snapToken, callbacks);
  return true;
}
