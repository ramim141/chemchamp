import React, { useState, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  FileQuestion,
  Search,
  X,
  SlidersHorizontal,
  BookOpen,
  Tag,
  Layers,
  Sparkles,
  Shuffle,
  Image as ImageIcon,
  Calculator,
  GraduationCap,
  Award,
  RotateCcw,
  ChevronDown,
} from "lucide-react";
import { collection, getDocs, query, limit } from "firebase/firestore";
import { db } from "../services/firebase";
import { cacheService } from "../services/cacheService";
import { soundService } from "../services/soundService";
import Seo from "../components/common/Seo";
import TopicPracticeZone from "../components/study/TopicPracticeZone";
import { useSubscription } from "../context/SubscriptionContext";
import { Crown, Lock } from "lucide-react";

const CACHE_KEY_QB_DATA = "chemchamp_student_question_bank_v2";

const BOARD_REGEX = /(বোর্ড|বো\.|ঢা\.|রা\.|চ\.|সি\.|য\.|কু\.|ব\.|দি\.|ম\.|board|hsc|সকল বোর্ড)/i;
const ADMISSION_REGEX = /(buet|ckruet|ruet|kuet|cuet|মেডিকেল|medical|ঢাবি|du|ru|cu|ju|gst|এডমিশন|admission|বিশ্ববিদ্যালয়)/i;
const MATH_REGEX = /(\$|\\frac|\\times|mol|atm|mmhg|kpa|°c|লিটার|গ্রাম|ঘনমাত্রা|আয়তন|চাপ)/i;

const SMART_PRESETS = [
  { id: "board", label: "বোর্ড প্রশ্ন", icon: Award },
  { id: "admission", label: "এডমিশন", icon: GraduationCap },
  { id: "math", label: "গাণিতিক", icon: Calculator },
  { id: "visual", label: "চিত্র/টেবিল", icon: ImageIcon },
];

