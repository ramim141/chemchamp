import {
  Bot,
  BookOpen,
  Layers,
  MessageSquareText,
  Sparkles,
  ArrowRight,
  Crown,
} from "lucide-react";
import { useSiteSettings } from "../../services/siteSettingsService";

const FLOW_STEPS = [
  {
    num: "০১",
    icon: BookOpen,
    title: "পত্র ও অধ্যায় বাছাই",
    desc: "রসায়ন ১ম বা ২য় পত্র থেকে নির্দিষ্ট অধ্যায় সিলেক্ট করুন।",
  },
  {
    num: "০২",
    icon: Layers,
    title: "টপিক সিলেক্ট করুন",
    desc: "ওই অধ্যায়ের নির্দিষ্ট টপিক বা সম্পূর্ণ অধ্যায় বেছে নিন।",
  },
  {
    num: "০৩",
    icon: MessageSquareText,
    title: "প্রশ্ন লিখে পাঠান",
    desc: "কঠিন ম্যাথ, বিক্রিয়া বা কনফিউশন সহজ বাংলায় লিখে সাবমিট করুন।",
  },
  {
    num: "০৪",
    icon: Sparkles,
    title: "ধাপে ধাপে সমাধান",
    desc: "কয়েক সেকেন্ডেই সূত্র, ব্যাখ্যা ও পরীক্ষার শর্টকাট টিপস পান।",
  },
];

export default function AiTutorShowcaseSection({ onStartClick, user }) {
  const siteSettings = useSiteSettings();

  const aiEnabled = siteSettings?.aiTutorEnabled === true;
  const freeLimit = Number(siteSettings?.aiFreeDailyLimit ?? 2);
  const proLimit = Number(siteSettings?.aiProDailyLimit ?? 5);

  return (
    <section
      id="ai-tutor"
      className="py-14 sm:py-20 px-4 sm:px-6 lg:px-8 border-t border-slate-800/50 scroll-mt-20"
    >
      <div className="max-w-6xl mx-auto space-y-8 sm:space-y-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-xl">
            <div className="flex flex-wrap items-center gap-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                <Bot className="w-3.5 h-3.5" />
                <span>২৪/৭ AI কেমিস্ট্রি টিউটর</span>
              </p>
              {!aiEnabled && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[10.5px] font-black">
                  শীঘ্রই আসছে
                </span>
              )}
            </div>
            <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-tight">
              কীভাবে কাজ করে{" "}
              <span className="text-emerald-400">AI কেমিস্ট্রি টিউটর</span>
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 max-w-md leading-relaxed">
            পত্র, অধ্যায় ও টপিক সিলেক্ট করে প্রশ্ন করলে AI সরাসরি বোর্ড ও এডমিশন স্ট্যান্ডার্ডে নির্ভুল সমাধান দেয়।
          </p>
        </div>

        {/* 4-Step Visual Flow */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 relative">
          {FLOW_STEPS.map((step, idx) => {
            const Icon = step.icon;
            const isLast = idx === FLOW_STEPS.length - 1;
            return (
              <div key={step.num} className="relative flex">
                <div className="w-full rounded-2xl bg-slate-900/80 border border-slate-800/75 p-5 flex flex-col justify-between gap-4 shadow-[0_4px_16px_-6px_rgba(2,6,23,0.4)]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/12 text-emerald-400 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-slate-950/70 border border-slate-800/75 text-emerald-400">
                      ধাপ {step.num}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-black text-white leading-snug">
                      {step.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </div>

                {/* Desktop Flow Arrow */}
                {!isLast && (
                  <div
                    aria-hidden="true"
                    className="hidden lg:flex items-center justify-center w-6 h-6 rounded-full bg-slate-950 border border-slate-800 text-emerald-400 absolute -right-[19px] top-1/2 -translate-y-1/2 z-10 shadow-sm"
                  >
                    <ArrowRight className="w-3 h-3" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom Quota & Action Bar */}
        <div className="rounded-2xl bg-slate-900/75 border border-slate-800/75 px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-sm">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="px-3 py-1 rounded-lg bg-slate-950/75 border border-slate-800/75 text-slate-300 font-semibold">
              ফ্রি প্ল্যান: <strong className="text-white font-mono">{freeLimit}টি/দিন</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 font-bold">
              <Crown className="w-3.5 h-3.5 text-amber-400" />
              <span>PRO প্ল্যান:</span>
              <strong className="text-white font-mono">{proLimit}টি/দিন</strong>
            </span>
            <span className="text-[11px] text-slate-400">প্রতিদিন অটো রিসেট</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onStartClick}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-[0_2px_8px_-2px_rgba(16,185,129,0.3)] active:scale-[0.98] transition-all cursor-pointer"
            >
              <span>{user ? "ড্যাশবোর্ডে ট্রাই করুন" : "ফ্রিতে শুরু করুন"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <a
              href="#pricing"
              className="inline-flex items-center justify-center px-3.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 font-bold text-xs transition-colors"
            >
              PRO প্ল্যান
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
