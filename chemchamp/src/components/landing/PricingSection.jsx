import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Crown,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Gift,
  Zap,
  Box,
  FileDown,
} from "lucide-react";
import { subscriptionConfigService } from "../../services/subscriptionConfigService";

export default function PricingSection({ onStartClick, user }) {
  const navigate = useNavigate();
  const [config, setConfig] = useState(() => subscriptionConfigService.getLocalConfig());

  useEffect(() => {
    subscriptionConfigService.getConfig(false).then((cfg) => {
      if (cfg) setConfig(cfg);
    });
  }, []);

  const plans = (config?.plans || []).filter((p) => p.enabled !== false);
  const fl = config?.freeLimits || {};
  const trialDays = Number(config?.freeTrialDays) || 0;

  const handleChoosePlan = (planId) => {
    const targetUrl = planId ? `/pricing?plan=${encodeURIComponent(planId)}` : "/pricing";
    if (user) {
      navigate(targetUrl);
    } else {
      try {
        sessionStorage.setItem("chemchamp_post_login_redirect", targetUrl);
      } catch {
        // ignore storage errors
      }
      navigate("/login");
    }
  };

  return (
    <section
      id="pricing"
      className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto w-full"
    >
      {/* Section Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3 mb-12">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-black">
          <Crown className="w-3.5 h-3.5" />
          <span>ফ্রি শুরু করুন • পকেট-ফ্রেন্ডলি PRO প্ল্যান</span>
        </span>
        <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
          শিক্ষার্থীদের বাজেটের মধ্যে{" "}
          <span className="text-emerald-400">ChemChamp PRO</span>
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
          আগে ফ্রি টিয়ারে পড়ুন ও যাচাই করুন—ভালো লাগলে বিকাশ বা নগদে মাত্র কয়েক সেকেন্ডেই আনলিমিটেড PRO আনলক করুন।
        </p>
      </div>

      {/* Free Tier Strip */}
      <div className="mb-8 rounded-2xl bg-slate-900 border border-slate-800 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 text-[11px] font-black">
              ফ্রি টিয়ার • ৳০
            </span>
            {trialDays > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-400 text-[11px] font-black">
                <Gift className="w-3 h-3" />
                নতুন অ্যাকাউন্টে {trialDays} দিন ফ্রি PRO ট্রায়াল
              </span>
            )}
          </div>
          <h3 className="text-base sm:text-lg font-black text-white">
            কোনো কার্ড ছাড়াই আজই ফ্রিতে শুরু করুন
          </h3>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-1 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              প্রতি পত্রে {fl.chaptersPerPaper ?? 2}টি ফ্রি অধ্যায়
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              {fl.dailyMcqLimit ?? 15}টি প্রশ্ন ব্যাংক প্রিভিউ
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              {fl.mockExamLimit ?? 1}টি ফ্রি OMR মক টেস্ট
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              {fl.lab3dModelsLimit ?? 3}টি ৩ডি ল্যাব মডেল
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onStartClick}
          className="px-5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-100 text-xs font-black flex items-center justify-center gap-1.5 shrink-0 transition cursor-pointer"
        >
          <span>{user ? "ড্যাশবোর্ডে যান" : "ফ্রিতে শুরু করুন"}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Newly Added PRO Flagship Perks Strip */}
      <div className="mb-8 rounded-2xl bg-gradient-to-r from-cyan-500/10 via-slate-900 to-emerald-500/10 border border-cyan-500/30 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-black">
            নতুন যুক্ত হয়েছে
          </span>
          <span className="text-xs sm:text-sm font-black text-white">
            সব ChemChamp PRO প্ল্যানে যে এক্সক্লুসিভ ফিচারগুলো পাচ্ছেন:
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="p-2.5 rounded-xl bg-slate-950/75 border border-slate-800 flex items-center gap-2 text-slate-200 font-bold">
            <Box className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>৫০টি লাইভ 3D অ্যানিমেশন ও Compare Mode</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950/75 border border-slate-800 flex items-center gap-2 text-slate-200 font-bold">
            <FileDown className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>কাস্টমাইজড A4 / Ink-Saver PDF ডাউনলোড</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950/75 border border-slate-800 flex items-center gap-2 text-slate-200 font-bold">
            <Zap className="w-4 h-4 text-amber-400 shrink-0" />
            <span>৩০ সেকেন্ড রিভিশন শিট ও ভল্ট সেভ</span>
          </div>
        </div>
      </div>

      {/* PRO Plan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className={`relative rounded-3xl p-6 border flex flex-col justify-between transition-all ${
              plan.popular
                ? "bg-slate-900 border-emerald-500/60 shadow-xl shadow-emerald-500/10"
                : "bg-slate-900 border-slate-800 hover:border-slate-700"
            }`}
          >
            {plan.popular && (
              <span className="absolute -top-3 right-5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-white preserve-white text-[10px] font-black shadow-md">
                {plan.badge || "সবচেয়ে জনপ্রিয়"}
              </span>
            )}

            <div>
              <span className="text-xs font-black text-emerald-400">{plan.durationLabel}</span>
              <h3 className="text-lg font-black text-white mt-0.5">{plan.name}</h3>

              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-3xl font-black text-white font-mono">৳{plan.price}</span>
                {plan.originalPrice > plan.price && (
                  <span className="text-sm text-slate-500 line-through font-mono">
                    ৳{plan.originalPrice}
                  </span>
                )}
              </div>

              <ul className="mt-5 space-y-2.5">
                {(plan.highlights || []).map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => handleChoosePlan(plan.id)}
              className={`mt-6 w-full py-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer ${
                plan.popular
                  ? "bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white preserve-white shadow-md shadow-emerald-500/20"
                  : "bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/35 text-emerald-400"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{user ? "PRO আনলক করুন" : "এই PRO প্ল্যান নিন"}</span>
            </button>
          </div>
        ))}
      </div>

      {/* Trust Row */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          bKash ও Nagad সহজ পেমেন্ট
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Zap className="w-4 h-4 text-amber-400" />
          কোনো অটো-রিনিউ বা লুকানো চার্জ নেই
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Crown className="w-4 h-4 text-emerald-400" />
          কুপন কোডে অতিরিক্ত ডিসকাউন্ট সুবিধা
        </span>
      </div>
    </section>
  );
}
