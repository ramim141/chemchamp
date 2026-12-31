import React, { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Box,
  Lock,
  Sparkles,
  RotateCw,
  Pause,
  Play,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Tag,
  Atom,
  Layers,
  Maximize2,
  Minimize2,
  Lightbulb,
  Crown,
  Columns2,
  CheckCircle2,
  XCircle,
  Trophy,
  Timer,
  Eye,
} from "lucide-react";
import Molecule3DCanvas from "../lab3d/Molecule3DCanvas";
import GasLawGraphPanel from "../lab3d/GasLawGraphPanel";
import { CHEMISTRY_3D_MODELS } from "../../data/chemistry3dModels";
import { useSubscription } from "../../context/SubscriptionContext";
import { useAuth } from "../../context/AuthContext";
import { soundService } from "../../services/soundService";
import { fireConfetti } from "../../utils/confetti";

const DEFAULT_VARIANTS = {
  "atomic-orbitals": "px",
  "diamond-vs-graphite": "diamond",
  "cis-trans-but2ene": "cis",
  "bohr-hydrogen-spectrum-3d": "balmer",
  "orbital-orientation-3d": "dxy",
  "aufbau-hund-pauli-3d": "cr",
  "ksp-precipitation-3d": "agcl",
  "flame-test-3d": "na",
  "ion-identification-3d": "cu2",
  "glauber-solubility-3d": "glauber",
  "isotope-isobar-isotone-3d": "isotope",
};

const ANGLE_DISTRACTORS = ["109.5°", "107°", "104.5°", "120°", "180°", "90°", "90° ও 120°"];
const HYBRID_DISTRACTORS = ["sp", "sp²", "sp³", "sp³d", "sp³d²", "sp³d³"];
const GEOM_DISTRACTORS = [
  "চতুস্তলকীয় (Tetrahedral)",
  "ত্রিকোণাকার পিরামিডীয়",
  "কৌণিক / V-আকৃতি",
  "রৈখিক (Linear)",
  "সমতলীয় ত্রিকোণাকার",
  "অষ্টতলকীয় (Octahedral)",
];

function buildQuick3DQuiz(model) {
  if (!model) return null;

  // Prefer bond angle question for VSEPR/molecular models
  if (
    model.specialType !== "gas_law" &&
    model.bondAngle &&
    !String(model.bondAngle).includes("—") &&
    String(model.bondAngle).length <= 16
  ) {
    const correct = String(model.bondAngle).trim();
    const wrongs = ANGLE_DISTRACTORS.filter((a) => a !== correct).slice(0, 3);
    const options = [correct, ...wrongs].sort((a, b) => a.localeCompare(b));
    return {
      question: `${model.title} (${model.formula || ""}) এর বন্ধন কোণ কত?`.replace(" ()", ""),
      options,
      correctIndex: options.indexOf(correct),
      explanation: `${model.title}-এর জ্যামিতি ${model.geometry || "নির্দিষ্ট"} এবং সংকরায়ণ ${model.hybridization || "—"}।`,
    };
  }

  // Fallback: hybridization question
  if (
    model.hybridization &&
    HYBRID_DISTRACTORS.includes(String(model.hybridization).trim())
  ) {
    const correct = String(model.hybridization).trim();
    const wrongs = HYBRID_DISTRACTORS.filter((h) => h !== correct).slice(0, 3);
    const options = [correct, ...wrongs].sort((a, b) => a.localeCompare(b));
    return {
      question: `${model.title}-এ কেন্দ্রীয় পরমাণুর সংকরায়ণ কোনটি?`,
      options,
      correctIndex: options.indexOf(correct),
      explanation: `${model.title}-এর সংকরায়ণ ${correct} এবং জ্যামিতি ${model.geometry || "—"}।`,
    };
  }

  // Fallback: geometry / key concept question
  if (model.geometry && String(model.geometry).length <= 42) {
    const correct = String(model.geometry).trim();
    const wrongs = GEOM_DISTRACTORS.filter((g) => g !== correct).slice(0, 3);
    const options = [correct, ...wrongs].sort((a, b) => a.localeCompare(b));
    return {
      question: `3D অ্যানিমেশন অনুযায়ী "${model.title}"-এর মূল গঠন/বৈশিষ্ট্য কোনটি?`,
      options,
      correctIndex: options.indexOf(correct),
      explanation: model.examTip || model.description || `${model.title}: ${correct}`,
    };
  }

  return null;
}

