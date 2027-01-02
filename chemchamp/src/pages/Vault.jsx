import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import Seo from "../components/common/Seo";
import {
  Flame,
  Atom,
  FileSpreadsheet,
  Sparkles,
  Clock,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import ReactionFlipCard from "../components/vault/ReactionFlipCard";
import MiniPeriodicTable from "../components/vault/MiniPeriodicTable";
import FormulaCard from "../components/vault/FormulaCard";
import { db } from "../services/firebase";
import { collection, getDocs, limit, query } from "firebase/firestore";
import { cacheService } from "../services/cacheService";
import { useSubscription } from "../context/SubscriptionContext";
import { Crown } from "lucide-react";

const FORMULA_CATEGORIES = [
  { id: "all", label: "সকল সূত্র" },
  { id: "buffer", label: "বাফার ও সাম্যাবস্থা" },
  { id: "electro", label: "তড়িৎ রসায়ন" },
  { id: "gas", label: "গ্যাসীয় রসায়ন" },
  { id: "kinetics", label: "ভৌত রসায়ন" },
];

export default function Vault() {
  const { isPro, freeLimits, openUpgradeModal } = useSubscription();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "reactions";
  const [activeTab, setActiveTab] = useState(initialTab); // reactions | periodic | formulas

  // Unified Search & Smart Filter Popup State
  const [searchQuery, setSearchQuery] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);

  // Per-tab Filter States
  const [paperFilter, setPaperFilter] = useState("all"); // all | 1 | 2
  const [reactionCategory, setReactionCategory] = useState("all");
  const [onlyExceptionElements, setOnlyExceptionElements] = useState(false);
  const [elementPeriodFilter, setElementPeriodFilter] = useState("all");
  const [formulaCategory, setFormulaCategory] = useState("all");

  const cachedCards = cacheService.getSync("vault_flashcards") || [];
  const cachedElems = cacheService.getSync("vault_periodic_elements") || [];
  const cachedForms = cacheService.getSync("vault_formulas") || [];
  const hasVaultCache =
    cachedCards.length > 0 || cachedElems.length > 0 || cachedForms.length > 0;

  const [flashcards, setFlashcards] = useState(cachedCards);
  const [elements, setElements] = useState(cachedElems);
  const [formulas, setFormulas] = useState(cachedForms);
  const [loading, setLoading] = useState(!hasVaultCache);

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam && ["reactions", "periodic", "formulas"].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const fetchVaultData = async () => {
    const [cCards, cElems, cForms] = await Promise.all([
      cacheService.get("vault_flashcards"),
      cacheService.get("vault_periodic_elements"),
      cacheService.get("vault_formulas"),
    ]);

    if (cCards && cElems && cForms) {
      setFlashcards(cCards);
      setElements(cElems);
      setFormulas(cForms);
      setLoading(false);
    } else if (flashcards.length === 0 && elements.length === 0) {
      setLoading(true);
    }

    try {
      const remoteCards = await cacheService.getOrFetch(
        "vault_flashcards",
        async () => {
          const cardsSnap = await getDocs(query(collection(db, "flashcards"), limit(150)));
          return cardsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        },
        24 * 60 * 60 * 1000,
        []
      );
      setFlashcards(remoteCards || []);

      const remoteElems = await cacheService.getOrFetch(
        "vault_periodic_elements",
        async () => {
          const elemSnap = await getDocs(query(collection(db, "periodicElements"), limit(125)));
          const list = elemSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
          list.sort((a, b) => (Number(a.z) || 0) - (Number(b.z) || 0));
          return list;
        },
        24 * 60 * 60 * 1000,
        []
      );
      setElements(remoteElems || []);

      const remoteForms = await cacheService.getOrFetch(
        "vault_formulas",
        async () => {
          const formSnap = await getDocs(query(collection(db, "formulas"), limit(100)));
          return formSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        },
        24 * 60 * 60 * 1000,
        []
      );
      setFormulas(remoteForms || []);
    } catch (err) {
      console.warn("Vault fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVaultData();
  }, []);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
    setSearchQuery("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Dynamic reaction categories from data
  const reactionCategories = useMemo(() => {
    const set = new Set();
    flashcards.forEach((c) => {
      const t = c.type || c.topic || c.chapter;
      if (t) set.add(t);
    });
    return Array.from(set);
  }, [flashcards]);

  // Dynamic periods from periodic elements
  const availablePeriods = useMemo(() => {
    const set = new Set();
    elements.forEach((el) => {
      if (el.period) set.add(String(el.period));
    });
    return Array.from(set).sort((a, b) => Number(a) - Number(b));
  }, [elements]);

  // Filtered Datasets
  const filteredReactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return flashcards.filter((card) => {
      if (paperFilter !== "all" && card.paper && String(card.paper) !== paperFilter) {
        return false;
      }
      const cType = card.type || card.topic || card.chapter || "";
      if (reactionCategory !== "all" && cType !== reactionCategory) return false;
      if (q) {
        return (
          String(card.name || card.reactionName || "").toLowerCase().includes(q) ||
          String(card.front || card.frontReactant || "").toLowerCase().includes(q) ||
          String(card.back || card.backProduct || "").toLowerCase().includes(q) ||
          String(cType).toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [flashcards, paperFilter, reactionCategory, searchQuery]);

  const filteredElements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return elements.filter((el) => {
      if (onlyExceptionElements && !el.isException) return false;
      if (elementPeriodFilter !== "all" && String(el.period) !== elementPeriodFilter) {
        return false;
      }
      if (q) {
        return (
          String(el.symbol || "").toLowerCase().includes(q) ||
          String(el.name || "").toLowerCase().includes(q) ||
          String(el.z || "").includes(q)
        );
      }
      return true;
    });
  }, [elements, onlyExceptionElements, elementPeriodFilter, searchQuery]);

  const filteredFormulas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return formulas.filter((f) => {
      if (paperFilter !== "all" && f.paper && String(f.paper) !== paperFilter) {
        return false;
      }
      if (formulaCategory !== "all" && f.category !== formulaCategory) return false;
      if (q) {
        return (
          String(f.title || "").toLowerCase().includes(q) ||
          String(f.hack || "").toLowerCase().includes(q) ||
          String(f.categoryLabel || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [formulas, paperFilter, formulaCategory, searchQuery]);

  // Active Filter Count for Current Tab
  const activeFilterCount = useMemo(() => {
    if (activeTab === "reactions") {
      return (paperFilter !== "all" ? 1 : 0) + (reactionCategory !== "all" ? 1 : 0);
    }
    if (activeTab === "periodic") {
      return (onlyExceptionElements ? 1 : 0) + (elementPeriodFilter !== "all" ? 1 : 0);
    }
    return (paperFilter !== "all" ? 1 : 0) + (formulaCategory !== "all" ? 1 : 0);
  }, [
    activeTab,
    paperFilter,
    reactionCategory,
    onlyExceptionElements,
    elementPeriodFilter,
    formulaCategory,
  ]);

  const resetCurrentTabFilters = () => {
    if (activeTab === "reactions") {
      setPaperFilter("all");
      setReactionCategory("all");
    } else if (activeTab === "periodic") {
      setOnlyExceptionElements(false);
      setElementPeriodFilter("all");
    } else {
      setPaperFilter("all");
      setFormulaCategory("all");
    }
  };

  const currentResultCount =
    activeTab === "reactions"
      ? filteredReactions.length
      : activeTab === "periodic"
      ? filteredElements.length
      : filteredFormulas.length;

  const searchPlaceholder =
    activeTab === "reactions"
      ? "বিক্রিয়ার নাম বা বিকারক খুঁজুন..."
      : activeTab === "periodic"
      ? "মৌলের প্রতীক, নাম বা Z খুঁজুন..."
      : "ফর্মুলা বা কীওয়ার্ড খুঁজুন...";

  return (
    <div className="text-slate-100 pb-3 md:pb-10 pt-3 md:pt-5 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-4">
      <Seo title="কেমিস্ট্রি ভল্ট" noindex />

      {/* ১. ক্লিন হেডার + ৩-ট্যাব সুইচার (কোনো প্রিন্ট/রিলোড বাটন নেই) */}
      <header className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="hidden sm:flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-400">
              <Flame className="w-6 h-6 fill-amber-400" />
            </div>
            <div>
              <h1 className="text-lg font-black text-white flex items-center gap-2">
                <span>কেমিস্ট্রি স্পেশাল ভল্ট</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400">
                  Pro
                </span>
              </h1>
              <p className="text-xs text-slate-400">
                জৈব রসায়ন ফ্লিপকার্ড, ব্যতিক্রমী পর্যায় সারণি ও গাণিতিক ফর্মুলা ব্যাংক
              </p>
            </div>
          </div>

          {/* Full-Width Clean 3-Tab Switcher */}
          <div className="grid grid-cols-3 sm:flex items-center gap-1 p-1 bg-slate-900/75 rounded-2xl text-xs font-bold w-full sm:w-auto">
            <button
              type="button"
              onClick={() => handleTabChange("reactions")}
              className={`px-3 py-2 sm:py-1.5 rounded-xl transition-all text-center truncate active:scale-95 cursor-pointer ${
                activeTab === "reactions"
                  ? "bg-amber-500 text-slate-950 shadow-sm font-black"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              ফ্লিপকার্ড ({flashcards.length})
            </button>
            <button
              type="button"
              onClick={() => handleTabChange("periodic")}
              className={`px-3 py-2 sm:py-1.5 rounded-xl transition-all text-center truncate active:scale-95 cursor-pointer ${
                activeTab === "periodic"
                  ? "bg-teal-500 text-slate-950 shadow-sm font-black"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              সারণি ({elements.length})
            </button>
            <button
              type="button"
              onClick={() => handleTabChange("formulas")}
              className={`px-3 py-2 sm:py-1.5 rounded-xl transition-all text-center truncate active:scale-95 cursor-pointer ${
                activeTab === "formulas"
                  ? "bg-emerald-500 text-slate-950 shadow-sm font-black"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              ফর্মুলা ({formulas.length})
            </button>
          </div>
        </div>

        {/* ২. ইউনিফায়েড সার্চ + স্মার্ট ফিল্টার পপআপ বার */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full h-10 bg-slate-900/75 rounded-xl pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/60"
              />
            </div>

            <button
              type="button"
              onClick={() => setFilterOpen(true)}
              aria-label="ভল্ট ফিল্টার"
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

          {/* অ্যাক্টিভ ফিল্টার চিপস */}
          {activeFilterCount > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
              {activeTab !== "periodic" && paperFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => setPaperFilter("all")}
                  className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <span>{paperFilter === "1" ? "১ম পত্র" : "২য় পত্র"}</span>
                  <span>×</span>
                </button>
              )}
              {activeTab === "reactions" && reactionCategory !== "all" && (
                <button
                  type="button"
                  onClick={() => setReactionCategory("all")}
                  className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <span>{reactionCategory}</span>
                  <span>×</span>
                </button>
              )}
              {activeTab === "periodic" && onlyExceptionElements && (
                <button
                  type="button"
                  onClick={() => setOnlyExceptionElements(false)}
                  className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <span>★ শুধু ব্যতিক্রমী</span>
                  <span>×</span>
                </button>
              )}
              {activeTab === "periodic" && elementPeriodFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => setElementPeriodFilter("all")}
                  className="px-2.5 py-1 rounded-full bg-teal-500/15 text-teal-300 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <span>পর্যায় {elementPeriodFilter}</span>
                  <span>×</span>
                </button>
              )}
              {activeTab === "formulas" && formulaCategory !== "all" && (
                <button
                  type="button"
                  onClick={() => setFormulaCategory("all")}
                  className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <span>
                    {FORMULA_CATEGORIES.find((c) => c.id === formulaCategory)?.label}
                  </span>
                  <span>×</span>
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      {/* লোডিং স্কেলিটন */}
      {loading && flashcards.length === 0 && elements.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 py-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-40 rounded-2xl bg-slate-900/55 p-5 space-y-3 animate-pulse"
            >
              <div className="w-1/3 h-4 bg-slate-800 rounded-lg" />
              <div className="w-full h-12 bg-slate-800/60 rounded-xl" />
              <div className="w-2/3 h-3 bg-slate-800/40 rounded" />
            </div>
          ))}
        </div>
      ) : (
        <AnimatePresence mode="wait">
          {/* ট্যাব ১: ফ্লিপকার্ড */}
          {activeTab === "reactions" && (
            <motion.div
              key="reactions"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="w-full"
            >
              {flashcards.length === 0 ? (
                <div className="py-16 text-center rounded-3xl bg-slate-900/45 p-8 space-y-3 max-w-xl mx-auto">
                  <div className="w-14 h-14 rounded-2xl bg-amber-500/10 flex items-center justify-center mx-auto text-amber-400">
                    <Sparkles className="w-7 h-7 animate-pulse" />
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-amber-500/10 text-amber-300">
                    <Clock className="w-3 h-3" />
                    শীঘ্রই আসছে
                  </span>
                  <h3 className="text-base font-black text-white">
                    জৈব রসায়ন ফ্লিপকার্ড শীঘ্রই আসছে...
                  </h3>
                  <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                    এক্সক্লুসিভ নেম রিঅ্যাকশন ও ফ্লিপকার্ড অ্যাডমিন প্যানেল থেকে যুক্ত হলেই এখানে লাইভ দেখতে পাবেন।
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <ReactionFlipCard
                    cards={
                      isPro
                        ? filteredReactions
                        : filteredReactions.slice(0, freeLimits?.vaultCardsLimit ?? 10)
                    }
                    hideControls
                  />
                  {!isPro && filteredReactions.length > (freeLimits?.vaultCardsLimit ?? 10) && (
                    <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs font-bold text-amber-200 flex items-center gap-2">
                        <Crown className="w-4 h-4 text-amber-400 shrink-0" />
                        ফ্রি প্ল্যানে প্রথম {freeLimits?.vaultCardsLimit ?? 10}টি বিক্রিয়া কার্ড খোলা আছে (মোট {filteredReactions.length}টি)।
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          openUpgradeModal({
                            featureName: "সম্পূর্ণ বিক্রিয়া ভল্ট",
                            reason: `সব ${filteredReactions.length}টি নেম রিঅ্যাকশন ফ্লিপকার্ড আনলক করতে ChemChamp PRO নিন।`,
                          })
                        }
                        className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white preserve-white font-black text-xs shrink-0 cursor-pointer shadow-sm"
                      >
                        সব আনলক করুন
                      </button>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}

          {/* ট্যাব ২: পর্যায় সারণি */}
          {activeTab === "periodic" && (
            <motion.div
              key="periodic"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="w-full"
            >
              {elements.length === 0 ? (
                <div className="py-16 text-center rounded-3xl bg-slate-900/45 p-8 space-y-3 max-w-xl mx-auto">
                  <div className="w-14 h-14 rounded-2xl bg-teal-500/10 flex items-center justify-center mx-auto text-teal-400">
                    <Atom className="w-7 h-7 animate-pulse" />
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-teal-500/10 text-teal-300">
                    <Clock className="w-3 h-3" />
                    শীঘ্রই আসছে
                  </span>
                  <h3 className="text-base font-black text-white">
                    ব্যতিক্রমী পর্যায় সারণি শীঘ্রই আসছে...
                  </h3>
                  <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                    পর্যায় সারণির গুরুত্বপূর্ণ ব্যতিক্রমী মৌল ও বিশেষ ইলেকট্রন বিন্যাস এখানে উন্মুক্ত হবে।
                  </p>
                </div>
              ) : (
                <MiniPeriodicTable elements={filteredElements} hideControls />
              )}
            </motion.div>
          )}

          {/* ট্যাব ৩: ফর্মুলা ব্যাংক */}
          {activeTab === "formulas" && (
            <motion.div
              key="formulas"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-4"
            >
              {formulas.length === 0 ? (
                <div className="py-16 text-center rounded-3xl bg-slate-900/45 p-8 space-y-3 max-w-xl mx-auto">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center mx-auto text-emerald-400">
                    <FileSpreadsheet className="w-7 h-7 animate-pulse" />
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-300">
                    <Clock className="w-3 h-3" />
                    শীঘ্রই আসছে
                  </span>
                  <h3 className="text-base font-black text-white">
                    গাণিতিক ফর্মুলা ব্যাংক শীঘ্রই আসছে...
                  </h3>
                  <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                    এইচএসসি ও ভর্তি পরীক্ষার গুরুত্বপূর্ণ গাণিতিক সূত্র ও শর্টকাট হ্যাকস এখানে যুক্ত হবে।
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <FormulaCard
                    formulas={
                      isPro
                        ? filteredFormulas
                        : filteredFormulas.slice(0, freeLimits?.vaultCardsLimit ?? 10)
                    }
                    hideSearch
                  />
                  {!isPro && filteredFormulas.length > (freeLimits?.vaultCardsLimit ?? 10) && (
                    <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs font-bold text-amber-200 flex items-center gap-2">
                        <Crown className="w-4 h-4 text-amber-400 shrink-0" />
                        ফ্রি প্ল্যানে প্রথম {freeLimits?.vaultCardsLimit ?? 10}টি সূত্র খোলা আছে (মোট {filteredFormulas.length}টি)।
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          openUpgradeModal({
                            featureName: "সম্পূর্ণ ফর্মুলা ব্যাংক",
                            reason: `সব ${filteredFormulas.length}টি গাণিতিক সূত্র ও শর্টকাট আনলক করতে ChemChamp PRO নিন।`,
                          })
                        }
                        className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white preserve-white font-black text-xs shrink-0 cursor-pointer shadow-sm"
                      >
                        সব আনলক করুন
                      </button>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* ৩. ট্যাব-অ্যাওয়ার স্মার্ট ফিল্টার বটম-শিট পপআপ */}
      {filterOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[110] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in"
            onClick={() => setFilterOpen(false)}
          >
            <div
              className="w-full sm:max-w-md bg-slate-900 border-t sm:border border-white/10 rounded-t-3xl sm:rounded-2xl p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:p-5 shadow-2xl space-y-5 animate-sheet-up sm:animate-none max-h-[82dvh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="sm:hidden w-10 h-1 rounded-full bg-slate-700 mx-auto shrink-0" />

              <div className="flex items-center justify-between gap-2 shrink-0">
                <div>
                  <h4 className="text-sm font-black text-white">
                    {activeTab === "reactions"
                      ? "ফ্লিপকার্ড ফিল্টার"
                      : activeTab === "periodic"
                      ? "পর্যায় সারণি ফিল্টার"
                      : "ফর্মুলা ফিল্টার"}
                  </h4>
                  <p className="text-[11px] text-slate-400">প্রয়োজন অনুযায়ী বাছাই করুন</p>
                </div>
                <button
                  type="button"
                  onClick={() => setFilterOpen(false)}
                  aria-label="বন্ধ করুন"
                  className="w-8 h-8 rounded-xl bg-slate-950 text-slate-400 hover:text-white flex items-center justify-center active:scale-90 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto scrollbar-none space-y-5">
                {/* পত্র ফিল্টার (ফ্লিপকার্ড ও ফর্মুলা ট্যাবে) */}
                {activeTab !== "periodic" && (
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
                          onClick={() => setPaperFilter(p.id)}
                          className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            paperFilter === p.id
                              ? "bg-emerald-500 text-slate-950 font-black"
                              : "text-slate-400 hover:text-white"
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* ফ্লিপকার্ড টপিক */}
                {activeTab === "reactions" && (
                  <div className="space-y-2">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                      টপিক / ক্যাটাগরি
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setReactionCategory("all")}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                          reactionCategory === "all"
                            ? "bg-amber-500 text-slate-950 font-black"
                            : "bg-slate-950/80 text-slate-300 hover:text-white"
                        }`}
                      >
                        সব বিক্রিয়া
                      </button>
                      {reactionCategories.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setReactionCategory(cat)}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                            reactionCategory === cat
                              ? "bg-amber-500 text-slate-950 font-black"
                              : "bg-slate-950/80 text-slate-300 hover:text-white"
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* পর্যায় সারণি ফিল্টার */}
                {activeTab === "periodic" && (
                  <>
                    <div className="space-y-2">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                        মৌলের ধরন
                      </span>
                      <div className="grid grid-cols-2 gap-1.5 bg-slate-950/80 p-1 rounded-xl">
                        <button
                          type="button"
                          onClick={() => setOnlyExceptionElements(false)}
                          className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            !onlyExceptionElements
                              ? "bg-teal-500 text-slate-950 font-black"
                              : "text-slate-400 hover:text-white"
                          }`}
                        >
                          সব মৌল
                        </button>
                        <button
                          type="button"
                          onClick={() => setOnlyExceptionElements(true)}
                          className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            onlyExceptionElements
                              ? "bg-amber-500 text-slate-950 font-black"
                              : "text-slate-400 hover:text-white"
                          }`}
                        >
                          ★ শুধু ব্যতিক্রমী
                        </button>
                      </div>
                    </div>

                    {availablePeriods.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                          পর্যায় (Period)
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => setElementPeriodFilter("all")}
                            className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                              elementPeriodFilter === "all"
                                ? "bg-teal-500 text-slate-950 font-black"
                                : "bg-slate-950/80 text-slate-300 hover:text-white"
                            }`}
                          >
                            সব পর্যায়
                          </button>
                          {availablePeriods.map((p) => (
                            <button
                              key={p}
                              type="button"
                              onClick={() => setElementPeriodFilter(p)}
                              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                                elementPeriodFilter === p
                                  ? "bg-teal-500 text-slate-950 font-black"
                                  : "bg-slate-950/80 text-slate-300 hover:text-white"
                              }`}
                            >
                              পর্যায় {p}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* ফর্মুলা বিভাগ */}
                {activeTab === "formulas" && (
                  <div className="space-y-2">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                      সূত্রের বিভাগ
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {FORMULA_CATEGORIES.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setFormulaCategory(cat.id)}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                            formulaCategory === cat.id
                              ? "bg-emerald-500 text-slate-950 font-black"
                              : "bg-slate-950/80 text-slate-300 hover:text-white"
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-white/[0.08] flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={resetCurrentTabFilters}
                  className="px-4 py-2.5 rounded-xl bg-slate-950 text-slate-300 hover:text-white text-xs font-bold active:scale-95 cursor-pointer"
                >
                  রিসেট
                </button>
                <button
                  type="button"
                  onClick={() => setFilterOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 text-xs font-black active:scale-[0.98] cursor-pointer"
                >
                  ফলাফল দেখুন ({currentResultCount}টি)
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
