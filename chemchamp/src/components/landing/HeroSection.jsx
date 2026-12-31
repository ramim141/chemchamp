import React, { useState, useEffect, lazy, Suspense } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { useAuth } from "../../context/AuthContext";
import {
  Sparkles,
  Flame,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Play,
  Pause,
  Rotate3d,
  RotateCcw,
  Users,
  ChevronRight,
  BookOpen,
  FlaskConical,
  Target,
  Clock,
  Layers,
  WifiOff,
  Award,
  Box,
  Loader2,
} from "lucide-react";
import KaTeXMath from "../common/KaTeXMath";
import { fireConfetti as confetti } from "../../utils/confetti";

const HeroLive3DPreview = lazy(() => import("./HeroLive3DPreview"));

// Interactive Demo Reactions for the Hero Sandbox
const HERO_REACTIONS = [
  {
    name: "গ্রিগনার্ড বিকারক + ফর্মালডিহাইড",
    tag: "১° অ্যালকোহল প্রস্তুতি",
    exam: "BUET '18, DMC '20",
    reactant: "\\text{R-MgX} + \\text{HCHO} \\xrightarrow{\\text{dry ether}} ?",
    product: "\\text{R-CH}_2\\text{OH} + \\text{Mg(OH)X}",
    productLabel: "উৎপাদ: ১° (প্রাইমারি) অ্যালকোহল",
  },
  {
    name: "উর্টজ বিক্রিয়া (Wurtz Reaction)",
    tag: "উচ্চতর অ্যালকেন",
    exam: "DU '21, HSC Board",
    reactant: "2\\text{R-X} + 2\\text{Na} \\xrightarrow{\\text{dry ether}} ?",
    product: "\\text{R-R} + 2\\text{NaX}",
    productLabel: "উৎপাদ: জোড় কার্বনযুক্ত অ্যালকেন",
  },
  {
    name: "ক্যানিজারো বিক্রিয়া (Cannizzaro)",
    tag: "α-হাইড্রোজেনবিহীন অ্যালডিহাইড",
    exam: "BUET '15, Medical '19",
    reactant: "2\\text{HCHO} + 50\\% \\text{NaOH} \\rightarrow ?",
    product: "\\text{CH}_3\\text{OH} + \\text{HCOONa}",
    productLabel: "উৎপাদ: মিথানল + সোডিয়াম ফরমেট (স্বতঃ জারণ-বিজারণ)",
  },
];

// Interactive Demo Quiz for the Hero Sandbox
const HERO_QUIZ = {
  question: "বোর পরমাণু মডেল অনুসারে ২য় কক্ষপথের (n = 2) কৌণিক ভরবেগ কত?",
  examTag: "বুয়েট প্রিলি ও ঢাবি 'ক'",
  options: [
    { text: "\\frac{h}{2\\pi}", correct: false },
    { text: "\\frac{h}{\\pi}", correct: true },
    { text: "\\frac{2h}{\\pi}", correct: false },
    { text: "\\frac{4h}{\\pi}", correct: false },
  ],
  explanation: "কৌণিক ভরবেগ L = nh/(2π)। এখানে n = 2 হলে, L = 2h/(2π) = h/π।",
};

const SANDBOX_TABS = [
  { id: "textbook", label: "দাগানো বই", icon: BookOpen },
  { id: "lab3d", label: "3D ল্যাব", icon: Box, isNew: true },
  { id: "flipcard", label: "ফ্লিপকার্ড", icon: FlaskConical },
  { id: "mcq", label: "লাইভ MCQ", icon: Target },
];

