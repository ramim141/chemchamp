import React, { useState } from "react";
import { createPortal } from "react-dom";
import {
  Swords,
  Trophy,
  Shield,
  SlidersHorizontal,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export default function BossFightArena({
  bosses = [],
  selectedBoss = null,
  onSelectBoss,
  hp = 1000,
  maxHp = 1000,
  shield = 100,
  onStart,
  defeatedBossIds = [],
}) {
  const [filterPaper, setFilterPaper] = useState("all"); // all | 1 | 2
  const [filterStatus, setFilterStatus] = useState("all"); // all | remaining | defeated
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filteredBosses = bosses.filter((b) => {
    const matchesPaper =
      filterPaper === "all" ? true : Number(b.paper) === Number(filterPaper);
    const isDefeated = defeatedBossIds.includes(b.id);
    const matchesStatus =
      filterStatus === "all"
        ? true
        : filterStatus === "defeated"
        ? isDefeated
        : !isDefeated;
    return matchesPaper && matchesStatus;
  });

  const activeBoss =
    filteredBosses.find((b) => b.id === selectedBoss?.id) ||
    filteredBosses[0] ||
    selectedBoss ||
    bosses[0] ||
    null;

  const activeFilterCount =
    (filterPaper !== "all" ? 1 : 0) + (filterStatus !== "all" ? 1 : 0);

  const isCurrentDefeated = activeBoss
    ? defeatedBossIds.includes(activeBoss.id) || hp === 0
    : false;

  if (bosses.length === 0) {
    return (
      <div className="p-12 text-center rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
        <Swords className="w-10 h-10 text-slate-600 mx-auto" />
        <h4 className="text-sm font-bold text-slate-300">ডাটাবেজে কোনো অধ্যায় পাওয়া যায়নি</h4>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          অ্যাডমিন স্টুডিও থেকে নতুন অধ্যায় ও প্রশ্ন যুক্ত করলে সংশ্লিষ্ট অধ্যায়ের জন্য স্বয়ংক্রিয়ভাবে বস যুদ্ধ আনলক হবে।
        </p>
      </div>
    );
  }

  if (!activeBoss) return null;

  const hasQuestions = (activeBoss.availableQuestionsCount ?? 1) > 0;

  const hpPercent = Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100)));
  const toBn = (v) => String(v).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);

  const activeBossIdx = Math.max(
    0,
    filteredBosses.findIndex((b) => b.id === activeBoss.id)
  );
  const canSwitchBoss = filteredBosses.length > 1;
  const handleStepBoss = (delta) => {
    if (!canSwitchBoss || !onSelectBoss) return;
    const nextIdx =
      (activeBossIdx + delta + filteredBosses.length) % filteredBosses.length;
    onSelectBoss(filteredBosses[nextIdx]);
  };

  return (
    <div className="space-y-3.5 animate-in fade-in">
      {/* ১. ক্লিন হেডার + ডান পাশে ফিল্টার আইকন বাটন */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2 min-w-0">
            <Swords className="w-4 h-4 text-amber-400 shrink-0" />
            <h3 className="text-sm font-black text-white tracking-tight truncate">
              বস অ্যারেনা
            </h3>
            <span className="text-[11px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full shrink-0">
              {toBn(filteredBosses.length)}টি
            </span>
          </div>

          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            aria-label="বস ফিল্টার"
            className={`h-9 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 shrink-0 cursor-pointer ${
              activeFilterCount > 0
                ? "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/40"
                : "bg-slate-900/75 text-slate-300 hover:text-white"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>ফিল্টার</span>
            {activeFilterCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black flex items-center justify-center">
                {toBn(activeFilterCount)}
              </span>
            )}
          </button>
        </div>

        {/* অ্যাক্টিভ ফিল্টার চিপস */}
        {activeFilterCount > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
            {filterPaper !== "all" && (
              <button
                type="button"
                onClick={() => setFilterPaper("all")}
                className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <span>{filterPaper === "1" ? "১ম পত্র" : "২য় পত্র"}</span>
                <span>×</span>
              </button>
            )}
            {filterStatus !== "all" && (
              <button
                type="button"
                onClick={() => setFilterStatus("all")}
                className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <span>{filterStatus === "defeated" ? "পরাজিত" : "বাকি আছে"}</span>
                <span>×</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* ২. সক্রিয় বস স্পটলাইট অ্যারেনা (Clean Borderless Game Card) */}
      <div
        className={`p-5 sm:p-6 rounded-3xl bg-gradient-to-b ${
          activeBoss.colorTheme || "from-amber-950/35 via-slate-900/90 to-slate-950"
        } border border-white/[0.08] relative overflow-hidden`}
      >
        {/* Ambient Boss Aura */}
        <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-56 h-36 rounded-full bg-amber-500/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center text-center">
          {/* Victory Pill */}
          {isCurrentDefeated && (
            <div className="mb-3 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-[11px] font-bold flex items-center gap-1.5 animate-in zoom-in-95">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>বস পরাজিত • Boss Slayer</span>
            </div>
          )}

          {/* Boss Avatar with Prev / Next Switcher Arrows */}
          <div className="w-full max-w-xs flex items-center justify-between gap-3 mb-3">
            {canSwitchBoss ? (
              <button
                type="button"
                onClick={() => handleStepBoss(-1)}
                aria-label="পূর্ববর্তী বস"
                className="w-9 h-9 rounded-full bg-slate-950/60 hover:bg-slate-900 text-slate-300 hover:text-white flex items-center justify-center active:scale-90 transition-all cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            ) : (
              <div className="w-9" />
            )}

            <div className="w-20 h-20 rounded-3xl bg-slate-950/75 ring-1 ring-white/10 flex items-center justify-center text-5xl shadow-xl">
              {activeBoss.avatar}
            </div>

            {canSwitchBoss ? (
              <button
                type="button"
                onClick={() => handleStepBoss(1)}
                aria-label="পরবর্তী বস"
                className="w-9 h-9 rounded-full bg-slate-950/60 hover:bg-slate-900 text-slate-300 hover:text-white flex items-center justify-center active:scale-90 transition-all cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="w-9" />
            )}
          </div>

          {/* Subtle Pagination Dots */}
          {canSwitchBoss && (
            <div className="flex items-center justify-center gap-1.5 mb-2.5">
              {filteredBosses.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onSelectBoss && onSelectBoss(b)}
                  aria-label={b.name}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    i === activeBossIdx
                      ? "w-5 bg-amber-400"
                      : "w-1.5 bg-slate-700 hover:bg-slate-500"
                  }`}
                />
              ))}
            </div>
          )}

          <span className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-white/[0.06] text-amber-300 mb-1.5">
            {activeBoss.chapterName} • {activeBoss.paper === 2 ? "২য় পত্র" : "১ম পত্র"}
          </span>

          <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            {activeBoss.name}
          </h3>
          <p className="text-xs text-amber-300/90 font-semibold mt-0.5">
            {activeBoss.title}
          </p>

          <p className="text-xs sm:text-[13px] text-slate-300 max-w-md leading-relaxed mt-2.5">
            {activeBoss.description}
          </p>

          {/* বসের দুর্বলতা (No Truncation, No Heavy Box) */}
          {activeBoss.weakness && (
            <div className="mt-3.5 w-full max-w-md px-3.5 py-2 rounded-xl bg-slate-950/50 text-[11.5px] text-slate-300 leading-snug">
              <span className="text-amber-400 font-bold">⚡ দুর্বলতা: </span>
              <span>{activeBoss.weakness}</span>
            </div>
          )}

          {/* HP বার + স্ট্যাটস রো */}
          <div className="w-full max-w-md mt-4 space-y-2.5">
            <div>
              <div className="flex justify-between text-[11px] font-mono font-bold mb-1">
                <span className="text-rose-300">HP {hp} / {maxHp}</span>
                <span className="text-slate-400">{hpPercent}%</span>
              </div>
              <div className="w-full bg-slate-950/90 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400 h-full rounded-full transition-all duration-500"
                  style={{ width: `${hpPercent}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-left">
              <div className="px-3 py-2 rounded-xl bg-slate-950/45 flex items-center gap-2">
                <Shield className="w-4 h-4 text-teal-400 shrink-0" />
                <div>
                  <span className="text-[10px] text-slate-400 block leading-none">ডিফেন্স শিল্ড</span>
                  <span className="text-xs font-mono font-black text-white">{shield}%</span>
                </div>
              </div>
              <div className="px-3 py-2 rounded-xl bg-slate-950/45 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                <div>
                  <span className="text-[10px] text-slate-400 block leading-none">বিজয়ী পুরস্কার</span>
                  <span className="text-xs font-mono font-black text-amber-400">
                    +{activeBoss.xpReward || 300} XP
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* প্রাইমারি অ্যাকশন বাটন + খেলার নিয়ম */}
          <div className="w-full max-w-md mt-5 space-y-2.5">
            {hasQuestions ? (
              <button
                type="button"
                onClick={() => onStart && onStart(activeBoss)}
                className="w-full py-3.5 px-5 bg-gradient-to-r from-amber-500 via-orange-400 to-amber-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-sm rounded-2xl shadow-lg shadow-amber-500/25 transition-all flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer"
              >
                <Swords className="w-4 h-4 shrink-0" />
                <span>
                  {isCurrentDefeated ? "আবার বস ফাইট খেলুন" : "বস ফাইট শুরু করুন"}
                </span>
              </button>
            ) : (
              <div className="p-3 rounded-xl bg-slate-950/60 text-xs text-slate-400">
                এই অধ্যায়ে এখনো কোনো MCQ প্রশ্ন যুক্ত করা হয়নি।
              </div>
            )}

            <p className="text-[10.5px] text-slate-400 leading-relaxed">
              সঠিক উত্তর = বসের HP ড্যামেজ • ভুল উত্তর = −২৫% শিল্ড • ৮০%+ সঠিক হলে ১ রাউন্ডেই জয়
            </p>
          </div>
        </div>
      </div>

      {/* ৩. বস ফিল্টার পপআপ (Mobile Bottom Sheet / Desktop Modal) */}
      {filtersOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[110] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
            onClick={() => setFiltersOpen(false)}
          >
            <div
              className="w-full sm:max-w-md bg-slate-900 border-t sm:border border-white/10 rounded-t-3xl sm:rounded-2xl p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:p-5 shadow-2xl space-y-5 animate-sheet-up sm:animate-none"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sm:hidden w-10 h-1 rounded-full bg-slate-700 mx-auto" />

              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-black text-white">বস অ্যারেনা ফিল্টার</h4>
                  <p className="text-[11px] text-slate-400">পত্র ও বিজয়ের অবস্থা অনুযায়ী বাছাই করুন</p>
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

              <div className="space-y-4">
                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                    পত্র নির্বাচন
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 bg-slate-950/80 p-1 rounded-xl">
                    {[
                      { id: "all", label: "সব পত্র" },
                      { id: "1", label: "১ম পত্র" },
                      { id: "2", label: "২য় পত্র" },
                    ].map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setFilterPaper(p.id)}
                        className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          filterPaper === p.id
                            ? "bg-amber-500 text-slate-950 font-black shadow-sm"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                    অবস্থা
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 bg-slate-950/80 p-1 rounded-xl">
                    {[
                      { id: "all", label: "সব বস" },
                      { id: "remaining", label: "বাকি আছে" },
                      { id: "defeated", label: "পরাজিত 🏆" },
                    ].map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setFilterStatus(st.id)}
                        className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          filterStatus === st.id
                            ? "bg-emerald-500 text-slate-950 font-black shadow-sm"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>
                {/* সরাসরি বস নির্বাচন */}
                {filteredBosses.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                      অধ্যায়-বস বাছাই করুন
                    </span>
                    <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto scrollbar-none">
                      {filteredBosses.map((b) => {
                        const isSel = b.id === activeBoss.id;
                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => {
                              onSelectBoss && onSelectBoss(b);
                              setFiltersOpen(false);
                            }}
                            className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer ${
                              isSel
                                ? "bg-amber-500 text-slate-950 font-black"
                                : "bg-slate-950/80 text-slate-300 hover:text-white"
                            }`}
                          >
                            <span>{b.avatar}</span>
                            <span>{b.chapterName}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-white/[0.08] flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFilterPaper("all");
                    setFilterStatus("all");
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-950 text-slate-300 hover:text-white text-xs font-bold active:scale-95 transition-all cursor-pointer"
                >
                  রিসেট
                </button>
                <button
                  type="button"
                  onClick={() => setFiltersOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-400 text-slate-950 text-xs font-black active:scale-[0.98] transition-all cursor-pointer"
                >
                  ফলাফল দেখুন ({toBn(filteredBosses.length)}টি)
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
