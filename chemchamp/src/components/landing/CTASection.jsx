import React from "react";
import { Sparkles, ArrowRight, CheckCircle2 } from "lucide-react";
import { fireConfetti as confetti } from "../../utils/confetti";

export default function CTASection({ onStartClick, user }) {
  const handleClick = (e) => {
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
    });
    if (onStartClick) onStartClick(e);
  };

  return (
    <section className="py-16 sm:py-24 px-4 sm:px-6 max-w-6xl mx-auto relative">
      <div className="relative rounded-2xl p-8 sm:p-12 md:p-14 bg-slate-900 border border-slate-800/70 shadow-[0_8px_24px_-8px_rgba(2,6,23,0.4)] overflow-hidden text-center">
        {/* Subtle Top Accent Line */}
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent pointer-events-none" />

        <div className="relative z-10 max-w-2xl mx-auto space-y-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-400">
            ৩ দিন ফ্রি PRO ট্রায়াল • কোনো কার্ড ছাড়াই শুরু করুন
          </p>

          <h2 className="text-2xl sm:text-4xl md:text-[2.6rem] font-black text-slate-50 tracking-tight leading-[1.18]">
            রসায়ন তোমার ভীতি নয়, <br className="hidden sm:inline" />
            হবে তোমার সবচেয়ে বড়{" "}
            <span className="text-emerald-400">
              শক্তির জায়গা
            </span>
          </h2>

          <p className="text-xs sm:text-sm md:text-base text-slate-400 leading-relaxed max-w-xl mx-auto">
            আজই ফ্রিতে অ্যাকাউন্ট খুলে ৩ দিনের জন্য সব PRO ফিচার যাচাই করে দেখো—ভালো লাগলে bKash/Nagad-এ মাত্র ৳১২৯ থেকেই আনলিমিটেড প্রস্তুতি চালু করো।
          </p>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={handleClick}
              className="w-full sm:w-auto px-7 py-3.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-sm rounded-xl shadow-[0_2px_8px_-2px_rgba(16,185,129,0.32),inset_0_1px_0_rgba(255,255,255,0.2)] hover:shadow-[0_4px_12px_-2px_rgba(16,185,129,0.38)] active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-2 group cursor-pointer"
            >
              <span>{user ? "ড্যাশবোর্ডে প্রবেশ করুন" : "৩ দিন ফ্রি ট্রায়াল শুরু করুন"}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
            <a
              href="#pricing"
              className="w-full sm:w-auto px-6 py-3.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-amber-300 font-black text-sm rounded-xl shadow-sm hover:shadow-md transition-all duration-200 flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>PRO প্ল্যান ও দাম দেখুন</span>
            </a>
          </div>

          {/* Trust Guarantees */}
          <div className="pt-6 border-t border-slate-800/80 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              কোনো হিডেন ফি নেই
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              অফলাইন ও লো-ডাটা ক্যাশ
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              সকল ডিভাইসে রেসপনসিভ
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              ১০০% এনসিটিবি সিলেবাস সম্মত
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
