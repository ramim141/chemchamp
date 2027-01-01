import React, { useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { db } from "../services/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import Seo from "../components/common/Seo";
import {
  Compass,
  RefreshCw,
  CheckCircle2,
  Lock,
  PlayCircle,
  ChevronDown,
  ChevronRight,
  Search,
  X,
  BookOpen,
  Maximize2,
  Minimize2,
  Type,
  Sun,
  Moon,
  ArrowLeft,
  Sparkles,
  Layers,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import LessonReaderModal from "../components/study/LessonReaderModal";
import { getExamBadgeStyle } from "../utils/examTagUtils";
import { cacheService } from "../services/cacheService";
import { useAuth } from "../context/AuthContext";
import { useSubscription } from "../context/SubscriptionContext";
import { soundService } from "../services/soundService";
import { LessonReaderSkeleton } from "../components/common/SkeletonLoader";

export default function StudyHub() {
  const { user } = useAuth();
  const { isPro, freeLimits, openUpgradeModal } = useSubscription();
  const [selectedPaper, setSelectedPaper] = useState(1);
  const initialCachedChapters = cacheService.getSync(`chapters_paper_1`) || [];
  const [chapters, setChapters] = useState(initialCachedChapters);
  const [loading, setLoading] = useState(initialCachedChapters.length === 0);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearchQuery(searchQuery), 220);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // Active chapter & topics
  const [selectedChapter, setSelectedChapter] = useState(null);
  const [chapterTopics, setChapterTopics] = useState([]);
  const [subtopicsMap, setSubtopicsMap] = useState({});
  const [loadingLesson, setLoadingLesson] = useState(false);

  // Request sequence refs to prevent stale async responses from overwriting newer paper/chapter state
  const paperRequestIdRef = useRef(0);
  const chapterRequestIdRef = useRef(0);

  // Active topic & subtopic controlled from sidebar or reader
  const [activeTopicIndex, setActiveTopicIndex] = useState(-1);
  const [activeSubtopicIndex, setActiveSubtopicIndex] = useState(0);
  const [introCompleted, setIntroCompleted] = useState(false);
  const [completedTopicIds, setCompletedTopicIds] = useState([]);
  const [lockedPromptTopic, setLockedPromptTopic] = useState(null);

  // Mobile Bottom-Sheet Sidebar State
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [expandedChapterId, setExpandedChapterId] = useState(null);

  useEffect(() => {
    if (selectedChapter?.id) {
      setExpandedChapterId(selectedChapter.id);
    }
  }, [selectedChapter?.id]);

  // Listen for BottomNav "স্টাডি" tab re-tap to toggle the syllabus bottom sheet
  useEffect(() => {
    const handleToggleSheet = () => {
      setMobileSidebarOpen((prev) => !prev);
    };
    window.addEventListener("toggle-study-sidebar-sheet", handleToggleSheet);
    return () => window.removeEventListener("toggle-study-sidebar-sheet", handleToggleSheet);
  }, []);

  // Lock body scroll & close on Escape while mobile bottom sheet is open
  useEffect(() => {
    if (!mobileSidebarOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMobileSidebarOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileSidebarOpen]);

  // Desktop Collapsible Sidebar State (persisted)
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem("chemchamp_study_sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });

  const toggleDesktopSidebar = () => {
    soundService.playClick();
    setDesktopSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("chemchamp_study_sidebar_collapsed", String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // 📖 Zen Read Mode Feature States
  const [isReadMode, setIsReadMode] = useState(false);
  const [readingFontSize, setReadingFontSize] = useState("base"); // 'sm' | 'base' | 'lg' | 'xl'
  const [readingTheme, setReadingTheme] = useState("dark"); // 'dark' | 'sepia' | 'oled'
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Toggle Read Mode with sound & body class
  const toggleReadMode = (val = !isReadMode) => {
    soundService.playClick();
    setIsReadMode(val);
  };

  // Sync scroll progress (rAF-throttled, active only in Read Mode) & keyboard shortcuts
  useEffect(() => {
    let rafId = null;
    const handleScroll = () => {
      if (!isReadMode || rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
        if (totalHeight > 0) {
          const p = Math.min(100, Math.max(0, Math.round((window.scrollY / totalHeight) * 100)));
          setScrollProgress((prev) => (prev === p ? prev : p));
        }
        rafId = null;
      });
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isReadMode) {
        setIsReadMode(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b" && !isReadMode) {
        const tag = e.target?.tagName?.toLowerCase();
        if (tag !== "input" && tag !== "textarea" && !e.target?.isContentEditable) {
          e.preventDefault();
          toggleDesktopSidebar();
        }
      }
    };

    if (isReadMode) {
      window.addEventListener("scroll", handleScroll, { passive: true });
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isReadMode]);

  // Sync body class for Read Mode
  useEffect(() => {
    if (isReadMode) {
      document.body.classList.add("study-read-mode");
    } else {
      document.body.classList.remove("study-read-mode");
    }
    return () => {
      document.body.classList.remove("study-read-mode");
    };
  }, [isReadMode]);

  // Fullscreen helper
  const handleToggleFullscreen = () => {
    soundService.playClick();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const readChapterProgress = (chapterId) => {
    const key = `chemchamp_chapter_progress_${user?.uid || "guest"}_${chapterId || "ch"}`;
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "{}");
      return {
        introCompleted: !!saved.introCompleted,
        completedTopicIds: Array.isArray(saved.completedTopicIds) ? saved.completedTopicIds : [],
      };
    } catch {
      return { introCompleted: false, completedTopicIds: [] };
    }
  };

  const saveChapterProgress = (chapterId, nextIntro, nextCompletedIds) => {
    const key = `chemchamp_chapter_progress_${user?.uid || "guest"}_${chapterId || "ch"}`;
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          introCompleted: nextIntro,
          completedTopicIds: nextCompletedIds,
        })
      );
    } catch {
      // ignore
    }
  };

  const handleOpenChapter = async (chapter, targetTopicIndex = null, forceRefresh = false) => {
    if (!chapter) return;
    const reqId = ++chapterRequestIdRef.current;

    setSelectedChapter(chapter);
    setLockedPromptTopic(null);
    // Clear previous chapter/paper topics immediately so stale content never leaks across switches
    setChapterTopics([]);
    setSubtopicsMap({});
    setActiveSubtopicIndex(0);

    const prog = readChapterProgress(chapter.id);
    setIntroCompleted(prog.introCompleted);
    setCompletedTopicIds(prog.completedTopicIds);
    setActiveTopicIndex(targetTopicIndex !== null ? targetTopicIndex : -1);

    // 1. Instant Cache-First Display (24h TTL)
    const cachedTopics = forceRefresh ? null : await cacheService.get(`chapter_topics_${chapter.id}`);
    const cachedSubtopics = forceRefresh ? null : await cacheService.get(`chapter_subtopics_${chapter.id}`);
    if (reqId !== chapterRequestIdRef.current) return;

    if (Array.isArray(cachedTopics) && cachedTopics.length > 0 && cachedSubtopics) {
      setChapterTopics(cachedTopics);
      setSubtopicsMap(cachedSubtopics);
      setLoadingLesson(false);
      if (targetTopicIndex !== null) {
        setActiveTopicIndex(targetTopicIndex);
      } else {
        setActiveTopicIndex(prog.introCompleted && cachedTopics.length > 0 ? 0 : -1);
      }
      setActiveSubtopicIndex(0);
      return; // Cache hit: 0 Firestore reads!
    }

    setLoadingLesson(true);

    try {
      const topQuery = query(
        collection(db, "topics"),
        where("chapterId", "==", chapter.id)
      );
      const topSnap = await getDocs(topQuery);
      if (reqId !== chapterRequestIdRef.current) return;

      const topicsList = topSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      topicsList.sort((a, b) => (Number(a.sequenceOrder) || 0) - (Number(b.sequenceOrder) || 0));

      const map = {};
      await Promise.all(
        topicsList.map(async (t) => {
          try {
            const subQuery = query(collection(db, "subtopics"), where("topicId", "==", t.id));
            const subSnap = await getDocs(subQuery);
            const subList = subSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
            subList.sort((a, b) => (Number(a.sequenceOrder) || 0) - (Number(b.sequenceOrder) || 0));
            map[t.id] = subList;
          } catch {
            map[t.id] = [];
          }
        })
      );

      if (reqId !== chapterRequestIdRef.current) return;

      setChapterTopics(topicsList);
      setSubtopicsMap(map);
      await cacheService.set(`chapter_topics_${chapter.id}`, topicsList, 24 * 60 * 60 * 1000);
      await cacheService.set(`chapter_subtopics_${chapter.id}`, map, 24 * 60 * 60 * 1000);

      if (targetTopicIndex !== null) {
        setActiveTopicIndex(targetTopicIndex);
      } else {
        setActiveTopicIndex(prog.introCompleted && topicsList.length > 0 ? 0 : -1);
      }
      setActiveSubtopicIndex(0);

      // Save Last Studied for Dashboard Resume Card
      try {
        const topIdx = targetTopicIndex !== null ? targetTopicIndex : 0;
        const currentTop = topicsList[topIdx];
        const lastSession = {
          chapterId: chapter.id,
          chapterTitle: chapter.title || chapter.name,
          paper: Number(chapter.paper) || selectedPaper,
          topicTitle: currentTop?.title || currentTop?.name || "মূল কনসেপ্ট ও লেকচার নোট",
          topicIndex: topIdx,
          totalTopics: topicsList.length,
          timestamp: Date.now(),
        };
        localStorage.setItem(`chemchamp_last_studied_${user?.uid || "guest"}`, JSON.stringify(lastSession));
        localStorage.setItem(`chemchamp_study_active_today_${new Date().toISOString().split("T")[0]}`, "true");
      } catch {
        // ignore
      }
    } catch (err) {
      console.warn("Load chapter topics error:", err);
      if (reqId !== chapterRequestIdRef.current) return;
      setChapterTopics([]);
      setSubtopicsMap({});
      setActiveTopicIndex(-1);
      setActiveSubtopicIndex(0);
    } finally {
      if (reqId === chapterRequestIdRef.current) {
        setLoadingLesson(false);
      }
    }
  };

  const fetchChapters = async (forceRefresh = false) => {
    const paperToFetch = selectedPaper;
    const reqId = ++paperRequestIdRef.current;
    // Cancel any in-flight topic load from the previous paper
    chapterRequestIdRef.current++;

    const prevSelectedForPaper =
      selectedChapter && Number(selectedChapter.paper) === Number(paperToFetch)
        ? selectedChapter
        : null;

    if (!prevSelectedForPaper) {
      setChapters([]);
      setSelectedChapter(null);
      setChapterTopics([]);
      setSubtopicsMap({});
      setActiveTopicIndex(-1);
      setActiveSubtopicIndex(0);
      setLockedPromptTopic(null);
    }

    // 1. Instant Cache-First (0ms latency, eliminates loading spinner on revisit)
    const cached = forceRefresh ? null : await cacheService.get(`chapters_paper_${paperToFetch}`);
    if (reqId !== paperRequestIdRef.current) return;

    if (Array.isArray(cached) && cached.length > 0) {
      setChapters(cached);
      setLoading(false);
      const currentMatch = prevSelectedForPaper
        ? cached.find((c) => c.id === prevSelectedForPaper.id)
        : null;
      const freeCap = freeLimits?.chaptersPerPaper ?? 2;
      const targetCh = currentMatch || cached[0];
      const targetIdx = cached.findIndex((c) => c.id === targetCh?.id);
      if (isPro || (freeCap > 0 && targetIdx >= 0 && targetIdx < freeCap)) {
        handleOpenChapter(targetCh, null, false);
      } else if (freeCap > 0 && cached[0]) {
        handleOpenChapter(cached[0], null, false);
      } else {
        setSelectedChapter(null);
      }
      return; // Cache hit: 0 Firestore reads for chapters!
    }

    setLoading(true);

    try {
      const q = query(
        collection(db, "chapters"),
        where("paper", "in", [Number(paperToFetch), String(paperToFetch)])
      );
      const snap = await getDocs(q);
      if (reqId !== paperRequestIdRef.current) return;

      const remoteList = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      remoteList.sort((a, b) => (Number(a.sequenceOrder) || 0) - (Number(b.sequenceOrder) || 0));

      setChapters(remoteList);
      await cacheService.set(`chapters_paper_${paperToFetch}`, remoteList, 24 * 60 * 60 * 1000);

      if (remoteList.length > 0) {
        const currentMatch = prevSelectedForPaper
          ? remoteList.find((c) => c.id === prevSelectedForPaper.id)
          : null;
        const freeCap = freeLimits?.chaptersPerPaper ?? 2;
        const targetCh = currentMatch || remoteList[0];
        const targetIdx = remoteList.findIndex((c) => c.id === targetCh?.id);
        if (isPro || (freeCap > 0 && targetIdx >= 0 && targetIdx < freeCap)) {
          handleOpenChapter(targetCh, null, forceRefresh);
        } else if (freeCap > 0 && remoteList[0]) {
          handleOpenChapter(remoteList[0], null, forceRefresh);
        } else {
          setSelectedChapter(null);
        }
      } else {
        setSelectedChapter(null);
        setChapterTopics([]);
        setSubtopicsMap({});
        setActiveTopicIndex(-1);
        setActiveSubtopicIndex(0);
      }
    } catch (err) {
      console.warn("Fetch chapters error:", err);
    } finally {
      if (reqId === paperRequestIdRef.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchChapters();
  }, [selectedPaper]);

  // If user becomes PRO live while StudyHub is mounted (Keep-Alive), auto-open first chapter if none selected
  useEffect(() => {
    if (isPro && !selectedChapter && chapters.length > 0) {
      handleOpenChapter(chapters[0], null, false);
    }
  }, [isPro, selectedChapter, chapters]);

  const handleCompleteIntro = () => {
    if (!selectedChapter) return;
    setIntroCompleted(true);
    setLockedPromptTopic(null);
    saveChapterProgress(selectedChapter.id, true, completedTopicIds);
    if (chapterTopics.length > 0) {
      setActiveTopicIndex(0);
      setActiveSubtopicIndex(0);
    }
  };

  const handleCompleteTopic = (topicId) => {
    if (!selectedChapter || !topicId) return;
    if (completedTopicIds.includes(topicId)) return;
    const nextIds = [...completedTopicIds, topicId];
    setCompletedTopicIds(nextIds);
    saveChapterProgress(selectedChapter.id, introCompleted, nextIds);
  };

  // Force unlock a locked topic when the student clicks "এখনই আনলক করে পড়ুন"
  const handleForceUnlockTopic = (targetIdx) => {
    if (!selectedChapter) return;
    const prevTopicIds = chapterTopics.slice(0, targetIdx).map((t) => t.id);
    const mergedCompleted = Array.from(new Set([...completedTopicIds, ...prevTopicIds]));
    setIntroCompleted(true);
    setCompletedTopicIds(mergedCompleted);
    saveChapterProgress(selectedChapter.id, true, mergedCompleted);
    setActiveTopicIndex(targetIdx);
    setActiveSubtopicIndex(0);
    setLockedPromptTopic(null);
    setMobileSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const filteredChapters = useMemo(() => {
    if (!debouncedSearchQuery.trim()) return chapters;
    const q = debouncedSearchQuery.toLowerCase();
    return chapters.filter(
      (ch) =>
        ch.title?.toLowerCase().includes(q) ||
        ch.description?.toLowerCase().includes(q) ||
        (ch.id === selectedChapter?.id &&
          chapterTopics.some((t) => t.title?.toLowerCase().includes(q)))
    );
  }, [chapters, debouncedSearchQuery, selectedChapter?.id, chapterTopics]);

  const completionPercent = useMemo(() => {
    if (!chapterTopics.length) return introCompleted ? 100 : 0;
    const totalSteps = chapterTopics.length + 1;
    const doneSteps = (introCompleted ? 1 : 0) + completedTopicIds.length;
    return Math.min(100, Math.round((doneSteps / totalSteps) * 100));
  }, [chapterTopics, introCompleted, completedTopicIds]);

  // Flat, Clean Tree Navigation Sidebar (No Box-in-Box Clutter)
  const renderSidebarContent = (isMobileDrawer = false) => (
    <div className="flex flex-col h-full bg-slate-950 select-none">
      {/* Sidebar Top Controls */}
      <div className="p-4 border-b border-slate-800/80 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
            সিলেবাস ও লার্নিং পাথ
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => fetchChapters(true)}
              className="p-1 text-slate-500 hover:text-emerald-400 transition-colors cursor-pointer"
              title="সিলেবাস রিফ্রেশ করুন"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-emerald-400" : ""}`} />
            </button>
            {!isMobileDrawer && (
              <button
                type="button"
                onClick={toggleDesktopSidebar}
                className="p-1 rounded-lg text-slate-500 hover:text-emerald-400 hover:bg-slate-900 transition-colors cursor-pointer"
                title="সাইডবার লুকান (Ctrl+B)"
                aria-label="সাইডবার লুকান"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )}
            {isMobileDrawer && (
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Clean Segmented Paper Switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-900/90 rounded-xl text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setSelectedPaper(1);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className={`py-1.5 rounded-lg transition-all active:scale-95 ${
              selectedPaper === 1
                ? "bg-emerald-500 text-slate-950 font-black shadow-sm"
                : "text-slate-400 hover:text-white"
            }`}
          >
            রসায়ন ১ম পত্র
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedPaper(2);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className={`py-1.5 rounded-lg transition-all active:scale-95 ${
              selectedPaper === 2
                ? "bg-emerald-500 text-slate-950 font-black shadow-sm"
                : "text-slate-400 hover:text-white"
            }`}
          >
            রসায়ন ২য় পত্র
          </button>
        </div>

        {/* Minimal Search Input */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="অধ্যায় বা টপিক খুঁজুন..."
            className="w-full bg-slate-900/70 border border-slate-800/80 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500/60"
          />
        </div>
      </div>

      {/* Flat Tree List of Chapters & Topics */}
      <div className="flex-1 overflow-y-auto py-3 px-2 space-y-1">
        {loading && chapters.length === 0 ? (
          <div className="py-4 space-y-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="p-3 rounded-xl bg-slate-900/70 border border-slate-800/80 animate-pulse space-y-1.5">
                <div className="w-3/4 h-3.5 bg-slate-800 rounded-lg" />
                <div className="w-1/2 h-2.5 bg-slate-800/60 rounded" />
              </div>
            ))}
          </div>
        ) : filteredChapters.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            কোনো অধ্যায় পাওয়া যায়নি।
          </div>
        ) : (
          filteredChapters.map((ch, cIdx) => {
            const isSelectedChapter = selectedChapter?.id === ch.id;
            const isChapterLocked = !isPro && cIdx >= (freeLimits?.chaptersPerPaper ?? 2);
            const chProg = isSelectedChapter
              ? { introCompleted, completedTopicIds }
              : readChapterProgress(ch.id);

            return (
              <div key={ch.id || cIdx} className="space-y-1">
                {/* Chapter Row (Clean Tree Item — No Bordered Card) */}
                <button
                  type="button"
                  onClick={() => {
                    if (isChapterLocked) {
                      soundService.playClick();
                      openUpgradeModal({
                        featureName: ch.title || "PRO অধ্যায়",
                        reason: `ফ্রি প্ল্যানে প্রতি পত্রে প্রথম ${freeLimits?.chaptersPerPaper ?? 2}টি অধ্যায় খোলা থাকে। সব অধ্যায়ের নোট ও লেসন আনলক করতে PRO নিন।`,
                      });
                      return;
                    }
                    if (!isSelectedChapter) {
                      handleOpenChapter(ch);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }
                  }}
                  className={`w-full px-3 py-2.5 rounded-xl text-left flex items-center justify-between gap-2 transition-all active:scale-[0.98] ${
                    isChapterLocked
                      ? "text-slate-500 hover:bg-amber-500/10 hover:text-amber-300"
                      : isSelectedChapter
                      ? "bg-slate-900 text-white font-bold"
                      : "text-slate-400 hover:bg-slate-900/50 hover:text-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-5 h-5 rounded-md text-[10px] font-mono font-bold flex items-center justify-center shrink-0 ${
                        isChapterLocked
                          ? "bg-amber-500/15 text-amber-400"
                          : isSelectedChapter
                          ? "bg-emerald-500/20 text-emerald-400"
                          : "bg-slate-900 text-slate-500"
                      }`}
                    >
                      {isChapterLocked ? <Lock className="w-3 h-3" /> : ch.sequenceOrder || cIdx + 1}
                    </span>
                    <span className="text-xs truncate">{ch.title}</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isChapterLocked ? (
                      <span className="px-1.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-[9px] font-black text-amber-300">
                        PRO
                      </span>
                    ) : (
                      <>
                        {chProg.completedTopicIds.length > 0 && (
                          <span className="text-[10px] font-mono text-emerald-400">
                            ✓{chProg.completedTopicIds.length}
                          </span>
                        )}
                        {isSelectedChapter ? (
                          <ChevronDown className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
                    )}
                      </>
                    )}
                  </div>
                </button>

                {/* Indented Tree Branch for Topics of Active Chapter */}
                {isSelectedChapter && (
                  <div className="ml-5 pl-3 border-l border-slate-800 space-y-0.5 py-1">
                    {/* Step 0: শুরুর আগে (রোডম্যাপ) */}
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTopicIndex(-1);
                        setLockedPromptTopic(null);
                        if (isMobileDrawer) setMobileSidebarOpen(false);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className={`w-full px-2.5 py-2 rounded-lg text-left text-xs flex items-center gap-2 transition-all active:scale-[0.98] ${
                        activeTopicIndex === -1
                          ? "bg-amber-500/15 text-amber-300 font-bold border-l-2 border-amber-400"
                          : introCompleted
                          ? "text-emerald-400/90 hover:bg-slate-900/60"
                          : "text-amber-300 hover:bg-slate-900/60"
                      }`}
                    >
                      {introCompleted ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                      ) : (
                        <Compass className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                      )}
                      <span className="truncate">০. শুরুর আগে (রোডম্যাপ)</span>
                    </button>

                    {/* Sequential Topics (Always Clickable! Shows prompt if locked) */}
                    {chapterTopics.map((t, tIdx) => {
                      const isDone = completedTopicIds.includes(t.id);
                      const isLocked =
                        !introCompleted ||
                        (tIdx > 0 && !completedTopicIds.includes(chapterTopics[tIdx - 1].id));
                      const isActive = activeTopicIndex === tIdx;
                      const subList = subtopicsMap[t.id] || [];

                      return (
                        <div key={t.id || tIdx} className="space-y-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              if (isLocked) {
                                // Show interactive unlock prompt instead of doing nothing!
                                setLockedPromptTopic({ title: t.title, index: tIdx });
                              } else {
                                setLockedPromptTopic(null);
                                setActiveTopicIndex(tIdx);
                                setActiveSubtopicIndex(0);
                                if (isMobileDrawer) setMobileSidebarOpen(false);
                                window.scrollTo({ top: 0, behavior: "smooth" });

                                try {
                                  const lastSession = {
                                    chapterId: selectedChapter?.id,
                                    chapterTitle: selectedChapter?.title || selectedChapter?.name,
                                    paper: selectedPaper,
                                    topicTitle: t.title || t.name || "মূল কনসেপ্ট ও লেকচার নোট",
                                    topicIndex: tIdx,
                                    totalTopics: chapterTopics.length,
                                    timestamp: Date.now(),
                                  };
                                  localStorage.setItem(`chemchamp_last_studied_${user?.uid || "guest"}`, JSON.stringify(lastSession));
                                  localStorage.setItem(`chemchamp_study_active_today_${new Date().toISOString().split("T")[0]}`, "true");
                                } catch {
                                  // ignore
                                }
                              }
                            }}
                            className={`w-full px-2.5 py-2 rounded-lg text-left text-xs flex items-center justify-between gap-2 transition-all active:scale-[0.98] ${
                              isActive
                                ? "bg-teal-500/15 text-teal-300 font-bold border-l-2 border-teal-400"
                                : isLocked
                                ? "text-slate-500 hover:text-slate-300 hover:bg-slate-900/40"
                                : isDone
                                ? "text-emerald-400/90 hover:bg-slate-900/60"
                                : "text-slate-300 hover:bg-slate-900/60 hover:text-white"
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {isLocked ? (
                                <Lock className="w-3.5 h-3.5 shrink-0 text-slate-600" />
                              ) : isDone ? (
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                              ) : (
                                <PlayCircle className="w-3.5 h-3.5 shrink-0 text-teal-400" />
                              )}
                              <span className="truncate">
                                {tIdx + 1}. {t.title}
                              </span>
                            </div>
                          </button>

                          {/* Nested Subtopics if active */}
                          {isActive && subList.length > 0 && (
                            <div className="pl-5 py-0.5 space-y-0.5 animate-in fade-in slide-in-from-top-2 duration-200">
                              {subList.map((sub, sIdx) => {
                                const isSelected = activeSubtopicIndex === sIdx;
                                const firstTag =
                                  Array.isArray(sub.examTags) && sub.examTags.length > 0
                                    ? sub.examTags[0]
                                    : null;
                                return (
                                  <button
                                    key={sub.id || sIdx}
                                    type="button"
                                    onClick={() => {
                                      setActiveSubtopicIndex(sIdx);
                                      if (isMobileDrawer) setMobileSidebarOpen(false);
                                    }}
                                    className={`w-full px-2 py-1 rounded text-left text-[11px] transition-all flex items-center justify-between gap-1.5 ${
                                      isSelected
                                        ? "text-emerald-300 font-bold bg-emerald-500/10"
                                        : "text-slate-500 hover:text-slate-300 hover:bg-slate-900/40"
                                    }`}
                                  >
                                    <span className="truncate">• {sub.title}</span>
                                    {firstTag && (
                                      <span
                                        className={`shrink-0 text-[9px] px-1.5 py-0.2 rounded-full border font-mono font-bold ${getExamBadgeStyle(
                                          firstTag
                                        )}`}
                                      >
                                        {firstTag}
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Slim Bottom Progress Strip */}
      {selectedChapter && (
        <div className="px-4 py-3 border-t border-slate-800/80 space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400">অধ্যায় অগ্রগতি</span>
            <span className="font-mono font-bold text-emerald-400">{completionPercent}%</span>
          </div>
          <div className="w-full h-1 bg-slate-900 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
              style={{ width: `${completionPercent}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );

  const MOBILE_CHAPTER_THEMES = [
    {
      gradient: "from-emerald-500 to-teal-500",
      softBg: "bg-emerald-500/10",
      activeBg: "bg-emerald-500/[0.08]",
      border: "border-emerald-500/35",
      text: "text-emerald-400",
      pill: "bg-emerald-500/15 text-emerald-400",
    },
    {
      gradient: "from-indigo-500 to-violet-500",
      softBg: "bg-indigo-500/10",
      activeBg: "bg-indigo-500/[0.08]",
      border: "border-indigo-500/35",
      text: "text-indigo-400",
      pill: "bg-indigo-500/15 text-indigo-400",
    },
    {
      gradient: "from-cyan-500 to-sky-500",
      softBg: "bg-cyan-500/10",
      activeBg: "bg-cyan-500/[0.08]",
      border: "border-cyan-500/35",
      text: "text-cyan-400",
      pill: "bg-cyan-500/15 text-cyan-400",
    },
    {
      gradient: "from-amber-500 to-orange-500",
      softBg: "bg-amber-500/10",
      activeBg: "bg-amber-500/[0.08]",
      border: "border-amber-500/35",
      text: "text-amber-400",
      pill: "bg-amber-500/15 text-amber-400",
    },
    {
      gradient: "from-rose-500 to-pink-500",
      softBg: "bg-rose-500/10",
      activeBg: "bg-rose-500/[0.08]",
      border: "border-rose-500/35",
      text: "text-rose-400",
      pill: "bg-rose-500/15 text-rose-400",
    },
  ];

  // Native Mobile Bottom-Sheet Syllabus Navigator (Minimal Header + Color-Coded Chapter Accordions)
  const renderMobileBottomSheetContent = () => (
    <div className="flex flex-col h-full bg-slate-950 select-none">
      {/* Ultra-Minimal Sheet Header */}
      <div className="px-4 pt-0.5 pb-2.5 border-b border-slate-800/70 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center p-1 bg-slate-900/90 border border-slate-800/80 rounded-full text-[11.5px] font-bold">
            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                setSelectedPaper(1);
              }}
              className={`px-3.5 py-1.5 rounded-full transition-all active:scale-95 cursor-pointer ${
                selectedPaper === 1
                  ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-black shadow-sm shadow-emerald-500/25"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              ১ম পত্র
            </button>
            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                setSelectedPaper(2);
              }}
              className={`px-3.5 py-1.5 rounded-full transition-all active:scale-95 cursor-pointer ${
                selectedPaper === 2
                  ? "bg-gradient-to-r from-indigo-500 to-violet-500 text-white font-black shadow-sm shadow-indigo-500/25"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              ২য় পত্র
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            className="w-8 h-8 rounded-full bg-slate-900/80 border border-slate-800/80 text-slate-400 hover:text-white flex items-center justify-center active:scale-90 transition-all shrink-0 cursor-pointer"
            aria-label="বন্ধ করুন"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Chapter Accordion List */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
        {loading && chapters.length === 0 ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800/80 animate-pulse flex items-center gap-3"
              >
                <div className="w-8 h-8 rounded-xl bg-slate-800 shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <div className="w-2/3 h-3 bg-slate-800 rounded" />
                  <div className="w-1/3 h-2.5 bg-slate-800/60 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredChapters.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            কোনো অধ্যায় পাওয়া যায়নি।
          </div>
        ) : (
          filteredChapters.map((ch, cIdx) => {
            const isSelectedChapter = selectedChapter?.id === ch.id;
            const isChapterLocked = !isPro && cIdx >= (freeLimits?.chaptersPerPaper ?? 2);
            const isExpanded = !isChapterLocked && expandedChapterId === ch.id;
            const theme = MOBILE_CHAPTER_THEMES[cIdx % MOBILE_CHAPTER_THEMES.length];
            const chProg = isSelectedChapter
              ? { introCompleted, completedTopicIds }
              : readChapterProgress(ch.id);

            return (
              <div
                key={ch.id || cIdx}
                className={`rounded-2xl border transition-all overflow-hidden ${
                  isChapterLocked
                    ? "bg-amber-500/[0.04] border-amber-500/25"
                    : isExpanded
                    ? `${theme.activeBg} ${theme.border} shadow-sm`
                    : "bg-slate-900/75 border-slate-800/80"
                }`}
              >
                {/* Accordion Chapter Header */}
                <button
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    if (isChapterLocked) {
                      openUpgradeModal({
                        featureName: ch.title || "PRO অধ্যায়",
                        reason: `ফ্রি প্ল্যানে প্রতি পত্রে প্রথম ${freeLimits?.chaptersPerPaper ?? 2}টি অধ্যায় খোলা থাকে। সব অধ্যায়ের নোট ও লেসন আনলক করতে PRO নিন।`,
                      });
                      return;
                    }
                    if (isExpanded) {
                      setExpandedChapterId(null);
                    } else {
                      setExpandedChapterId(ch.id);
                      if (!isSelectedChapter) {
                        handleOpenChapter(ch);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }
                    }
                  }}
                  aria-expanded={isExpanded}
                  className="w-full p-3.5 text-left flex items-center justify-between gap-3 active:scale-[0.99] transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-xl text-xs font-mono font-black flex items-center justify-center shrink-0 transition-all ${
                        isChapterLocked
                          ? "bg-amber-500/15 text-amber-400 border border-amber-500/25"
                          : isExpanded || isSelectedChapter
                          ? `bg-gradient-to-br ${theme.gradient} text-white shadow-sm`
                          : `${theme.softBg} ${theme.text}`
                      }`}
                    >
                      {isChapterLocked ? <Lock className="w-3.5 h-3.5" /> : ch.sequenceOrder || cIdx + 1}
                    </span>

                    <div className="min-w-0">
                      <span
                        className={`text-[10.5px] font-bold uppercase tracking-wider block ${
                          isChapterLocked ? "text-amber-400" : theme.text
                        }`}
                      >
                        অধ্যায় {ch.sequenceOrder || cIdx + 1}
                        {isSelectedChapter && chapterTopics.length > 0
                          ? ` • ${chapterTopics.length}টি টপিক`
                          : ""}
                      </span>
                      <h4 className="text-[13px] sm:text-sm font-black text-white truncate leading-snug">
                        {ch.title}
                      </h4>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isChapterLocked ? (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-[10px] font-black text-amber-400">
                        PRO
                      </span>
                    ) : (
                      <>
                        {isSelectedChapter ? (
                          <span className={`px-2 py-0.5 rounded-lg font-mono text-[10.5px] font-black ${theme.pill}`}>
                            {completionPercent}%
                          </span>
                        ) : (
                          chProg.completedTopicIds.length > 0 && (
                            <span className={`text-[10.5px] font-mono font-bold ${theme.text}`}>
                              ✓{chProg.completedTopicIds.length}
                            </span>
                          )
                        )}
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-200 ${
                            isExpanded ? `rotate-180 ${theme.text}` : "text-slate-400"
                          }`}
                        />
                      </>
                    )}
                  </div>
                </button>

                {/* Accordion Collapsible Body */}
                {isExpanded && (
                  <div className="px-3 pb-3 pt-1.5 border-t border-slate-800/60 space-y-2 animate-in fade-in slide-in-from-top-1 duration-150">
                    {/* Slim Chapter Progress Bar */}
                    {isSelectedChapter && (
                      <div className="w-full h-1.5 bg-slate-950/80 rounded-full overflow-hidden mb-1">
                        <div
                          className={`h-full bg-gradient-to-r ${theme.gradient} transition-all duration-500`}
                          style={{ width: `${completionPercent}%` }}
                        />
                      </div>
                    )}

                    {loadingLesson || !isSelectedChapter ? (
                      <div className="space-y-2 py-1">
                        {[1, 2, 3].map((i) => (
                          <div
                            key={i}
                            className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/70 animate-pulse flex items-center gap-3"
                          >
                            <div className="w-7 h-7 rounded-lg bg-slate-800 shrink-0" />
                            <div className="flex-1 space-y-1.5">
                              <div className="w-3/4 h-3 bg-slate-800 rounded" />
                              <div className="w-1/3 h-2 bg-slate-800/60 rounded" />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {/* Step 0: Roadmap Card */}
                        <button
                          type="button"
                          onClick={() => {
                            soundService.playClick();
                            setActiveTopicIndex(-1);
                            setLockedPromptTopic(null);
                            setMobileSidebarOpen(false);
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between gap-2.5 transition-all active:scale-[0.98] cursor-pointer ${
                            activeTopicIndex === -1
                              ? "bg-amber-500/15 border-amber-500/45"
                              : introCompleted
                              ? "bg-slate-950/60 border-emerald-500/25"
                              : "bg-slate-950/70 border-amber-500/25"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                                introCompleted
                                  ? "bg-emerald-500/15 text-emerald-400"
                                  : "bg-amber-500/15 text-amber-400"
                              }`}
                            >
                              {introCompleted ? (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              ) : (
                                <Compass className="w-3.5 h-3.5" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <span className="text-xs font-extrabold text-white block leading-snug">
                                ০. শুরুর আগে (রোডম্যাপ)
                              </span>
                              <span className="text-[10px] text-slate-400 block">
                                অধ্যায় ওভারভিউ ও বোর্ড-ভর্তি ট্রেন্ড
                              </span>
                            </div>
                          </div>

                          <span
                            className={`px-2 py-0.5 rounded-full text-[9.5px] font-black shrink-0 ${
                              activeTopicIndex === -1
                                ? "bg-amber-500 text-white"
                                : introCompleted
                                ? "bg-emerald-500/15 text-emerald-400"
                                : "bg-amber-500/15 text-amber-400"
                            }`}
                          >
                            {activeTopicIndex === -1 ? "চলছে" : introCompleted ? "সম্পন্ন" : "শুরু"}
                          </span>
                        </button>

                        {/* Sequential Topic Cards */}
                        {chapterTopics.map((t, tIdx) => {
                          const isDone = completedTopicIds.includes(t.id);
                          const isLocked =
                            !introCompleted ||
                            (tIdx > 0 && !completedTopicIds.includes(chapterTopics[tIdx - 1].id));
                          const isActive = activeTopicIndex === tIdx;
                          const subList = subtopicsMap[t.id] || [];

                          return (
                            <div
                              key={t.id || tIdx}
                              className={`rounded-xl border transition-all overflow-hidden ${
                                isActive
                                  ? `${theme.softBg} ${theme.border}`
                                  : isLocked
                                  ? "bg-slate-950/45 border-slate-800/60 opacity-85"
                                  : isDone
                                  ? "bg-slate-950/65 border-emerald-500/25"
                                  : "bg-slate-950/70 border-slate-800/80"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  soundService.playClick();
                                  if (isLocked) {
                                    setLockedPromptTopic({ title: t.title, index: tIdx });
                                  } else {
                                    setLockedPromptTopic(null);
                                    setActiveTopicIndex(tIdx);
                                    setActiveSubtopicIndex(0);
                                    setMobileSidebarOpen(false);
                                    window.scrollTo({ top: 0, behavior: "smooth" });

                                    try {
                                      const lastSession = {
                                        chapterId: selectedChapter?.id,
                                        chapterTitle: selectedChapter?.title || selectedChapter?.name,
                                        paper: selectedPaper,
                                        topicTitle: t.title || t.name || "মূল কনসেপ্ট ও লেকচার নোট",
                                        topicIndex: tIdx,
                                        totalTopics: chapterTopics.length,
                                        timestamp: Date.now(),
                                      };
                                      localStorage.setItem(
                                        `chemchamp_last_studied_${user?.uid || "guest"}`,
                                        JSON.stringify(lastSession)
                                      );
                                      localStorage.setItem(
                                        `chemchamp_study_active_today_${new Date().toISOString().split("T")[0]}`,
                                        "true"
                                      );
                                    } catch {
                                      // ignore
                                    }
                                  }
                                }}
                                className="w-full p-2.5 text-left flex items-center justify-between gap-2.5 active:scale-[0.99] transition-all cursor-pointer"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div
                                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 font-mono text-[11px] font-black ${
                                      isLocked
                                        ? "bg-slate-900/90 text-slate-500 border border-slate-800"
                                        : isDone
                                        ? "bg-emerald-500/15 text-emerald-400"
                                        : isActive
                                        ? `bg-gradient-to-br ${theme.gradient} text-white`
                                        : `${theme.softBg} ${theme.text}`
                                    }`}
                                  >
                                    {isLocked ? (
                                      <Lock className="w-3 h-3" />
                                    ) : isDone ? (
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                    ) : (
                                      tIdx + 1
                                    )}
                                  </div>

                                  <div className="min-w-0">
                                    <span
                                      className={`text-xs font-bold block leading-snug line-clamp-2 ${
                                        isLocked ? "text-slate-400" : "text-white"
                                      }`}
                                    >
                                      {tIdx + 1}. {t.title}
                                    </span>
                                    {subList.length > 0 && (
                                      <span className="text-[10px] text-slate-500 block mt-0.5">
                                        {subList.length}টি সাবটপিক
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <ChevronRight
                                  className={`w-3.5 h-3.5 shrink-0 ${
                                    isActive
                                      ? theme.text
                                      : isLocked
                                      ? "text-slate-600"
                                      : "text-slate-500"
                                  }`}
                                />
                              </button>

                              {/* Subtopic Pills when Active */}
                              {isActive && subList.length > 0 && (
                                <div className="px-2.5 pb-2.5 pt-1 border-t border-slate-800/60 flex flex-wrap gap-1.5">
                                  {subList.map((sub, sIdx) => {
                                    const isSelected = activeSubtopicIndex === sIdx;
                                    return (
                                      <button
                                        key={sub.id || sIdx}
                                        type="button"
                                        onClick={() => {
                                          soundService.playClick();
                                          setActiveSubtopicIndex(sIdx);
                                          setMobileSidebarOpen(false);
                                        }}
                                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all active:scale-95 cursor-pointer ${
                                          isSelected
                                            ? `bg-gradient-to-r ${theme.gradient} text-white font-black`
                                            : "bg-slate-900/80 text-slate-300 border border-slate-800"
                                        }`}
                                      >
                                        {sub.title}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <div
      className={`text-slate-100 pb-3 md:pb-8 w-full transition-colors duration-300 min-h-[calc(100vh-4rem)] ${
        isReadMode
          ? readingTheme === "sepia"
            ? "bg-[#1c1814] text-[#f5ead8]"
            : readingTheme === "oled"
            ? "bg-black text-slate-100"
            : "bg-slate-950 text-slate-100"
          : "bg-slate-950"
      }`}
    >
      <Seo title="স্টাডি হাব" noindex />
      {/* 📖 রিড মোড স্ক্রোল প্রগ্রেস বার (GPU transform scaleX) */}
      {isReadMode && (
        <div className="fixed top-0 left-0 right-0 h-1 bg-slate-900/60 z-50 pointer-events-none">
          <div
            className="h-full w-full origin-left bg-gradient-to-r from-emerald-500 via-teal-400 to-amber-400 transition-transform duration-150"
            style={{ transform: `scaleX(${scrollProgress / 100})` }}
          />
        </div>
      )}

      {/* 📖 রিড মোড জেন কন্ট্রোল হেডার */}
      {isReadMode && (
        <div
          className={`sticky top-0 z-40 backdrop-blur-xl border-b px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs shadow-xl animate-in slide-in-from-top-2 duration-200 ${
            readingTheme === "sepia"
              ? "bg-[#231f1a]/95 border-[#3d3429] text-[#f5ead8]"
              : readingTheme === "oled"
              ? "bg-black/95 border-neutral-900 text-slate-100"
              : "bg-slate-950/95 border-slate-800/90 text-slate-100"
          }`}
        >
          {/* Exit Read Mode */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleReadMode(false)}
              className="px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-200 hover:text-white font-bold flex items-center gap-1.5 border border-slate-800 shadow-sm cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>এক্সিট রিড মোড</span>
              <kbd className="hidden sm:inline text-[9px] px-1 py-0.2 rounded bg-slate-800 text-slate-400 font-mono">
                ESC
              </kbd>
            </button>
            <span className="text-[11px] font-mono font-bold text-emerald-400 hidden sm:inline">
              📖 {scrollProgress}% পড়া হয়েছে
            </span>
          </div>

          {/* Reading Customization Controls */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Font Size Changer */}
            <div className="flex items-center bg-slate-900/90 border border-slate-800 rounded-xl p-0.5 text-xs font-bold">
              {[
                { id: "sm", label: "A-" },
                { id: "base", label: "A" },
                { id: "lg", label: "A+" },
                { id: "xl", label: "A++" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    setReadingFontSize(f.id);
                  }}
                  className={`px-2 py-1 rounded-lg text-xs transition-colors cursor-pointer ${
                    readingFontSize === f.id
                      ? "bg-emerald-500 text-slate-950 font-black shadow-sm"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Reading Theme Switcher */}
            <div className="flex items-center bg-slate-900/90 border border-slate-800 rounded-xl p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setReadingTheme("dark");
                }}
                className={`px-2 py-1 rounded-lg flex items-center gap-1 transition-colors cursor-pointer ${
                  readingTheme === "dark"
                    ? "bg-slate-800 text-teal-300 font-black"
                    : "text-slate-400 hover:text-white"
                }`}
                title="ডার্ক মোড"
              >
                <span>🌙 ডার্ক</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setReadingTheme("sepia");
                }}
                className={`px-2 py-1 rounded-lg flex items-center gap-1 transition-colors cursor-pointer ${
                  readingTheme === "sepia"
                    ? "bg-[#3d3429] text-amber-200 font-black"
                    : "text-slate-400 hover:text-white"
                }`}
                title="বুক সেপিয়া মোড (চোখের আরামদায়ক)"
              >
                <span>📜 সেপিয়া</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setReadingTheme("oled");
                }}
                className={`px-2 py-1 rounded-lg flex items-center gap-1 transition-colors cursor-pointer ${
                  readingTheme === "oled"
                    ? "bg-black text-white border border-neutral-700 font-black"
                    : "text-slate-400 hover:text-white"
                }`}
                title="ওলেড ব্ল্যাক মোড"
              >
                <span>🖤 OLED</span>
              </button>
            </div>

            {/* Native Fullscreen Button */}
            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="p-1.5 rounded-xl bg-slate-900/90 border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
              title={isFullscreen ? "ফুলস্ক্রিন থেকে বের হন" : "ফুলস্ক্রিন রিডিং"}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      )}

      {/* মেইন কন্টেন্ট র‍্যাপার (রিড মোডে সেন্টার্ড ও ম্যাক্স-উইডথ, অন্যথায় স্প্লিট-প্যান) */}
      <div
        className={`w-full mx-auto flex transition-[max-width] duration-300 ${
          isReadMode
            ? "max-w-4xl px-3 sm:px-6 py-4 justify-center"
            : desktopSidebarCollapsed
            ? "max-w-[1600px]"
            : "max-w-[1440px]"
        }`}
      >
        {/* ১. বাম পাশে ফ্ল্যাট ও ক্লিন সাইডবার (রিড মোডে বা কলাপ্স অবস্থায় লুকায়িত) */}
        {!isReadMode && (
          <aside
            className={`hidden lg:block shrink-0 sticky top-16 h-[calc(100vh-4rem)] self-start z-30 transition-all duration-300 ease-in-out overflow-hidden ${
              desktopSidebarCollapsed
                ? "w-0 opacity-0 border-r-0 pointer-events-none"
                : "w-72 xl:w-80 opacity-100 border-r border-slate-800/80"
            }`}
            aria-hidden={desktopSidebarCollapsed}
          >
            <div className="w-72 xl:w-80 h-full">
              {renderSidebarContent(false)}
            </div>
          </aside>
        )}

        {/* ২. ডান পাশে ওপেন রিডিং ক্যানভাস */}
        <div className="flex-1 min-w-0 relative">
          {/* Subtle Top Accent Progress Indicator when loading without jarring screen wipe */}
          {loadingLesson && selectedChapter && (
            <div className="absolute top-0 left-0 right-0 z-40 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 animate-pulse" />
          )}

          {loadingLesson && !selectedChapter ? (
            <LessonReaderSkeleton />
          ) : !selectedChapter ? (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6 space-y-3">
              {!isReadMode && desktopSidebarCollapsed && (
                <button
                  type="button"
                  onClick={toggleDesktopSidebar}
                  className="hidden lg:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-emerald-400 transition-colors cursor-pointer mb-2"
                >
                  <PanelLeftOpen className="w-4 h-4" />
                  <span>সিলেবাস সাইডবার দেখান</span>
                </button>
              )}
              <div className="w-14 h-14 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-emerald-400">
                <BookOpen className="w-7 h-7" />
              </div>
              <h2 className="text-lg font-bold text-white">
                {selectedPaper === 1 ? "রসায়ন ১ম পত্র" : "রসায়ন ২য় পত্র"}
              </h2>
              <p className="text-xs text-slate-400 max-w-sm">
                এই পত্রে এখনো কোনো অধ্যায় তৈরি করা হয়নি। অ্যাডমিন স্টুডিও থেকে নতুন অধ্যায় ও টপিক যোগ করলে তা এখানে দেখতে পাবেন।
              </p>
            </div>
          ) : (
            <LessonReaderModal
              key={selectedChapter.id}
              isInline={true}
              chapter={selectedChapter}
              topics={chapterTopics}
              subtopicsMap={subtopicsMap}
              activeTopicIndex={activeTopicIndex}
              setActiveTopicIndex={(idx) => {
                setLockedPromptTopic(null);
                setActiveTopicIndex(idx);
              }}
              activeSubtopicIndex={activeSubtopicIndex}
              setActiveSubtopicIndex={setActiveSubtopicIndex}
              introCompleted={introCompleted}
              completedTopicIds={completedTopicIds}
              onCompleteIntro={handleCompleteIntro}
              onCompleteTopic={handleCompleteTopic}
              lockedPromptTopic={lockedPromptTopic}
              onClearLockedPrompt={() => setLockedPromptTopic(null)}
              onForceUnlockTopic={handleForceUnlockTopic}
              onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
              desktopSidebarCollapsed={desktopSidebarCollapsed}
              onToggleDesktopSidebar={toggleDesktopSidebar}
              isReadMode={isReadMode}
              onToggleReadMode={toggleReadMode}
              readingFontSize={readingFontSize}
              readingTheme={readingTheme}
            />
          )}
        </div>
      </div>

      {/* ৩. মোবাইল স্লাইড-আপ বটম শিট সিলেবাস সাইডবার */}
      {mobileSidebarOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[110] lg:hidden bg-slate-950/75 backdrop-blur-sm flex items-end justify-center animate-in fade-in duration-150"
            onClick={() => setMobileSidebarOpen(false)}
          >
            <div
              className="w-full max-w-lg bg-slate-950 border-t border-x border-slate-800 rounded-t-3xl shadow-2xl flex flex-col h-[82dvh] max-h-[84dvh] pb-[env(safe-area-inset-bottom,0px)] overflow-hidden animate-sheet-up"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Drag Handle Bar */}
              <div className="pt-2.5 pb-1 flex justify-center shrink-0 bg-slate-950">
                <div className="w-10 h-1 rounded-full bg-slate-700" />
              </div>

              <div className="flex-1 min-h-0 overflow-hidden">
                {renderMobileBottomSheetContent()}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
