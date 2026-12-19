import React from "react";
import {
  Clock,
  Layers,
  AlertCircle,
  Swords,
  Calculator,
  WifiOff,
  Sparkles,
  ShieldCheck,
  Zap,
  BookMarked,
  GraduationCap,
  CheckCircle2,
  Atom,
  Flame,
  Target,
  FileSpreadsheet,
  BookOpen,
} from "lucide-react";
import KaTeXMath from "../common/KaTeXMath";
import { DEFAULT_FEATURES } from "../../services/landingConfigService";

const ICON_MAP = {
  Clock,
  Layers,
  AlertCircle,
  Swords,
  Calculator,
  WifiOff,
  Sparkles,
  ShieldCheck,
  Zap,
  BookMarked,
  GraduationCap,
  CheckCircle2,
  Atom,
  Flame,
  Target,
  FileSpreadsheet,
};

export default function FeaturesGrid({ features = DEFAULT_FEATURES }) {
  const activeFeatures = (features || DEFAULT_FEATURES).filter((f) => f.enabled !== false);

  return (
    <section id="features" className="py-16 sm:py-24 px-4 sm:px-6 max-w-6xl mx-auto relative">
      {/* Subtle Ambient Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-[560px] h-[320px] bg-emerald-500/5 blur-[120px] pointer-events-none -z-10" />

      <div className="text-center mb-12 sm:mb-16">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3.5 py-1 rounded-full">
          <Sparkles className="w-3 h-3" />
          কোর ফিচার ও পাওয়ার টুলস
        </span>
        <h2 className="text-2xl sm:text-4xl md:text-[2.75rem] font-black text-white tracking-tight mt-4 leading-tight">
          রসায়নের জটিল পড়াগুলোকে করো{" "}
          <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
            পানির মতো সহজ
          </span>
        </h2>
        <p className="text-xs sm:text-sm md:text-base text-slate-400 mt-3 max-w-2xl mx-auto leading-relaxed">
          গতানুগতিক গাইড মুখস্থের বাইরে সাইকোলজিক্যাল রিটেনশন, স্মার্ট ফ্লিপকার্ড ও ডাটা-ড্রাইভেন প্র্যাকটিসের আধুনিক কম্বিনেশন।
        </p>
      </div>

      {/* Elevated Dynamic Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {activeFeatures.map((feat) => {
          const IconComponent = ICON_MAP[feat.icon] || Sparkles;
          const isLarge = Boolean(feat.isLarge);

          return (
            <div
              key={feat.id}
              className={`landing-card overflow-hidden ${
                isLarge
                  ? "lg:col-span-2 bg-gradient-to-br from-slate-900/95 via-slate-900/85 to-slate-950/90"
                  : "bg-slate-900/75"
              } p-5 sm:p-6 rounded-3xl border border-slate-800/90 hover:border-emerald-500/45 shadow-lg group flex flex-col justify-between`}
            >
              {/* Top Specular Edge */}
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/35 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

              <div>
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:bg-emerald-500/15 transition-all">
                      <IconComponent className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-white group-hover:text-emerald-300 transition-colors">
                        {feat.title}
                      </h3>
                      {isLarge && (
                        <span className="text-[10px] text-teal-400 font-mono">
                          Page Visibility API Driven
                        </span>
                      )}
                    </div>
                  </div>
                  {feat.badge && (
                    <span
                      className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border shrink-0 ${
                        feat.badgeBg || "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                      }`}
                    >
                      {feat.badge}
                    </span>
                  )}
                </div>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-5">
                  {feat.description}
                </p>
              </div>

              {/* Dynamic Feature Mini-Widget Preview */}
              {feat.id === "focus_hub" ? (
                <div className="bg-slate-950/90 p-3.5 rounded-2xl border border-slate-800/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
                    <ShieldCheck className="w-4 h-4 text-teal-400" />
                    <span className="text-slate-200 font-semibold">স্মার্ট প্রটেকশন সক্রিয়</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <div className="w-28 bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div className="bg-gradient-to-r from-emerald-400 to-teal-400 h-full w-3/4 rounded-full" />
                    </div>
                    <span className="text-teal-300 font-mono font-bold tabular-nums">১৫:০০ / ২০:০০</span>
                  </div>
                </div>
              ) : feat.id === "organic_flipcards" ? (
                <div className="p-3 bg-slate-950/90 rounded-2xl border border-slate-800/90 text-center">
                  <span className="text-[10px] font-bold text-amber-400 block mb-1">
                    উর্টজ-ফিটিগ বিক্রিয়া
                  </span>
                  <KaTeXMath
                    math="\text{Ar-X} + \text{R-X} + 2\text{Na}"
                    block
                    className="text-xs text-slate-200"
                  />
                </div>
              ) : feat.id === "leitner_repetition" ? (
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 bg-slate-950/90 p-3 rounded-2xl border border-slate-800/90">
                  <span>রিভিশন লুপ</span>
                  <div className="flex items-center gap-1">
                    {["1d", "3d", "7d", "21d"].map((d) => (
                      <span
                        key={d}
                        className="px-1.5 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/25 text-rose-400 font-bold text-[10px]"
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                </div>
              ) : feat.id === "textbook_highlights" ? (
                <div className="p-3 bg-slate-950/90 rounded-2xl border border-slate-800/90 text-[11px] flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-amber-400 font-bold">
                    <BookOpen className="w-3.5 h-3.5 shrink-0" />
                    হাজারী ও নাগ স্যার
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">পৃষ্ঠা ও বোর্ড ট্যাগসহ</span>
                </div>
              ) : feat.id === "non_calc_math" ? (
                <div className="p-3 bg-slate-950/90 rounded-2xl border border-slate-800/90 flex items-center justify-between text-[11px] font-mono text-emerald-400">
                  <KaTeXMath math="\text{pH} = -\log[\text{H}^+]" />
                  <span className="text-[10px] text-slate-400 bg-slate-900 px-2 py-0.5 rounded-md border border-slate-800">
                    ৫ সেকেন্ডে সলভ
                  </span>
                </div>
              ) : (
                <div className="p-3 bg-slate-950/90 rounded-2xl border border-slate-800/90 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>প্রস্তুতি বুস্টার</span>
                  </span>
                  <span className="text-[10px] font-mono">ChemChamp Pro</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
