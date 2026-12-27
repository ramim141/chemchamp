/**
 * Lightweight Production Error Monitoring Utility
 * - Captures React ErrorBoundary crashes, window.onerror, and unhandled Promise rejections
 * - Deduplicates identical errors per session to prevent flooding
 * - Optionally forwards structured reports to VITE_ERROR_WEBHOOK_URL (e.g. Sentry relay / Discord / Slack / custom endpoint)
 */

const reportedSignatures = new Set();
const MAX_REPORTS_PER_SESSION = 10;
let reportCount = 0;
let initialized = false;

export function reportError(error, context = {}) {
  const message = String(error?.message || error || "Unknown error");
  const stack = typeof error?.stack === "string" ? error.stack.slice(0, 1200) : "";
  const signature = `${context.source || "app"}:${message.slice(0, 120)}`;

  if (reportedSignatures.has(signature) || reportCount >= MAX_REPORTS_PER_SESSION) {
    return;
  }
  reportedSignatures.add(signature);
  reportCount += 1;

  const payload = {
    app: "chemchamp",
    env: import.meta.env.MODE,
    source: context.source || "unknown",
    message,
    stack,
    url: typeof window !== "undefined" ? window.location.href : "",
    userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "",
    timestamp: new Date().toISOString(),
  };

  if (import.meta.env.DEV) {
    console.warn("[ErrorReporting]", payload);
    return;
  }

  const webhookUrl = import.meta.env.VITE_ERROR_WEBHOOK_URL?.trim();
  if (!webhookUrl) return;

  try {
    const body = JSON.stringify(payload);
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      navigator.sendBeacon(webhookUrl, new Blob([body], { type: "application/json" }));
    } else {
      fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Never let error reporting crash the app
  }
}

export function initErrorReporting() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  window.addEventListener("error", (event) => {
    if (event?.error || event?.message) {
      reportError(event.error || event.message, { source: "window.error" });
    }
  });

  window.addEventListener("unhandledrejection", (event) => {
    if (event?.reason) {
      reportError(event.reason, { source: "unhandledrejection" });
    }
  });
}
