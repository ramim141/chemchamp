import React from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { Crown, X, CheckCircle2, Sparkles, ArrowRight, Lock } from "lucide-react";
import { useSubscription } from "../../context/SubscriptionContext";

export default function UpgradeModal() {
  const navigate = useNavigate();
  const { upgradeModal, closeUpgradeModal, config, freeLimits } = useSubscription();

  if (!upgradeModal?.open) return null;

  const activePlans = (config?.plans || []).filter((p) => p.enabled !== false);
  const lowestPrice = activePlans.length
    ? Math.min(...activePlans.map((p) => Number(p.price) || 99))
    : 129;

  const handleGoToPricing = () => {
    closeUpgradeModal();
    navigate("/pricing");
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
      onClick={closeUpgradeModal}
    >
      <div
        className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top gradient header */}
        <div className="relative p-6 pb-5 bg-gradient-to-br from-emerald-500/12 via-amber-500/8 to-transparent border-b border-slate-800">
          <button
            type="button"
            onClick={closeUpgradeModal}
            className="absolute top-4 right-4 w-8 h-8 rounded-xl bg-slate-950/80 hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white preserve-white flex items-center justify-center shadow-lg shadow-amber-500/25 mb-3.5">
            <Crown className="w-6 h-6" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-[11px] font-black mb-2">
            <Lock className="w-3 h-3" />
            <span>{upgradeModal.featureName || "PRO ফিচার"}</span>
          </div>

          <h2 className="text-xl font-black text-white leading-snug">
            ChemChamp PRO আনলক করুন
          </h2>
          {upgradeModal.reason && (
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              {upgradeModal.reason}
            </p>
          )}
        </div>

        {/* Benefits */}
        <div className="p-6 space-y-4">
          <div className="space-y-2.5">
            {[
              `১ম ও ২য় পত্রের সব অধ্যায় আনলক (ফ্রি-তে প্রতি পত্রে ${freeLimits.chaptersPerPaper}টি)`,
              `আনলিমিটেড প্রশ্ন ব্যাংক ও স্মার্ট ফিল্টার (ফ্রি-তে ${freeLimits.dailyMcqLimit}টি)`,
              `সব OMR মডেল টেস্ট, বস ফাইট ও ১v১ ডুয়েল`,
              `সম্পূর্ণ ৩ডি ল্যাব ও ফর্মুলা ভল্ট কার্ড`,
              `আনলিমিটেড স্যারের ডাউট সাপোর্ট (ফ্রি-তে মাসে ${freeLimits.monthlyDoubtsLimit}টি)`,
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-2.5 text-xs text-slate-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>

          <div className="pt-2 space-y-2.5">
            <button
              type="button"
              onClick={handleGoToPricing}
              className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white preserve-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition active:scale-[0.98] cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>PRO প্ল্যান দেখুন (মাত্র ৳{lowestPrice} থেকে)</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <p className="text-[10.5px] text-center text-slate-400">
              সুরক্ষিত bKash / Nagad পেমেন্ট • ১০–৩০ মিনিটে ভেরিফিকেশন • যেকোনো সময় সাপোর্ট
            </p>

            <button
              type="button"
              onClick={closeUpgradeModal}
              className="w-full py-1.5 text-xs font-bold text-slate-400 hover:text-slate-200 transition cursor-pointer"
            >
              পরে দেখব, ফ্রি চালিয়ে যাই
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