export default function QuestionBank() {
  const { isPro, freeLimits, canUseFeature, openUpgradeModal } = useSubscription();
  const cached = cacheService.getSync(CACHE_KEY_QB_DATA);
  const [chapters, setChapters] = useState(cached?.chapters || []);
  const [topics, setTopics] = useState(cached?.topics || []);
  const [questions, setQuestions] = useState(cached?.questions || []);
  const [loading, setLoading] = useState(!cached);

  // All Filters (controlled inside popup)
  const [selectedType, setSelectedType] = useState("MCQ"); // MCQ | CQ | SQ
  const [selectedPaper, setSelectedPaper] = useState("ALL"); // ALL | 1st | 2nd
  const [selectedChapterId, setSelectedChapterId] = useState("ALL");
  const [selectedTopicId, setSelectedTopicId] = useState("ALL");
  const [selectedTag, setSelectedTag] = useState("ALL");
  const [activePreset, setActivePreset] = useState(""); // "" | board | admission | math | visual
  const [sortMode, setSortMode] = useState("default"); // default | boardFirst | shuffle
  const [shuffleSeed, setShuffleSeed] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilterModal, setShowFilterModal] = useState(false);

  const fetchQuestionBank = useCallback(async () => {
    if (!cached) {
      setLoading(true);
    }

    try {
      const data = await cacheService.getOrFetch(
        CACHE_KEY_QB_DATA,
        async () => {
          const [chSnap, tSnap, qSnap] = await Promise.all([
            getDocs(query(collection(db, "chapters"), limit(60))),
            getDocs(query(collection(db, "topics"), limit(150))),
            getDocs(query(collection(db, "questions"), limit(250))),
          ]);

          const loadedChapters = chSnap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (a.order || 0) - (b.order || 0));

          const loadedTopics = tSnap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (a.order || 0) - (b.order || 0));

          const loadedQuestions = qSnap.docs.map((d) => ({
            id: d.id,
            ...d.data(),
          }));

          return {
            chapters: loadedChapters,
            topics: loadedTopics,
            questions: loadedQuestions,
          };
        },
        60 * 60 * 1000
      );

      setChapters(data?.chapters || []);
      setTopics(data?.topics || []);
      setQuestions(data?.questions || []);
    } catch (err) {
      console.error("QuestionBank fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchQuestionBank();
  }, [fetchQuestionBank]);

  // Auto-clear smart preset if admin disables smartFilters for free users
  useEffect(() => {
    if (activePreset && !canUseFeature("smartFilters")) {
      setActivePreset("");
    }
  }, [activePreset, canUseFeature]);

  // Close popup on Escape key
  useEffect(() => {
    if (!showFilterModal) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setShowFilterModal(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showFilterModal]);

  const chapterMap = useMemo(() => {
    const map = new Map();
    chapters.forEach((ch) => map.set(ch.id, ch));
    return map;
  }, [chapters]);

  const topicMap = useMemo(() => {
    const map = new Map();
    topics.forEach((t) => map.set(t.id, t));
    return map;
  }, [topics]);

  const matchesPaper = useCallback(
    (q) => {
      if (selectedPaper === "ALL") return true;
      const ch = chapterMap.get(q.chapterId);
      const p = String(q.paper || ch?.paper || "1st").toLowerCase();
      const isFirst = p.includes("1") || p.includes("১");
      const isSecond = p.includes("2") || p.includes("২");
      if (selectedPaper === "1st") return isFirst;
      if (selectedPaper === "2nd") return isSecond;
      return true;
    },
    [selectedPaper, chapterMap]
  );

  const chapterCounts = useMemo(() => {
    const counts = new Map();
    questions.forEach((q) => {
      if (!matchesPaper(q)) return;
      if (q.chapterId) counts.set(q.chapterId, (counts.get(q.chapterId) || 0) + 1);
    });
    return counts;
  }, [questions, matchesPaper]);

  const visibleChapters = useMemo(() => {
    return chapters.filter((ch) => {
      if (selectedPaper !== "ALL") {
        const p = String(ch.paper || "1st").toLowerCase();
        if (selectedPaper === "1st" && !(p.includes("1") || p.includes("১"))) return false;
        if (selectedPaper === "2nd" && !(p.includes("2") || p.includes("২"))) return false;
      }
      return true;
    });
  }, [chapters, selectedPaper]);

  useEffect(() => {
    if (
      selectedChapterId !== "ALL" &&
      !visibleChapters.some((ch) => ch.id === selectedChapterId)
    ) {
      setSelectedChapterId("ALL");
      setSelectedTopicId("ALL");
    }
  }, [selectedPaper, visibleChapters, selectedChapterId]);

  const topicCounts = useMemo(() => {
    const counts = new Map();
    questions.forEach((q) => {
      if (!matchesPaper(q)) return;
      if (selectedChapterId !== "ALL" && q.chapterId !== selectedChapterId) return;
      if (q.topicId) counts.set(q.topicId, (counts.get(q.topicId) || 0) + 1);
    });
    return counts;
  }, [questions, matchesPaper, selectedChapterId]);

  const visibleTopics = useMemo(() => {
    if (selectedChapterId === "ALL") return [];
    return topics.filter(
      (t) => t.chapterId === selectedChapterId && (topicCounts.get(t.id) || 0) > 0
    );
  }, [topics, selectedChapterId, topicCounts]);

  useEffect(() => {
    if (selectedTopicId !== "ALL" && !visibleTopics.some((t) => t.id === selectedTopicId)) {
      setSelectedTopicId("ALL");
    }
  }, [selectedChapterId, visibleTopics, selectedTopicId]);

  const scopedQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (!matchesPaper(q)) return false;
      if (selectedChapterId !== "ALL" && q.chapterId !== selectedChapterId) return false;
      if (selectedTopicId !== "ALL" && q.topicId !== selectedTopicId) return false;
      return true;
    });
  }, [questions, matchesPaper, selectedChapterId, selectedTopicId]);

  const availableTags = useMemo(() => {
    const tagCounts = new Map();
    scopedQuestions.forEach((q) => {
      const t = String(q.tag || q.board || "").trim();
      if (!t) return;
      tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
    });
    return Array.from(tagCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([tag, count]) => ({ tag, count }));
  }, [scopedQuestions]);

  const matchesPreset = useCallback((q, presetId) => {
    if (!presetId) return true;
    const tagStr = `${q.tag || ""} ${q.board || ""}`;
    const stemStr = `${q.stem || q.question || ""} ${
      Array.isArray(q.subQuestions)
        ? q.subQuestions.map((s) => s?.q || s?.question || "").join(" ")
        : ""
    }`;

    if (presetId === "board") return BOARD_REGEX.test(tagStr);
    if (presetId === "admission") return ADMISSION_REGEX.test(tagStr);
    if (presetId === "math") return MATH_REGEX.test(stemStr);
    if (presetId === "visual") {
      return Boolean(q.imageUrl) || /\|[-:\s|]+\|/.test(stemStr);
    }
    return true;
  }, []);

  const presetCounts = useMemo(() => {
    const res = {};
    SMART_PRESETS.forEach((p) => {
      res[p.id] = scopedQuestions.filter((q) => matchesPreset(q, p.id)).length;
    });
    return res;
  }, [scopedQuestions, matchesPreset]);

  const filteredQuestions = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    const list = scopedQuestions.filter((q) => {
      if (selectedTag !== "ALL") {
        const t = String(q.tag || q.board || "").trim();
        if (t !== selectedTag) return false;
      }
      if (activePreset && !matchesPreset(q, activePreset)) return false;
      if (qLower) {
        const stem = String(q.stem || q.question || "").toLowerCase();
        const tag = String(q.tag || q.board || "").toLowerCase();
        const opts = Array.isArray(q.options) ? q.options.join(" ").toLowerCase() : "";
        const subQ = Array.isArray(q.subQuestions)
          ? q.subQuestions.map((s) => s?.q || s?.question || "").join(" ").toLowerCase()
          : "";
        if (
          !stem.includes(qLower) &&
          !tag.includes(qLower) &&
          !opts.includes(qLower) &&
          !subQ.includes(qLower)
        ) {
          return false;
        }
      }
      return true;
    });

    if (sortMode === "boardFirst") {
      return [...list].sort((a, b) => {
        const aBoard = BOARD_REGEX.test(`${a.tag || ""} ${a.board || ""}`) ? 1 : 0;
        const bBoard = BOARD_REGEX.test(`${b.tag || ""} ${b.board || ""}`) ? 1 : 0;
        return bBoard - aBoard;
      });
    }

    if (sortMode === "shuffle") {
      const copy = [...list];
      let s = shuffleSeed * 9301 + 49297;
      for (let i = copy.length - 1; i > 0; i--) {
        s = (s * 9301 + 49297) % 233280;
        const j = Math.floor((s / 233280) * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }

    return list;
  }, [scopedQuestions, selectedTag, activePreset, matchesPreset, searchQuery, sortMode, shuffleSeed]);

  // Counts per type (MCQ / CQ / SQ) under current filters
  const typeCounts = useMemo(() => {
    let mcq = 0;
    let cq = 0;
    let sq = 0;
    filteredQuestions.forEach((q) => {
      const t = (q.type || "MCQ").toUpperCase();
      if (t === "CQ") cq += 1;
      else if (t === "SQ") sq += 1;
      else mcq += 1;
    });
    return { MCQ: mcq, CQ: cq, SQ: sq };
  }, [filteredQuestions]);

  // Auto-switch to a non-empty type if current type becomes 0 after filtering
  useEffect(() => {
    if (typeCounts[selectedType] === 0 && filteredQuestions.length > 0) {
      if (typeCounts.MCQ > 0) setSelectedType("MCQ");
      else if (typeCounts.CQ > 0) setSelectedType("CQ");
      else if (typeCounts.SQ > 0) setSelectedType("SQ");
    }
  }, [typeCounts, selectedType, filteredQuestions.length]);

  // Count of all popup filters currently active
  const activeFilterCount =
    (selectedType !== "MCQ" ? 1 : 0) +
    (selectedPaper !== "ALL" ? 1 : 0) +
    (selectedChapterId !== "ALL" ? 1 : 0) +
    (selectedTopicId !== "ALL" ? 1 : 0) +
    (selectedTag !== "ALL" ? 1 : 0) +
    (activePreset ? 1 : 0) +
    (sortMode !== "default" ? 1 : 0);

  const resetAllFilters = () => {
    soundService.playClick();
    setSelectedType("MCQ");
    setSelectedPaper("ALL");
    setSelectedChapterId("ALL");
    setSelectedTopicId("ALL");
    setSelectedTag("ALL");
    setActivePreset("");
    setSortMode("default");
    setSearchQuery("");
  };

  const activePresetLabel = SMART_PRESETS.find((p) => p.id === activePreset)?.label || "";

  const activeTopicTitle =
    selectedTopicId !== "ALL"
      ? topicMap.get(selectedTopicId)?.title || "প্রশ্ন ব্যাংক"
      : selectedChapterId !== "ALL"
      ? chapterMap.get(selectedChapterId)?.title || "প্রশ্ন ব্যাংক"
      : selectedPaper === "1st"
      ? "রসায়ন ১ম পত্র — প্রশ্ন ব্যাংক"
      : selectedPaper === "2nd"
      ? "রসায়ন ২য় পত্র — প্রশ্ন ব্যাংক"
      : "সম্পূর্ণ রসায়ন প্রশ্ন ব্যাংক";

  const renderFilterFields = (isSidebar = false) => (
    <>
      {/* 0. Question Type (MCQ / CQ / SQ) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-bold text-slate-400">প্রশ্নের ধরন</label>
          <span className="text-[10px] font-mono text-slate-500">
            মোট {filteredQuestions.length}টি
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1 bg-slate-950/90 p-1 rounded-xl border border-slate-800/90">
          {[
            { id: "MCQ", label: "MCQ", count: typeCounts.MCQ },
            { id: "CQ", label: "CQ", count: typeCounts.CQ },
            { id: "SQ", label: "SQ", count: typeCounts.SQ },
          ].map((t) => {
            const isSelected = selectedType === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setSelectedType(t.id);
                }}
                className={`${
                  isSidebar ? "py-1.5" : "py-2"
                } px-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap inline-flex items-center justify-center gap-1 cursor-pointer ${
                  isSelected
                    ? "bg-emerald-500 text-slate-950 font-black shadow-sm"
                    : "text-slate-400 hover:text-white hover:bg-slate-900/60"
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.2 rounded-md ${
                    isSelected
                      ? "bg-slate-950/20 text-slate-950"
                      : "bg-slate-900/80 text-slate-500"
                  }`}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. Paper Selection */}
      <div className="space-y-1.5">
        <label className="text-[11px] font-bold text-slate-400 block">পত্র নির্বাচন</label>
        <div className="grid grid-cols-3 gap-1 bg-slate-950/90 p-1 rounded-xl border border-slate-800/90">
          {[
            { id: "ALL", label: "সব পত্র" },
            { id: "1st", label: isSidebar ? "১ম পত্র" : "রসায়ন ১ম পত্র" },
            { id: "2nd", label: isSidebar ? "২য় পত্র" : "রসায়ন ২য় পত্র" },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                soundService.playClick();
                setSelectedPaper(p.id);
              }}
              className={`${
                isSidebar ? "py-1.5" : "py-2"
              } px-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                selectedPaper === p.id
                  ? "bg-emerald-500 text-slate-950 font-black shadow-sm"
                  : "text-slate-400 hover:text-white hover:bg-slate-900/60"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Smart Presets */}
      <div className="space-y-1.5">
        <label className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
          <Sparkles className="w-3 h-3 text-emerald-400" />
          <span>স্মার্ট ক্যাটাগরি</span>
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          {SMART_PRESETS.map((preset) => {
            const Icon = preset.icon;
            const count = presetCounts[preset.id] || 0;
            const isActive = activePreset === preset.id;
            const isPresetLocked = !canUseFeature("smartFilters");
            return (
              <button
                key={preset.id}
                type="button"
                disabled={count === 0 && !isActive && !isPresetLocked}
                onClick={() => {
                  soundService.playClick();
                  if (isPresetLocked) {
                    setShowFilterModal(false);
                    openUpgradeModal({
                      featureName: `${preset.label} স্মার্ট ফিল্টার`,
                      reason:
                        "বোর্ড, এডমিশন, গাণিতিক ও চিত্র-ভিত্তিক স্মার্ট ফিল্টার ব্যবহার করতে ChemChamp PRO আনলক করুন।",
                    });
                    return;
                  }
                  setActivePreset(isActive ? "" : preset.id);
                }}
                className={`${
                  isSidebar ? "px-2.5 py-2" : "p-2.5"
                } rounded-xl border text-xs font-bold flex items-center justify-between gap-1.5 transition-all active:scale-[0.98] ${
                  isPresetLocked
                    ? "bg-amber-500/5 border-amber-500/25 text-slate-300 hover:border-amber-500/50 cursor-pointer"
                    : isActive
                    ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-300 shadow-sm cursor-pointer"
                    : count === 0
                    ? "bg-slate-950/40 border-slate-800/50 text-slate-600 cursor-not-allowed"
                    : "bg-slate-950/80 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-900/80 cursor-pointer"
                }`}
              >
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? "text-emerald-400" : "text-slate-400"
                    }`}
                  />
                  <span className="truncate">{preset.label}</span>
                </span>
                {isPresetLocked ? (
                  <span className="inline-flex items-center gap-0.5 text-[9px] font-black px-1.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/35 text-amber-300 shrink-0">
                    <Lock className="w-2.5 h-2.5" />
                    PRO
                  </span>
                ) : (
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md border shrink-0 ${
                      isActive
                        ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                        : "bg-slate-900 border-slate-800 text-slate-400"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Chapter, Topic & Board Cascade */}
      <div className={`${isSidebar ? "space-y-2.5 pt-3 border-t border-slate-800/60" : "space-y-3"}`}>
        <div className={isSidebar ? "space-y-2.5" : "grid grid-cols-1 sm:grid-cols-2 gap-3"}>
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
              <BookOpen className="w-3 h-3 text-emerald-400" />
              <span>অধ্যায়</span>
            </label>
            <div className="relative">
              <select
                value={selectedChapterId}
                onChange={(e) => {
                  setSelectedChapterId(e.target.value);
                  setSelectedTopicId("ALL");
                }}
                className={`w-full appearance-none bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-xl pl-3 pr-8 ${
                  isSidebar ? "py-2" : "py-2.5"
                } text-xs text-slate-200 focus:outline-none focus:border-emerald-500 transition-colors cursor-pointer`}
              >
                <option value="ALL">সকল অধ্যায় ({visibleChapters.length}টি)</option>
                {visibleChapters.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.title || ch.name} ({chapterCounts.get(ch.id) || 0})
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
              <Layers className="w-3 h-3 text-cyan-400" />
              <span>টপিক</span>
            </label>
            <div className="relative">
              <select
                value={selectedTopicId}
                disabled={selectedChapterId === "ALL" || visibleTopics.length === 0}
                onChange={(e) => setSelectedTopicId(e.target.value)}
                className={`w-full appearance-none bg-slate-950 border border-slate-800 hover:border-slate-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl pl-3 pr-8 ${
                  isSidebar ? "py-2" : "py-2.5"
                } text-xs text-slate-200 focus:outline-none focus:border-emerald-500 transition-colors cursor-pointer`}
              >
                <option value="ALL">
                  {selectedChapterId === "ALL"
                    ? "আগে অধ্যায় নির্বাচন করুন"
                    : visibleTopics.length === 0
                    ? "কোনো টপিক নেই"
                    : `সকল টপিক (${visibleTopics.length}টি)`}
                </option>
                {visibleTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title || t.name} ({topicCounts.get(t.id) || 0})
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>
        </div>

        {/* 4. Board / Exam Tag */}
        <div className="space-y-1">
          <label className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
            <Tag className="w-3 h-3 text-amber-400" />
            <span>বোর্ড / এডমিশন ট্যাগ</span>
          </label>
          <div className="relative">
            <select
              value={selectedTag}
              onChange={(e) => setSelectedTag(e.target.value)}
              className={`w-full appearance-none bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-xl pl-3 pr-8 ${
                isSidebar ? "py-2" : "py-2.5"
              } text-xs text-slate-200 focus:outline-none focus:border-emerald-500 transition-colors cursor-pointer`}
            >
              <option value="ALL">সকল বোর্ড / ট্যাগ ({availableTags.length}টি)</option>
              {availableTags.map(({ tag, count }) => (
                <option key={tag} value={tag}>
                  {tag} ({count})
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>
        </div>
      </div>

      {/* 5. Sort / Shuffle */}
      <div className={`space-y-1.5 ${isSidebar ? "pt-3 border-t border-slate-800/60" : ""}`}>
        <label className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
          <Shuffle className="w-3 h-3 text-indigo-400" />
          <span>সাজানোর ধরন</span>
        </label>
        <div className="grid grid-cols-3 gap-1 bg-slate-950/90 p-1 rounded-xl border border-slate-800/90">
          {[
            { id: "default", label: "ডিফল্ট" },
            { id: "boardFirst", label: "বোর্ড আগে" },
            { id: "shuffle", label: "শাফল করুন" },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                soundService.playClick();
                setSortMode(m.id);
                if (m.id === "shuffle") setShuffleSeed((n) => n + 1);
              }}
              className={`${
                isSidebar ? "py-1.5" : "py-2"
              } px-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                sortMode === m.id
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm"
                  : "text-slate-400 hover:text-white hover:bg-slate-900/60 border border-transparent"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>
    </>
  );

  return (
    <div className="text-slate-100 pb-6 md:pb-12 pt-2.5 md:pt-5 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-3 md:space-y-4 overflow-x-clip">
      <Seo title="প্রশ্ন ব্যাংক" noindex />

      {/* Desktop Title Header */}
      <header className="hidden md:flex items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2.5 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
            <FileQuestion className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-black text-white flex items-center gap-2">
              <span>প্রশ্ন ব্যাংক</span>
              <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                {filteredQuestions.length}টি প্রশ্ন
              </span>
            </h1>
            <p className="text-xs text-slate-400">
              সকল অধ্যায়ের বোর্ড ও এডমিশন MCQ, সৃজনশীল (CQ) ও সংক্ষিপ্ত (SQ) প্রশ্ন এক জায়গায়
            </p>
          </div>
        </div>
      </header>

      {/* Main Content + Right Filter Sidebar (Desktop Only) */}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-5">
        <div className="min-w-0 space-y-3 md:space-y-4">
          {/* Clean Single-Row Toolbar: Search + Filter Popup Trigger (Mobile/Tablet) */}
          <section className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute top-1/2 -translate-y-1/2 left-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="প্রশ্ন, টপিক বা বোর্ড খুঁজুন..."
                  className="w-full h-10 bg-slate-900/90 border border-slate-800 rounded-xl pl-8 pr-8 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute top-1/2 -translate-y-1/2 right-2.5 text-slate-400 hover:text-white p-0.5"
                    aria-label="সার্চ মুছুন"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setShowFilterModal(true);
                }}
                className={`lg:hidden h-10 px-3 sm:px-3.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-all active:scale-95 shrink-0 whitespace-nowrap ${
                  activeFilterCount > 0
                    ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400"
                    : "bg-slate-900/90 border-slate-800 text-slate-200 hover:border-slate-700"
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                <span>ফিল্টার</span>
                {activeFilterCount > 0 && (
                  <span className="w-4 h-4 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-black flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

        {/* Active Filter Chips (only visible when user applied a filter) */}
        {activeFilterCount > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            {selectedType !== "MCQ" && (
              <button
                type="button"
                onClick={() => setSelectedType("MCQ")}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-500/15 text-teal-300 border border-teal-500/30 font-semibold"
              >
                <span>{selectedType} ({typeCounts[selectedType]})</span>
                <X className="w-3 h-3 shrink-0" />
              </button>
            )}
            {selectedPaper !== "ALL" && (
              <button
                type="button"
                onClick={() => setSelectedPaper("ALL")}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold"
              >
                <span>{selectedPaper === "1st" ? "১ম পত্র" : "২য় পত্র"}</span>
                <X className="w-3 h-3 shrink-0" />
              </button>
            )}
            {activePreset && (
              <button
                type="button"
                onClick={() => setActivePreset("")}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-500/15 text-teal-300 border border-teal-500/30 font-semibold"
              >
                <span>{activePresetLabel}</span>
                <X className="w-3 h-3 shrink-0" />
              </button>
            )}
            {selectedChapterId !== "ALL" && (
              <button
                type="button"
                onClick={() => {
                  setSelectedChapterId("ALL");
                  setSelectedTopicId("ALL");
                }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold"
              >
                <span className="truncate max-w-[140px]">
                  {chapterMap.get(selectedChapterId)?.title}
                </span>
                <X className="w-3 h-3 shrink-0" />
              </button>
            )}
            {selectedTopicId !== "ALL" && (
              <button
                type="button"
                onClick={() => setSelectedTopicId("ALL")}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-semibold"
              >
                <span className="truncate max-w-[140px]">
                  {topicMap.get(selectedTopicId)?.title}
                </span>
                <X className="w-3 h-3 shrink-0" />
              </button>
            )}
            {selectedTag !== "ALL" && (
              <button
                type="button"
                onClick={() => setSelectedTag("ALL")}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold"
              >
                <span>{selectedTag}</span>
                <X className="w-3 h-3 shrink-0" />
              </button>
            )}
            {sortMode !== "default" && (
              <button
                type="button"
                onClick={() => setSortMode("default")}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 font-semibold"
              >
                <span>{sortMode === "shuffle" ? "শাফল" : "বোর্ড আগে"}</span>
                <X className="w-3 h-3 shrink-0" />
              </button>
            )}
            <button
              type="button"
              onClick={resetAllFilters}
              className="text-rose-400 hover:text-rose-300 font-bold inline-flex items-center gap-0.5 ml-auto"
            >
              <X className="w-3 h-3" />
              সব মুছুন
            </button>
          </div>
        )}
      </section>

      {/* Borderless Full-Width Questions Area */}
      <section className="pt-0.5 md:p-5 md:rounded-2xl md:bg-slate-900/40 md:border md:border-slate-800/70 space-y-4">
        <TopicPracticeZone
          questions={
            isPro
              ? filteredQuestions
              : filteredQuestions.slice(0, freeLimits?.dailyMcqLimit ?? 15)
          }
          topicTitle={activeTopicTitle}
          loading={loading}
          controlledType={selectedType}
          hideTypeBar={true}
        />

        {!isPro && filteredQuestions.length > (freeLimits?.dailyMcqLimit ?? 15) && (
          <div className="p-5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-slate-900 to-emerald-500/15 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-black text-white flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-400" />
                আরও {filteredQuestions.length - (freeLimits?.dailyMcqLimit ?? 15)}টি প্রশ্ন PRO-তে লক করা আছে
              </p>
              <p className="text-xs text-slate-300">
                ফ্রি প্ল্যানে সর্বোচ্চ {freeLimits?.dailyMcqLimit ?? 15}টি প্রশ্ন প্রিভিউ দেখা যায়। সব বোর্ড ও এডমিশন প্রশ্ন আনলক করতে ChemChamp PRO নিন।
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                openUpgradeModal({
                  featureName: "আনলিমিটেড প্রশ্ন ব্যাংক",
                  reason: `ফ্রি প্ল্যানে ${freeLimits?.dailyMcqLimit ?? 15}টি প্রশ্ন খোলা থাকে। সম্পূর্ণ প্রশ্ন ব্যাংক আনলক করতে PRO সাবস্ক্রিপশন নিন।`,
                })
              }
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white preserve-white font-black text-xs shrink-0 transition cursor-pointer shadow-sm"
            >
              সব প্রশ্ন আনলক করুন →
            </button>
          </div>
        )}
      </section>
        </div>

        {/* Right-Side Persistent Filter Section (Large Devices Only) */}
        <aside className="hidden lg:block lg:sticky lg:top-20">
          <div className="rounded-2xl bg-slate-900/70 border border-slate-800/80 shadow-sm overflow-hidden flex flex-col max-h-[calc(100vh-6rem)]">
            <div className="px-4 py-3 border-b border-slate-800/80 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-[13px] font-black text-white flex items-center gap-1.5 leading-tight">
                    <span>স্মার্ট ফিল্টার</span>
                    {activeFilterCount > 0 && (
                      <span className="min-w-4 h-4 px-1 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-black inline-flex items-center justify-center">
                        {activeFilterCount}
                      </span>
                    )}
                  </h2>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">
                    পত্র, অধ্যায় ও বোর্ড বাছাই করুন
                  </p>
                </div>
              </div>
              {(activeFilterCount > 0 || searchQuery) && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 text-[11px] font-bold inline-flex items-center gap-1 active:scale-95 transition-colors cursor-pointer shrink-0"
                  title="সব ফিল্টার রিসেট করুন"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>রিসেট</span>
                </button>
              )}
            </div>

            <div className="p-3.5 space-y-3 flex-1 min-h-0 overflow-y-auto no-scrollbar">
              {renderFilterFields(true)}
            </div>

            <div className="px-4 py-2.5 border-t border-slate-800/80 bg-slate-950/50 flex items-center justify-between text-[11px] shrink-0">
              <span className="text-slate-400 font-semibold inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>মোট ফলাফল</span>
              </span>
              <span className="font-mono font-bold px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-emerald-400">
                {typeCounts[selectedType]}টি {selectedType}
              </span>
            </div>
          </div>
        </aside>
      </div>

      {/* Smart Filter Popup / Mobile Bottom Sheet */}
      {showFilterModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[110] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150 lg:hidden"
            onClick={() => setShowFilterModal(false)}
          >
            <div
              className="w-full sm:max-w-lg bg-slate-900 border-t sm:border border-slate-800 rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col max-h-[88vh] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Mobile Drag Handle */}
              <div className="sm:hidden pt-2.5 pb-1">
                <div className="w-10 h-1 rounded-full bg-slate-700 mx-auto" />
              </div>

              {/* Modal Header */}
              <div className="px-4 sm:px-5 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                    <SlidersHorizontal className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white">স্মার্ট ফিল্টার</h3>
                    <p className="text-[11px] text-slate-400">
                      পত্র, অধ্যায়, টপিক ও বোর্ড অনুযায়ী প্রশ্ন বাছাই করুন
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFilterModal(false)}
                  className="w-8 h-8 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-white flex items-center justify-center active:scale-90"
                  aria-label="বন্ধ করুন"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Scrollable Body */}
              <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
                {renderFilterFields(false)}
              </div>

              {/* Modal Footer */}
              <div className="px-4 sm:px-5 py-3.5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:pb-3.5 border-t border-slate-800 bg-slate-950/60 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white text-xs font-bold inline-flex items-center gap-1.5 active:scale-95 shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>রিসেট</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    setShowFilterModal(false);
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition-all shadow-sm active:scale-[0.98]"
                >
                  {typeCounts[selectedType]}টি {selectedType} দেখুন
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
