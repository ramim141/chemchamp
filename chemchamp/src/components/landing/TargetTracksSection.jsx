import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  GraduationCap,
  Building2,
  Stethoscope,
  School,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Zap,
  Target,
  Award,
} from "lucide-react";
import { DEFAULT_TRACKS } from "../../services/landingConfigService";

const TRACK_ICONS = {
  Building2,
  Stethoscope,
  GraduationCap,
  School,
  Sparkles,
  Zap,
  Target,
  Award,
};

const TRACK_SAMPLE_QA = {
  engineering: {
    tag: "BUET '21-22 Written / Preli",
    q: "25°C তাপমাত্রায় AgCl-এর দ্রাব্যতা গুণফল Ksp = 1.8 × 10⁻¹⁰ হলে 0.1 M NaCl দ্রবণে AgCl-এর দ্রাব্যতা কত?",
    answer: "সম-আয়ন প্রভাবের কারণে [Cl⁻] ≈ 0.1 M। সুতরাং S = Ksp / [Cl⁻] = (1.8 × 10⁻¹⁰) / 0.1 = 1.8 × 10⁻⁹ mol/L।",
  },
  medical: {
    tag: "DMC '22-23 MCQ (হাজারী-নাগ)",
    q: "শিখা পরীক্ষায় (Flame Test) কোবাল্ট ব্লু গ্লাস ব্যবহার করলে পটাশিয়াম (K⁺) আয়নের শিখার বর্ণ কেমন দেখায়?",
    answer: "খালি চোখে হালকা বেগুনি (Lilac), তবে কোবাল্ট ব্লু গ্লাসের ভেতর দিয়ে দেখলে গোলাপি/লালচে বেগুনি (Crimson/Pink) দেখায়।",
  },
  varsity: {
    tag: "DU 'A' Unit '22-23 (No-Calculator)",
    q: "0.005 M H₂SO₄ দ্রবণের pH এর মান কত? (ক্যালকুলেটর ছাড়া)",
    answer: "H₂SO₄ দ্বি-ক্ষারকীয় অম্ল, তাই [H⁺] = 2 × 0.005 = 0.01 = 10⁻² M। অতএব, pH = -log(10⁻²) = 2.0।",
  },
  hsc: {
    tag: "HSC বোর্ড সৃজনশীল (গ ও ঘ)",
    q: "Cr (24) এবং Cu (29)-এর ইলেকট্রন বিন্যাস আউফবাউ নীতির ব্যতিক্রম কেন?",
    answer: "অর্ধপূর্ণ (3d⁵) ও সম্পূর্ণ পূর্ণ (3d¹⁰) অরবিটাল অতিরিক্ত স্থিতিশীল (বিনিময় শক্তি বেশি), তাই 4s থেকে ১টি ইলেকট্রন 3d-তে স্থানান্তরিত হয়।",
  },
};

