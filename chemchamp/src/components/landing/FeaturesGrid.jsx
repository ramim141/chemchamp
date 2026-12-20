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

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 sm:mb-10">
        <div>
          <span className="inline-block text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-400">
            কোর ফিচার ও পাওয়ার টুলস
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-50 tracking-tight mt-2 leading-tight">
            পড়ার গতি বাড়ানোর{" "}
            <span className="text-emerald-400">প্রয়োজনীয় সব টুলস</span>
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-slate-400 max-w-md leading-relaxed">
          গতানুগতিক গাইড মুখস্থের বদলে স্পেসড রিপিটেশন, ফ্লিপকার্ড ও ডাটা-ড্রাইভেন প্র্যাকটিসের সমন্বয়।
        </p>
      </div>

      {/* Unified Architectural Hairline Grid (Crisp 12px Corners) */}
      <div className="rounded-xl border border-slate-800 bg-slate-800/70 overflow-hidden grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px">
        {activeFeatures.map((feat) => {
          const IconComponent = ICON_MAP[feat.icon] || Sparkles;
          const isLarge = Boolean(feat.isLarge);

          return (
            <div
              key={feat.id}
              className={`${
                isLarge ? "lg:col-span-2" : ""
              } bg-slate-900 hover:bg-slate-900/80 p-5 sm:p-6 group flex flex-col justify-between transition-colors`}
            >
              <div>
                {/* Row 1: Icon + Crisp Tag */}
                <div className="flex items-center justify-between gap-2 mb-3.5">
                  <div className="w-9 h-9 rounded-lg bg-emerald-500/12 text-emerald-400 flex items-center justify-center shrink-0">
                    <IconComponent className="w-4 h-4" />
                  </div>
                  {feat.badge && (
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md whitespace-nowrap shrink-0 ${
                        feat.badgeBg || "bg-emerald-500/10 text-emerald-400"
                      }`}
                    >
                      {feat.badge}
                    </span>
                  )}
                </div>

                {/* Row 2: Full-Width Crisp Title */}
                <div className="mb-2">
                  <h3 className="text-base sm:text-[17px] font-black text-slate-50 group-hover:text-emerald-400 transition-colors leading-snug">
                    {feat.title}
                  </h3>
                  {isLarge && (
                    <span className="text-[10.5px] text-teal-400 font-semibold block mt-0.5">
                      Page Visibility API Driven
                    </span>
                  )}
                </div>

                <p className="text-xs sm:text-[13.5px] text-slate-400 leading-relaxed mb-5">
                  {feat.description}
                </p>
              </div>

              {/* Clean Borderless Mini-Widget Preview */}
              {feat.id === "focus_hub" ? (
                <div className="bg-slate-950/65 px-3.5 py-3 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
                    <ShieldCheck className="w-4 h-4 text-teal-400" />
                    <span className="text-slate-200 font-semibold">স্মার্ট প্রটেকশন সক্রিয়</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <div className="w-28 bg-slate-800 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-emerald-500 h-full w-3/4 rounded-full" />
                    </div>
                    <span className="text-teal-400 font-bold tabular-nums">১৫:০০ / ২০:০০</span>
                  </div>
                </div>
              ) : feat.id === "organic_flipcards" ? (
                <div className="px-3.5 py-3 bg-slate-950/65 rounded-xl text-center">
                  <span className="text-[10.5px] font-bold text-amber-400 block mb-1">
                    উর্টজ-ফিটিগ বিক্রিয়া
                  </span>
                  <KaTeXMath
                    math="\text{Ar-X} + \text{R-X} + 2\text{Na}"
                    block
                    className="text-xs text-slate-200"
                  />
                </div>
              ) : feat.id === "leitner_repetition" ? (
                <div className="flex items-center justify-between text-[11px] text-slate-400 bg-slate-950/65 px-3.5 py-3 rounded-xl">
                  <span className="font-semibold">রিভিশন লুপ</span>
                  <div className="flex items-center gap-1.5">
                    {["1d", "3d", "7d", "21d"].map((d) => (
                      <span
                        key={d}
                        className="px-2 py-0.5 rounded-md bg-rose-500/12 text-rose-400 font-bold text-[10.5px]"
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                </div>
              ) : feat.id === "textbook_highlights" ? (
                <div className="px-3.5 py-3 bg-slate-950/65 rounded-xl text-[11.5px] flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-amber-400 font-bold">
                    <BookOpen className="w-3.5 h-3.5 shrink-0" />
                    হাজারী ও নাগ স্যার
                  </span>
                  <span className="text-[10.5px] text-slate-400">পৃষ্ঠা ও বোর্ড ট্যাগসহ</span>
                </div>
              ) : feat.id === "non_calc_math" ? (
                <div className="px-3.5 py-3 bg-slate-950/65 rounded-xl flex items-center justify-between text-[11.5px] text-emerald-400">
                  <KaTeXMath math="\text{pH} = -\log[\text{H}^+]" />
                  <span className="text-[10.5px] font-semibold text-slate-400">
                    ৫ সেকেন্ডে সলভ
                  </span>
                </div>
              ) : (
                <div className="px-3.5 py-3 bg-slate-950/65 rounded-xl flex items-center justify-between text-[11.5px] text-slate-400">
                  <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>প্রস্তুতি বুস্টার</span>
                  </span>
                  <span className="text-[10.5px]">ChemChamp Pro</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
