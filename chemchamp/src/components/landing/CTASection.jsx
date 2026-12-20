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
      <div className="relative rounded-xl p-8 sm:p-12 md:p-14 bg-slate-900 border border-slate-800 overflow-hidden text-center">
        {/* Subtle Top Accent Line */}
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent pointer-events-none" />

        <div className="relative z-10 max-w-2xl mx-auto space-y-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-400">
            ১০০% ফ্রি সেলফ-স্টাডি প্ল্যাটফর্ম
          </p>

          <h2 className="text-2xl sm:text-4xl md:text-[2.6rem] font-black text-slate-50 tracking-tight leading-[1.18]">
            রসায়ন তোমার ভীতি নয়, <br className="hidden sm:inline" />
            হবে তোমার সবচেয়ে বড়{" "}
            <span className="text-emerald-400">
              শক্তির জায়গা
            </span>
          </h2>

          <p className="text-xs sm:text-sm md:text-base text-slate-400 leading-relaxed max-w-xl mx-auto">
            আজই ১-ক্লিকে বিনামূল্যে সাইনআপ করো। হাজারো সহপাঠীর সাথে যুক্ত হয়ে প্রতিদিনের স্ট্রিক ও ডেইলি মিশন সম্পন্ন করে রসায়নের পূর্ণাঙ্গ সিলেবাস গুছিয়ে নাও।
          </p>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={handleClick}
              className="w-full sm:w-auto px-7 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm rounded-lg active:scale-[0.98] transition-all flex items-center justify-center gap-2 group cursor-pointer"
            >
              <span>{user ? "ড্যাশবোর্ডে প্রবেশ করুন" : "গুগল দিয়ে বিনামূল্যে শুরু করুন"}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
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
