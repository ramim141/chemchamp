import React from "react";
import {
  Box,
  FileDown,
  Zap,
  Columns2,
  Trophy,
  CheckCircle2,
  ArrowRight,
  Bookmark,
  PanelLeftClose,
  FileText,
  Printer,
  Sparkles,
} from "lucide-react";

export default function NewFeaturesShowcaseSection({ onStartClick, user }) {
  return (
    <section
      id="whats-new"
      className="py-16 sm:py-24 px-4 sm:px-6 max-w-6xl mx-auto relative"
    >
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div>
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>নতুন আপডেট • ChemChamp ২.০</span>
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-50 tracking-tight mt-2 leading-tight">
            পড়াশোনাকে আরও সহজ করতে{" "}
            <span className="text-emerald-400">নতুন ৩টি স্মার্ট ফিচার</span>
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-slate-400 max-w-md leading-relaxed">
          নোটের ভেতরেই লাইভ ৩ডি অ্যানিমেশন, নিজের মতো কাস্টমাইজড A4 PDF নোট ডাউনলোড এবং পরীক্ষার আগে ৩০ সেকেন্ডের রিভিশন শিট।
        </p>
      </div>

      {/* Asymmetric 1 + 2 Bento Grid (Harmonious in both Light & Dark modes) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Featured Card 1 (Full Width Split): Live 3D Animation + Compare Mode + 3D Quiz */}
        <div className="lg:col-span-12 landing-card group rounded-2xl bg-slate-900 border border-slate-800 p-6 sm:p-7">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-400 flex items-center justify-center shrink-0 transition-colors duration-200 group-hover:bg-emerald-500/20 group-hover:border-emerald-500/40">
                  <Box className="w-5 h-5" />
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-mono font-semibold text-emerald-400">
                    ৫০টি ৩ডি মডেল
                  </span>
                  <span className="text-slate-600">•</span>
                  <span className="text-xs font-medium text-slate-400">
                    ১০ সেকেন্ড ফ্রি প্রিভিউ
                  </span>
                </div>
              </div>

              <h3 className="text-lg sm:text-2xl font-extrabold text-slate-50 group-hover:text-emerald-400 transition-colors duration-200 leading-snug">
                নোটের মাঝেই লাইভ 3D অ্যানিমেশন ও Compare Mode
              </h3>

              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                জটিল অণুর জ্যামিতি, গ্যাস সূত্র বা পরমাণু মডেল মুখস্থ না করে লেকচার নোটের ভেতরেই ৩৬০° ঘুরিয়ে দেখুন, ২টি মডেল পাশাপাশি তুলনা করুন এবং ১-মিনিটের কুইক কুইজে XP জিতুন।
              </p>

              <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-xs font-medium text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ৩৬০° রোটেশন ও জুম
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ২টি মডেল পাশাপাশি তুলনা
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  3D কুইক কুইজ (+15 XP)
                </span>
              </div>
            </div>

            {/* Right Interactive-Style Compare Preview */}
            <div className="lg:col-span-6 rounded-xl bg-slate-950/85 border border-slate-800 p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-200 flex items-center gap-1.5">
                  <Columns2 className="w-4 h-4 text-emerald-400" />
                  পাশাপাশি তুলনা (Compare Mode)
                </span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/12 text-emerald-400 text-[10.5px] font-mono font-semibold">
                  VSEPR • sp³
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="landing-subcard p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-mono font-bold text-slate-50">CH₄</span>
                    <span className="text-[10px] font-mono text-emerald-400 font-semibold">0 LP</span>
                  </div>
                  <div className="text-[11px] text-slate-400">চতুস্তলকীয় (Tetrahedral)</div>
                  <div className="pt-1 border-t border-slate-800 flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-500">বন্ধন কোণ</span>
                    <span className="text-emerald-400 font-bold tabular-nums">109.5°</span>
                  </div>
                </div>

                <div className="landing-subcard p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-mono font-bold text-slate-50">NH₃</span>
                    <span className="text-[10px] font-mono text-amber-400 font-semibold">1 LP</span>
                  </div>
                  <div className="text-[11px] text-slate-400">ত্রিকোণাকার পিরামিডীয়</div>
                  <div className="pt-1 border-t border-slate-800 flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-500">বন্ধন কোণ</span>
                    <span className="text-amber-400 font-bold tabular-nums">107.0°</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs">
                <span className="text-slate-300 font-medium flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-emerald-400" />
                  3D কুইক চ্যালেঞ্জ সম্পন্ন করলে বোনাস
                </span>
                <span className="font-mono font-bold text-emerald-400 tabular-nums">+15 XP</span>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2 (Half Width): Customizable PRO PDF Download */}
        <div className="lg:col-span-6 landing-card group rounded-2xl bg-slate-900 border border-slate-800 p-6 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-400 flex items-center justify-center transition-colors duration-200 group-hover:bg-emerald-500/20 group-hover:border-emerald-500/40">
                <FileDown className="w-5 h-5" />
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/12 border border-amber-500/25 text-[11px] font-bold text-amber-400">
                PRO এক্সক্লুসিভ
              </span>
            </div>

            <h3 className="text-base sm:text-lg font-bold text-slate-50 group-hover:text-emerald-400 transition-colors duration-200 leading-snug">
              নিজের মতো কাস্টমাইজড PDF নোট ডাউনলোড
            </h3>
            <p className="text-xs sm:text-[13.5px] text-slate-400 leading-relaxed">
              যেকোনো টপিকের লেকচার নোট, দাগানো লাইন ও রিভিশন শিট একসাথে ভেক্টর বাংলা ও KaTeX সমীকরণসহ A4 বা Letter PDF হিসেবে সেভ বা প্রিন্ট করুন।
            </p>
          </div>

          {/* Harmonious PDF Document Preview (Clean in both Light & Dark modes) */}
          <div className="rounded-xl bg-slate-950/85 border border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-100 truncate">
                    বয়েলের সূত্র ও গ্যাসীয় সমীকরণ.pdf
                  </div>
                  <div className="text-[10.5px] font-mono text-slate-400">
                    ChemChamp PRO • A4 Vector
                  </div>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[10px] font-semibold text-slate-300 shrink-0">
                <Printer className="w-3 h-3 text-emerald-400" />
                Ink-Saver
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-[11px] font-medium text-slate-300">
              <div className="landing-subcard px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-center">
                রঙিন / সাদা-কালো
              </div>
              <div className="landing-subcard px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-center">
                দাগানো লাইন
              </div>
              <div className="landing-subcard px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-800 text-center">
                নিজের নাম
              </div>
            </div>
          </div>
        </div>

        {/* Card 3 (Half Width): 30s Revision + Wide Collapsible Reading + Mastery Rewards */}
        <div className="lg:col-span-6 landing-card group rounded-2xl bg-slate-900 border border-slate-800 p-6 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-400 flex items-center justify-center transition-colors duration-200 group-hover:bg-emerald-500/20 group-hover:border-emerald-500/40">
                <Zap className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                স্টাডি হাব ২.০
              </span>
            </div>

            <h3 className="text-base sm:text-lg font-bold text-slate-50 group-hover:text-emerald-400 transition-colors duration-200 leading-snug">
              ৩০ সেকেন্ড রিভিশন শিট ও ওয়াইড ফোকাস রিডিং
            </h3>
            <p className="text-xs sm:text-[13.5px] text-slate-400 leading-relaxed">
              সাইডবার কলাপ্স করে ওয়াইড স্ক্রিনে মনোযোগ দিয়ে পড়ুন, প্রতিটি টপিকের শেষে ৩০ সেকেন্ডের রিভিশন শিট ভল্টে সেভ করুন এবং টেস্ট পাসে +50 XP জিতুন।
            </p>
          </div>

          {/* Harmonious Reading Tools Preview */}
          <div className="rounded-xl bg-slate-950/85 border border-slate-800 p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between text-slate-200 font-medium">
              <span className="flex items-center gap-2">
                <PanelLeftClose className="w-4 h-4 text-emerald-400" />
                কলাপ্সিবল সাইডবার ও ওয়াইড রিডিং
              </span>
              <kbd className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400">
                Ctrl+B
              </kbd>
            </div>
            <div className="flex items-center justify-between text-slate-200 font-medium">
              <span className="flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-emerald-400" />
                ১-ক্লিক ভল্ট রিভিশন শিট সেভ
              </span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="pt-2.5 border-t border-slate-800 flex items-center justify-between">
              <span className="text-slate-100 font-semibold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Topic Mastered সেলিব্রেশন
              </span>
              <span className="font-mono text-emerald-400 font-bold tabular-nums">+50 XP</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Action */}
      <div className="mt-8 flex justify-center">
        <button
          type="button"
          onClick={onStartClick}
          className="group px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/40 text-slate-100 font-bold text-xs sm:text-sm flex items-center gap-2 transition-colors duration-150 active:scale-[0.98] cursor-pointer"
        >
          <span>{user ? "স্টাডি হাবে নতুন ফিচার দেখুন" : "ফ্রি অ্যাকাউন্ট খুলে এখনই ট্রাই করুন"}</span>
          <ArrowRight className="w-4 h-4 text-emerald-400 transition-transform duration-150 group-hover:translate-x-1" />
        </button>
      </div>
    </section>
  );
}
