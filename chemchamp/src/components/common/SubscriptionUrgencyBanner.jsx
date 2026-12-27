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
      style: "bg-rose-950/90 border-rose-500/35 text-rose-100",
      icon: Crown,
      iconColor: "text-rose-400",
      text: "আপনার ChemChamp PRO মেয়াদ শেষ হয়েছে। সব অধ্যায়, মক টেস্ট ও ৩ডি ল্যাব আনলক রাখতে এখনই রিনিউ করুন।",
      cta: "রিনিউ করুন",
    };
  } else if (isPaidPro && daysLeft !== null && daysLeft <= 5) {
    variant = {
      style: "bg-amber-950/90 border-amber-500/35 text-amber-100",
      icon: Clock,
      iconColor: "text-amber-400",
      text: `আপনার PRO মেয়াদ আর মাত্র ${daysLeft} দিন বাকি! এখনই রিনিউ করলে বাকি দিনগুলো অটো যুক্ত হয়ে যাবে।`,
      cta: "রিনিউ করুন",
    };
  } else if (isTrial && daysLeft !== null && daysLeft <= 3) {
    variant = {
      style: "bg-emerald-950/90 border-emerald-500/35 text-emerald-100",
      icon: Sparkles,
      iconColor: "text-emerald-400",
      text: `ফ্রি ট্রায়ালের আর মাত্র ${daysLeft} দিন বাকি! আনলিমিটেড এক্সাম, প্রশ্ন ব্যাংক ও নোট চালু রাখতে PRO আপগ্রেড করুন।`,
      cta: "PRO প্ল্যান দেখুন",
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
    <div className="w-full px-3 sm:px-6 pt-2.5">
      <div
        className={`max-w-7xl mx-auto rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs ${variant.style}`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Icon className={`w-4 h-4 shrink-0 ${variant.iconColor}`} />
          <p className="font-semibold leading-snug">{variant.text}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/pricing"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] transition-colors"
          >
            <span>{variant.cta}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="বন্ধ করুন"
            className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
