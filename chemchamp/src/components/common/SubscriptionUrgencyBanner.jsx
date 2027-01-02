import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Crown, Clock, Sparkles, X, ArrowRight } from "lucide-react";
import { useSubscription } from "../../context/SubscriptionContext";

const DISMISS_KEY = "chemchamp_urgency_banner_dismissed";

export default function SubscriptionUrgencyBanner() {
  const location = useLocation();
  const { paywallEnabled, isPaidPro, isProExpired, isTrial, daysLeft } = useSubscription();
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      return false;
    }
  });

  if (!paywallEnabled || dismissed || location.pathname === "/pricing") {
    return null;
  }

  let variant = null;
  if (isProExpired) {
    variant = {
      style: "bg-rose-950/85 border-rose-500/30 text-rose-100",
      icon: Crown,
      iconColor: "text-rose-400",
      text: "PRO মেয়াদ শেষ হয়েছে — সব ফিচার চালু রাখতে রিনিউ করুন।",
      cta: "রিনিউ",
    };
  } else if (isPaidPro && daysLeft !== null && daysLeft <= 5) {
    variant = {
      style: "bg-amber-950/85 border-amber-500/30 text-amber-100",
      icon: Clock,
      iconColor: "text-amber-400",
      text: `PRO মেয়াদ আর ${daysLeft} দিন বাকি — এখনই রিনিউ করুন।`,
      cta: "রিনিউ",
    };
  } else if (isTrial && daysLeft !== null && daysLeft <= 3) {
    variant = {
      style: "bg-emerald-950/85 border-emerald-500/30 text-emerald-100",
      icon: Sparkles,
      iconColor: "text-emerald-400",
      text: `ফ্রি ট্রায়ালের আর ${daysLeft} দিন বাকি — আনলিমিটেড অ্যাক্সেসে PRO নিন।`,
      cta: "PRO দেখুন",
    };
  }

  if (!variant) return null;
  const Icon = variant.icon;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-2">
      <div
        className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2.5 text-[11.5px] sm:text-xs shadow-sm ${variant.style}`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Icon className={`w-3.5 h-3.5 shrink-0 ${variant.iconColor}`} />
          <p className="font-semibold leading-snug truncate sm:whitespace-normal">{variant.text}</p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Link
            to="/pricing"
            className="inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] transition-colors whitespace-nowrap"
          >
            <span>{variant.cta}</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="বন্ধ করুন"
            className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
