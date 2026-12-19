import React, { useState, useEffect } from "react";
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
} from "lucide-react";
import KaTeXMath from "../common/KaTeXMath";
import { fireConfetti as confetti } from "../../utils/confetti";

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

const HERO_METRICS = [
  { icon: BookOpen, value: "১০ অধ্যায়", label: "১ম ও ২য় পত্র পূর্ণাঙ্গ সিলেবাস", color: "text-emerald-400" },
  { icon: Layers, value: "৫০+ ফ্লিপকার্ড", label: "জৈব রসায়ন নেমড বিক্রিয়া", color: "text-teal-400" },
  { icon: Award, value: "BUET • DMC • DU", label: "বিগত ২০ বছরের প্রশ্ন ট্রেন্ড", color: "text-cyan-400" },
  { icon: WifiOff, value: "১০০% ফ্রি", label: "অফলাইন ও লো-ডাটা ক্যাশ সাপোর্ট", color: "text-amber-400" },
];

const SANDBOX_TABS = [
  { id: "flipcard", label: "ফ্লিপকার্ড", icon: FlaskConical },
  { id: "mcq", label: "লাইভ MCQ", icon: Target },
  { id: "timer", label: "ফোকাস মোড", icon: Clock },
];

export default function HeroSection() {
  const { user, profile, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  // Hero interactive mockup state
  const [activeTab, setActiveTab] = useState("flipcard");
  const [reactionIdx, setReactionIdx] = useState(0);
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [selectedQuizOption, setSelectedQuizOption] = useState(null);
  const [focusRunning, setFocusRunning] = useState(true);
  const [focusSeconds, setFocusSeconds] = useState(1175); // 19:35

  // Live ticking focus timer when timer tab is active & running
  useEffect(() => {
    if (activeTab !== "timer" || !focusRunning) return;
    const id = setInterval(() => {
      setFocusSeconds((prev) => (prev > 0 ? prev - 1 : 1200));
    }, 1000);
    return () => clearInterval(id);
  }, [activeTab, focusRunning]);

  const handleStart = async () => {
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
      try {
        await loginWithGoogle();
      } catch (err) {
        console.error("Login error:", err);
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
  const focusProgress = Math.round(((1200 - focusSeconds) / 1200) * 100);

  return (
    <section className="relative pt-24 sm:pt-28 md:pt-36 pb-12 sm:pb-16 px-4 sm:px-6 overflow-hidden">
      {/* Architectural Dot-Grid Backdrop with Soft Radial Mask */}
      <div
        className="absolute inset-0 landing-grid-bg pointer-events-none -z-20"
        style={{
          maskImage: "radial-gradient(ellipse 80% 65% at 50% 25%, #000 45%, transparent 100%)",
          WebkitMaskImage: "radial-gradient(ellipse 80% 65% at 50% 25%, #000 45%, transparent 100%)",
        }}
      />

      {/* Layered Ambient Spotlights */}
      <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-full max-w-[420px] sm:max-w-[760px] md:max-w-[1040px] h-[420px] bg-gradient-to-b from-emerald-500/18 via-teal-500/10 to-transparent blur-3xl pointer-events-none -z-10" />
      <div className="absolute top-32 -right-24 w-72 h-72 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none -z-10 hidden lg:block" />

      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Heading, Value Prop, CTA */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 text-center lg:text-left"
          >
            {/* Top Target Pill Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/90 border border-slate-800/90 shadow-sm mb-5 sm:mb-6">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span className="text-[11px] sm:text-xs font-bold text-slate-200">
                HSC '২৬ ও '২৭ ব্যাচ এবং এডমিশন স্পেশাল
              </span>
              <span className="text-[10px] font-mono font-extrabold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                ১০০% ফ্রি
              </span>
            </div>

            {/* Main Headline */}
            <h1 className="text-3xl sm:text-5xl lg:text-[3.4rem] font-black text-white tracking-tight leading-[1.16] mb-5">
              কেমিস্ট্রির ভয় দূর করে{" "}
              <span className="relative inline-block">
                <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent">
                  চ্যাম্পিয়ন হওয়ার
                </span>
                <span className="absolute -bottom-1 left-0 right-0 h-[3px] rounded-full bg-gradient-to-r from-emerald-500/70 via-teal-400/50 to-transparent" />
              </span>{" "}
              <br className="hidden sm:inline" />
              স্মার্ট লার্নিং প্ল্যাটফর্ম
            </h1>

            {/* Subtitle */}
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed mb-7 max-w-xl mx-auto lg:mx-0">
              ডেইলি হ্যাবিট লুপ, ২০ মিনিটের অ্যান্টি-চিট ফোকাস মোড, জৈব রসায়ন ফ্লিপকার্ড এবং হাজারী-নাগ ও সঞ্জিত স্যারের দাগানো বই দিয়ে এইচএসসি ও ভর্তি প্রস্তুতি নাও একদম গোছানোভাবে।
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 mb-7">
              <button
                onClick={handleStart}
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-xs sm:text-sm shadow-lg shadow-emerald-500/25 active:scale-[0.98] transition-all flex items-center justify-center gap-2 group cursor-pointer"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>{user ? "ড্যাশবোর্ডে প্রবেশ করুন" : "গুগল দিয়ে বিনামূল্যে শুরু করুন"}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>

              <a
                href="#demo"
                className="w-full sm:w-auto px-5 py-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-200 hover:text-white font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2"
              >
                <Play className="w-3.5 h-3.5 fill-emerald-400 text-emerald-400" />
                <span>লাইভ ল্যাব ট্রাই করুন</span>
              </a>

              <Link
                to="/chemistry"
                className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-emerald-400 px-2 py-2 transition-colors"
              >
                <span>নোটস দেখুন</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Quick Value Props & Social Proof */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 sm:gap-6 pt-5 border-t border-slate-800/80">
              <div className="flex items-center gap-3">
                <div className="flex -space-x-2">
                  <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 border-2 border-slate-950 flex items-center justify-center text-[10px] font-black text-slate-950">
                    র
                  </div>
                  <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-cyan-500 to-blue-400 border-2 border-slate-950 flex items-center justify-center text-[10px] font-black text-slate-950">
                    ত
                  </div>
                  <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-amber-500 to-orange-400 border-2 border-slate-950 flex items-center justify-center text-[10px] font-black text-slate-950">
                    স
                  </div>
                </div>
                <p className="text-xs text-slate-400">
                  <strong className="text-white font-bold">১,২০০+ শিক্ষার্থী</strong> প্রতিদিন স্ট্রিক বজায় রাখছে
                </p>
              </div>

              <div className="hidden sm:block h-4 w-px bg-slate-800" />

              <div className="flex items-center gap-3 text-[11px] font-medium text-slate-400">
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ১-ক্লিক সাইনআপ
                </span>
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  বিজ্ঞাপনমুক্ত
                </span>
              </div>
            </div>
          </motion.div>

          {/* Right Column: Live Interactive ChemChamp Web App Console */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 relative"
          >
            {/* Ambient Backlight Glow */}
            <div className="absolute -inset-1.5 bg-gradient-to-tr from-emerald-500/20 via-teal-500/10 to-cyan-500/20 rounded-3xl blur-2xl opacity-80 pointer-events-none" />

            <div className="relative rounded-3xl bg-slate-900/95 border border-slate-800/90 p-4 sm:p-5 shadow-2xl shadow-black/70 backdrop-blur-xl overflow-hidden">
              {/* Top Specular Highlight Hairline */}
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent pointer-events-none" />

              {/* App Window Top Bar */}
              <div className="flex items-center justify-between mb-3.5 pb-3 border-b border-slate-800/80">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
                  <span className="text-[11px] font-mono text-slate-400 ml-1.5">
                    chemchamp.app/sandbox
                  </span>
                </div>
                <div className="flex items-center gap-1 bg-amber-500/10 border border-amber-500/25 px-2.5 py-0.5 rounded-full text-[10px] font-bold text-amber-400">
                  <Flame className="w-3 h-3 fill-amber-400" />
                  <span>৩ দিনের স্ট্রিক</span>
                </div>
              </div>

              {/* Animated Segmented Control Tabs */}
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-950/90 border border-slate-800/80 rounded-xl mb-3.5">
                {SANDBOX_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`relative py-2 px-2 rounded-lg text-[11px] font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                        isActive ? "text-slate-950 font-black" : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="hero-sandbox-tab"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-lg bg-gradient-to-r from-emerald-400 to-teal-400 shadow-sm"
                        />
                      )}
                      <Icon className="w-3.5 h-3.5 relative z-10 shrink-0" />
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Animated Sandbox Content */}
              <div className="min-h-[192px]">
                <AnimatePresence mode="wait">
                  {/* Tab 1: Organic Reactions Flipcard */}
                  {activeTab === "flipcard" && (
                    <motion.div
                      key="flipcard"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      onClick={() => setHeroFlipped(!heroFlipped)}
                      className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 hover:border-emerald-500/45 cursor-pointer transition-all mb-3 select-none group min-h-[184px] flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[10px] mb-3">
                          <span className="font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md truncate">
                            {currentRx.name}
                          </span>
                          <span className="text-slate-400 flex items-center gap-1 group-hover:text-emerald-400 transition-colors shrink-0">
                            <Rotate3d className="w-3 h-3" /> ট্যাপ করুন
                          </span>
                        </div>

                        {!heroFlipped ? (
                          <div className="py-3.5 px-2 rounded-xl bg-slate-900/70 border border-slate-800/70 text-center overflow-x-auto scrollbar-none">
                            <span className="text-[10px] text-slate-400 block mb-1.5">
                              বিক্রিয়ক ও শর্ত ({currentRx.exam})
                            </span>
                            <KaTeXMath
                              math={currentRx.reactant}
                              block
                              className="text-emerald-300 font-bold text-xs sm:text-sm"
                            />
                          </div>
                        ) : (
                          <div className="py-3 px-2 rounded-xl bg-emerald-950/30 border border-emerald-500/35 text-center animate-in fade-in duration-200 overflow-x-auto scrollbar-none">
                            <span className="text-[10px] text-emerald-400 font-bold block mb-1.5">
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

                      <div className="flex items-center justify-between pt-2.5 mt-2 border-t border-slate-800/70 text-[10px]">
                        <span className="text-slate-500 font-mono">
                          কার্ড {reactionIdx + 1} / {HERO_REACTIONS.length}
                        </span>
                        <button
                          type="button"
                          onClick={handleNextReaction}
                          className="text-emerald-400 hover:text-emerald-300 flex items-center gap-0.5 font-bold cursor-pointer"
                        >
                          পরবর্তী বিক্রিয়া <ChevronRight className="w-3 h-3" />
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {/* Tab 2: Live Instant MCQ */}
                  {activeTab === "mcq" && (
                    <motion.div
                      key="mcq"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 mb-3 select-none min-h-[184px] flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between text-[10px] mb-2">
                          <span className="font-bold text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2 py-0.5 rounded-md">
                            বুয়েট ও ভার্সিটি MCQ
                          </span>
                          <span className="text-slate-400 font-mono">{HERO_QUIZ.examTag}</span>
                        </div>

                        <h4 className="text-xs font-bold text-white mb-2.5 leading-relaxed">
                          {HERO_QUIZ.question}
                        </h4>

                        <div className="grid grid-cols-2 gap-1.5 mb-2">
                          {HERO_QUIZ.options.map((opt, oIdx) => {
                            const isChosen = selectedQuizOption === oIdx;
                            let btnStyle =
                              "bg-slate-900/80 border-slate-800 text-slate-300 hover:border-teal-500/50";
                            if (selectedQuizOption !== null) {
                              if (opt.correct) {
                                btnStyle =
                                  "bg-emerald-500/20 border-emerald-500/60 text-emerald-300 font-bold";
                              } else if (isChosen) {
                                btnStyle = "bg-rose-500/20 border-rose-500/60 text-rose-300";
                              } else {
                                btnStyle = "bg-slate-950 text-slate-500 border-slate-900 opacity-50";
                              }
                            }

                            return (
                              <button
                                key={oIdx}
                                type="button"
                                onClick={() => handleSelectQuiz(oIdx, opt.correct)}
                                className={`p-1.5 rounded-lg border text-center text-xs transition-all cursor-pointer ${btnStyle}`}
                              >
                                <KaTeXMath math={opt.text} />
                              </button>
                            );
                          })}
                        </div>

                        {selectedQuizOption !== null && (
                          <div className="flex items-start justify-between gap-2 text-[10px] text-emerald-400 leading-snug bg-emerald-500/5 p-2 rounded-lg border border-emerald-500/20">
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
                        <p className="text-[10px] text-slate-500 text-center">
                          সঠিক উত্তরে ক্লিক করে তাৎক্ষণিক ব্যাখ্যা দেখুন
                        </p>
                      )}
                    </motion.div>
                  )}

                  {/* Tab 3: Anti-Cheat Focus Lab */}
                  {activeTab === "timer" && (
                    <motion.div
                      key="timer"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 mb-3 min-h-[184px] flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-bold text-amber-400 flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-md">
                          <ShieldCheck className="w-3.5 h-3.5" /> অ্যান্টি-চিট গার্ড
                        </span>
                        <button
                          type="button"
                          onClick={() => setFocusRunning((r) => !r)}
                          className="flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-mono font-bold cursor-pointer"
                        >
                          {focusRunning ? (
                            <>
                              <Pause className="w-3 h-3" /> পজ
                            </>
                          ) : (
                            <>
                              <Play className="w-3 h-3" /> চালু করুন
                            </>
                          )}
                        </button>
                      </div>

                      <div className="text-center py-2">
                        <div className="text-3xl sm:text-4xl font-mono font-black text-white tracking-wider tabular-nums">
                          {String(Math.floor(focusSeconds / 60)).padStart(2, "0")}:
                          {String(focusSeconds % 60).padStart(2, "0")}
                        </div>
                        <div className="w-40 mx-auto bg-slate-900 h-1.5 rounded-full overflow-hidden mt-2">
                          <div
                            className="bg-gradient-to-r from-amber-400 to-emerald-400 h-full rounded-full transition-all duration-500"
                            style={{ width: `${Math.max(8, focusProgress)}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-slate-400 block mt-1.5">
                          অন্য ট্যাবে গেলে অটোমেটিক পজ ও সতর্কবার্তা আসবে
                        </span>
                      </div>

                      <div className="p-2 bg-slate-900/80 rounded-lg border border-slate-800 flex items-center justify-between text-[10px]">
                        <span className="text-slate-400">চলমান সেশন</span>
                        <span className="text-amber-400 font-bold">গুণগত রসায়ন • লেকচার ১</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Lower Strip: Daily Habit & Live Co-Study */}
              <div className="grid grid-cols-2 gap-2.5 mb-3">
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/90">
                  <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                    <span>ডেইলি মিশন</span>
                    <span className="text-emerald-400 font-mono font-bold">২/৩</span>
                  </div>
                  <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden mb-1.5">
                    <div className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full w-2/3 rounded-full" />
                  </div>
                  <span className="text-[10px] text-slate-400">আজকের লক্ষ্য ৬৭% পূর্ণ</span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800/90 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-teal-400 font-bold">কো-স্টাডি ল্যাব</span>
                    <Users className="w-3.5 h-3.5 text-teal-400" />
                  </div>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="text-xs text-white font-mono font-black">২৪+ জন</span>
                    <span className="text-[10px] text-slate-400">এখন পড়ছে</span>
                  </div>
                </div>
              </div>

              {/* Bottom Feature Teaser */}
              <div className="px-3 py-2 bg-emerald-500/8 border border-emerald-500/20 rounded-xl flex items-center justify-between text-[10.5px]">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                  <span className="text-slate-300 font-medium truncate">
                    হাজারী-নাগ ও সঞ্জিত স্যারের দাগানো লাইন
                  </span>
                </div>
                <span className="text-emerald-400 font-mono font-bold shrink-0 ml-2">আনলকড ✓</span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Anchored Key Metrics Trust Strip */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="mt-12 sm:mt-16 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
        >
          {HERO_METRICS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.value}
                className="landing-card p-3.5 sm:p-4 rounded-2xl bg-slate-900/75 border border-slate-800/80 hover:border-emerald-500/35 flex flex-col sm:flex-row items-start sm:items-center gap-2.5 sm:gap-3.5"
              >
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0">
                  <Icon className={`w-4 h-4 sm:w-5 sm:h-5 ${item.color}`} />
                </div>
                <div className="min-w-0 w-full">
                  <div className="text-[13px] sm:text-base font-black text-white leading-tight">
                    {item.value}
                  </div>
                  <div className="text-[11px] text-slate-400 leading-snug mt-0.5 line-clamp-2">
                    {item.label}
                  </div>
                </div>
              </div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
