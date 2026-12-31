import React from "react";
import {
  Box,
  FileDown,
  Zap,
  Columns2,
  Trophy,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Bookmark,
  PanelLeftClose,
} from "lucide-react";

export default function NewFeaturesShowcaseSection({ onStartClick, user }) {
  return (
    <section
      id="whats-new"
      className="py-14 sm:py-20 px-4 sm:px-6 max-w-6xl mx-auto relative"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 sm:mb-10">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-[11px] font-black text-cyan-300">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>নতুন আপডেট • ChemChamp ২.০</span>
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-50 tracking-tight mt-3 leading-tight">
            পড়াশোনাকে আরও সহজ করতে{" "}
            <span className="text-emerald-400">নতুন ৩টি স্মার্ট ফিচার</span>
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-slate-400 max-w-md leading-relaxed">
          নোটের ভেতরেই লাইভ ৩ডি অ্যানিমেশন, নিজের মতো কাস্টমাইজড A4 PDF নোট ডাউনলোড এবং পরীক্ষার আগে ৩০ সেকেন্ডের রিভিশন শিট।
        </p>
      </div>

      {/* 3 Flagship Visual Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Card 1: Topic 3D Animation + Compare Mode + 3D Quiz */}
        <div className="rounded-2xl bg-slate-900 border border-slate-800 hover:border-cyan-500/40 p-5 sm:p-6 flex flex-col justify-between gap-5 transition-colors">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 flex items-center justify-center">
                <Box className="w-5 h-5" />
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-[10px] font-black text-cyan-300">
                নতুন • ৫০টি 3D মডেল
              </span>
            </div>

            <h3 className="text-base sm:text-lg font-black text-white leading-snug">
              নোটের মাঝেই লাইভ 3D অ্যানিমেশন ও Compare Mode
            </h3>
            <p className="text-xs sm:text-[13px] text-slate-400 leading-relaxed">
              জটিল অণুর জ্যামিতি, গ্যাস সূত্র বা পরমাণু মডেল মুখস্থ না করে লেকচার নোটের ভেতরেই ৩৬০° ঘুরিয়ে দেখুন এবং ২টি মডেল পাশাপাশি তুলনা করুন।
            </p>
          </div>

          {/* Mini Visual Preview */}
          <div className="rounded-xl bg-slate-950/85 border border-slate-800/90 p-3.5 space-y-2.5 text-[11px]">
            <div className="flex items-center justify-between text-slate-300 font-bold">
              <span className="flex items-center gap-1.5 text-cyan-300">
                <Columns2 className="w-3.5 h-3.5" />
                পাশাপাশি তুলনা
              </span>
              <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[10px] font-black">
                ১০ সেকেন্ড ফ্রি প্রিভিউ
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                <div className="text-cyan-400 font-mono font-bold">CH₄ (sp³)</div>
                <div className="text-[10px] text-slate-400 mt-0.5">∠ 109.5° • 0 LP</div>
              </div>
              <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                <div className="text-amber-400 font-mono font-bold">NH₃ (sp³)</div>
                <div className="text-[10px] text-slate-400 mt-0.5">∠ 107° • 1 LP</div>
              </div>
            </div>
            <div className="flex items-center justify-between text-[10.5px] text-emerald-400 font-bold pt-1 border-t border-slate-800/80">
              <span className="flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5" />
                3D কুইক কুইজ চ্যালেঞ্জ
              </span>
              <span>+15 XP</span>
            </div>
          </div>
        </div>

        {/* Card 2: Customizable PRO PDF Download */}
        <div className="rounded-2xl bg-slate-900 border border-slate-800 hover:border-emerald-500/40 p-5 sm:p-6 flex flex-col justify-between gap-5 transition-colors">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                <FileDown className="w-5 h-5" />
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-[10px] font-black text-amber-300">
                PRO এক্সক্লুসিভ
              </span>
            </div>

            <h3 className="text-base sm:text-lg font-black text-white leading-snug">
              নিজের মতো কাস্টমাইজড PDF নোট ডাউনলোড
            </h3>
            <p className="text-xs sm:text-[13px] text-slate-400 leading-relaxed">
              যেকোনো টপিকের লেকচার নোট, দাগানো লাইন ও রিভিশন শিট একসাথে ভেক্টর বাংলা ও KaTeX সমীকরণসহ A4 PDF হিসেবে সেভ বা প্রিন্ট করুন।
            </p>
          </div>

          {/* Mini A4 Paper Preview */}
          <div className="rounded-xl bg-white text-slate-900 p-3.5 shadow-inner space-y-2 border border-slate-700">
            <div className="flex items-center justify-between border-b-2 border-emerald-600 pb-1.5">
              <div>
                <div className="text-[8px] font-black uppercase text-emerald-600">
                  ChemChamp PRO • A4 PDF
                </div>
                <div className="text-[11px] font-black text-slate-900">
                  বয়েলের সূত্র ও গ্যাসীয় সমীকরণ
                </div>
              </div>
              <span className="text-[8.5px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                Ink-Saver
              </span>
            </div>
            <div className="flex flex-wrap gap-1 text-[9px] font-bold">
              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">
                ✓ রঙিন / সাদা-কালো
              </span>
              <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700">
                ✓ দাগানো লাইন
              </span>
              <span className="px-1.5 py-0.5 rounded bg-cyan-50 text-cyan-700">
                ✓ নিজের নাম
              </span>
            </div>
            <div className="space-y-1 pt-0.5">
              <div className="h-1.5 rounded bg-slate-200 w-full" />
              <div className="h-1.5 rounded bg-slate-200 w-5/6" />
            </div>
          </div>
        </div>

        {/* Card 3: 30s Revision + Wide Collapsible Reading + Mastery Rewards */}
        <div className="rounded-2xl bg-slate-900 border border-slate-800 hover:border-amber-500/40 p-5 sm:p-6 flex flex-col justify-between gap-5 transition-colors">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center">
                <Zap className="w-5 h-5" />
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-black text-emerald-300">
                স্মার্ট রিডিং এক্সপেরিয়েন্স
              </span>
            </div>

            <h3 className="text-base sm:text-lg font-black text-white leading-snug">
              ৩০ সেকেন্ড রিভিশন শিট ও ওয়াইড ফোকাস রিডিং
            </h3>
            <p className="text-xs sm:text-[13px] text-slate-400 leading-relaxed">
              সাইডবার কলাপ্স করে ওয়াইড স্ক্রিনে মনোযোগ দিয়ে পড়ুন, প্রতিটি টপিকের শেষে ৩০ সেকেন্ডের রিভিশন শিট ভল্টে সেভ করুন এবং টেস্ট পাসে +50 XP জিতুন।
            </p>
          </div>

          {/* Mini Checklist Preview */}
          <div className="rounded-xl bg-slate-950/85 border border-slate-800/90 p-3.5 space-y-2 text-[11px]">
            <div className="flex items-center justify-between text-slate-200 font-bold">
              <span className="flex items-center gap-1.5">
                <PanelLeftClose className="w-3.5 h-3.5 text-emerald-400" />
                ওয়াইড রিডিং মোড (Ctrl+B)
              </span>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="flex items-center justify-between text-slate-200 font-bold">
              <span className="flex items-center gap-1.5">
                <Bookmark className="w-3.5 h-3.5 text-amber-400" />
                ১-ক্লিক ভল্ট রিভিশন সেভ
              </span>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
              <span className="text-amber-300 font-black">🏆 Topic Mastered!</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-black">
                +50 XP আনলক
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom CTA */}
      <div className="mt-7 flex justify-center">
        <button
          type="button"
          onClick={onStartClick}
          className="px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-emerald-500/35 text-emerald-300 hover:text-emerald-200 font-black text-xs sm:text-sm flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
        >
          <span>{user ? "স্টাডি হাবে নতুন ফিচার দেখুন" : "ফ্রি অ্যাকাউন্ট খুলে এখনই ট্রাই করুন"}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
}
