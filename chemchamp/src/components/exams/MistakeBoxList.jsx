import React, { useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Award,
  X,
  Trash2,
  SlidersHorizontal,
} from "lucide-react";
import KaTeXMath from "../common/KaTeXMath";
import { ERROR_CATEGORIES } from "../../services/mistakeService";

const toBnDigits = (val) =>
  String(val).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);

export default function MistakeBoxList({
  questions = [],
  onUpdateMistake,
  onClearMistake,
}) {
  const [activeBoxFilter, setActiveBoxFilter] = useState("all"); // all | 1 | 2 | 3 | 4
  const [activeErrorFilter, setActiveErrorFilter] = useState("all"); // all | errorType
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [activeReTest, setActiveReTest] = useState(null);
  const [selectedOption, setSelectedOption] = useState(null);
  const [reTestFeedback, setReTestFeedback] = useState(null);

  const boxLabels = {
    all: "সকল লেভেল",
    1: "Box 1 • ১ দিন",
    2: "Box 2 • ৩ দিন",
    3: "Box 3 • ৭ দিন",
    4: "Mastered • ২১ দিন",
  };

  const filteredQuestions = questions.filter((q) => {
    const level = q.level || 1;
    const matchesBox =
      activeBoxFilter === "all" ? true : level === Number(activeBoxFilter);
    const matchesErr =
      activeErrorFilter === "all"
        ? true
        : (q.errorType || "থিওরি ল্যাক") === activeErrorFilter;
    return matchesBox && matchesErr;
  });

  const activeFilterCount =
    (activeBoxFilter !== "all" ? 1 : 0) + (activeErrorFilter !== "all" ? 1 : 0);

  const handleStartReTest = (q) => {
    setActiveReTest(q);
    setSelectedOption(null);
    setReTestFeedback(null);
  };

  const handleChangeErrorCategory = (q, newErrorType) => {
    if (onUpdateMistake) {
      onUpdateMistake({
        ...q,
        errorType: newErrorType,
      });
    }
  };

  const handleVerifyAnswer = (optionChosen) => {
    setSelectedOption(optionChosen);
    const isCorrect = optionChosen === activeReTest.correctOption;
    setReTestFeedback({ isCorrect });

    if (onUpdateMistake) {
      const currentLevel = activeReTest.level || 1;
      const nextLevel = isCorrect ? Math.min(4, currentLevel + 1) : 1;
      const nextInterval =
        nextLevel === 4
          ? "২১ দিন পর (Mastered)"
          : nextLevel === 3
          ? "৭ দিন পর রিভিশন"
          : nextLevel === 2
          ? "৩ দিন পর রিভিশন"
          : "১ দিন পর রিভিশন";

      setTimeout(() => {
        onUpdateMistake({
          ...activeReTest,
          level: nextLevel,
          reviewInterval: nextInterval,
        });
      }, 900);
    }
  };

  if (!questions || questions.length === 0) {
    return (
      <div className="p-10 text-center text-slate-500 bg-slate-900/45 rounded-2xl border border-white/[0.06]">
        <Sparkles className="w-8 h-8 mx-auto mb-2 text-emerald-400 animate-pulse" />
        <h4 className="text-sm font-bold text-white mb-1">
          অসাধারণ! মিস্টেক খাতা সম্পূর্ণ ফাঁকা
        </h4>
        <p className="text-xs text-slate-400">
          পরীক্ষায় বা ক্যাপসুলে ভুল হওয়া প্রশ্নগুলো স্বয়ংক্রিয়ভাবে এখানে এসে জমা হবে।
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {/* ১. মিনিমাল বর্ডারলেস হেডার + স্মার্ট ফিল্টার বাটন */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2 min-w-0">
            <RotateCcw className="w-4 h-4 text-rose-400 shrink-0" />
            <h3 className="text-sm font-black text-white tracking-tight truncate">
              মিস্টেক খাতা
            </h3>
            <span className="text-[11px] font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-full shrink-0">
              {toBnDigits(filteredQuestions.length)}টি
            </span>
          </div>

          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className={`h-9 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 shrink-0 cursor-pointer ${
              activeFilterCount > 0
                ? "bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/40"
                : "bg-slate-900/75 text-slate-300 hover:text-white"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>ফিল্টার</span>
            {activeFilterCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-rose-400 text-slate-950 text-[10px] font-black flex items-center justify-center">
                {toBnDigits(activeFilterCount)}
              </span>
            )}
          </button>
        </div>

        {/* অ্যাক্টিভ ফিল্টার চিপস (শুধু ফিল্টার সিলেক্ট করা থাকলে দেখাবে) */}
        {activeFilterCount > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
            {activeBoxFilter !== "all" && (
              <button
                type="button"
                onClick={() => setActiveBoxFilter("all")}
                className="px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-300 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <span>{boxLabels[activeBoxFilter]}</span>
                <span>×</span>
              </button>
            )}
            {activeErrorFilter !== "all" && (
              <button
                type="button"
                onClick={() => setActiveErrorFilter("all")}
                className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <span>{activeErrorFilter}</span>
                <span>×</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* ২. বর্ডারলেস ক্লিন মিস্টেক লিস্ট */}
      {filteredQuestions.length === 0 ? (
        <div className="p-8 text-center text-slate-500 bg-slate-900/45 rounded-2xl border border-white/[0.06] space-y-2">
          <p className="text-xs text-slate-400">এই ফিল্টারে বর্তমানে কোনো ভুল প্রশ্ন নেই।</p>
          <button
            type="button"
            onClick={() => {
              setActiveBoxFilter("all");
              setActiveErrorFilter("all");
            }}
            className="text-xs font-bold text-rose-400 hover:underline cursor-pointer"
          >
            ফিল্টার রিসেট করুন ↺
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredQuestions.map((q) => {
            const level = q.level || 1;
            const isMastered = level >= 4;
            const currentErrorType = q.errorType || "থিওরি ল্যাক";

            return (
              <article
                key={q.id}
                className={`p-4 rounded-2xl border transition-colors space-y-3 ${
                  isMastered
                    ? "bg-emerald-950/20 border-emerald-500/20"
                    : "bg-slate-900/55 border-white/[0.07]"
                }`}
              >
                {/* কার্ড মেটা রো (বর্ডারলেস) */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0 text-[11px]">
                    <span
                      className={`font-bold shrink-0 flex items-center gap-1 ${
                        isMastered ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {isMastered ? (
                        <>
                          <Award className="w-3.5 h-3.5" /> Mastered
                        </>
                      ) : (
                        `Box ${toBnDigits(level)}`
                      )}
                    </span>
                    {q.tag && (
                      <>
                        <span className="text-slate-600">•</span>
                        <span className="text-slate-400 font-medium truncate">{q.tag}</span>
                      </>
                    )}
                  </div>

                  {onClearMistake && (
                    <button
                      type="button"
                      onClick={() => onClearMistake(q.id)}
                      title="মুছুন"
                      aria-label="মুছুন"
                      className="p-1 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* প্রশ্ন */}
                <h4 className="text-[13.5px] sm:text-sm font-bold text-white leading-relaxed">
                  <KaTeXMath math={q.title} />
                </h4>

                {/* ভুল বনাম সঠিক উত্তর (কোনো নেস্টেড বক্স নেই) */}
                <div className="pl-3 border-l-2 border-slate-700/80 space-y-1.5 text-xs sm:text-[13px]">
                  <p className="text-rose-400/95 flex items-start gap-1.5 leading-snug">
                    <span className="shrink-0 font-bold">✕ ভুল:</span>
                    <span className="text-rose-300/90">
                      <KaTeXMath math={String(q.wrongOption)} />
                    </span>
                  </p>
                  <p className="text-emerald-400 flex items-start gap-1.5 leading-snug">
                    <span className="shrink-0 font-bold">✓ সঠিক:</span>
                    <span className="text-emerald-300">
                      <KaTeXMath math={String(q.correctOption)} />
                    </span>
                  </p>
                </div>

                {/* নিচের অ্যাকশন রো: ভুলের কারণ পিল + রিভিশন বাটন */}
                <div className="pt-2.5 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
                    {ERROR_CATEGORIES.map((cat) => {
                      const active = currentErrorType === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => handleChangeErrorCategory(q, cat.id)}
                          className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold whitespace-nowrap transition-all shrink-0 cursor-pointer ${
                            active
                              ? "bg-white/12 text-white"
                              : "bg-transparent text-slate-500 hover:text-slate-300"
                          }`}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleStartReTest(q)}
                    className="w-full sm:w-auto px-4 py-2 bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-slate-950 font-black text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 active:scale-95 shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>পুনরায় সমাধান</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* ৩. স্মার্ট ফিল্টার পপআপ (Mobile Bottom Sheet / Desktop Modal) */}
      {filtersOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[110] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
            onClick={() => setFiltersOpen(false)}
          >
            <div
              className="w-full sm:max-w-md bg-slate-900 border-t sm:border border-white/10 rounded-t-3xl sm:rounded-2xl p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:p-5 shadow-2xl space-y-5 animate-sheet-up sm:animate-none max-h-[82dvh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sm:hidden w-10 h-1 rounded-full bg-slate-700 mx-auto shrink-0" />

              <div className="flex items-center justify-between gap-2 shrink-0">
                <div>
                  <h4 className="text-sm font-black text-white">মিস্টেক ফিল্টার</h4>
                  <p className="text-[11px] text-slate-400">
                    রিভিশন লেভেল ও ভুলের ধরন অনুযায়ী বাছাই করুন
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFiltersOpen(false)}
                  aria-label="বন্ধ করুন"
                  className="w-8 h-8 rounded-xl bg-slate-950 text-slate-400 hover:text-white flex items-center justify-center active:scale-90 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto scrollbar-none space-y-5">
                {/* রিভিশন লেভেল */}
                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                    রিভিশন লেভেল (Leitner)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {["all", "1", "2", "3", "4"].map((boxKey) => (
                      <button
                        key={boxKey}
                        type="button"
                        onClick={() => setActiveBoxFilter(boxKey)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                          activeBoxFilter === boxKey
                            ? "bg-rose-500 text-white font-black"
                            : "bg-slate-950/80 text-slate-300 hover:text-white"
                        }`}
                      >
                        {boxLabels[boxKey]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* ভুলের ধরন */}
                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                    ভুলের ধরন
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setActiveErrorFilter("all")}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                        activeErrorFilter === "all"
                          ? "bg-amber-400 text-slate-950 font-black"
                          : "bg-slate-950/80 text-slate-300 hover:text-white"
                      }`}
                    >
                      সব কারণ
                    </button>
                    {ERROR_CATEGORIES.map((cat) => {
                      const count = questions.filter(
                        (q) => (q.errorType || "থিওরি ল্যাক") === cat.id
                      ).length;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setActiveErrorFilter(cat.id)}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                            activeErrorFilter === cat.id
                              ? "bg-amber-400 text-slate-950 font-black"
                              : "bg-slate-950/80 text-slate-300 hover:text-white"
                          }`}
                        >
                          {cat.label} ({toBnDigits(count)})
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-white/[0.08] flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setActiveBoxFilter("all");
                    setActiveErrorFilter("all");
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-950 text-slate-300 hover:text-white text-xs font-bold active:scale-95 transition-all cursor-pointer"
                >
                  রিসেট
                </button>
                <button
                  type="button"
                  onClick={() => setFiltersOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 text-slate-950 text-xs font-black active:scale-[0.98] transition-all cursor-pointer"
                >
                  ফলাফল দেখুন ({toBnDigits(filteredQuestions.length)}টি)
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* ৪. ইন্টারেক্টিভ রি-টেস্ট পপআপ (Bottom Sheet on Mobile) */}
      {activeReTest &&
        createPortal(
          <div
            className="fixed inset-0 z-[110] bg-slate-950/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
            onClick={() => setActiveReTest(null)}
          >
            <div
              className="bg-slate-900 border-t sm:border border-white/10 rounded-t-3xl sm:rounded-2xl w-full sm:max-w-sm p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:p-5 shadow-2xl relative animate-sheet-up sm:animate-none"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sm:hidden w-10 h-1 rounded-full bg-slate-700 mx-auto mb-3" />

              <button
                type="button"
                onClick={() => setActiveReTest(null)}
                aria-label="বন্ধ করুন"
                className="absolute top-4 right-4 w-8 h-8 rounded-xl bg-slate-950 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <span className="text-[10.5px] font-bold text-rose-400">
                রিভিশন ড্রিল
              </span>

              <h3 className="text-sm font-bold text-white mt-1.5 mb-4 leading-relaxed pr-8">
                <KaTeXMath math={activeReTest.title} />
              </h3>

              <div className="space-y-2">
                {[activeReTest.wrongOption, activeReTest.correctOption]
                  .sort()
                  .map((opt, i) => {
                    const isChosen = selectedOption === opt;
                    const isCorrectAnswer = opt === activeReTest.correctOption;

                    let optStyle =
                      "bg-slate-950/80 text-slate-200 hover:bg-slate-800/80";
                    if (reTestFeedback) {
                      if (isCorrectAnswer) {
                        optStyle =
                          "bg-emerald-500/20 text-emerald-300 font-bold ring-1 ring-emerald-500/50";
                      } else if (isChosen && !isCorrectAnswer) {
                        optStyle =
                          "bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/50";
                      }
                    }

                    return (
                      <button
                        key={i}
                        type="button"
                        disabled={reTestFeedback !== null}
                        onClick={() => handleVerifyAnswer(opt)}
                        className={`w-full text-left p-3 rounded-xl text-xs transition-all flex items-center justify-between active:scale-[0.98] cursor-pointer ${optStyle}`}
                      >
                        <span>
                          <KaTeXMath math={String(opt)} />
                        </span>
                        {reTestFeedback && isCorrectAnswer && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 ml-2" />
                        )}
                        {reTestFeedback && isChosen && !isCorrectAnswer && (
                          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 ml-2" />
                        )}
                      </button>
                    );
                  })}
              </div>

              {reTestFeedback && (
                <div
                  className={`mt-3.5 p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                    reTestFeedback.isCorrect
                      ? "bg-emerald-500/10 text-emerald-400"
                      : "bg-rose-500/10 text-rose-400"
                  }`}
                >
                  {reTestFeedback.isCorrect ? (
                    <>
                      <Sparkles className="w-4 h-4 shrink-0" />
                      <span>সঠিক উত্তর! পরবর্তী রিভিশন লেভেলে উন্নীত হয়েছে।</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>ভুল হয়েছে — পুনরায় Box 1 রিভিশনে রাখা হলো।</span>
                    </>
                  )}
                </div>
              )}

              {reTestFeedback && (
                <button
                  type="button"
                  onClick={() => setActiveReTest(null)}
                  className="mt-3 w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
                >
                  বন্ধ করুন
                </button>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