export default function HeroSection() {
  const { user, profile, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  // Hero interactive app-window state
  const [activeTab, setActiveTab] = useState("textbook");
  const [reactionIdx, setReactionIdx] = useState(0);
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [selectedQuizOption, setSelectedQuizOption] = useState(null);
  const [highlightOnly, setHighlightOnly] = useState(false);
  const [isStartingAuth, setIsStartingAuth] = useState(false);

  const handleStart = async () => {
    if (isStartingAuth) return;
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.65 },
    });

    if (user) {
      if (profile?.onboardingCompleted) {
        navigate("/dashboard");
      } else {
        navigate("/onboarding");
      }
    } else {
      setIsStartingAuth(true);
      try {
        await loginWithGoogle();
      } catch (err) {
        console.error("Login error:", err);
      } finally {
        setIsStartingAuth(false);
      }
    }
  };

  const handleSelectQuiz = (optIdx, isCorrect) => {
    if (selectedQuizOption !== null) return;
    setSelectedQuizOption(optIdx);
    if (isCorrect) {
      confetti({
        particleCount: 40,
        spread: 45,
        origin: { y: 0.7 },
      });
    }
  };

  const handleNextReaction = (e) => {
    e.stopPropagation();
    setHeroFlipped(false);
    setReactionIdx((prev) => (prev + 1) % HERO_REACTIONS.length);
  };

  const currentRx = HERO_REACTIONS[reactionIdx];

  return (
    <section className="relative pt-22 sm:pt-28 md:pt-34 pb-14 sm:pb-16 px-4 sm:px-6 overflow-hidden">
      {/* Subtle Architectural Dot-Grid Backdrop */}
      <div
        className="absolute inset-0 landing-grid-bg pointer-events-none opacity-60 -z-20"
        style={{
          maskImage: "radial-gradient(ellipse 80% 65% at 50% 25%, #000 45%, transparent 100%)",
          WebkitMaskImage: "radial-gradient(ellipse 80% 65% at 50% 25%, #000 45%, transparent 100%)",
        }}
      />

      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Heading, Value Prop, CTA */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 text-center lg:text-left"
          >
            {/* Top New Update Announcement Pill */}
            <a
              href="#whats-new"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.07] border border-white/[0.09] mb-6 max-w-full transition-colors group"
            >
              <span className="px-2 py-0.5 rounded-full bg-emerald-400/15 text-emerald-300 text-[10px] font-bold shrink-0">
                নতুন
              </span>
              <span className="text-[11px] sm:text-xs font-medium text-slate-300 group-hover:text-slate-100 truncate transition-colors">
                নোটের মাঝে লাইভ 3D অ্যানিমেশন + কাস্টমাইজড PRO PDF নোট
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-400 shrink-0 group-hover:translate-x-0.5 transition-transform" />
            </a>

            {/* Main Headline (Authentic, Product-Focused) */}
            <h1 className="text-3xl sm:text-5xl lg:text-[3.1rem] font-extrabold text-slate-50 tracking-tight leading-[1.16] mb-5">
              মুখস্থ নয়, বুঝে পড়ো —{" "}
              <span className="text-emerald-400">এইচএসসি ও এডমিশন রসায়ন</span>
            </h1>

            {/* Subtitle */}
            <p className="text-sm sm:text-base text-slate-400 leading-relaxed mb-8 max-w-xl mx-auto lg:mx-0">
              হাজারী-নাগ ও সঞ্জিত স্যারের দাগানো বই, ৫০টি ইন্টারেক্টিভ ৩ডি কেমিস্ট্রি ল্যাব, জৈব বিক্রিয়া ফ্লিপকার্ড এবং অটোমেটিক উইকনেস হিটম্যাপ—ফ্রিতেই শুরু করুন, আর আনলিমিটেড প্রস্তুতির জন্য রয়েছে পকেট-ফ্রেন্ডলি <span className="text-slate-200 font-semibold">ChemChamp PRO</span>।
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 mb-8">
              <button
                type="button"
                disabled={isStartingAuth}
                onClick={handleStart}
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-70 text-slate-950 font-bold text-xs sm:text-sm active:scale-[0.98] transition-colors duration-150 flex items-center justify-center gap-2 group cursor-pointer"
              >
                {isStartingAuth ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>লগইন হচ্ছে...</span>
                  </>
                ) : (
                  <>
                    <span>{user ? "ড্যাশবোর্ডে প্রবেশ করুন" : "গুগল দিয়ে বিনামূল্যে শুরু করুন"}</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </>
                )}
              </button>

              <a
                href="#pricing"
                className="w-full sm:w-auto px-5 py-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.1] text-slate-200 hover:text-white font-semibold text-xs sm:text-sm transition-colors duration-150 flex items-center justify-center gap-2"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>PRO প্ল্যান দেখুন</span>
              </a>

              <Link
                to="/chemistry"
                className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-slate-100 px-3 py-2 rounded-lg transition-colors"
              >
                <span>ফ্রি নোটস</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Clean Honest Credibility Row */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 pt-5 border-t border-slate-800/80 text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ফ্রি ট্রায়াল ও ফ্রি নোটস
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                বিকাশ/নগদ সহজ সাবস্ক্রিপশন
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ১০০% বিজ্ঞাপনমুক্ত
              </span>
            </div>
          </motion.div>

          {/* Right Column: Realistic ChemChamp App Window (Zero Box-in-Box Clutter) */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 relative"
          >
            <div className="rounded-2xl bg-slate-900 border border-slate-800/80 shadow-[0_8px_24px_-8px_rgba(2,6,23,0.45)] overflow-hidden">
              {/* App Chrome Top Bar */}
              <div className="flex items-center justify-between px-4 py-3 bg-slate-950/75 border-b border-slate-800">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500/70" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400/70" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/70" />
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 ml-1 truncate">
                    chemchamp.com / {activeTab === "textbook" ? "study-hub" : activeTab === "lab3d" ? "3d-lab" : activeTab === "flipcard" ? "vault" : "exam-room"}
                  </span>
                </div>
                <span className="text-[10.5px] font-bold text-emerald-400 flex items-center gap-1.5 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  লাইভ প্রিভিউ
                </span>
              </div>

              {/* Clean Tab Navigation Bar (App Native Style) */}
              <div className="grid grid-cols-4 border-b border-slate-800 bg-slate-950/40">
                {SANDBOX_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      onMouseEnter={() => {
                        if (tab.id === "lab3d") import("./HeroLive3DPreview");
                      }}
                      onFocus={() => {
                        if (tab.id === "lab3d") import("./HeroLive3DPreview");
                      }}
                      className={`relative py-2.5 px-1.5 text-[10.5px] sm:text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap ${
                        isActive
                          ? "text-emerald-400 bg-slate-900"
                          : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/50"
                      }`}
                    >
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? "text-emerald-400" : "text-slate-400"}`} />
                      <span>{tab.label}</span>
                      {tab.isNew && !isActive && (
                        <span className="hidden sm:inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                      )}
                      {isActive && (
                        <motion.span
                          layoutId="hero-app-tab-indicator"
                          className="absolute bottom-0 inset-x-0 h-0.5 bg-emerald-500"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Main Workspace Content Area */}
              <div className="p-4 sm:p-5 min-h-[265px] flex flex-col justify-between">
                <AnimatePresence mode="wait">
                  {/* Tab 1: Real Hazari-Nag Highlighted Textbook Page */}
                  {activeTab === "textbook" && (
                    <motion.div
                      key="textbook"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18 }}
                      className="space-y-3.5"
                    >
                      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-800/80">
                        <div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            ১ম পত্র • অধ্যায় ২ • হাজারী ও নাগ
                          </p>
                          <h3 className="text-xs sm:text-sm font-black text-slate-50 mt-0.5">
                            হাইড্রোজেন পারমাণবিক বর্ণালী (বামার সিরিজ)
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setHighlightOnly((v) => !v)}
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-md border transition-colors cursor-pointer shrink-0 ${
                            highlightOnly
                              ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
                              : "bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200"
                          }`}
                        >
                          {highlightOnly ? "সব লাইন দেখুন" : "শুধু দাগানো লাইন"}
                        </button>
                      </div>

                      <div className="space-y-2.5 text-xs sm:text-[13px] leading-relaxed text-slate-300">
                        {!highlightOnly && (
                          <p className="text-slate-400">
                            উচ্চ শক্তিস্তর থেকে ইলেকট্রন নিম্ন শক্তিস্তরে ধাপান্তরিত হলে নির্দিষ্ট তরঙ্গদৈর্ঘ্যের ফোটন বিকিরণ করে।
                          </p>
                        )}
                        <p className="pl-3 border-l-2 border-amber-400 bg-amber-500/10 py-1.5 pr-2 rounded-r-md text-slate-100">
                          ইলেকট্রন যেকোনো উচ্চ কক্ষপথ থেকে{" "}
                          <strong className="text-amber-300 font-bold">২য় কক্ষপথে (n₁ = 2)</strong> ফিরে এলে{" "}
                          <strong className="text-amber-300 font-bold">বামার সিরিজ</strong> সৃষ্টি হয়, যা একমাত্র{" "}
                          <strong className="text-amber-300 font-bold">দৃশ্যমান (Visible)</strong> অঞ্চলে পড়ে।
                          <span className="inline-block ml-1.5 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                            DMC '22, DU '19
                          </span>
                        </p>
                        <p className="pl-3 border-l-2 border-emerald-400 bg-emerald-500/10 py-1.5 pr-2 rounded-r-md text-slate-100">
                          বামার সিরিজের সর্বনিম্ন তরঙ্গদৈর্ঘ্যের রেখা (<strong className="text-emerald-300">n₂ = ∞</strong>) হলো{" "}
                          <strong className="text-emerald-300 font-mono">364.6 nm</strong> এবং সর্বোচ্চ (<strong className="text-emerald-300">Hα</strong>) হলো{" "}
                          <strong className="text-emerald-300 font-mono">656.3 nm</strong>।
                          <span className="inline-block ml-1.5 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                            BUET '21
                          </span>
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {/* Tab 1.5: Live Interactive 3D Lab Preview (No Login Needed) */}
                  {activeTab === "lab3d" && (
                    <motion.div
                      key="lab3d"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18 }}
                    >
                      <Suspense
                        fallback={
                          <div className="h-[225px] rounded-xl bg-slate-950/80 border border-slate-800 animate-pulse flex items-center justify-center text-xs text-slate-400">
                            লাইভ 3D মডেল লোড হচ্ছে...
                          </div>
                        }
                      >
                        <HeroLive3DPreview />
                      </Suspense>
                    </motion.div>
                  )}

                  {/* Tab 2: Organic Reactions Flipcard */}
                  {activeTab === "flipcard" && (
                    <motion.div
                      key="flipcard"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18 }}
                      onClick={() => setHeroFlipped(!heroFlipped)}
                      className="cursor-pointer select-none group flex flex-col justify-between min-h-[210px]"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11px] mb-3.5">
                          <span className="font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md truncate">
                            {currentRx.name}
                          </span>
                          <span className="text-slate-400 flex items-center gap-1 group-hover:text-emerald-400 transition-colors shrink-0">
                            <Rotate3d className="w-3.5 h-3.5" /> উত্তর দেখতে ট্যাপ করুন
                          </span>
                        </div>

                        {!heroFlipped ? (
                          <div className="py-6 px-3 rounded-xl bg-slate-950 border border-slate-800/90 shadow-sm group-hover:border-slate-700 transition-colors text-center overflow-x-auto scrollbar-none">
                            <span className="text-[11px] text-slate-400 block mb-2">
                              বিক্রিয়ক ও শর্ত ({currentRx.exam})
                            </span>
                            <KaTeXMath
                              math={currentRx.reactant}
                              block
                              className="text-emerald-300 font-bold text-xs sm:text-sm"
                            />
                          </div>
                        ) : (
                          <div className="py-5 px-3 rounded-xl bg-emerald-950/30 border border-emerald-500/30 shadow-sm text-center overflow-x-auto scrollbar-none">
                            <span className="text-[11px] text-emerald-400 font-bold block mb-2">
                              ✓ {currentRx.productLabel}
                            </span>
                            <KaTeXMath
                              math={currentRx.product}
                              block
                              className="text-emerald-300 font-bold text-xs sm:text-sm"
                            />
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-3 mt-4 border-t border-slate-800/80 text-[11px]">
                        <span className="text-slate-500 font-mono">
                          কার্ড {reactionIdx + 1} / {HERO_REACTIONS.length}
                        </span>
                        <button
                          type="button"
                          onClick={handleNextReaction}
                          className="text-emerald-400 hover:text-emerald-300 flex items-center gap-0.5 font-bold cursor-pointer"
                        >
                          পরবর্তী বিক্রিয়া <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {/* Tab 3: Live Instant MCQ */}
                  {activeTab === "mcq" && (
                    <motion.div
                      key="mcq"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18 }}
                      className="select-none min-h-[210px] flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between text-[11px] mb-2.5">
                          <span className="font-bold text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2 py-0.5 rounded-md">
                            বিগত বছরের প্রশ্ন
                          </span>
                          <span className="text-slate-400 font-mono">{HERO_QUIZ.examTag}</span>
                        </div>

                        <h4 className="text-xs sm:text-sm font-bold text-slate-50 mb-3 leading-relaxed">
                          {HERO_QUIZ.question}
                        </h4>

                        <div className="grid grid-cols-2 gap-2 mb-2.5">
                          {HERO_QUIZ.options.map((opt, oIdx) => {
                            const isChosen = selectedQuizOption === oIdx;
                            let btnStyle =
                              "bg-slate-950 border-slate-800 text-slate-300 hover:border-emerald-500/50";
                            if (selectedQuizOption !== null) {
                              if (opt.correct) {
                                btnStyle =
                                  "bg-emerald-500/15 border-emerald-500/60 text-emerald-300 font-bold";
                              } else if (isChosen) {
                                btnStyle = "bg-rose-500/15 border-rose-500/60 text-rose-300";
                              } else {
                                btnStyle = "bg-slate-950 text-slate-500 border-slate-900 opacity-50";
                              }
                            }

                            return (
                              <button
                                key={oIdx}
                                type="button"
                                onClick={() => handleSelectQuiz(oIdx, opt.correct)}
                                className={`p-2 rounded-lg border text-center text-xs transition-all cursor-pointer ${btnStyle}`}
                              >
                                <KaTeXMath math={opt.text} />
                              </button>
                            );
                          })}
                        </div>

                        {selectedQuizOption !== null && (
                          <div className="flex items-start justify-between gap-2 text-[11px] text-emerald-400 leading-snug bg-emerald-500/8 p-2.5 rounded-lg border border-emerald-500/20">
                            <span>✓ {HERO_QUIZ.explanation}</span>
                            <button
                              type="button"
                              onClick={() => setSelectedQuizOption(null)}
                              className="text-slate-400 hover:text-white shrink-0 cursor-pointer"
                              title="আবার চেষ্টা করুন"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {selectedQuizOption === null && (
                        <p className="text-[11px] text-slate-500 text-center pt-1">
                          সঠিক উত্তরে ক্লিক করে তাৎক্ষণিক ব্যাখ্যা দেখুন
                        </p>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Clean Single-Line App Status Footer (Replaces 3 Nested Bottom Boxes) */}
              <div className="px-4 py-2.5 bg-slate-950/70 border-t border-slate-800 flex items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-400 truncate">
                  ৫০টি ৩ডি মডেল + কাস্টমাইজড PDF নোটস
                </span>
                <Link
                  to="/3d-lab"
                  className="text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1 shrink-0"
                >
                  ৩ডি ল্যাব দেখুন <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
