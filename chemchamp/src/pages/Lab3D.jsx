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
} from "lucide-react";
import Seo from "../components/common/Seo";
import Molecule3DCanvas from "../components/lab3d/Molecule3DCanvas";
import { CHEMISTRY_3D_MODELS, LAB3D_CATEGORIES } from "../data/chemistry3dModels";
import { soundService } from "../services/soundService";

export default function Lab3D() {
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

  const filteredModels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CHEMISTRY_3D_MODELS.filter((m) => {
      const matchCat = selectedCategory === "all" || m.category === selectedCategory;
      const matchSearch =
        !q ||
        m.title.toLowerCase().includes(q) ||
        m.formula.toLowerCase().includes(q) ||
        m.geometry.toLowerCase().includes(q) ||
        m.hybridization.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [selectedCategory, searchQuery]);

  const activeModel = useMemo(() => {
    return CHEMISTRY_3D_MODELS.find((m) => m.id === selectedId) || CHEMISTRY_3D_MODELS[0];
  }, [selectedId]);

  const activeIndex = CHEMISTRY_3D_MODELS.findIndex((m) => m.id === activeModel.id);
  const activeVariant = activeModel.variants
    ? variantMap[activeModel.id] || activeModel.variants[0].id
    : null;

  const handleSelectModel = (modelId, shouldScroll = false) => {
    soundService.playClick();
    setSelectedId(modelId);
    setZoom(1);
    if (shouldScroll && stageRef.current && window.innerWidth < 1024) {
      stageRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handlePrev = () => {
    const prevIdx = (activeIndex - 1 + CHEMISTRY_3D_MODELS.length) % CHEMISTRY_3D_MODELS.length;
    handleSelectModel(CHEMISTRY_3D_MODELS[prevIdx].id);
  };

  const handleNext = () => {
    const nextIdx = (activeIndex + 1) % CHEMISTRY_3D_MODELS.length;
    handleSelectModel(CHEMISTRY_3D_MODELS[nextIdx].id);
  };

  return (
    <div className="text-slate-100 pb-28 md:pb-12 pt-3 sm:pt-5 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-5">
      <Seo title="৩ডি অ্যানিমেশন কর্নার" noindex />

      {/* 1. Page Header & Category Filter */}
      <header className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-500 to-cyan-400 flex items-center justify-center text-slate-950 shadow-lg shadow-emerald-500/20 shrink-0">
              <Box className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-black text-white tracking-tight">
                  ৩ডি কেমিস্ট্রি অ্যানিমেশন কর্নার
                </h1>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono">
                  ২০টি ৩ডি মডেল
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                হাত বা মাউস দিয়ে ৩৬০° ঘুরিয়ে অণুর জ্যামিতি, সংকরায়ণ, অরবিটাল ও বিক্রিয়া মেকানিজম দেখুন
              </p>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="খুঁজুন (যেমন: CH₄, বেনজিন, sp³...)"
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/50 transition-colors"
            />
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 touch-scroll">
          {LAB3D_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setSelectedCategory(cat.id);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-all active:scale-95 flex items-center gap-1.5 ${
                  active
                    ? "bg-emerald-500 text-slate-950 border-emerald-400 shadow-sm"
                    : "bg-slate-900/80 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700"
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.2 rounded-md ${
                    active ? "bg-slate-950/20 text-slate-950" : "bg-slate-950 text-slate-400"
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>
      </header>

      {/* 2. Main Interactive 3D Stage + Study Inspector */}
      <section ref={stageRef} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: 3D Canvas Viewport */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col rounded-2xl bg-slate-900 border border-slate-800 shadow-xl overflow-hidden">
          {/* Top Stage HUD */}
          <div className="px-4 py-3 border-b border-slate-800/80 flex items-center justify-between gap-2 bg-slate-950/50">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shrink-0">
                #{activeModel.number}
              </span>
              <span className="text-sm font-black text-white truncate">
                {activeModel.title}
              </span>
              <span className="text-xs font-mono font-bold text-teal-400 bg-teal-500/10 px-2 py-0.5 rounded-md border border-teal-500/20 shrink-0">
                {activeModel.formula}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                <RotateCw className="w-3.5 h-3.5 text-emerald-400" />
                ড্র্যাগ করে ৩৬০° ঘোরান
              </span>
              <button
                type="button"
                onClick={toggleFullscreen}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[11px] font-bold text-slate-300 hover:text-emerald-400 hover:border-emerald-500/40 transition-all active:scale-95"
                title="ফুল স্ক্রিন মোড"
                aria-label="ফুল স্ক্রিন মোড"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">ফুল স্ক্রিন</span>
              </button>
            </div>
          </div>

          {/* 3D Canvas Box */}
          <div className="relative h-[320px] sm:h-[400px] lg:h-[420px] w-full bg-slate-950/40">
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
              resetSignal={resetSignal}
            />

            {/* Floating Bottom-Left Spec Pill */}
            <div className="absolute bottom-3 left-3 pointer-events-none flex items-center gap-1.5 flex-wrap">
              <span className="px-2.5 py-1 rounded-lg bg-slate-900/90 backdrop-blur-md border border-slate-800 text-[11px] font-mono font-bold text-emerald-400">
                {activeModel.hybridization}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-900/90 backdrop-blur-md border border-slate-800 text-[11px] font-mono font-bold text-amber-400">
                ∠ {activeModel.bondAngle}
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

          {/* Bottom Interactive Control Bar */}
          <div className="px-3 sm:px-4 py-2.5 border-t border-slate-800/80 bg-slate-900 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setAutoRotate((r) => !r);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition-all active:scale-95 ${
                  autoRotate
                    ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400"
                    : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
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
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition-all active:scale-95 ${
                  showLabels
                    ? "bg-teal-500/15 border-teal-500/40 text-teal-400"
                    : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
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
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition-all active:scale-95 ${
                    showLonePairs
                      ? "bg-amber-500/15 border-amber-500/40 text-amber-400"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{activeModel.piClouds ? "π-মেঘ" : "লোন পেয়ার"}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
                className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:text-white active:scale-90"
                title="জুম আউট"
                aria-label="জুম আউট"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
                className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:text-white active:scale-90"
                title="জুম ইন"
                aria-label="জুম ইন"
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
                aria-label="রিসেট ভিউ"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                className="p-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/25 active:scale-90"
                title="ফুল স্ক্রিন মোড"
                aria-label="ফুল স্ক্রিন মোড"
              >
                <Maximize2 className="w-4 h-4" />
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

            {/* 4 Key Properties Grid */}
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
              {activeIndex + 1} / {CHEMISTRY_3D_MODELS.length}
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
          <div className="p-8 text-center rounded-2xl bg-slate-900 border border-slate-800 text-xs text-slate-400">
            এই সার্চে কোনো ৩ডি মডেল পাওয়া যায়নি। অন্য কিছু লিখে চেষ্টা করুন।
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
                  {activeIndex + 1}/{CHEMISTRY_3D_MODELS.length}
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
