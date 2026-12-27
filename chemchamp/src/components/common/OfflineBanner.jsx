import { useState, useEffect, useRef } from "react";
import { WifiOff, Wifi } from "lucide-react";

export default function OfflineBanner() {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [showReconnected, setShowReconnected] = useState(false);
  const wasOfflineRef = useRef(false);

  useEffect(() => {
    let timer = null;

    const handleOffline = () => {
      wasOfflineRef.current = true;
      setIsOnline(false);
      setShowReconnected(false);
    };

    const handleOnline = () => {
      setIsOnline(true);
      if (wasOfflineRef.current) {
        wasOfflineRef.current = false;
        setShowReconnected(true);
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          setShowReconnected(false);
        }, 3500);
      }
    };

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);

    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
      if (timer) clearTimeout(timer);
    };
  }, []);

  if (isOnline && !showReconnected) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed top-3 left-1/2 -translate-x-1/2 z-[120] w-[calc(100%-1.5rem)] max-w-md px-3.5 py-2.5 rounded-xl border shadow-2xl backdrop-blur-md flex items-center gap-2.5 text-xs font-semibold transition-all ${
        !isOnline
          ? "bg-amber-950/95 border-amber-500/40 text-amber-200"
          : "bg-emerald-950/95 border-emerald-500/40 text-emerald-200"
      }`}
    >
      {!isOnline ? (
        <>
          <WifiOff className="w-4 h-4 shrink-0 text-amber-400" />
          <span className="leading-snug">
            ইন্টারনেট সংযোগ বিচ্ছিন্ন! সংযোগ ফিরলে আপনার অগ্রগতি অটো-সিঙ্ক হবে।
          </span>
        </>
      ) : (
        <>
          <Wifi className="w-4 h-4 shrink-0 text-emerald-400" />
          <span className="leading-snug">
            ইন্টারনেট সংযোগ ফিরে এসেছে! ডেটা সিঙ্ক হচ্ছে...
          </span>
        </>
      )}
    </div>
  );
}
