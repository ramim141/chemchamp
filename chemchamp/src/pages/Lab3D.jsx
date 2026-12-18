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
} from "lucide-react";
import Seo from "../components/common/Seo";
import Molecule3DCanvas from "../components/lab3d/Molecule3DCanvas";
import GasLawGraphPanel from "../components/lab3d/GasLawGraphPanel";
import {
  CHEMISTRY_3D_MODELS,
  LAB3D_CATEGORIES,
  LAB3D_PAPERS,
  getModelPaperMeta,
} from "../data/chemistry3dModels";
import { soundService } from "../services/soundService";

export default function Lab3D() {
  const [selectedPaper, setSelectedPaper] = useState("all"); // "all" | "paper1" | "paper2"
  const [selectedChapter, setSelectedChapter] = useState("all"); // "all" | "p1-ch2" | ...
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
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
        setSelectedId((curr) => {
          const idx = CHEMISTRY_3D_MODELS.findIndex((m) => m.id === curr);
          return CHEMISTRY_3D_MODELS[(idx + 1) % CHEMISTRY_3D_MODELS.length].id;
        });
      } else if (e.key === "ArrowLeft") {
        setSelectedId((curr) => {
          const idx = CHEMISTRY_3D_MODELS.findIndex((m) => m.id === curr);
          return CHEMISTRY_3D_MODELS[(idx - 1 + CHEMISTRY_3D_MODELS.length) % CHEMISTRY_3D_MODELS.length].id;
        });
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
  }, [isFullscreen]);

  const toggleFullscreen = async () => {
    soundService.playClick();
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

  // Auto-switch active 3D model to first match when paper/chapter filter changes
  useEffect(() => {
    if (filteredModels.length > 0 && !filteredModels.some((m) => m.id === selectedId)) {
      setSelectedId(filteredModels[0].id);
      setZoom(1);
    }
  }, [filteredModels, selectedId]);

  const activeModel = useMemo(() => {
    return enrichedModels.find((m) => m.id === selectedId) || enrichedModels[0];
  }, [enrichedModels, selectedId]);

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
    <div className="text-slate-100 pb-28 md:pb-12 pt-3 sm:pt-5 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-5">
      <Seo title="৩ডি অ্যানিমেশন কর্নার" noindex />

      {/* 1. Compact Native App Header + Unified Filter Toolbar */}
      <header className="space-y-2.5 sm:space-y-3">
        {/* Top Row: Desktop Title (hidden on mobile since App Bar shows title) & Search */}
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
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 font-mono shrink-0">
                  {filteredModels.length}টি মডেল
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate">
                ৩৬০° অণু, অরবিটাল, গ্যাস সূত্র ও লাইভ গ্রাফ
              </p>
            </div>
          </div>

          {/* Sleek App Search Pill */}
          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="খুঁজুন (CH₄, বয়েল, চার্লস, sp³...)"
              className="w-full pl-9 pr-14 py-2 rounded-full md:rounded-xl bg-slate-900/90 border border-slate-800/90 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/50 transition-colors"
            />
            <span className="md:hidden absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
              {filteredModels.length}টি
            </span>
          </div>
        </div>

        {/* Clean Filter Controls (Borderless Native App Feel on Mobile, Card on Desktop) */}
        <div className="md:rounded-2xl md:bg-slate-900/80 md:border md:border-slate-800/85 md:p-2 md:shadow-sm space-y-2">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
            {/* Primary: Native 3-Tab Pill Segmented Control */}
            <div className="grid grid-cols-3 lg:inline-flex items-center p-1 rounded-2xl md:rounded-xl bg-slate-900/95 md:bg-slate-950/90 border border-slate-800/90 gap-1 w-full lg:w-auto">
              <button
                type="button"
                onClick={() => handleSelectPaper("all")}
                className={`px-2 sm:px-3 py-1.5 rounded-xl md:rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap transition-all flex items-center justify-center gap-1 cursor-pointer ${
                  selectedPaper === "all"
                    ? "bg-emerald-500 text-slate-950 font-black shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <span>সকল</span>
                <span
                  className={`text-[10px] font-mono px-1 rounded ${
                    selectedPaper === "all" ? "bg-slate-950/20 text-slate-950" : "bg-slate-950/70 text-slate-400"
                  }`}
                >
                  {paperCounts.all}
                </span>
              </button>

              {LAB3D_PAPERS.map((paper) => {
                const active = selectedPaper === paper.id;
                return (
                  <button
                    key={paper.id}
                    type="button"
                    onClick={() => handleSelectPaper(paper.id)}
                    className={`px-2 sm:px-3 py-1.5 rounded-xl md:rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap transition-all flex items-center justify-center gap-1 cursor-pointer ${
                      active
                        ? "bg-emerald-500 text-slate-950 font-black shadow-sm"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <BookOpen className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 hidden sm:inline" />
                    <span className="sm:hidden">{paper.shortLabel}</span>
                    <span className="hidden sm:inline">{paper.label}</span>
                    <span
                      className={`text-[10px] font-mono px-1 rounded ${
                        active ? "bg-slate-950/20 text-slate-950" : "bg-slate-950/70 text-slate-400"
                      }`}
                    >
                      {paperCounts[paper.id] || 0}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Secondary: Scrollbar-free Floating Pill Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto touch-scroll no-scrollbar">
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
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all flex items-center gap-1 cursor-pointer shrink-0 border ${
                      active
                        ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/40"
                        : "bg-slate-900/70 text-slate-400 border-slate-800/80 hover:text-slate-200"
                    }`}
                  >
                    <span>{cat.id === "all" ? "সব টপিক" : cat.label}</span>
                    <span className="text-[10px] font-mono opacity-75">({count})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Contextual Chapter Strip (Scrollbar-free horizontal app pills) */}
          {activePaperObj && (
            <div className="pt-1.5 md:pt-2 md:border-t md:border-slate-800/80 flex items-center gap-1.5 overflow-x-auto touch-scroll no-scrollbar animate-in fade-in duration-150">
              <span className="text-[10.5px] font-bold text-slate-400 flex items-center gap-1 pr-0.5 shrink-0">
                <FolderOpen className="w-3.5 h-3.5 text-teal-400" />
              </span>

              <button
                type="button"
                onClick={() => handleSelectChapter("all")}
                className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 border ${
                  selectedChapter === "all"
                    ? "bg-teal-500/20 text-teal-300 border-teal-500/40"
                    : "bg-slate-900/70 text-slate-400 border-slate-800/80 hover:text-white"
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
                    className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer shrink-0 border ${
                      active
                        ? "bg-teal-500/20 text-teal-300 border-teal-500/40"
                        : count > 0
                        ? "bg-slate-900/70 text-slate-300 border-slate-800/80 hover:border-teal-500/35 hover:text-white"
                        : "bg-slate-950/40 text-slate-500 border-slate-800/50 hover:text-slate-300"
                    }`}
                  >
                    <span>
                      {ch.bnNum}: {ch.title}
                    </span>
                    <span
                      className={`text-[10px] font-mono ${
                        active ? "text-teal-200" : count > 0 ? "text-emerald-400" : "text-slate-600"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </header>

      {/* 2. Main Interactive 3D Stage + Study Inspector */}
      <section ref={stageRef} className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        {/* Left: 3D Canvas Viewport */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col rounded-2xl bg-slate-900 border border-slate-800 shadow-xl overflow-hidden">
          {/* Top Stage HUD (Never truncates title on mobile) */}
          <div className="px-3 sm:px-4 py-2.5 sm:py-3 border-b border-slate-800/80 flex items-center justify-between gap-2 bg-slate-950/50">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[10px] sm:text-[11px] font-mono font-bold px-1.5 sm:px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shrink-0">
                #{activeModel.number}
              </span>
              <div className="min-w-0 flex flex-col sm:flex-row sm:items-center sm:gap-2">
                <span className="text-xs sm:text-sm font-black text-white truncate">
                  {activeModel.title}
                </span>
                <span className="text-[10px] sm:text-xs font-mono font-bold text-teal-400 sm:bg-teal-500/10 sm:px-2 sm:py-0.5 sm:rounded-md sm:border sm:border-teal-500/20 truncate">
                  {activeModel.formula}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                <RotateCw className="w-3.5 h-3.5 text-emerald-400" />
                ড্র্যাগ করে ৩৬০° ঘোরান
              </span>
              <button
                type="button"
                onClick={toggleFullscreen}
                className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-1 rounded-lg bg-slate-900 border border-slate-800 text-[11px] font-bold text-slate-300 hover:text-emerald-400 hover:border-emerald-500/40 transition-all active:scale-95 cursor-pointer"
                title="ফুল স্ক্রিন মোড"
                aria-label="ফুল স্ক্রিন মোড"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">ফুল স্ক্রিন</span>
              </button>
            </div>
          </div>

          {/* 3D Canvas Box (Fixed clean height on mobile, flex-1 on desktop; canvas is absolute inset-0) */}
          <div className="relative h-[300px] sm:h-[380px] lg:h-auto lg:flex-1 lg:min-h-[460px] w-full bg-slate-950/40 overflow-hidden">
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

            {/* Floating Bottom-Left Spec Pill */}
            <div className="absolute bottom-3 left-3 pointer-events-none flex items-center gap-1.5 flex-wrap">
              <span className="px-2.5 py-1 rounded-lg bg-slate-900/90 backdrop-blur-md border border-slate-800 text-[11px] font-mono font-bold text-emerald-400">
                {activeModel.hybridization}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-900/90 backdrop-blur-md border border-slate-800 text-[11px] font-mono font-bold text-amber-400">
                {activeModel.specialType === "gas_law" ? activeModel.bondAngle : `∠ ${activeModel.bondAngle}`}
              </span>
              {activeModel.lonePairsCount > 0 && (
                <span className="px-2.5 py-1 rounded-lg bg-slate-900/90 backdrop-blur-md border border-amber-500/30 text-[11px] font-bold text-amber-300">
                  LP: {activeModel.lonePairsCount} জোড়া
                </span>
              )}
            </div>
          </div>

          {/* Variant Switcher (Orbitals / Diamond-Graphite / Cis-Trans) */}
          {activeModel.variants && (
            <div className="px-4 py-2.5 border-t border-slate-800/80 bg-slate-950/40 flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-emerald-400" />
                ভিউ বদলান:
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
                        : "bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    {v.label}
                  </button>
                );
              })}
            </div>
          )}

          {/* Gas Law Interactive Parameter Controller (Boyle / Charles / Dalton / Amagat) */}
          {activeModel.specialType === "gas_law" && (
            <div className="px-4 py-3 border-t border-slate-800/80 bg-slate-950/60 flex items-center gap-3">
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

              <div className="flex-1 space-y-1">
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
                <div className="flex justify-between text-[10px] font-semibold text-slate-400">
                  {(() => {
                    const t = activeModel.gasLawType;
                    const labels = {
                      boyle: ["কম চাপ (1 atm)", `P = ${(1 + gasParam * 4).toFixed(1)} atm • V = ${(10 / (1 + gasParam * 4)).toFixed(1)} L`, "বেশি চাপ (5 atm)", "text-emerald-400"],
                      charles: ["শীতল (−100°C)", `T = ${Math.round(173 + gasParam * 400)} K (${Math.round(173 + gasParam * 400 - 273.15)}°C)`, "উত্তপ্ত (+300°C)", "text-amber-400"],
                      dalton: ["বেশি O₂", `X(N₂) = ${(0.1 + gasParam * 0.8).toFixed(2)} • X(O₂) = ${(0.9 - gasParam * 0.8).toFixed(2)}`, "বেশি N₂", "text-cyan-400"],
                      amagat: ["নিম্ন চাপ (10 atm)", `P = ${Math.round(10 + gasParam * 590)} atm`, "অতি উচ্চ চাপ (600 atm)", "text-amber-400"],
                      graham: ["ব্যাপন শুরু (0%)", `NH₃: ${(gasParam * 59.5).toFixed(0)} cm • HCl: ${(gasParam * 40.5).toFixed(0)} cm`, "NH₄Cl বলয় গঠন", "text-cyan-400"],
                      gay_lussac: ["শীতল (200 K)", `T = ${Math.round(200 + gasParam * 400)} K • P = ${(1 + gasParam * 2).toFixed(2)} atm`, "উত্তপ্ত (600 K)", "text-rose-400"],
                      avogadro: ["কম মোল (0.5)", `n = ${(0.5 + gasParam * 2.5).toFixed(2)} mol • V = ${((0.5 + gasParam * 2.5) * 22.4).toFixed(1)} L`, "বেশি মোল (3.0)", "text-emerald-400"],
                      maxwell: ["নিম্ন তাপ (150 K)", `T = ${Math.round(150 + gasParam * 750)} K`, "উচ্চ তাপ (900 K)", "text-amber-400"],
                      andrews: ["গ্যাস (নিম্ন চাপ)", gasParam < 0.42 ? "CO₂ গ্যাস" : gasParam < 0.82 ? "গ্যাস + তরল" : "সম্পূর্ণ তরল CO₂", "উচ্চ চাপ (তরল)", "text-cyan-400"],
                      atmosphere: ["ভূপৃষ্ঠ (0 km)", `উচ্চতা: ${Math.round(gasParam * 120)} km`, "থার্মোস্ফিয়ার (120 km)", "text-amber-400"],
                      ozone: ["১. UV বিভাজন", gasParam < 0.35 ? "CF₂Cl₂ → Cl•" : gasParam < 0.72 ? "Cl• + O₃ → ClO•" : "Cl• পুনরুৎপন্ন", "৩. শিকল চক্র", "text-purple-400"],
                      greenhouse: ["280 ppm CO₂", `CO₂: ${Math.round(280 + gasParam * 320)} ppm (+${(gasParam * 3.4).toFixed(1)}°C)`, "600 ppm CO₂", "text-rose-400"],
                      acid_rain: ["কম দূষণ (pH 5.6)", `বৃষ্টির pH = ${(5.6 - gasParam * 2.2).toFixed(1)}`, "তীব্র অ্যাসিড (pH 3.4)", "text-amber-400"],
                      smog: ["সকাল ৬টা", `সময়: ${Math.floor(6 + gasParam * 12)}:00`, "সন্ধ্যা ৬টা", "text-amber-400"],
                      bronsted: ["NH₃ + H₂O", `H⁺ স্থানান্তর: ${Math.round(gasParam * 100)}%`, "NH₄⁺ + OH⁻", "text-emerald-400"],
                      lewis: ["sp² (120°)", `∠F-B-F = ${(120 - gasParam * 10.5).toFixed(1)}°`, "sp³ (109.5°)", "text-amber-400"],
                      eutrophication: ["বিশুদ্ধ পানি", `DO = ${Math.max(0.8, 8.8 - gasParam * 7.6).toFixed(1)} mg/L`, "তীব্র ইউট্রোফিকেশন", "text-rose-400"],
                      hardness: ["খর পানি (Ca²⁺/Mg²⁺)", `খরতা: ${Math.round(Math.max(8, 320 * Math.exp(-gasParam * 3.2)))} ppm`, "মৃদু পানি (Na⁺)", "text-cyan-400"],
                    };
                    const [left, mid, right, color] = labels[t] || labels.amagat;
                    return (
                      <>
                        <span>{left}</span>
                        <span className={`${color} font-mono`}>{mid}</span>
                        <span>{right}</span>
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>
          )}

          {/* SN2 Reaction Timeline Controller */}
          {activeModel.specialType === "sn2" && (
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

          {/* Bottom Interactive Control Bar (Single sleek row on mobile & desktop) */}
          <div className="px-2.5 sm:px-4 py-2 border-t border-slate-800/80 bg-slate-900 flex items-center justify-between gap-1.5 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setAutoRotate((r) => !r);
                }}
                className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold border flex items-center gap-1 sm:gap-1.5 whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                  autoRotate
                    ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400"
                    : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                }`}
              >
                {autoRotate ? <Pause className="w-3.5 h-3.5 shrink-0" /> : <Play className="w-3.5 h-3.5 shrink-0" />}
                <span>অটো-ঘূর্ণন</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setShowLabels((l) => !l);
                }}
                className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold border flex items-center gap-1 sm:gap-1.5 whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                  showLabels
                    ? "bg-teal-500/15 border-teal-500/40 text-teal-400"
                    : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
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
                  className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold border flex items-center gap-1 sm:gap-1.5 whitespace-nowrap transition-all active:scale-95 cursor-pointer ${
                    showLonePairs
                      ? "bg-amber-500/15 border-amber-500/40 text-amber-400"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">{activeModel.piClouds ? "π-মেঘ" : "লোন পেয়ার"}</span>
                  <span className="sm:hidden">{activeModel.piClouds ? "π" : "LP"}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
                className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:text-white active:scale-90 cursor-pointer"
                title="জুম আউট"
                aria-label="জুম আউট"
              >
                <ZoomOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
                className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:text-white active:scale-90 cursor-pointer"
                title="জুম ইন"
                aria-label="জুম ইন"
              >
                <ZoomIn className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setZoom(1);
                  setResetSignal((s) => s + 1);
                }}
                className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:text-emerald-400 active:scale-90 cursor-pointer"
                title="রিসেট ভিউ"
                aria-label="রিসেট ভিউ"
              >
                <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                className="p-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/25 active:scale-90 cursor-pointer"
                title="ফুল স্ক্রিন মোড"
                aria-label="ফুল স্ক্রিন মোড"
              >
                <Maximize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Right: Chemistry Study Inspector */}
        <aside className="lg:col-span-5 xl:col-span-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div key={activeModel.id} className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-200">
            {/* Paper & Badge */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-bold text-slate-400 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
                {activeModel.paper}
              </span>
              <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
                {activeModel.badge}
              </span>
            </div>

            {/* Title & Formula */}
            <div>
              <h2 className="text-lg sm:text-xl font-black text-white">
                {activeModel.title}
              </h2>
              <p className="text-sm font-mono font-bold text-emerald-400 mt-0.5">
                {activeModel.formula}
              </p>
            </div>

            {/* Live Synchronized Graph for Gas Laws OR 4 Key VSEPR Properties Grid */}
            {activeModel.specialType === "gas_law" ? (
              <GasLawGraphPanel gasLawType={activeModel.gasLawType} gasParam={gasParam} />
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                  <p className="text-[10px] font-semibold text-slate-400">৩ডি জ্যামিতি</p>
                  <p className="text-xs font-bold text-white mt-0.5">{activeModel.geometry}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                  <p className="text-[10px] font-semibold text-slate-400">সংকরায়ণ</p>
                  <p className="text-xs font-mono font-bold text-teal-400 mt-0.5">
                    {activeModel.hybridization}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                  <p className="text-[10px] font-semibold text-slate-400">বন্ধন কোণ</p>
                  <p className="text-xs font-mono font-bold text-amber-400 mt-0.5">
                    {activeModel.bondAngle}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                  <p className="text-[10px] font-semibold text-slate-400">মুক্তজোড় (LP)</p>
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
              <p className="text-xs sm:text-[13px] text-slate-300 leading-relaxed">
                {activeModel.summary}
              </p>
            </div>

            {/* Admission / Board Exam Hot Tip */}
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
                <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                <span>HSC ও এডমিশন টিপস</span>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">{activeModel.examTip}</p>
            </div>
          </div>

          {/* Prev / Next Model Navigation */}
          <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-800/80">
            <button
              type="button"
              onClick={handlePrev}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-bold text-slate-300 hover:text-white hover:border-slate-700 transition-all active:scale-95"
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
              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold hover:bg-emerald-400 transition-all active:scale-95"
            >
              <span>পরেরটি</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </aside>
      </section>

      {/* 3. All 20 Visuals Quick Selector Grid */}
      <section className="space-y-3 pt-1">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-black text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>সকল ৩ডি মডেল ({filteredModels.length}টি)</span>
          </h2>
          <span className="text-[11px] text-slate-400">যেকোনো কার্ডে ক্লিক করে ৩ডি দেখুন</span>
        </div>

        {filteredModels.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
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
              className="px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/25 text-xs font-bold transition-all cursor-pointer"
            >
              {activePaperObj ? `${activePaperObj.label}-এর সব মডেল দেখুন` : "সব ৩ডি মডেল দেখুন"}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
            {filteredModels.map((item) => {
              const isSelected = item.id === activeModel.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectModel(item.id, true)}
                  className={`text-left p-3 rounded-xl border transition-all active:scale-[0.97] flex flex-col justify-between gap-2 ${
                    isSelected
                      ? "bg-emerald-500/15 border-emerald-500/60 shadow-md shadow-emerald-500/10"
                      : "bg-slate-900/80 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                        isSelected
                          ? "bg-emerald-500 text-slate-950"
                          : "bg-slate-950 text-slate-400 border border-slate-800"
                      }`}
                    >
                      #{item.number}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-teal-400 truncate">
                      {item.hybridization}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xs sm:text-[13px] font-bold text-white line-clamp-1">
                      {item.title}
                    </h3>
                    <p className="text-[11px] font-mono text-emerald-400 mt-0.5 truncate">
                      {item.formula}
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

      {/* 4. Full Screen 3D Studio Overlay (Portaled to document.body) */}
      {isFullscreen &&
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