export default function Topic3DViewer({ modelIds = [], topicTitle = "" }) {
  const { isPro, openUpgradeModal } = useSubscription();
  const { user, profile, syncUserProfile } = useAuth();

  const models = useMemo(() => {
    if (!Array.isArray(modelIds)) return [];
    return modelIds
      .map((id) => CHEMISTRY_3D_MODELS.find((m) => m.id === id))
      .filter(Boolean);
  }, [modelIds]);

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [compareMode, setCompareMode] = useState(false);
  const [compareRightIndex, setCompareRightIndex] = useState(1);

  const [autoRotate, setAutoRotate] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showLonePairs, setShowLonePairs] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [resetSignal, setResetSignal] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [variantMap, setVariantMap] = useState(DEFAULT_VARIANTS);
  const [sn2Playing, setSn2Playing] = useState(true);
  const [sn2Progress, setSn2Progress] = useState(0);
  const [gasPlaying, setGasPlaying] = useState(true);
  const [gasParam, setGasParam] = useState(0.32);

  // Feature #1: 10-Second Live Interactive Preview for Free Users
  const previewStorageKey = `chemchamp_3d_preview_used_${topicTitle || models[0]?.id || "topic"}`;
  const [previewSecondsLeft, setPreviewSecondsLeft] = useState(0);
  const [previewUsed, setPreviewUsed] = useState(() => {
    try {
      return sessionStorage.getItem(previewStorageKey) === "true";
    } catch {
      return false;
    }
  });

  // Feature #3: 1-Minute 3D Quick Quiz (+15 XP)
  const quizStorageKey = `chemchamp_3d_quiz_done_${user?.uid || "guest"}`;
  const [completedQuizIds, setCompletedQuizIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(quizStorageKey) || "[]");
    } catch {
      return [];
    }
  });
  const [quizSelectedOption, setQuizSelectedOption] = useState(null);
  const [quizXpAwardedNow, setQuizXpAwardedNow] = useState(false);

  useEffect(() => {
    setSelectedIndex(0);
    setCompareMode(false);
    setCompareRightIndex(1);
    setQuizSelectedOption(null);
    setQuizXpAwardedNow(false);
  }, [modelIds]);

  // Countdown for 10s free teaser preview
  useEffect(() => {
    if (previewSecondsLeft <= 0) return;
    const timer = setInterval(() => {
      setPreviewSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [previewSecondsLeft]);

  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape") setIsFullscreen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isFullscreen]);

  const activeModel = models[selectedIndex] || models[0];
  const compareRightModel = models[compareRightIndex] || models[1] || models[0];

  const activeVariant =
    (activeModel && variantMap[activeModel.id]) ||
    (Array.isArray(activeModel?.variants) && activeModel.variants[0]?.id) ||
    undefined;

  const rightVariant =
    (compareRightModel && variantMap[compareRightModel.id]) ||
    (Array.isArray(compareRightModel?.variants) && compareRightModel.variants[0]?.id) ||
    undefined;

  const quickQuiz = useMemo(() => buildQuick3DQuiz(activeModel), [activeModel]);

  if (models.length === 0) return null;

  const isPreviewActive = !isPro && previewSecondsLeft > 0;
  const isLockedOverlayVisible = !isPro && !isPreviewActive;

  const handleStartFreePreview = () => {
    soundService.playClick();
    setPreviewUsed(true);
    setPreviewSecondsLeft(10);
    try {
      sessionStorage.setItem(previewStorageKey, "true");
    } catch {
      // ignore
    }
  };

  const handleAnswerQuickQuiz = (optIdx) => {
    if (!quickQuiz || quizSelectedOption !== null) return;
    setQuizSelectedOption(optIdx);
    const isCorrect = optIdx === quickQuiz.correctIndex;
    if (isCorrect) {
      soundService.playCorrect?.();
      fireConfetti({ particleCount: 55, spread: 60, origin: { y: 0.72 } });
      if (!completedQuizIds.includes(activeModel.id)) {
        const nextIds = [...completedQuizIds, activeModel.id];
        setCompletedQuizIds(nextIds);
        setQuizXpAwardedNow(true);
        try {
          localStorage.setItem(quizStorageKey, JSON.stringify(nextIds));
        } catch {
          // ignore
        }
        if (syncUserProfile) {
          const curXp = profile?.gamification?.currentXP || 120;
          syncUserProfile({ gamification: { currentXP: curXp + 15 } });
        }
      }
    } else {
      soundService.playWrong?.();
    }
  };

  // Feature #1: Blurred Live 3D Teaser + 10-Second Interactive Preview for Free Users
  if (!isPro) {
    return (
      <div className="relative rounded-2xl border border-amber-500/30 bg-slate-950 overflow-hidden shadow-2xl">
        {/* Live Rotating 3D Canvas in Background (Interactive during 10s preview!) */}
        <div
          className={`relative h-[380px] sm:h-[440px] w-full transition-all duration-500 ${
            isLockedOverlayVisible ? "blur-[5px] scale-[1.03] pointer-events-none select-none" : ""
          }`}
        >
          <Molecule3DCanvas
            model={activeModel}
            activeVariant={activeVariant}
            autoRotate={true}
            showLabels={true}
            showLonePairs={true}
            zoom={1}
            sn2Playing={true}
            sn2Progress={sn2Progress}
            onSn2ProgressChange={setSn2Progress}
            gasPlaying={true}
            gasParam={gasParam}
            onGasParamChange={setGasParam}
            resetSignal={resetSignal}
          />
        </div>

        {/* Active 10-Second Preview HUD */}
        {isPreviewActive && (
          <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
            <div className="px-3 py-1.5 rounded-xl bg-slate-950/90 border border-cyan-500/40 backdrop-blur-md text-xs font-bold text-cyan-300 flex items-center gap-1.5 shadow-lg">
              <RotateCw className="w-3.5 h-3.5 text-emerald-400 animate-spin" />
              <span>{activeModel.title} — ড্র্যাগ করে ৩৬০° ঘোরান!</span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-lg pointer-events-auto">
              <Timer className="w-3.5 h-3.5" />
              <span className="tabular-nums">ফ্রি প্রিভিউ: {previewSecondsLeft}s</span>
            </div>
          </div>
        )}

        {/* Glassmorphism PRO Lock Overlay */}
        {isLockedOverlayVisible && (
          <div className="absolute inset-0 z-10 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-6">
            <div className="max-w-md w-full rounded-2xl bg-slate-900/90 border border-amber-500/35 p-5 sm:p-6 text-center space-y-4 shadow-2xl backdrop-blur-xl">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-[11px] font-black text-amber-300">
                <Crown className="w-3.5 h-3.5" />
                <span>ChemChamp PRO ইন্টারেক্টিভ 3D ল্যাব</span>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-black text-white">
                  {previewUsed
                    ? "১০ সেকেন্ড ফ্রি প্রিভিউ শেষ!"
                    : "ইন্টারেক্টিভ 3D অ্যানিমেশন আনলক করুন"}
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {topicTitle ? `"${topicTitle}"` : "এই টপিকের"} সাথে যুক্ত {models.length}টি লাইভ 3D অ্যানিমেশন ৩৬০° ঘুরিয়ে, জুম করে ও সিমুলেশনসহ শিখতে PRO আনলক করুন।
                </p>
              </div>

              {/* Preview Chips */}
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {models.map((m) => (
                  <span
                    key={m.id}
                    className="px-2.5 py-1 rounded-lg bg-slate-950/80 border border-slate-800 text-[11px] flex items-center gap-1.5 text-slate-200 font-semibold"
                  >
                    <Box className="w-3 h-3 text-cyan-400 shrink-0" />
                    <span>{m.title}</span>
                  </span>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2 pt-1">
                {!previewUsed && (
                  <button
                    type="button"
                    onClick={handleStartFreePreview}
                    className="px-4 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-200 font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                  >
                    <Eye className="w-4 h-4 text-cyan-400" />
                    <span>১০ সেকেন্ড ফ্রি প্রিভিউ দেখুন</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    openUpgradeModal({
                      featureName: "টপিক 3D অ্যানিমেশন",
                      reason:
                        "প্রতিটি টপিকের সাথে যুক্ত ইন্টারেক্টিভ 3D কেমিস্ট্রি অ্যানিমেশন, Compare Mode ও 3D কুইজ আনলক করতে ChemChamp PRO নিন।",
                    });
                  }}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-500 hover:from-amber-400 hover:to-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/20 active:scale-95 transition-all cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>PRO আনলক করুন</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  const renderControlsBar = () => (
    <div className="px-3.5 py-2.5 bg-slate-950/60 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={() => {
            soundService.playClick();
            setAutoRotate((v) => !v);
          }}
          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer ${
            autoRotate
              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/35"
              : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
          }`}
        >
          {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{autoRotate ? "অটো-রোটেশন" : "পজড"}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundService.playClick();
            setShowLabels((v) => !v);
          }}
          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer ${
            showLabels
              ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/35"
              : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
          }`}
        >
          <Tag className="w-3.5 h-3.5" />
          <span>লেবেল</span>
        </button>

        {activeModel.lonePairsCount > 0 && (
          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              setShowLonePairs((v) => !v);
            }}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer ${
              showLonePairs
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/35"
                : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
            }`}
          >
            <Atom className="w-3.5 h-3.5" />
            <span>লোন পেয়ার</span>
          </button>
        )}
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
          className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
          title="জুম আউট"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
          className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
          title="জুম ইন"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setZoom(1);
            setResetSignal((s) => s + 1);
          }}
          className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-emerald-400 cursor-pointer"
          title="রিসেট ভিউ"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );

  const stageContent = (fullscreenView = false) => (
    <div
      className={`flex flex-col rounded-2xl border border-slate-800/80 bg-slate-900/60 overflow-hidden ${
        fullscreenView ? "h-full rounded-none border-0" : ""
      }`}
    >
      {/* Top HUD */}
      <div className="px-4 py-2.5 flex items-center justify-between gap-2 bg-slate-950/60 border-b border-slate-800/70">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[10.5px] font-mono font-black px-1.5 py-0.5 rounded-md bg-cyan-500/15 text-cyan-400 shrink-0">
            #{activeModel.number}
          </span>
          <span className="text-xs sm:text-sm font-black text-white truncate">
            {activeModel.title}
          </span>
          {activeModel.formula && (
            <span className="hidden sm:inline text-xs font-mono font-bold text-teal-400 shrink-0">
              {activeModel.formula}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
            <RotateCw className="w-3.5 h-3.5 text-emerald-400" />
            ড্র্যাগ করে ৩৬০° ঘোরান
          </span>
          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              setIsFullscreen((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 text-[11px] font-bold transition-all cursor-pointer"
          >
            {fullscreenView ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span>বন্ধ করুন</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">ফুল স্ক্রিন</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Interactive 3D Canvas */}
      <div
        className={`relative w-full bg-slate-950/60 overflow-hidden ${
          fullscreenView ? "flex-1 min-h-0" : "h-[320px] sm:h-[400px] lg:h-[450px]"
        }`}
      >
        <Molecule3DCanvas
          model={activeModel}
          activeVariant={activeVariant}
          autoRotate={autoRotate}
          showLabels={showLabels}
          showLonePairs={showLonePairs}
          zoom={zoom}
          sn2Playing={sn2Playing}
          sn2Progress={sn2Progress}
          onSn2ProgressChange={setSn2Progress}
          gasPlaying={gasPlaying}
          gasParam={gasParam}
          onGasParamChange={setGasParam}
          resetSignal={resetSignal}
        />

        {/* Bottom-left badges */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 pointer-events-none flex items-center gap-1.5 flex-wrap">
          {activeModel.hybridization && (
            <span className="px-2 py-0.5 rounded-lg bg-slate-950/80 backdrop-blur-md text-[10.5px] font-mono font-bold text-emerald-400">
              {activeModel.hybridization}
            </span>
          )}
          {activeModel.bondAngle && (
            <span className="px-2 py-0.5 rounded-lg bg-slate-950/80 backdrop-blur-md text-[10.5px] font-mono font-bold text-amber-400">
              {activeModel.specialType === "gas_law"
                ? activeModel.bondAngle
                : `∠ ${activeModel.bondAngle}`}
            </span>
          )}
          {activeModel.lonePairsCount > 0 && (
            <span className="px-2 py-0.5 rounded-lg bg-slate-950/80 backdrop-blur-md text-[10.5px] font-bold text-amber-300">
              LP: {activeModel.lonePairsCount}
            </span>
          )}
        </div>
      </div>

      {/* Variant Switcher */}
      {Array.isArray(activeModel.variants) && activeModel.variants.length > 0 && (
        <div className="px-3.5 py-2 bg-slate-950/40 border-t border-slate-800/70 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1 shrink-0">
            <Layers className="w-3.5 h-3.5 text-emerald-400" />
            ভিউ:
          </span>
          {activeModel.variants.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => {
                soundService.playClick();
                setVariantMap((prev) => ({ ...prev, [activeModel.id]: v.id }));
              }}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer ${
                activeVariant === v.id
                  ? "bg-emerald-500 text-slate-950 font-black"
                  : "bg-white/[0.06] text-slate-300 hover:text-white"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      )}

      {/* Gas Law / Simulation Slider */}
      {activeModel.specialType === "gas_law" && (
        <div className="px-4 py-2.5 bg-slate-950/50 border-t border-slate-800/70 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setGasPlaying((p) => !p)}
            className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
          >
            {gasPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{gasPlaying ? "পজ" : "প্লে"}</span>
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={gasParam}
            onChange={(e) => {
              setGasPlaying(false);
              setGasParam(Number(e.target.value));
            }}
            className="flex-1 accent-emerald-400 cursor-pointer"
          />
          <span className="text-[11px] font-mono text-cyan-400 font-bold shrink-0">
            {Math.round(gasParam * 100)}%
          </span>
        </div>
      )}

      {/* SN2 Mechanism Slider */}
      {activeModel.specialType === "sn2" && (
        <div className="px-4 py-2.5 bg-slate-950/50 border-t border-slate-800/70 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSn2Playing((p) => !p)}
            className="px-2.5 py-1 rounded-lg bg-purple-500/15 text-purple-300 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
          >
            {sn2Playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{sn2Playing ? "পজ" : "প্লে"}</span>
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={sn2Progress}
            onChange={(e) => {
              setSn2Playing(false);
              setSn2Progress(Number(e.target.value));
            }}
            className="flex-1 accent-purple-400 cursor-pointer"
          />
          <span className="text-[11px] font-mono text-purple-300 font-bold shrink-0">
            {Math.round(sn2Progress * 100)}%
          </span>
        </div>
      )}

      {renderControlsBar()}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Multi-model switcher + Feature #5 Compare Mode Toggle */}
      {models.length > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {models.map((m, idx) => {
              const active = !compareMode && idx === selectedIndex;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    setCompareMode(false);
                    setSelectedIndex(idx);
                    setQuizSelectedOption(null);
                    setQuizXpAwardedNow(false);
                    setZoom(1);
                    setResetSignal((s) => s + 1);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer border ${
                    active
                      ? "bg-cyan-500/15 border-cyan-500/40 text-cyan-300 font-black"
                      : "bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  <Box className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>{m.title}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              setCompareMode((v) => !v);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer border ${
              compareMode
                ? "bg-emerald-500 text-slate-950 border-emerald-400 font-black shadow-md shadow-emerald-500/20"
                : "bg-slate-900 border-slate-700 text-emerald-300 hover:bg-emerald-500/15 hover:border-emerald-500/40"
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span>{compareMode ? "একক ভিউতে ফিরুন" : "পাশাপাশি তুলনা (Compare)"}</span>
          </button>
        </div>
      )}

      {/* Feature #5: Side-by-Side 3D Compare Mode */}
      {compareMode && models.length >= 2 ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                label: "মডেল A",
                idx: selectedIndex,
                setIdx: setSelectedIndex,
                model: activeModel,
                variant: activeVariant,
                accent: "text-cyan-400",
              },
              {
                label: "মডেল B",
                idx: compareRightIndex,
                setIdx: setCompareRightIndex,
                model: compareRightModel,
                variant: rightVariant,
                accent: "text-amber-400",
              },
            ].map((slot) => (
              <div
                key={slot.label}
                className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden flex flex-col"
              >
                <div className="px-3.5 py-2.5 bg-slate-950/70 border-b border-slate-800/80 flex items-center justify-between gap-2">
                  <span className={`text-[11px] font-black uppercase ${slot.accent}`}>
                    {slot.label}
                  </span>
                  <select
                    value={slot.idx}
                    onChange={(e) => slot.setIdx(Number(e.target.value))}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs font-bold text-white focus:outline-none focus:border-emerald-500 max-w-[210px] truncate"
                  >
                    {models.map((m, i) => (
                      <option key={m.id} value={i}>
                        #{m.number} {m.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="relative h-[280px] sm:h-[320px] bg-slate-950/60">
                  <Molecule3DCanvas
                    model={slot.model}
                    activeVariant={slot.variant}
                    autoRotate={autoRotate}
                    showLabels={showLabels}
                    showLonePairs={showLonePairs}
                    zoom={zoom}
                    sn2Playing={sn2Playing}
                    sn2Progress={sn2Progress}
                    onSn2ProgressChange={setSn2Progress}
                    gasPlaying={gasPlaying}
                    gasParam={gasParam}
                    onGasParamChange={setGasParam}
                    resetSignal={resetSignal}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Side-by-Side Comparison Matrix */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-950/60 border-b border-slate-800 text-xs font-black text-emerald-400 flex items-center gap-1.5">
              <Columns2 className="w-3.5 h-3.5" />
              <span>তাৎক্ষণিক পার্থক্য ও তুলনা</span>
            </div>
            <div className="divide-y divide-slate-800/70 text-xs">
              {[
                { label: "সংকেত", a: activeModel.formula || "—", b: compareRightModel.formula || "—" },
                { label: "৩ডি জ্যামিতি", a: activeModel.geometry || "—", b: compareRightModel.geometry || "—" },
                { label: "সংকরায়ণ", a: activeModel.hybridization || "—", b: compareRightModel.hybridization || "—" },
                { label: "বন্ধন কোণ", a: activeModel.bondAngle || "—", b: compareRightModel.bondAngle || "—" },
                {
                  label: "মুক্তজোড় (LP)",
                  a: `${activeModel.lonePairsCount ?? 0} জোড়া`,
                  b: `${compareRightModel.lonePairsCount ?? 0} জোড়া`,
                },
              ].map((row) => {
                const isDiff = row.a !== row.b;
                return (
                  <div
                    key={row.label}
                    className={`grid grid-cols-3 gap-2 px-4 py-2.5 items-center ${
                      isDiff ? "bg-emerald-500/[0.04]" : ""
                    }`}
                  >
                    <span className="text-slate-400 font-semibold">{row.label}</span>
                    <span className="font-bold text-cyan-300">{row.a}</span>
                    <span className="font-bold text-amber-300">{row.b}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Single 3D Stage + Study Details */
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          <div className="xl:col-span-8">{stageContent(false)}</div>

          {/* Right/Bottom Study Details */}
          <div className="xl:col-span-4 rounded-2xl border border-slate-800/80 bg-slate-900/50 p-4 space-y-4">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-cyan-400">
                {activeModel.paper}
              </p>
              <h4 className="text-sm font-black text-white mt-0.5">{activeModel.title}</h4>
              {activeModel.description && (
                <p className="text-xs text-slate-300 leading-relaxed mt-2">
                  {activeModel.description}
                </p>
              )}
            </div>

            {activeModel.specialType === "gas_law" ? (
              <GasLawGraphPanel
                gasLawType={activeModel.gasLawType}
                gasParam={gasParam}
                activeVariant={activeVariant}
              />
            ) : (
              <div className="grid grid-cols-2 gap-3 py-3 border-y border-slate-800/80 text-xs">
                <div>
                  <p className="text-[10px] text-slate-500 font-semibold">৩ডি জ্যামিতি</p>
                  <p className="font-bold text-white mt-0.5">{activeModel.geometry || "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-500 font-semibold">সংকরায়ণ</p>
                  <p className="font-mono font-bold text-emerald-400 mt-0.5">
                    {activeModel.hybridization || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-500 font-semibold">বন্ধন কোণ</p>
                  <p className="font-mono font-bold text-amber-400 mt-0.5">
                    {activeModel.bondAngle || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-500 font-semibold">মুক্তজোড় ইলেকট্রন</p>
                  <p className="font-bold text-slate-200 mt-0.5">
                    {activeModel.lonePairsCount ?? 0} জোড়া
                  </p>
                </div>
              </div>
            )}

            {activeModel.examTip && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 flex items-start gap-2 leading-relaxed">
                <Lightbulb className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <p>{activeModel.examTip}</p>
              </div>
            )}

            {Array.isArray(activeModel.facts) && activeModel.facts.length > 0 && (
              <ul className="space-y-1.5 text-xs text-slate-300">
                {activeModel.facts.map((fact, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-emerald-400 font-bold">•</span>
                    <span>{fact}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Feature #3: 1-Minute 3D Quick Quiz + +15 XP Bonus */}
      {quickQuiz && (
        <div className="rounded-2xl border border-emerald-500/25 bg-gradient-to-r from-slate-900/90 via-slate-900/70 to-emerald-950/30 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Trophy className="w-4 h-4" />
              </span>
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-400">
                  ১-মিনিট 3D কুইক চ্যালেঞ্জ
                </p>
                <h5 className="text-xs sm:text-sm font-black text-white">{quickQuiz.question}</h5>
              </div>
            </div>

            {completedQuizIds.includes(activeModel.id) ? (
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-black text-emerald-300 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{quizXpAwardedNow ? "+15 XP অর্জিত! 🎉" : "সম্পন্ন ✓"}</span>
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-[11px] font-black text-amber-300">
                +15 XP বোনাস
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {quickQuiz.options.map((opt, idx) => {
              const isPicked = quizSelectedOption === idx;
              const isCorrectOpt = idx === quickQuiz.correctIndex;
              const answered = quizSelectedOption !== null;
              let btnStyle =
                "bg-slate-950/80 border-slate-800 text-slate-200 hover:border-emerald-500/50 hover:bg-slate-900";
              if (answered) {
                if (isCorrectOpt) {
                  btnStyle = "bg-emerald-500/20 border-emerald-400 text-emerald-200 font-black";
                } else if (isPicked) {
                  btnStyle = "bg-rose-500/20 border-rose-400 text-rose-200";
                } else {
                  btnStyle = "bg-slate-950/40 border-slate-800/60 text-slate-500";
                }
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={answered}
                  onClick={() => handleAnswerQuickQuiz(idx)}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold text-left transition-all flex items-center justify-between gap-1.5 cursor-pointer disabled:cursor-default ${btnStyle}`}
                >
                  <span className="truncate">{opt}</span>
                  {answered && isCorrectOpt && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  )}
                  {answered && isPicked && !isCorrectOpt && (
                    <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {quizSelectedOption !== null && (
            <div className="text-xs text-slate-300 bg-slate-950/60 border border-slate-800/80 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
              <span>💡 {quickQuiz.explanation}</span>
              {quizSelectedOption !== quickQuiz.correctIndex && (
                <button
                  type="button"
                  onClick={() => setQuizSelectedOption(null)}
                  className="text-cyan-400 hover:text-cyan-300 font-bold shrink-0 cursor-pointer"
                >
                  আবার চেষ্টা
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Fullscreen Portal */}
      {isFullscreen &&
        createPortal(
          <div className="fixed inset-0 z-[70] bg-slate-950 flex flex-col">
            {stageContent(true)}
          </div>,
          document.body
        )}
    </div>
  );
}
