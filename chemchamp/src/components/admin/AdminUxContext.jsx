import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

const AdminToastContext = createContext({
  toast: () => {},
  success: () => {},
  error: () => {},
  info: () => {},
});

/**
 * Non-blocking floating toast system for all Admin Studio pages.
 * Replaces intrusive browser alert() popups with crisp, auto-dismissing toasts.
 */
export function AdminToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (message, type = "info", duration = 3400) => {
      if (!message) return;
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message: String(message), type }]);
      if (duration > 0) {
        window.setTimeout(() => dismiss(id), duration);
      }
    },
    [dismiss]
  );

  const api = {
    toast: pushToast,
    success: (msg, dur) => pushToast(msg, "success", dur),
    error: (msg, dur) => pushToast(msg, "error", dur ?? 4500),
    info: (msg, dur) => pushToast(msg, "info", dur),
  };

  return (
    <AdminToastContext.Provider value={api}>
      {children}

      {/* Floating Toast Stack (Bottom-Right on Desktop, Top-Center on Mobile) */}
      {toasts.length > 0 && (
        <div
          className="fixed z-[200] top-16 right-3 left-3 sm:left-auto sm:top-auto sm:bottom-5 sm:right-5 flex flex-col gap-2 sm:max-w-sm pointer-events-none"
          aria-live="polite"
        >
          {toasts.map((t) => {
            const styles =
              t.type === "success"
                ? "bg-slate-900/95 border-emerald-500/40 text-emerald-300 shadow-emerald-500/10"
                : t.type === "error"
                ? "bg-slate-900/95 border-rose-500/40 text-rose-300 shadow-rose-500/10"
                : "bg-slate-900/95 border-amber-500/40 text-amber-200 shadow-amber-500/10";
            const Icon =
              t.type === "success" ? CheckCircle2 : t.type === "error" ? AlertCircle : Info;

            return (
              <div
                key={t.id}
                className={`pointer-events-auto flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl border backdrop-blur-xl shadow-2xl text-xs font-semibold animate-in fade-in slide-in-from-bottom-2 duration-150 ${styles}`}
              >
                <Icon className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="flex-1 leading-relaxed">{t.message}</span>
                <button
                  type="button"
                  onClick={() => dismiss(t.id)}
                  className="text-slate-500 hover:text-white p-0.5 shrink-0"
                  aria-label="বন্ধ করুন"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </AdminToastContext.Provider>
  );
}

export function useAdminToast() {
  return useContext(AdminToastContext);
}

/**
 * Close any admin modal or drawer with the Escape key.
 */
export function useEscClose(isOpen, onClose) {
  useEffect(() => {
    if (!isOpen || !onClose) return;
    const handler = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, onClose]);
}
