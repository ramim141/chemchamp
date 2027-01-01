import { useState, useMemo, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Box,
  Search,
  RotateCw,
  Pause,
  Play,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Tag,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  Atom,
  Layers,
  Maximize2,
  Minimize2,
  BookOpen,
  FolderOpen,
  SlidersHorizontal,
  X,
  Lock,
} from "lucide-react";
import Seo from "../components/common/Seo";
import Molecule3DCanvas from "../components/lab3d/Molecule3DCanvas";
import GasLawGraphPanel from "../components/lab3d/GasLawGraphPanel";
import {
  getBohrTransitionInfo,
  getEmBandInfo,
  getAufbauState,
  getKspState,
  getCommonIonState,
  getFlameTestState,
  getWetTestState,
  getDeBroglieState,
  getGlauberState,
  getNuclideState,
} from "../components/lab3d/qualChemRenderers";
import {
  CHEMISTRY_3D_MODELS,
  LAB3D_CATEGORIES,
  LAB3D_PAPERS,
  getModelPaperMeta,
} from "../data/chemistry3dModels";
import { soundService } from "../services/soundService";
import { useSubscription } from "../context/SubscriptionContext";

export default function Lab3D() {
  const { isPro, freeLimits, openUpgradeModal } = useSubscription();
  const freeModelLimit = Math.max(0, Number(freeLimits?.lab3dModelsLimit ?? 3));

  const isModelLockedById = (modelId) => {
    if (isPro) return false;
    const globalIdx = CHEMISTRY_3D_MODELS.findIndex((m) => m.id === modelId);
    return globalIdx < 0 || globalIdx >= freeModelLimit;
  };

  const openLabUpgradeModal = (targetModel) => {
    openUpgradeModal({
      featureName: targetModel?.title || "৩ডি কেমিস্ট্রি ল্যাব মডেল",
      reason:
        freeModelLimit === 0
          ? "৩ডি কেমিস্ট্রি ল্যাবের ইন্টারেক্টিভ ৩ডি সিমুলেশন দেখতে ChemChamp PRO আনলক করুন।"
          : `ফ্রি প্ল্যানে প্রথম ${freeModelLimit}টি ৩ডি মডেল খোলা থাকে। সব ইন্টারেক্টিভ ৩ডি সিমুলেশন দেখতে PRO আনলক করুন।`,
    });
  };

  const [selectedPaper, setSelectedPaper] = useState("all"); // "all" | "paper1" | "paper2"
  const [selectedChapter, setSelectedChapter] = useState("all"); // "all" | "p1-ch2" | ...
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [modelPickerOpen, setModelPickerOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(CHEMISTRY_3D_MODELS[0].id);

  // 3D Stage Controls
  const [autoRotate, setAutoRotate] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showLonePairs, setShowLonePairs] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [resetSignal, setResetSignal] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Special model states
  const [variantMap, setVariantMap] = useState({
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
  });
  const [sn2Playing, setSn2Playing] = useState(true);
  const [sn2Progress, setSn2Progress] = useState(0);
  const [gasPlaying, setGasPlaying] = useState(true);
  const [gasParam, setGasParam] = useState(0.32);

  const stageRef = useRef(null);
  const fullscreenContainerRef = useRef(null);

  // Lock body scroll & support Escape key when in Full Screen mode
  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsFullscreen(false);
      } else if (e.key === "ArrowRight") {
        const currIdx = CHEMISTRY_3D_MODELS.findIndex((m) => m.id === selectedId);
        const nextModel = CHEMISTRY_3D_MODELS[(currIdx + 1) % CHEMISTRY_3D_MODELS.length];
        if (!isPro && isModelLockedById(nextModel.id)) {
          setIsFullscreen(false);
          openLabUpgradeModal(nextModel);
          return;
        }
        setSelectedId(nextModel.id);
      } else if (e.key === "ArrowLeft") {
        const currIdx = CHEMISTRY_3D_MODELS.findIndex((m) => m.id === selectedId);
        const prevModel =
          CHEMISTRY_3D_MODELS[(currIdx - 1 + CHEMISTRY_3D_MODELS.length) % CHEMISTRY_3D_MODELS.length];
        if (!isPro && isModelLockedById(prevModel.id)) {
          setIsFullscreen(false);
          openLabUpgradeModal(prevModel);
          return;
        }
        setSelectedId(prevModel.id);
      }
    };

    const handleNativeFsChange = () => {
      if (!document.fullscreenElement) {
        // User exited native browser fullscreen via Esc
        setIsFullscreen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("fullscreenchange", handleNativeFsChange);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("fullscreenchange", handleNativeFsChange);
    };
  }, [isFullscreen, selectedId, isPro, freeModelLimit]);

  const toggleFullscreen = async () => {
    soundService.playClick();
    if (!isFullscreen && isModelLockedById(selectedId)) {
      const targetModel = CHEMISTRY_3D_MODELS.find((m) => m.id === selectedId);
      openLabUpgradeModal(targetModel);
      return;
    }
    if (!isFullscreen) {
      setIsFullscreen(true);
      // Try native browser fullscreen after portal mounts (graceful fallback on iOS/mobile)
      setTimeout(() => {
        if (fullscreenContainerRef.current?.requestFullscreen) {
          fullscreenContainerRef.current.requestFullscreen().catch(() => {});
        }
      }, 30);
    } else {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setIsFullscreen(false);
    }
  };

  // Enrich models with paperId & chapterId once
  const enrichedModels = useMemo(() => {
    return CHEMISTRY_3D_MODELS.map((m) => ({
      ...m,
      ...getModelPaperMeta(m),
    }));
  }, []);

  // Paper counts
  const paperCounts = useMemo(() => {
    const counts = { all: enrichedModels.length, paper1: 0, paper2: 0 };
    enrichedModels.forEach((m) => {
      if (counts[m.paperId] !== undefined) counts[m.paperId] += 1;
    });
    return counts;
  }, [enrichedModels]);

  // Active paper object & chapter counts for that paper
  const activePaperObj = useMemo(() => {
    return LAB3D_PAPERS.find((p) => p.id === selectedPaper) || null;
  }, [selectedPaper]);

  const chapterCounts = useMemo(() => {
    const map = {};
    enrichedModels.forEach((m) => {
      map[m.chapterId] = (map[m.chapterId] || 0) + 1;
    });
    return map;
  }, [enrichedModels]);

  // Models scoped by Paper & Chapter (used for dynamic category badge counts)
  const paperChapterScopedModels = useMemo(() => {
    return enrichedModels.filter((m) => {
      const matchPaper = selectedPaper === "all" || m.paperId === selectedPaper;
      const matchChapter = selectedChapter === "all" || m.chapterId === selectedChapter;
      return matchPaper && matchChapter;
    });
  }, [enrichedModels, selectedPaper, selectedChapter]);

  const categoryCounts = useMemo(() => {
    const map = { all: paperChapterScopedModels.length };
    paperChapterScopedModels.forEach((m) => {
      map[m.category] = (map[m.category] || 0) + 1;
    });
    return map;
  }, [paperChapterScopedModels]);

  const filteredModels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return paperChapterScopedModels.filter((m) => {
      const matchCat = selectedCategory === "all" || m.category === selectedCategory;
      const matchSearch =
        !q ||
        m.title.toLowerCase().includes(q) ||
        m.formula.toLowerCase().includes(q) ||
        m.geometry.toLowerCase().includes(q) ||
        m.hybridization.toLowerCase().includes(q) ||
        (m.paper && m.paper.toLowerCase().includes(q));
      return matchCat && matchSearch;
    });
  }, [paperChapterScopedModels, selectedCategory, searchQuery]);

  // Auto-switch active 3D model to first UNLOCKED match when paper/chapter/search filter changes
  useEffect(() => {
    if (filteredModels.length > 0 && !filteredModels.some((m) => m.id === selectedId)) {
      const firstUnlocked = filteredModels.find((m) => !isModelLockedById(m.id));
      if (firstUnlocked) {
        setSelectedId(firstUnlocked.id);
        setZoom(1);
      }
    }
  }, [filteredModels, selectedId, isPro, freeModelLimit]);

  // If user loses PRO access or admin switches to Free Preview while on a locked model, snap back to first free model
  useEffect(() => {
    if (!isPro && isModelLockedById(selectedId)) {
      if (isFullscreen) setIsFullscreen(false);
      if (freeModelLimit > 0 && CHEMISTRY_3D_MODELS[0]) {
        setSelectedId(CHEMISTRY_3D_MODELS[0].id);
        setZoom(1);
      }
    }
  }, [isPro, freeModelLimit, selectedId, isFullscreen]);

  const activeModel = useMemo(() => {
    return enrichedModels.find((m) => m.id === selectedId) || enrichedModels[0];
  }, [enrichedModels, selectedId]);

  const isActiveModelLocked = isModelLockedById(activeModel.id);

  const navList = filteredModels.length > 0 ? filteredModels : enrichedModels;
  const activeIndex = Math.max(0, navList.findIndex((m) => m.id === activeModel.id));
  const activeVariant = activeModel.variants
    ? variantMap[activeModel.id] || activeModel.variants[0].id
    : null;

  const handleSelectPaper = (paperId) => {
    soundService.playClick();
    setSelectedPaper(paperId);
    setSelectedChapter("all");
    setSelectedCategory("all");
  };

  const handleSelectChapter = (chapterId) => {
    soundService.playClick();
    setSelectedChapter(chapterId);
    setSelectedCategory("all");
  };

  const handleSelectModel = (modelId, shouldScroll = false) => {
    soundService.playClick();
    if (isModelLockedById(modelId)) {
      const targetModel = CHEMISTRY_3D_MODELS.find((m) => m.id === modelId);
      openLabUpgradeModal(targetModel);
      return;
    }
    setSelectedId(modelId);
    setZoom(1);
    if (shouldScroll && stageRef.current && window.innerWidth < 1024) {
      stageRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handlePrev = () => {
    const prevIdx = (activeIndex - 1 + navList.length) % navList.length;
    handleSelectModel(navList[prevIdx].id);
  };

  const handleNext = () => {
    const nextIdx = (activeIndex + 1) % navList.length;
    handleSelectModel(navList[nextIdx].id);
  };

  return (
    <div className="text-slate-100 pb-3 md:pb-10 pt-3 sm:pt-5 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-5">
      <Seo title="৩ডি অ্যানিমেশন কর্নার" noindex />

      {/* 1. Compact Native App Header + Smart Filter Popup Trigger */}
      {(() => {
        const activeFilterCount =
          (selectedPaper !== "all" ? 1 : 0) +
          (selectedChapter !== "all" ? 1 : 0) +
          (selectedCategory !== "all" ? 1 : 0);
        const activeChapterObj = activePaperObj?.chapters?.find((c) => c.id === selectedChapter);
        const activeCatObj = LAB3D_CATEGORIES.find((c) => c.id === selectedCategory);

        return (
          <header className="space-y-2">
            {/* Single Clean Row: Desktop Title + Search + Smart Filter Button */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
              <div className="hidden md:flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-cyan-400 flex items-center justify-center text-slate-950 shadow-md shadow-emerald-500/20 shrink-0">
                  <Box className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h1 className="text-lg font-black text-white tracking-tight truncate">
                      ৩ডি কেমিস্ট্রি ল্যাব
                    </h1>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-mono shrink-0">
                      {filteredModels.length}টি মডেল
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 truncate">
                    ৩৬০° অণু, অরবিটাল, গ্যাস সূত্র ও লাইভ গ্রাফ
                  </p>
                </div>
              </div>

              {/* Unified Search + Filter Button */}
              <div className="flex items-center gap-2 w-full md:w-auto">
                <div className="relative flex-1 md:w-72">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="খুঁজুন (CH₄, বয়েল, চার্লস, sp³...)"
                    className="w-full h-10 pl-9 pr-12 rounded-xl bg-slate-900/75 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/60 transition-all"
                  />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-full">
                    {filteredModels.length}টি
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    setFiltersOpen(true);
                  }}
                  aria-label="৩ডি ল্যাব ফিল্টার"
                  className={`h-10 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 shrink-0 cursor-pointer ${
                    activeFilterCount > 0
                      ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/40"
                      : "bg-slate-900/75 text-slate-300 hover:text-white"
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>ফিল্টার</span>
                  {activeFilterCount > 0 && (
                    <span className="w-4 h-4 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-black flex items-center justify-center">
                      {activeFilterCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Active Filter Chips (Only visible when filtered) */}
            {activeFilterCount > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
                {selectedPaper !== "all" && (
                  <button
                    type="button"
                    onClick={() => handleSelectPaper("all")}
                    className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <span>{activePaperObj?.shortLabel || selectedPaper}</span>
                    <span>×</span>
                  </button>
                )}
                {selectedChapter !== "all" && activeChapterObj && (
                  <button
                    type="button"
                    onClick={() => handleSelectChapter("all")}
                    className="px-2.5 py-1 rounded-full bg-teal-500/15 text-teal-300 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <span className="max-w-[140px] truncate">{activeChapterObj.title}</span>
                    <span>×</span>
                  </button>
                )}
                {selectedCategory !== "all" && activeCatObj && (
                  <button
                    type="button"
                    onClick={() => {
                      soundService.playClick();
                      setSelectedCategory("all");
                    }}
                    className="px-2.5 py-1 rounded-full bg-cyan-500/15 text-cyan-300 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <span>{activeCatObj.label}</span>
                    <span>×</span>
                  </button>
                )}
              </div>
            )}

            {/* Smart Filter Bottom-Sheet / Desktop Popup */}
            {filtersOpen &&
              createPortal(
                <div
                  className="fixed inset-0 z-[110] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
                  onClick={() => setFiltersOpen(false)}
                >
                  <div
                    className="w-full sm:max-w-md bg-slate-900 border-t sm:border border-white/10 rounded-t-3xl sm:rounded-2xl p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:p-5 shadow-2xl space-y-5 animate-sheet-up sm:animate-none max-h-[85dvh] flex flex-col"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="sm:hidden w-10 h-1 rounded-full bg-slate-700 mx-auto shrink-0" />

                    <div className="flex items-center justify-between gap-2 shrink-0">
                      <div>
                        <h4 className="text-sm font-black text-white">৩ডি ল্যাব ফিল্টার</h4>
                        <p className="text-[11px] text-slate-400">পত্র, অধ্যায় ও টপিক অনুযায়ী মডেল খুঁজুন</p>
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

                    <div className="flex-1 overflow-y-auto scrollbar-none space-y-5 pr-0.5">
                      {/* ১. পত্র নির্বাচন */}
                      <div className="space-y-2">
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                          পত্র নির্বাচন
                        </span>
                        <div className="grid grid-cols-3 gap-1.5 bg-slate-950/80 p-1 rounded-xl">
                          <button
                            type="button"
                            onClick={() => handleSelectPaper("all")}
                            className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              selectedPaper === "all"
                                ? "bg-emerald-500 text-slate-950 font-black shadow-sm"
                                : "text-slate-400 hover:text-white"
                            }`}
                          >
                            সকল ({paperCounts.all})
                          </button>
                          {LAB3D_PAPERS.map((paper) => {
                            const active = selectedPaper === paper.id;
                            return (
                              <button
                                key={paper.id}
                                type="button"
                                onClick={() => handleSelectPaper(paper.id)}
                                className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                  active
                                    ? "bg-emerald-500 text-slate-950 font-black shadow-sm"
                                    : "text-slate-400 hover:text-white"
                                }`}
                              >
                                {paper.shortLabel} ({paperCounts[paper.id] || 0})
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* ২. অধ্যায় (যখন ১ম বা ২য় পত্র সিলেক্ট করা) */}
                      {activePaperObj && (
                        <div className="space-y-2">
                          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                            অধ্যায়
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleSelectChapter("all")}
                              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                                selectedChapter === "all"
                                  ? "bg-teal-400 text-slate-950 font-black"
                                  : "bg-slate-950/80 text-slate-300 hover:text-white"
                              }`}
                            >
                              সব অধ্যায় ({paperCounts[activePaperObj.id] || 0})
                            </button>
                            {activePaperObj.chapters.map((ch) => {
                              const active = selectedChapter === ch.id;
                              const count = chapterCounts[ch.id] || 0;
                              return (
                                <button
                                  key={ch.id}
                                  type="button"
                                  onClick={() => handleSelectChapter(ch.id)}
                                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                                    active
                                      ? "bg-teal-400 text-slate-950 font-black"
                                      : "bg-slate-950/80 text-slate-300 hover:text-white"
                                  }`}
                                >
                                  {ch.title} ({count})
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* ৩. টপিক / ক্যাটাগরি */}
                      <div className="space-y-2">
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                          টপিক ও ক্যাটাগরি
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {LAB3D_CATEGORIES.map((cat) => {
                            const count = categoryCounts[cat.id] || 0;
                            if (cat.id !== "all" && count === 0) return null;
                            const active = selectedCategory === cat.id;
                            return (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => {
                                  soundService.playClick();
                                  setSelectedCategory(cat.id);
                                }}
                                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                                  active
                                    ? "bg-cyan-400 text-slate-950 font-black"
                                    : "bg-slate-950/80 text-slate-300 hover:text-white"
                                }`}
                              >
                                {cat.id === "all" ? "সব টপিক" : cat.label} ({count})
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
                          handleSelectPaper("all");
                          setSearchQuery("");
                        }}
                        className="px-4 py-2.5 rounded-xl bg-slate-950 text-slate-300 hover:text-white text-xs font-bold active:scale-95 transition-all cursor-pointer"
                      >
                        রিসেট
                      </button>
                      <button
                        type="button"
                        onClick={() => setFiltersOpen(false)}
                        className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-400 text-slate-950 text-xs font-black active:scale-[0.98] transition-all shadow-md shadow-emerald-500/20 cursor-pointer"
                      >
                        মডেল দেখুন ({filteredModels.length}টি)
                      </button>
                    </div>
                  </div>
                </div>,
                document.body
              )}
          </header>
        );
      })()}

      {/* 2. Main Interactive 3D Stage + Study Inspector */}
      <section ref={stageRef} className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* Left: 3D Canvas Viewport (Clean Borderless Surface) */}
        <div className="lg:col-span-7 xl:col-span-8 lg:sticky lg:top-20 flex flex-col rounded-2xl bg-slate-900/55 overflow-hidden">
          {/* Top Stage HUD: Title + Quick Mobile Prev/Next + Fullscreen */}
          <div className="px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2 bg-slate-950/35">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[10px] sm:text-[11px] font-mono font-black px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 shrink-0">
                #{activeModel.number}
              </span>
              <div className="min-w-0 flex flex-col sm:flex-row sm:items-center sm:gap-2">
                <span className="text-[13px] sm:text-sm font-black text-white truncate leading-tight">
                  {activeModel.title}
                </span>
                <span className="text-[10.5px] sm:text-xs font-mono font-bold text-teal-400 truncate leading-tight">
                  {activeModel.formula}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setModelPickerOpen(true);
                }}
                aria-label="সব মডেল তালিকা"
                className="lg:hidden h-8 px-2 rounded-lg bg-slate-900/90 text-slate-300 hover:text-emerald-400 text-[10.5px] font-mono font-bold flex items-center gap-1 active:scale-90 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 text-emerald-400" />
                <span>{activeIndex + 1}/{navList.length}</span>
              </button>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="আগের মডেল"
                className="lg:hidden w-8 h-8 rounded-lg bg-slate-900/90 text-slate-300 hover:text-white flex items-center justify-center active:scale-90 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="পরের মডেল"
                className="lg:hidden w-8 h-8 rounded-lg bg-slate-900/90 text-slate-300 hover:text-white flex items-center justify-center active:scale-90 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 mr-1">
                <RotateCw className="w-3.5 h-3.5 text-emerald-400" />
                ড্র্যাগ করে ৩৬০° ঘোরান
              </span>
              <button
                type="button"
                onClick={toggleFullscreen}
                className="inline-flex items-center justify-center gap-1.5 w-8 h-8 sm:w-auto sm:h-auto sm:px-2.5 sm:py-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 text-[11px] font-bold transition-all active:scale-90 cursor-pointer"
                title="ফুল স্ক্রিন মোড"
                aria-label="ফুল স্ক্রিন মোড"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">ফুল স্ক্রিন</span>
              </button>
            </div>
          </div>

          {/* 3D Canvas Box (Fits cleanly inside viewport with controls visible) */}
          <div className="relative h-[285px] sm:h-[360px] lg:h-[420px] xl:h-[460px] w-full bg-slate-950/45 overflow-hidden">
            <div
              className={`w-full h-full transition-all duration-300 ${
                isActiveModelLocked ? "blur-[6px] scale-[1.03] pointer-events-none select-none" : ""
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
            </div>

            {isActiveModelLocked && (
              <div className="absolute inset-0 z-20 bg-slate-950/70 backdrop-blur-[2px] flex items-center justify-center p-4">
                <div className="max-w-sm w-full rounded-2xl bg-slate-900/95 border border-amber-500/35 p-5 text-center space-y-3.5 shadow-2xl">
                  <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm sm:text-base font-black text-white">
                      PRO ৩ডি মডেল লক করা আছে
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {freeModelLimit === 0
                        ? "৩ডি কেমিস্ট্রি ল্যাবের সব ইন্টারেক্টিভ ৩ডি মডেল ও সিমুলেশন দেখতে ChemChamp PRO আনলক করুন।"
                        : `ফ্রি প্ল্যানে প্রথম ${freeModelLimit}টি ৩ডি মডেল খোলা থাকে। সব মডেল আনলক করতে ChemChamp PRO নিন।`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundService.playClick();
                      openLabUpgradeModal(activeModel);
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-500 hover:from-amber-400 hover:to-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/20 active:scale-95 transition-all cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>PRO আনলক করুন</span>
                  </button>
                </div>
              </div>
            )}

            {/* Floating Bottom-Left Spec Pills (Borderless Glass) */}
            {!isActiveModelLocked && (
              <div className="absolute bottom-2.5 left-2.5 right-2.5 pointer-events-none flex items-center gap-1.5 flex-wrap">
                <span className="px-2 py-0.5 rounded-lg bg-slate-950/75 backdrop-blur-md text-[10.5px] font-mono font-bold text-emerald-400">
                  {activeModel.hybridization}
                </span>
                <span className="px-2 py-0.5 rounded-lg bg-slate-950/75 backdrop-blur-md text-[10.5px] font-mono font-bold text-amber-400">
                  {activeModel.specialType === "gas_law" ? activeModel.bondAngle : `∠ ${activeModel.bondAngle}`}
                </span>
                {activeModel.lonePairsCount > 0 && (
                  <span className="px-2 py-0.5 rounded-lg bg-slate-950/75 backdrop-blur-md text-[10.5px] font-bold text-amber-300">
                    LP: {activeModel.lonePairsCount}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Variant Switcher (Orbitals / Diamond-Graphite / Cis-Trans) */}
          {!isActiveModelLocked && activeModel.variants && (
            <div className="px-3.5 py-2 bg-slate-950/35 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
              <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1 shrink-0">
                <Layers className="w-3.5 h-3.5 text-emerald-400" />
                ভিউ:
              </span>
              {activeModel.variants.map((v) => {
                const isSelected = activeVariant === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      soundService.playClick();
                      setVariantMap((prev) => ({ ...prev, [activeModel.id]: v.id }));
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition-all active:scale-95 shrink-0 cursor-pointer ${
                      isSelected
                        ? "bg-emerald-500 text-slate-950 font-black"
                        : "bg-white/[0.06] text-slate-300 hover:text-white"
                    }`}
                  >
                    {v.label}
                  </button>
                );
              })}
            </div>
          )}

          {/* Gas Law Interactive Parameter Controller (Clean Non-Overlapping Mobile Layout) */}
          {!isActiveModelLocked && activeModel.specialType === "gas_law" && (() => {
            const t = activeModel.gasLawType;
            const labels = {
              boyle: ["কম চাপ (1 atm)", `P = ${(1 + gasParam * 4).toFixed(1)} atm • V = ${(10 / (1 + gasParam * 4)).toFixed(1)} L`, "বেশি চাপ (5 atm)", "text-emerald-400"],
              charles: ["শীতল (−100°C)", `T = ${Math.round(173 + gasParam * 400)} K (${Math.round(173 + gasParam * 400 - 273.15)}°C)`, "উত্তপ্ত (+300°C)", "text-amber-400"],
              dalton: ["বেশি O₂", `X(N₂) = ${(0.1 + gasParam * 0.8).toFixed(2)} • X(O₂) = ${(0.9 - gasParam * 0.8).toFixed(2)}`, "বেশি N₂", "text-cyan-400"],
              amagat: ["নিম্ন চাপ", `P = ${Math.round(10 + gasParam * 590)} atm`, "উচ্চ চাপ (600 atm)", "text-amber-400"],
              graham: ["ব্যাপন শুরু", `NH₃: ${(gasParam * 59.5).toFixed(0)} cm • HCl: ${(gasParam * 40.5).toFixed(0)} cm`, "NH₄Cl বলয়", "text-cyan-400"],
              gay_lussac: ["200 K", `T = ${Math.round(200 + gasParam * 400)} K • P = ${(1 + gasParam * 2).toFixed(2)} atm`, "600 K", "text-rose-400"],
              avogadro: ["0.5 mol", `n = ${(0.5 + gasParam * 2.5).toFixed(2)} mol • V = ${((0.5 + gasParam * 2.5) * 22.4).toFixed(1)} L`, "3.0 mol", "text-emerald-400"],
              maxwell: ["150 K", `T = ${Math.round(150 + gasParam * 750)} K`, "900 K", "text-amber-400"],
              andrews: ["গ্যাস", gasParam < 0.42 ? "CO₂ গ্যাস" : gasParam < 0.82 ? "গ্যাস + তরল" : "সম্পূর্ণ তরল CO₂", "তরল CO₂", "text-cyan-400"],
              atmosphere: ["0 km", `উচ্চতা: ${Math.round(gasParam * 120)} km`, "120 km", "text-amber-400"],
              ozone: ["UV বিভাজন", gasParam < 0.35 ? "CF₂Cl₂ → Cl•" : gasParam < 0.72 ? "Cl• + O₃ → ClO•" : "Cl• পুনরুৎপন্ন", "শিকল চক্র", "text-purple-400"],
              greenhouse: ["280 ppm", `CO₂: ${Math.round(280 + gasParam * 320)} ppm (+${(gasParam * 3.4).toFixed(1)}°C)`, "600 ppm", "text-rose-400"],
              acid_rain: ["pH 5.6", `বৃষ্টির pH = ${(5.6 - gasParam * 2.2).toFixed(1)}`, "pH 3.4", "text-amber-400"],
              smog: ["সকাল ৬টা", `সময়: ${Math.floor(6 + gasParam * 12)}:00`, "সন্ধ্যা ৬টা", "text-amber-400"],
              bronsted: ["NH₃ + H₂O", `H⁺ স্থানান্তর: ${Math.round(gasParam * 100)}%`, "NH₄⁺ + OH⁻", "text-emerald-400"],
              lewis: ["sp² (120°)", `∠F-B-F = ${(120 - gasParam * 10.5).toFixed(1)}°`, "sp³ (109.5°)", "text-amber-400"],
              eutrophication: ["বিশুদ্ধ পানি", `DO = ${Math.max(0.8, 8.8 - gasParam * 7.6).toFixed(1)} mg/L`, "তীব্র দূষণ", "text-rose-400"],
              hardness: ["খর পানি", `খরতা: ${Math.round(Math.max(8, 320 * Math.exp(-gasParam * 3.2)))} ppm`, "মৃদু পানি", "text-cyan-400"],
              rutherford: [
                "দূর দিয়ে (সোজা ভেদ)",
                `বিচ্ছুরণ কোণ θ = ${Math.round((2 * Math.atan(0.14 / Math.max(0.02, 1 - gasParam * 0.98)) * 180) / Math.PI)}°`,
                "সরাসরি নিউক্লিয়াস (180°)",
                "text-amber-400",
              ],
              bohr_spectrum: (() => {
                const info = getBohrTransitionInfo(activeVariant, gasParam);
                return [
                  `n₂ = ${info.n1 + 1}`,
                  `n=${info.n2}→${info.n1} • λ = ${info.nm.toFixed(1)} nm (${info.lineLabel})`,
                  `n₂ = ${info.n1 + 4}`,
                  "text-cyan-400",
                ];
              })(),
              em_spectrum: (() => {
                const band = getEmBandInfo(gasParam);
                return [
                  "Radio (দীর্ঘ λ)",
                  `${band.name} • λ ≈ ${band.lambdaText}`,
                  "Gamma (ক্ষুদ্র λ)",
                  "text-purple-400",
                ];
              })(),
              orbital_orientation: [
                "শুধু অরবিটাল",
                `নোডাল তল (ψ² = 0) স্বচ্ছতা: ${Math.round(gasParam * 100)}%`,
                "নোডাল তল স্পষ্ট",
                "text-emerald-400",
              ],
              aufbau_hund: (() => {
                const st = getAufbauState(activeVariant, gasParam);
                return [
                  "১ম ইলেকট্রন",
                  `${st.symbol}: ${st.filledCount}/${st.totalShown} e⁻ • সর্বশেষ: ${st.lastOrbital} (${st.lastSpin})`,
                  `পূর্ণ (${st.configShort})`,
                  st.isExceptionActive ? "text-amber-400" : "text-emerald-400",
                ];
              })(),
              ksp_precip: (() => {
                const st = getKspState(activeVariant, gasParam);
                return [
                  "কম আয়ন (K_ip < K_sp)",
                  `${st.name}: K_ip/K_sp = ${st.ratio.toFixed(2)}× • ${st.isPrecip ? "অধঃক্ষেপ↓" : st.isSat ? "সম্পৃক্ত" : "অসম্পৃক্ত"}`,
                  "বেশি আয়ন (অধঃক্ষেপ↓)",
                  st.isPrecip ? "text-amber-400" : "text-emerald-400",
                ];
              })(),
              common_ion: (() => {
                const st = getCommonIonState(gasParam);
                return [
                  "HCl = 0 M",
                  `[Cl⁻] = +${st.addedCl.toFixed(2)} M • NaCl কেলাস: ${st.precipPct}%↓`,
                  "HCl = 2.0 M",
                  st.precipPct > 15 ? "text-amber-400" : "text-cyan-400",
                ];
              })(),
              flame_test: (() => {
                const st = getFlameTestState(activeVariant, gasParam);
                return [
                  "খালি চোখ",
                  `${st.ion}: ${st.activeColorName} (${st.nm} nm)`,
                  "কোবাল্ট ব্লু গ্লাস",
                  st.cobaltOn ? "text-blue-400" : "text-amber-400",
                ];
              })(),
              ion_wet_test: (() => {
                const st = getWetTestState(activeVariant, gasParam);
                return [
                  "মূল দ্রবণ",
                  `${st.ion} + ${st.reagent} → ${st.stage}`,
                  "অতিরিক্ত বিকারক",
                  st.isExcess && st.excessDissolves ? "text-cyan-400" : "text-emerald-400",
                ];
              })(),
              debroglie: (() => {
                const st = getDeBroglieState(gasParam);
                return [
                  "n = 2.0",
                  `n = ${st.nDisplay} • ${st.isAllowed ? "স্থিতিশীল স্থির তরঙ্গ ✓" : "ধ্বংসাত্মক ব্যতিচার ✕"}`,
                  "n = 6.0",
                  st.isAllowed ? "text-emerald-400" : "text-rose-400",
                ];
              })(),
              glauber_curve: (() => {
                const st = getGlauberState(activeVariant, gasParam);
                return [
                  "0°C",
                  `T = ${st.T.toFixed(1)}°C • দ্রাব্যতা = ${st.sol.toFixed(1)} g/100g`,
                  "80°C",
                  st.isAnhydrous ? "text-amber-400" : "text-cyan-400",
                ];
              })(),
              nuclides: (() => {
                const st = getNuclideState(activeVariant, gasParam);
                return [
                  st.members[0].sym,
                  `${st.cur.sym} (${st.cur.name}) • Z=${st.cur.z}, N=${st.cur.n}, A=${st.cur.a}`,
                  st.members[st.members.length - 1].sym,
                  "text-emerald-400",
                ];
              })(),
            };
            const [left, mid, right, color] = labels[t] || labels.amagat;

            return (
              <div className="px-3.5 py-2.5 border-t border-white/[0.06] bg-slate-950/60 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundService.playClick();
                      setGasPlaying((p) => !p);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[11px] font-black flex items-center gap-1 shrink-0 active:scale-95 cursor-pointer"
                  >
                    {gasPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    <span>{gasPlaying ? "বিরতি" : "প্লে"}</span>
                  </button>
                  <span className={`${color} text-[11px] font-mono font-bold truncate`}>{mid}</span>
                </div>

                <div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={gasParam}
                    onChange={(e) => {
                      setGasPlaying(false);
                      setGasParam(parseFloat(e.target.value));
                    }}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-semibold text-slate-500">
                    <span>{left}</span>
                    <span>{right}</span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* SN2 Reaction Timeline Controller */}
          {!isActiveModelLocked && activeModel.specialType === "sn2" && (
            <div className="px-4 py-3 border-t border-slate-800/80 bg-slate-950/60 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setSn2Playing((p) => !p);
                }}
                className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold flex items-center gap-1.5 shrink-0 active:scale-95"
              >
                {sn2Playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{sn2Playing ? "বিরতি" : "প্লে"}</span>
              </button>

              <div className="flex-1 space-y-1">
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={sn2Progress}
                  onChange={(e) => {
                    setSn2Playing(false);
                    setSn2Progress(parseFloat(e.target.value));
                  }}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-semibold text-slate-400">
                  <span>১. ব্যাকসাইড অ্যাটাক</span>
                  <span className="text-amber-400">২. ট্রানজিশন স্টেট</span>
                  <span className="text-emerald-400">৩. ওয়াল্ডেন ইনভার্সন</span>
                </div>
              </div>
            </div>
          )}

          {/* Bottom Interactive Control Bar (Clean Borderless Single Row, Fits 390px) */}
          <div className="px-3 py-2 bg-slate-950/35 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setAutoRotate((r) => !r);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                  autoRotate
                    ? "bg-emerald-500/15 text-emerald-400"
                    : "bg-slate-900/90 text-slate-400 hover:text-white"
                }`}
              >
                {autoRotate ? <Pause className="w-3.5 h-3.5 shrink-0" /> : <Play className="w-3.5 h-3.5 shrink-0" />}
                <span>ঘূর্ণন</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setShowLabels((l) => !l);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                  showLabels
                    ? "bg-teal-500/15 text-teal-400"
                    : "bg-slate-900/90 text-slate-400 hover:text-white"
                }`}
              >
                <Tag className="w-3.5 h-3.5 shrink-0" />
                <span>লেবেল</span>
              </button>

              {(activeModel.lonePairsCount > 0 || activeModel.piClouds) && (
                <button
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    setShowLonePairs((lp) => !lp);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                    showLonePairs
                      ? "bg-amber-500/15 text-amber-400"
                      : "bg-slate-900/90 text-slate-400 hover:text-white"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>{activeModel.piClouds ? "π-মেঘ" : "LP"}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 bg-slate-900/90 p-0.5 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
                className="w-7 h-7 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 flex items-center justify-center active:scale-90 cursor-pointer"
                title="জুম আউট"
                aria-label="জুম আউট"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
                className="w-7 h-7 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 flex items-center justify-center active:scale-90 cursor-pointer"
                title="জুম ইন"
                aria-label="জুম ইন"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setZoom(1);
                  setResetSignal((s) => s + 1);
                }}
                className="w-7 h-7 rounded-md text-slate-300 hover:text-emerald-400 hover:bg-slate-800 flex items-center justify-center active:scale-90 cursor-pointer"
                title="রিসেট ভিউ"
                aria-label="রিসেট ভিউ"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Quick-Swipe Horizontal Model Strip (No Endless Vertical Scrolling!) */}
        <div className="lg:hidden space-y-1.5">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[11px] font-bold text-slate-400">
              কুইক সুইচ ({filteredModels.length}টি মডেল)
            </span>
            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                setModelPickerOpen(true);
              }}
              className="text-[11px] font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
            >
              <span>সব দেখুন</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1 -mx-1 px-1 snap-x">
            {filteredModels.map((item) => {
              const isSelected = item.id === activeModel.id && !isActiveModelLocked;
              const isModelLocked = isModelLockedById(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectModel(item.id, false)}
                  className={`snap-start shrink-0 px-3 py-2 rounded-xl text-left transition-all active:scale-95 flex items-center gap-2 cursor-pointer ${
                    isModelLocked
                      ? "bg-slate-900/50 border border-amber-500/20 text-slate-400 hover:border-amber-500/45"
                      : isSelected
                      ? "bg-emerald-500/20 ring-1 ring-emerald-400/70 text-white"
                      : "bg-slate-900/70 text-slate-300 hover:bg-slate-900"
                  }`}
                >
                  <span
                    className={`text-[10px] font-mono font-black px-1.5 py-0.5 rounded-md flex items-center gap-0.5 ${
                      isModelLocked
                        ? "bg-amber-500/15 text-amber-300"
                        : isSelected
                        ? "bg-emerald-500 text-slate-950"
                        : "bg-slate-950/70 text-slate-400"
                    }`}
                  >
                    {isModelLocked ? <Lock className="w-2.5 h-2.5" /> : `#${item.number}`}
                  </span>
                  <div className="min-w-0 max-w-[125px]">
                    <span className="text-[11.5px] font-bold block truncate leading-tight">
                      {item.title}
                    </span>
                    <span
                      className={`text-[10px] font-mono block truncate leading-tight ${
                        isModelLocked ? "text-amber-400 font-bold" : "text-emerald-400"
                      }`}
                    >
                      {isModelLocked ? "PRO লকড" : item.formula}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Chemistry Study Inspector (Borderless Open Canvas on Mobile, Soft Card on Desktop) */}
        <aside className="lg:col-span-5 xl:col-span-4 px-1 py-1 lg:rounded-2xl lg:bg-slate-900/50 lg:p-5 flex flex-col justify-between gap-4">
          <div
            key={activeModel.id}
            className={`space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-200 ${
              isActiveModelLocked ? "blur-[4px] pointer-events-none select-none opacity-60" : ""
            }`}
          >
            {/* Paper & Badge (Minimal, No Boxes) */}
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold text-slate-400 truncate">
                {activeModel.paper}
              </span>
              <span className="font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full shrink-0">
                {activeModel.badge}
              </span>
            </div>

            {/* Title & Formula */}
            <div>
              <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
                {activeModel.title}
              </h2>
              <p className="text-sm font-mono font-bold text-emerald-400 mt-0.5">
                {activeModel.formula}
              </p>
            </div>

            {/* Live Synchronized Graph for Gas Laws OR Clean Borderless 4-Stat Strip */}
            {activeModel.specialType === "gas_law" ? (
              <GasLawGraphPanel
                gasLawType={activeModel.gasLawType}
                gasParam={gasParam}
                activeVariant={activeVariant}
              />
            ) : (
              <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 py-3 border-y border-white/[0.06]">
                <div>
                  <p className="text-[10px] font-semibold text-slate-500">৩ডি জ্যামিতি</p>
                  <p className="text-xs font-bold text-white mt-0.5">{activeModel.geometry}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-slate-500">সংকরায়ণ</p>
                  <p className="text-xs font-mono font-bold text-teal-400 mt-0.5">
                    {activeModel.hybridization}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-slate-500">বন্ধন কোণ</p>
                  <p className="text-xs font-mono font-bold text-amber-400 mt-0.5">
                    {activeModel.bondAngle}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-slate-500">মুক্তজোড় (LP)</p>
                  <p className="text-xs font-mono font-bold text-white mt-0.5">
                    {activeModel.lonePairsCount} জোড়া
                  </p>
                </div>
              </div>
            )}

            {/* Concept Summary */}
            <div className="space-y-1.5">
              <h3 className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <Atom className="w-3.5 h-3.5 text-emerald-400" />
                <span>গঠন ও ব্যাখ্যা</span>
              </h3>
              <p className="text-[13px] text-slate-300 leading-relaxed">
                {activeModel.summary}
              </p>
            </div>

            {/* Admission / Board Exam Hot Tip (Borderless Left-Accented Callout) */}
            <div className="pl-3 py-2.5 pr-3 rounded-r-xl bg-amber-500/[0.07] border-l-2 border-amber-400/70 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
                <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                <span>HSC ও এডমিশন টিপস</span>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">{activeModel.examTip}</p>
            </div>
          </div>

          {/* Prev / Next Model Navigation */}
          <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/[0.06]">
            <button
              type="button"
              onClick={handlePrev}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-950/75 text-xs font-bold text-slate-300 hover:text-white transition-all active:scale-95 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>আগেরটি</span>
            </button>
            <span className="text-xs font-mono font-bold text-slate-400 px-2">
              {activeIndex + 1} / {navList.length}
            </span>
            <button
              type="button"
              onClick={handleNext}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-500 text-slate-950 text-xs font-black hover:bg-emerald-400 transition-all active:scale-95 cursor-pointer"
            >
              <span>পরেরটি</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </aside>
      </section>

      {/* 3. Desktop Full Model Grid + Mobile Compact "All Models" Picker Trigger */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => {
            soundService.playClick();
            setModelPickerOpen(true);
          }}
          className="w-full py-3 px-4 rounded-2xl bg-emerald-500/10 hover:bg-emerald-500/15 text-xs font-bold text-emerald-300 flex items-center justify-between active:scale-[0.99] transition-all cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>সব ৩ডি মডেল একসাথে দেখুন ({filteredModels.length}টি)</span>
          </span>
          <ChevronRight className="w-4 h-4 text-emerald-400" />
        </button>
      </div>

      <section className="hidden lg:block space-y-3 pt-1">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-sm font-black text-white flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>সকল ৩ডি মডেল</span>
            <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
              {filteredModels.length}টি
            </span>
          </h2>
          <span className="hidden sm:inline text-[11px] text-slate-400">যেকোনো কার্ডে ক্লিক করে ৩ডি দেখুন</span>
        </div>

        {filteredModels.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-slate-900/55 border border-white/[0.06] space-y-3">
            <p className="text-xs sm:text-sm text-slate-300 font-semibold">
              {searchQuery.trim()
                ? "এই সার্চে কোনো ৩ডি মডেল পাওয়া যায়নি। অন্য কিছু লিখে চেষ্টা করুন।"
                : "এই অধ্যায়ের ৩ডি মডেল শীঘ্রই যুক্ত করা হবে।"}
            </p>
            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                setSelectedChapter("all");
                setSelectedCategory("all");
                setSearchQuery("");
              }}
              className="px-4 py-2 rounded-xl bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 text-xs font-bold transition-all cursor-pointer"
            >
              {activePaperObj ? `${activePaperObj.label}-এর সব মডেল দেখুন` : "সব ৩ডি মডেল দেখুন"}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-3">
            {filteredModels.map((item) => {
              const isModelLocked = isModelLockedById(item.id);
              const isSelected = item.id === activeModel.id && !isModelLocked;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectModel(item.id, true)}
                  className={`text-left p-3 rounded-2xl transition-all active:scale-[0.97] flex flex-col justify-between gap-2 cursor-pointer ${
                    isModelLocked
                      ? "bg-slate-900/45 border border-amber-500/20 hover:border-amber-500/45 opacity-85"
                      : isSelected
                      ? "bg-emerald-500/15 ring-1 ring-emerald-500/60 shadow-md shadow-emerald-500/10"
                      : "bg-slate-900/60 hover:bg-slate-900"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md inline-flex items-center gap-1 ${
                        isModelLocked
                          ? "bg-amber-500/15 text-amber-300"
                          : isSelected
                          ? "bg-emerald-500 text-slate-950"
                          : "bg-slate-950/70 text-slate-400"
                      }`}
                    >
                      {isModelLocked ? (
                        <>
                          <Lock className="w-2.5 h-2.5" />
                          <span>PRO</span>
                        </>
                      ) : (
                        `#${item.number}`
                      )}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-teal-400 truncate">
                      {item.hybridization}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xs sm:text-[13px] font-bold text-white line-clamp-1">
                      {item.title}
                    </h3>
                    <p
                      className={`text-[11px] font-mono mt-0.5 truncate ${
                        isModelLocked ? "text-amber-400 font-bold" : "text-emerald-400"
                      }`}
                    >
                      {isModelLocked ? "PRO লকড" : item.formula}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">
                      {item.geometry}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 3B. Native Bottom-Sheet All Models Picker Popup (Fast Mobile Selection) */}
      {modelPickerOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[110] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
            onClick={() => setModelPickerOpen(false)}
          >
            <div
              className="w-full sm:max-w-lg bg-slate-900 border-t sm:border border-white/10 rounded-t-3xl sm:rounded-2xl p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:p-5 shadow-2xl space-y-3.5 animate-sheet-up sm:animate-none max-h-[84dvh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sm:hidden w-10 h-1 rounded-full bg-slate-700 mx-auto shrink-0" />

              <div className="flex items-center justify-between gap-2 shrink-0">
                <div>
                  <h4 className="text-sm font-black text-white">
                    সকল ৩ডি মডেল ({filteredModels.length}টি)
                  </h4>
                  <p className="text-[11px] text-slate-400">যেকোনো মডেলে ট্যাপ করে ৩ডি ভিউ দেখুন</p>
                </div>
                <button
                  type="button"
                  onClick={() => setModelPickerOpen(false)}
                  aria-label="বন্ধ করুন"
                  className="w-8 h-8 rounded-xl bg-slate-950 text-slate-400 hover:text-white flex items-center justify-center active:scale-90 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="relative shrink-0">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="মডেল খুঁজুন (CH₄, বয়েল, sp³...)"
                  className="w-full h-9 pl-9 pr-3 rounded-xl bg-slate-950/85 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/60"
                />
              </div>

              <div className="flex-1 overflow-y-auto scrollbar-none grid grid-cols-2 gap-2 py-0.5">
                {filteredModels.map((item) => {
                  const isModelLocked = isModelLockedById(item.id);
                  const isSelected = item.id === activeModel.id && !isModelLocked;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        handleSelectModel(item.id, false);
                        setModelPickerOpen(false);
                      }}
                      className={`text-left p-2.5 rounded-xl transition-all active:scale-95 flex flex-col justify-between gap-1.5 cursor-pointer ${
                        isModelLocked
                          ? "bg-slate-950/55 border border-amber-500/20 hover:border-amber-500/45 opacity-85"
                          : isSelected
                          ? "bg-emerald-500/20 ring-1 ring-emerald-400/70"
                          : "bg-slate-950/70 hover:bg-slate-950"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded inline-flex items-center gap-0.5 ${
                            isModelLocked
                              ? "bg-amber-500/15 text-amber-300"
                              : isSelected
                              ? "bg-emerald-500 text-slate-950"
                              : "bg-slate-900 text-slate-400"
                          }`}
                        >
                          {isModelLocked ? (
                            <>
                              <Lock className="w-2.5 h-2.5" />
                              <span>PRO</span>
                            </>
                          ) : (
                            `#${item.number}`
                          )}
                        </span>
                        <span className="text-[9.5px] font-mono font-bold text-teal-400 truncate">
                          {item.hybridization}
                        </span>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-white line-clamp-1">{item.title}</p>
                        <p
                          className={`text-[10.5px] font-mono truncate ${
                            isModelLocked ? "text-amber-400 font-bold" : "text-emerald-400"
                          }`}
                        >
                          {isModelLocked ? "PRO লকড" : item.formula}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* 4. Full Screen 3D Studio Overlay (Portaled to document.body) */}
      {isFullscreen &&
        !isActiveModelLocked &&
        createPortal(
          <div
            ref={fullscreenContainerRef}
            className="fixed inset-0 z-[100] bg-slate-950 text-slate-100 flex flex-col w-screen h-[100dvh] select-none animate-in fade-in zoom-in-95 duration-200"
          >
            {/* Fullscreen Top Header */}
            <div className="px-3 sm:px-5 py-3 border-b border-slate-800 bg-slate-900/95 backdrop-blur-xl flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shrink-0">
                  #{activeModel.number}
                </span>
                <h2 className="text-sm sm:text-base font-black text-white truncate">
                  {activeModel.title}
                </h2>
                <span className="text-xs font-mono font-bold text-teal-400 bg-teal-500/10 px-2 py-0.5 rounded-md border border-teal-500/20 shrink-0">
                  {activeModel.formula}
                </span>
                <span className="hidden md:inline-block text-xs text-slate-400 truncate">
                  • {activeModel.geometry}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handlePrev}
                  className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:text-white text-xs font-bold flex items-center gap-1 active:scale-95"
                  title="আগের মডেল (←)"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span className="hidden sm:inline">আগেরটি</span>
                </button>
                <span className="text-xs font-mono font-bold text-slate-400 px-1.5">
                  {activeIndex + 1}/{navList.length}
                </span>
                <button
                  type="button"
                  onClick={handleNext}
                  className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:text-white text-xs font-bold flex items-center gap-1 active:scale-95"
                  title="পরের মডেল (→)"
                >
                  <span className="hidden sm:inline">পরেরটি</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="ml-1 px-3 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-400 hover:bg-rose-500/25 text-xs font-bold flex items-center gap-1.5 active:scale-95"
                  title="ফুল স্ক্রিন বন্ধ করুন (Esc)"
                >
                  <Minimize2 className="w-4 h-4" />
                  <span className="hidden sm:inline">বন্ধ করুন</span>
                </button>
              </div>
            </div>

            {/* Fullscreen Interactive Canvas */}
            <div className="relative flex-1 min-h-0 w-full bg-slate-950">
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

              {/* Floating Info Pills */}
              <div className="absolute bottom-3 left-3 sm:left-5 pointer-events-none flex items-center gap-1.5 flex-wrap">
                <span className="px-2.5 py-1 rounded-lg bg-slate-900/90 backdrop-blur-md border border-slate-800 text-xs font-mono font-bold text-emerald-400">
                  {activeModel.hybridization}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-900/90 backdrop-blur-md border border-slate-800 text-xs font-mono font-bold text-amber-400">
                  ∠ {activeModel.bondAngle}
                </span>
                {activeModel.lonePairsCount > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-slate-900/90 backdrop-blur-md border border-amber-500/30 text-xs font-bold text-amber-300">
                    LP: {activeModel.lonePairsCount} জোড়া
                  </span>
                )}
              </div>
            </div>

            {/* Fullscreen Variant Switcher */}
            {activeModel.variants && (
              <div className="px-4 py-2.5 border-t border-slate-800 bg-slate-900/80 flex items-center justify-center gap-2 flex-wrap shrink-0">
                <span className="text-xs font-bold text-slate-400 flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-emerald-400" />
                  ভিউ:
                </span>
                {activeModel.variants.map((v) => {
                  const isSelected = activeVariant === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        soundService.playClick();
                        setVariantMap((prev) => ({ ...prev, [activeModel.id]: v.id }));
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-bold border transition-all active:scale-95 ${
                        isSelected
                          ? "bg-emerald-500 text-slate-950 border-emerald-400"
                          : "bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700"
                      }`}
                    >
                      {v.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Fullscreen Gas Law Controller */}
            {activeModel.specialType === "gas_law" && (
              <div className="px-4 py-2.5 border-t border-slate-800 bg-slate-900/90 flex items-center gap-3 max-w-2xl w-full mx-auto shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    setGasPlaying((p) => !p);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold flex items-center gap-1.5 shrink-0 active:scale-95 cursor-pointer"
                >
                  {gasPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{gasPlaying ? "বিরতি" : "প্লে"}</span>
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={gasParam}
                  onChange={(e) => {
                    setGasPlaying(false);
                    setGasParam(parseFloat(e.target.value));
                  }}
                  className="flex-1 accent-emerald-500 cursor-pointer"
                />
              </div>
            )}

            {/* Fullscreen SN2 Timeline */}
            {activeModel.specialType === "sn2" && (
              <div className="px-4 py-2.5 border-t border-slate-800 bg-slate-900/90 flex items-center gap-3 max-w-2xl w-full mx-auto shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    setSn2Playing((p) => !p);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold flex items-center gap-1.5 shrink-0 active:scale-95"
                >
                  {sn2Playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{sn2Playing ? "বিরতি" : "প্লে"}</span>
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={sn2Progress}
                  onChange={(e) => {
                    setSn2Playing(false);
                    setSn2Progress(parseFloat(e.target.value));
                  }}
                  className="flex-1 accent-emerald-500 cursor-pointer"
                />
              </div>
            )}

            {/* Fullscreen Bottom Controls */}
            <div className="px-3 sm:px-5 py-2.5 border-t border-slate-800 bg-slate-900 flex items-center justify-between gap-2 flex-wrap shrink-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    setAutoRotate((r) => !r);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 active:scale-95 ${
                    autoRotate
                      ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400"
                      : "bg-slate-950 border-slate-800 text-slate-400"
                  }`}
                >
                  {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>অটো-ঘূর্ণন</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    setShowLabels((l) => !l);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 active:scale-95 ${
                    showLabels
                      ? "bg-teal-500/15 border-teal-500/40 text-teal-400"
                      : "bg-slate-950 border-slate-800 text-slate-400"
                  }`}
                >
                  <Tag className="w-3.5 h-3.5" />
                  <span>লেবেল</span>
                </button>
                {(activeModel.lonePairsCount > 0 || activeModel.piClouds) && (
                  <button
                    type="button"
                    onClick={() => {
                      soundService.playClick();
                      setShowLonePairs((lp) => !lp);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 active:scale-95 ${
                      showLonePairs
                        ? "bg-amber-500/15 border-amber-500/40 text-amber-400"
                        : "bg-slate-950 border-slate-800 text-slate-400"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{activeModel.piClouds ? "π-মেঘ" : "লোন পেয়ার"}</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
                  className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:text-white active:scale-90"
                  title="জুম আউট"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.0, Number((z + 0.15).toFixed(2))))}
                  className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:text-white active:scale-90"
                  title="জুম ইন"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    setZoom(1);
                    setResetSignal((s) => s + 1);
                  }}
                  className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:text-emerald-400 active:scale-90"
                  title="রিসেট ভিউ"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