export default function TargetTracksSection({ tracks = DEFAULT_TRACKS }) {
  const activeTracks = (tracks || DEFAULT_TRACKS).filter((t) => t.enabled !== false);
  const [selectedTrack, setSelectedTrack] = useState(activeTracks[0]?.id || "engineering");
  const [showSampleAns, setShowSampleAns] = useState(false);

  const currentSelectedId = activeTracks.some((t) => t.id === selectedTrack)
    ? selectedTrack
    : activeTracks[0]?.id || "engineering";

  return (
    <section id="tracks" className="py-16 sm:py-24 px-4 sm:px-6 max-w-6xl mx-auto relative">
      {/* Background glow accent */}
      <div className="absolute top-1/3 right-1/4 w-full max-w-[440px] h-[300px] bg-cyan-500/5 blur-[110px] pointer-events-none -z-10" />

      <div className="text-center mb-10 sm:mb-12">
        <span className="inline-block text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-400">
          টার্গেট ভিত্তিক প্রস্তুতি
        </span>
        <h2 className="text-2xl sm:text-4xl font-black text-slate-50 tracking-tight mt-2.5 leading-tight">
          তোমার স্বপ্ন যেখানে,{" "}
          <span className="text-emerald-400">প্রস্তুতিও হোক সেভাবে</span>
        </h2>
        <p className="text-xs sm:text-sm md:text-base text-slate-400 mt-3 max-w-2xl mx-auto leading-relaxed">
          বুয়েট, মেডিকেল, ঢাবি 'ক' কিংবা এইচএসসি বোর্ড পরীক্ষা—প্রতিটি লক্ষ্যের পরীক্ষার প্যাটার্ন অনুযায়ী স্পেশালাইজড প্রশ্নব্যাংক ও প্র্যাকটিস মডিউল।
        </p>
      </div>

      {/* Clean Segmented Track Selector */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 mb-4">
        {activeTracks.map((t) => {
          const Icon =
            TRACK_ICONS[t.icon] ||
            (t.id === "engineering"
              ? Building2
              : t.id === "medical"
              ? Stethoscope
              : t.id === "varsity"
              ? GraduationCap
              : School);
          const isSelected = currentSelectedId === t.id;

          return (
            <button
              type="button"
              key={t.id}
              onClick={() => {
                setSelectedTrack(t.id);
                setShowSampleAns(false);
              }}
              className={`text-left px-2.5 sm:px-3.5 py-2.5 sm:py-3 rounded-xl border transition-all cursor-pointer flex items-center gap-2.5 sm:gap-3 select-none active:scale-[0.98] ${
                isSelected
                  ? "bg-slate-900 border-emerald-500/60 shadow-[0_4px_14px_-4px_rgba(15,23,42,0.18)]"
                  : "bg-slate-900/60 border-slate-800/80 shadow-sm hover:border-slate-700 hover:bg-slate-900"
              }`}
            >
              <div
                className={`w-8 h-8 rounded-lg bg-gradient-to-tr ${
                  t.accentColor || "from-emerald-500 to-teal-400"
                } flex items-center justify-center text-slate-950 shadow-sm shrink-0`}
              >
                <Icon className="w-4 h-4 text-slate-950" />
              </div>
              <div className="min-w-0">
                <h3
                  className={`text-xs sm:text-sm font-extrabold truncate ${
                    isSelected ? "text-emerald-400" : "text-slate-100"
                  }`}
                >
                  {t.title}
                </h3>
                {t.badge && (
                  <span className="text-[10px] text-slate-400 block truncate">
                    {t.badge}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Track Detailed Showcase Card */}
      <AnimatePresence mode="wait">
        {(() => {
          const cur = activeTracks.find((t) => t.id === currentSelectedId) || activeTracks[0];
          if (!cur) return null;
          const CurIcon =
            TRACK_ICONS[cur.icon] ||
            (cur.id === "engineering"
              ? Building2
              : cur.id === "medical"
              ? Stethoscope
              : cur.id === "varsity"
              ? GraduationCap
              : School);

          return (
            <motion.div
              key={cur.id}
              initial={{ opacity: 0, y: 12, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.99 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="p-4 sm:p-7 rounded-2xl bg-slate-900 border border-slate-800/85 shadow-[0_8px_24px_-8px_rgba(15,23,42,0.22)] relative overflow-hidden"
            >

              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5 pb-5 border-b border-slate-800/80">
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-11 h-11 rounded-xl bg-gradient-to-tr ${
                      cur.accentColor || "from-emerald-500 to-teal-400"
                    } flex items-center justify-center text-slate-950 shadow-sm shrink-0 mt-0.5`}
                  >
                    <CurIcon className="w-5 h-5 text-slate-950" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <h3 className="text-lg sm:text-xl font-black text-slate-50 tracking-tight">
                        {cur.title} স্পেশাল প্যাকেজ
                      </h3>
                      {cur.badge && (
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${
                            cur.badgeBg || "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                          }`}
                        >
                          {cur.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">{cur.subtitle}</p>
                  </div>
                </div>

                {cur.highlight && (
                  <div className="px-3.5 py-2 rounded-lg bg-amber-500/8 border border-amber-500/20 text-xs font-bold text-amber-400 flex items-center gap-2 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                    <span>{cur.highlight}</span>
                  </div>
                )}
              </div>

              {/* Clean Features Checklist (Zero Nested Boxes) */}
              {Array.isArray(cur.features) && cur.features.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5">
                  {cur.features.map((feat, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 py-1"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span className="text-xs sm:text-[13.5px] text-slate-300 leading-relaxed font-medium">
                        {feat}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Real Past-Year Sample Question Preview */}
              {TRACK_SAMPLE_QA[cur.id] && (
                <div className="mt-6 p-4 rounded-xl bg-slate-950/65 border border-slate-800/80 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                      নমুনা প্রশ্ন • {TRACK_SAMPLE_QA[cur.id].tag}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowSampleAns((v) => !v)}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-bold text-slate-200 hover:text-emerald-400 shadow-sm transition-colors cursor-pointer"
                    >
                      {showSampleAns ? "সমাধান লুকান" : "শর্টকাট সমাধান দেখুন →"}
                    </button>
                  </div>
                  <p className="text-xs sm:text-[13.5px] font-bold text-slate-100 leading-relaxed">
                    {TRACK_SAMPLE_QA[cur.id].q}
                  </p>
                  {showSampleAns && (
                    <div className="mt-3 pl-3 border-l-2 border-emerald-500 text-xs sm:text-[13px] text-emerald-300 leading-relaxed py-1">
                      {TRACK_SAMPLE_QA[cur.id].answer}
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </section>
  );
}
