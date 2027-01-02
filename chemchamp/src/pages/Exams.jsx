import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import Seo from "../components/common/Seo";
import { SkeletonCard } from "../components/common/SkeletonLoader";
import {
  GraduationCap,
  Swords,
  AlertCircle,
  Trophy,
  FileText,
  Eye,
  EyeOff,
  Tag,
  Zap,
  History,
  Search,
  Filter,
  RefreshCw,
  BookOpen,
  Clock,
  ChevronRight,
  CheckCircle2,
  SlidersHorizontal,
  Sparkles,
  ArrowRight,
  Target,
  Flame,
  Stethoscope,
  ChevronDown,
  X,
  Lock,
} from "lucide-react";
import MockExamCard from "../components/exams/MockExamCard";
import BossFightArena from "../components/exams/BossFightArena";
import MistakeBoxList from "../components/exams/MistakeBoxList";
import ExamRunnerModal from "../components/exams/ExamRunnerModal";
import CustomExamModal from "../components/exams/CustomExamModal";
import ExamHistoryModal from "../components/exams/ExamHistoryModal";
import GlobalAnnouncementBanner from "../components/common/GlobalAnnouncementBanner";
import KaTeXMath from "../components/common/KaTeXMath";
import ChemistryMarkdownViewer from "../components/common/ChemistryMarkdownViewer";
import { mistakeService } from "../services/mistakeService";
import { examHistoryService } from "../services/examHistoryService";
import { cacheService } from "../services/cacheService";
import { getExamBadgeStyle } from "../utils/examTagUtils";
import { useAuth } from "../context/AuthContext";
import { useSubscription } from "../context/SubscriptionContext";
import { db } from "../services/firebase";
import { collection, getDocs, limit, query } from "firebase/firestore";

// অধ্যায়ের নামের সাথে মিলিয়ে ডাইনামিক বসের থিম ও মেটাডাটা
function getDynamicBossMeta(chapterTitle = "") {
  const t = chapterTitle.toLowerCase();
  if (t.includes("গুণগত") || t.includes("গুনগত")) {
    return {
      name: "কোয়ান্টাম টাইটান",
      title: "পরমাণুর মাইক্রো-ওয়ার্ল্ডের মহাশক্তি",
      avatar: "⚛️",
      weakness: "পলির বর্জন নীতি, আউফবাউ ও কোয়ান্টাম বলবিজ্ঞান",
      description: "কোয়ান্টাম স্পিন ও ইলেকট্রন তরঙ্গের দুর্ভেদ্য প্রাচীর ভেদ করে এই অধ্যায়ের সমস্ত সমীকরণ জয় করুন!",
      colorTheme: "from-teal-500/20 via-slate-900 to-slate-900 border-teal-500/40",
      badgeColor: "bg-teal-500/15 text-teal-300 border-teal-500/30",
    };
  }
  if (t.includes("পর্যায়বৃত্ত") || t.includes("পর্যায়বৃত্ত") || t.includes("বন্ধন")) {
    return {
      name: "পিরিওডিক ড্রাগন",
      title: "মৌল ও রাসায়নিক বন্ধনের অগ্নিমূর্তি",
      avatar: "🐉",
      weakness: "ফাযানের পোলারায়ন নীতি ও তড়িৎ ঋণাত্মকতা",
      description: "পর্যায় সারণির মৌলসমূহের আয়নীকরণ শক্তি ও বন্ধন বৈশিষ্ট্যের রহস্য ভেদ করে একে পরাস্ত করুন!",
      colorTheme: "from-amber-500/20 via-slate-900 to-slate-900 border-amber-500/40",
      badgeColor: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    };
  }
  if (t.includes("রাসায়নিক পরিবর্তন") || t.includes("রাসায়নিক পরিবর্তন") || t.includes("সাম্যাবস্থা")) {
    return {
      name: "ইকুইলিব্রিয়াম বেহিমোথ",
      title: "গতিশীল সাম্যাবস্থা ও বাফার রক্ষক",
      avatar: "⚖️",
      weakness: "লা-শাতেলিয়ার নীতি ও হ্যান্ডারসন-হ্যাসেলবাল্ক সমীকরণ",
      description: "pH পরিবর্তন বা চাপের আঘাতে সহজে নড়ে না এই ভারসাম্য রক্ষক। সঠিক গাণিতিক শক্তিতে একে দমন করুন!",
      colorTheme: "from-blue-500/20 via-slate-900 to-slate-900 border-blue-500/40",
      badgeColor: "bg-blue-500/15 text-blue-300 border-blue-500/30",
    };
  }
  if (t.includes("জৈব")) {
    return {
      name: "অর্গানিক ডেভিল",
      title: "জৈব রসায়নের অন্ধকার অধিপতি",
      avatar: "💀",
      weakness: "উর্টজ-ফিটিগ, ক্যানিজারো ও অ্যারোমেটিসিটি থিওরি",
      description: "কার্বনিল যৌগ ও বেনজিন রিং-এর মারপ্যাঁচে শিক্ষার্থীদের পরাস্ত করতে প্রস্তুত। সঠিক বিক্রিয়া দিয়ে একে পরাজিত করুন!",
      colorTheme: "from-rose-500/20 via-slate-900 to-slate-900 border-rose-500/40",
      badgeColor: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    };
  }
  if (t.includes("পরিবেশ")) {
    return {
      name: "টক্সিক সাইক্লোন",
      title: "বায়ুমণ্ডল ও গ্যাসীয় সূত্রের প্রলয়",
      avatar: "🌪️",
      weakness: "আদর্শ গ্যাস সমীকরণ, ডাল্টনের আংশিক চাপ ও গ্রাহামের ব্যাপন সূত্র",
      description: "প্রাকৃতিক গ্যাস ও এসিড বৃষ্টির ঘূর্ণিপাকে যে কাউকে আটকে দিতে পারে। গ্যাসের গতিতত্ত্ব দিয়ে একে শান্ত করুন!",
      colorTheme: "from-emerald-500/20 via-slate-900 to-slate-900 border-emerald-500/40",
      badgeColor: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    };
  }
  if (t.includes("পরিমাণগত") || t.includes("পরিমানগত")) {
    return {
      name: "মোল ম্যাট্রিক্স মাস্টার",
      title: "স্টয়কিওমিত্রি ও জারণ-বিজারণ টাইটান",
      avatar: "🔢",
      weakness: "আয়ন-ইলেকট্রন পদ্ধতি ও মোলারিটি সমীকরণ",
      description: "শতকরা সংযুতি ও টাইট্রেশন হিসাবের গোলকধাঁধা দিয়ে পরীক্ষা নেবে এই মাস্টার। সঠিক সমতাকরণে বিজয় অর্জন করুন!",
      colorTheme: "from-purple-500/20 via-slate-900 to-slate-900 border-purple-500/40",
      badgeColor: "bg-purple-500/15 text-purple-300 border-purple-500/30",
    };
  }
  if (t.includes("তড়িৎ") || t.includes("তড়িৎ")) {
    return {
      name: "ভোল্টেজ বেহিমোথ",
      title: "কোষ বিভব ও তড়িৎ রাসায়নিক দানব",
      avatar: "🔋",
      weakness: "নার্নস্ট সমীকরণ ও ফ্যারাডের তড়িৎ বিশ্লেষণ সূত্র",
      description: "তড়িৎ কোষের বিশাল ইলেকট্রন স্রোতে যে কাউকে ঘায়েল করতে পারে। নার্নস্ট সূত্রের নিখুঁত প্রয়োগে একে দমন করুন!",
      colorTheme: "from-emerald-500/20 via-slate-900 to-slate-900 border-emerald-500/40",
      badgeColor: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    };
  }
  if (t.includes("ল্যাবরেটরি") || t.includes("ব্যবহার")) {
    return {
      name: "হ্যাজার্ড গার্ডিয়ান",
      title: "ল্যাবরেটরির নিরাপদ পরিচালনাকারী",
      avatar: "🛡️",
      weakness: "সেফটি প্রটোকল, গ্লাস সামগ্রীর ব্যবহার ও পরিমাপের নির্ভুলতা",
      description: "রাসায়নিক বিকারক ও নিরাপত্তা চিহ্নের নিখুঁত জ্ঞান থাকলে সহজেই একে অতিক্রম করতে পারবেন!",
      colorTheme: "from-amber-500/20 via-slate-900 to-slate-900 border-amber-500/40",
      badgeColor: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    };
  }

  // ডিফল্ট জেনেরিক বস (যেকোনো কাস্টম অধ্যায়ের জন্য)
  return {
    name: `${chapterTitle} গার্ডিয়ান`,
    title: "অধ্যায়ভিত্তিক মেগা বস",
    avatar: "⚔️",
    weakness: "মূল বইয়ের থিওরি ও গাণিতিক সমীকরণ",
    description: `এই অধ্যায়ের সমস্ত মৌলিক ধারণা ও প্রশ্ন ব্যাংক আয়ত্ত করে বসকে পরাস্ত করুন!`,
    colorTheme: "from-teal-500/20 via-slate-900 to-slate-900 border-teal-500/40",
    badgeColor: "bg-teal-500/15 text-teal-300 border-teal-500/30",
  };
}

export default function Exams() {
  const { user } = useAuth();
  const { isPro, freeLimits, canUseFeature, openUpgradeModal } = useSubscription();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "tests";
  const [activeTab, setActiveTab] = useState(initialTab); // tests | cq | boss | mistakes

  // Paper & Tag Filters
  const [selectedPaper, setSelectedPaper] = useState("all"); // all | 1 | 2
  const [selectedTagFilter, setSelectedTagFilter] = useState("all"); // all | board | buet | medical | varsity | chapter

  // Modal States
  const [activeExam, setActiveExam] = useState(null);
  const [isCustomExamOpen, setIsCustomExamOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  // Firestore Live Data States (100% Dynamic & Synchronously Cached for 0ms Instant Render)
  const [chapters, setChapters] = useState(() => cacheService.getSync("chemchamp_all_chapters") || []);
  const [adminMockExams, setAdminMockExams] = useState(() => cacheService.getSync("chemchamp_published_mock_exams") || []);
  const [allQuestions, setAllQuestions] = useState(() => cacheService.getSync("chemchamp_all_questions") || []);
  const [isLoadingData, setIsLoadingData] = useState(() => {
    const cachedExams = cacheService.getSync("chemchamp_published_mock_exams");
    const cachedQuestions = cacheService.getSync("chemchamp_all_questions");
    return !(cachedExams?.length || cachedQuestions?.length);
  });
  const [mistakesList, setMistakesList] = useState([]);
  const [examHistory, setExamHistory] = useState([]);
  const [examStats, setExamStats] = useState({
    totalExams: 0,
    averageAccuracy: 0,
    highestScore: 0,
    totalXpEarned: 0,
  });

  // CQ States
  const [cqPaperFilter, setCqPaperFilter] = useState("all");
  const [cqChapterFilter, setCqChapterFilter] = useState("all");
  const [cqTagFilter, setCqTagFilter] = useState("all");
  const [cqSearchQuery, setCqSearchQuery] = useState("");
  const [revealedCqMap, setRevealedCqMap] = useState({});
  const [cqFiltersOpen, setCqFiltersOpen] = useState(false);

  // Dynamic Boss Fight State
  const [selectedBossId, setSelectedBossId] = useState(null);
  const [bossHp, setBossHp] = useState(1000);
  const [bossShield, setBossShield] = useState(100);
  const [bossProgressMap, setBossProgressMap] = useState({});
  const [defeatedBossIds, setDefeatedBossIds] = useState(() => {
    try {
      const saved = localStorage.getItem(`chemchamp_defeated_bosses_${user?.uid || "guest"}`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Sync tab from URL
  useEffect(() => {
    const t = searchParams.get("tab");
    if (t && ["tests", "cq", "boss", "mistakes"].includes(t)) {
      setActiveTab(t);
    }
  }, [searchParams]);

  // Load ALL dynamic data strictly from Firestore
  const refreshAllData = async () => {
    // 1. Exam History & Stats (Real attempts from user)
    const hist = examHistoryService.getHistory(user?.uid);
    setExamHistory(hist);
    const st = examHistoryService.getStats(user?.uid);
    setExamStats(st);

    // 2. Mistakes (Only real mistakes made during tests)
    const mList = await mistakeService.fetchMistakes(user?.uid);
    setMistakesList(mList);

    // 3. Chapters from Firestore (Cache-First Instant Display)
    try {
      const cList = await cacheService.getOrFetch("chemchamp_all_chapters", async () => {
        const cSnap = await getDocs(query(collection(db, "chapters"), limit(60)));
        const list = cSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (Number(a.sequenceOrder) || 0) - (Number(b.sequenceOrder) || 0));
        return list;
      }, 24 * 60 * 60 * 1000, []); // 24h TTL
      setChapters(cList || []);
    } catch (err) {
      console.warn("Could not load chapters:", err);
    }

    // 4. Questions from Firestore (MCQ & CQ) (Cache-First Instant Display)
    try {
      const list = await cacheService.getOrFetch("chemchamp_all_questions", async () => {
        const qSnap = await getDocs(query(collection(db, "questions"), limit(150)));
        return qSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      }, 24 * 60 * 60 * 1000, []); // 24h TTL, capped to 150 questions
      setAllQuestions(list || []);
    } catch (err) {
      console.warn("Could not load questions:", err);
      setAllQuestions([]);
    }

    // 5. Admin Created Mock Exams from Firestore (Cache-First Instant Display)
    try {
      const list = await cacheService.getOrFetch("chemchamp_published_mock_exams", async () => {
        const eSnap = await getDocs(query(collection(db, "mockExams"), limit(30)));
        return eSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((e) => e.published !== false);
      }, 30 * 60 * 1000, []);
      setAdminMockExams(list || []);
    } catch (err) {
      console.warn("Could not load mock exams:", err);
      setAdminMockExams([]);
    } finally {
      setIsLoadingData(false);
    }
  };

  useEffect(() => {
    refreshAllData();
  }, [user?.uid]);

  // Prevent URL bypass (e.g. /exams?tab=boss) for non-PRO users
  useEffect(() => {
    if (activeTab === "boss" && !canUseFeature("bossFight")) {
      setActiveTab("tests");
      setSearchParams({ tab: "tests" }, { replace: true });
      openUpgradeModal({
        featureName: "চ্যাপ্টার বস ফাইট (Boss Fight)",
        reason: "অধ্যায়ভিত্তিক বস ফাইট চ্যালেঞ্জ শুধুমাত্র ChemChamp PRO শিক্ষার্থীদের জন্য।",
      });
    }
  }, [activeTab, canUseFeature, openUpgradeModal, setSearchParams]);

  const handleTabChange = (tab) => {
    if (tab === "boss" && !canUseFeature("bossFight")) {
      openUpgradeModal({
        featureName: "চ্যাপ্টার বস ফাইট (Boss Fight)",
        reason: "অধ্যায়ভিত্তিক বস ফাইট চ্যালেঞ্জ শুধুমাত্র ChemChamp PRO শিক্ষার্থীদের জন্য।",
      });
      return;
    }
    setActiveTab(tab);
    setSearchParams({ tab });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // 1. Dynamic MCQs Pool from Firestore
  const mcqPool = useMemo(() => {
    return allQuestions.filter(
      (q) => (q.type || "MCQ") === "MCQ" && Array.isArray(q.options) && q.options.length >= 2
    );
  }, [allQuestions]);

  // 2. Dynamic CQs Pool from Firestore (100% database-driven, zero static data!)
  const cqList = useMemo(() => {
    const remoteCqs = allQuestions.filter((q) => q.type === "CQ");

    return remoteCqs.filter((cq) => {
      // Paper filter
      if (cqPaperFilter !== "all" && cq.paper && Number(cq.paper) !== Number(cqPaperFilter)) {
        return false;
      }
      // Chapter filter
      if (cqChapterFilter !== "all") {
        const title = cq.chapterTitle || "";
        if (!title.includes(cqChapterFilter) && cq.chapterId !== cqChapterFilter) {
          return false;
        }
      }
      // Tag filter
      if (cqTagFilter !== "all" && cq.tag !== cqTagFilter) {
        return false;
      }
      // Search query
      if (cqSearchQuery.trim()) {
        const query = cqSearchQuery.toLowerCase();
        const inStem = String(cq.stem || "").toLowerCase().includes(query);
        const inChapter = String(cq.chapterTitle || "").toLowerCase().includes(query);
        const inTag = String(cq.tag || "").toLowerCase().includes(query);
        if (!inStem && !inChapter && !inTag) return false;
      }
      return true;
    });
  }, [allQuestions, cqPaperFilter, cqChapterFilter, cqTagFilter, cqSearchQuery]);

  // Available CQ tags from Firestore
  const availableCqTags = useMemo(() => {
    const tags = new Set();
    allQuestions.forEach((q) => q.type === "CQ" && q.tag && tags.add(q.tag));
    return Array.from(tags);
  }, [allQuestions]);

  // 3. Dynamic Mock Exams List: Admin Published Tests strictly from Firestore
  const effectiveMockExams = useMemo(() => {
    return adminMockExams || [];
  }, [adminMockExams]);

  const filteredExams = useMemo(() => {
    return effectiveMockExams.filter((ex) => {
      // Paper filter
      if (selectedPaper !== "all" && ex.paper && Number(ex.paper) !== Number(selectedPaper)) {
        return false;
      }
      // Category filter
      if (selectedTagFilter !== "all") {
        if (selectedTagFilter === "chapter" && ex.category !== "chapter") return false;
        if (selectedTagFilter !== "chapter" && ex.category !== selectedTagFilter) return false;
      }
      return true;
    });
  }, [effectiveMockExams, selectedPaper, selectedTagFilter]);

  // 4. Dynamic Bosses derived ONLY from database chapters!
  const databaseChapterBosses = useMemo(() => {
    return chapters.map((ch) => {
      const meta = getDynamicBossMeta(ch.title);
      const chMcqs = mcqPool.filter(
        (q) => q.chapterId === ch.id || q.chapterTitle === ch.title
      );

      return {
        id: `boss_${ch.id}`,
        chapterId: ch.id,
        chapterName: ch.title,
        paper: Number(ch.paper) || 1,
        name: meta.name,
        title: meta.title,
        avatar: meta.avatar,
        weakness: meta.weakness,
        description: meta.description,
        colorTheme: meta.colorTheme,
        badgeColor: meta.badgeColor,
        maxHp: 1000,
        xpReward: 300,
        availableQuestionsCount: chMcqs.length,
        questions: chMcqs,
      };
    });
  }, [chapters, mcqPool]);

  // Active selected boss
  const selectedBoss = useMemo(() => {
    if (selectedBossId) {
      const found = databaseChapterBosses.find((b) => b.id === selectedBossId);
      if (found) return found;
    }
    return databaseChapterBosses.length > 0 ? databaseChapterBosses[0] : null;
  }, [databaseChapterBosses, selectedBossId]);

  // Handle start admin mock exam
  const handleStartExam = (exam) => {
    const examIndex = filteredExams.findIndex((e) => e.id === exam.id);
    if (!isPro && examIndex >= (freeLimits?.mockExamLimit ?? 1)) {
      openUpgradeModal({
        featureName: exam.title || "PRO মডেল টেস্ট",
        reason: `ফ্রি প্ল্যানে প্রথম ${freeLimits?.mockExamLimit ?? 1}টি মডেল টেস্ট ফ্রি দেওয়া যায়। আনলিমিটেড OMR মক টেস্ট দিতে PRO আনলক করুন।`,
      });
      return;
    }

    let questions = Array.isArray(exam.questions) ? exam.questions : [];

    if (questions.length === 0 && exam.chapterId) {
      questions = mcqPool.filter(
        (q) => q.chapterId === exam.chapterId || q.chapterTitle === exam.chapterTitle
      );
    }

    if (questions.length === 0) {
      alert("এই টেস্টের জন্য ডাটাবেজে এখনো প্রশ্ন পাওয়া যায়নি। অ্যাডমিন স্টুডিও থেকে প্রশ্ন যুক্ত করুন।");
      return;
    }

    setActiveExam({
      id: exam.id,
      title: exam.title,
      chapter: exam.chapterTitle || "সাধারণ রসায়ন",
      paper: exam.paper || 1,
      tag: exam.tag || "মক টেস্ট",
      durationMinutes: Number(exam.durationMinutes) || 15,
      negativeMarking: Number(exam.negativeMarking) || 0.25,
      questions,
    });
  };

  // Handle start custom exam (Pulls real MCQs from database)
  const handleStartCustomExam = ({ paper, chapterId, target, questionCount, durationMinutes, title }) => {
    if (!canUseFeature("customExam")) {
      setIsCustomExamOpen(false);
      openUpgradeModal({
        featureName: "কাস্টম এক্সাম বিল্ডার",
        reason: "নিজের পছন্দমতো অধ্যায় ও সময় বেছে কাস্টম এক্সাম তৈরি করতে ChemChamp PRO আনলক করুন।",
      });
      return;
    }
    setIsCustomExamOpen(false);

    let pool = [...mcqPool];

    // Filter by paper
    if (paper !== "all") {
      pool = pool.filter((q) => Number(q.paper) === Number(paper));
    }

    // Filter by chapter
    if (chapterId !== "all") {
      pool = pool.filter((q) => q.chapterId === chapterId);
    }

    // Filter by target
    if (target !== "all") {
      pool = pool.filter((q) => {
        const t = (q.tag || "").toLowerCase();
        if (target === "buet") return t.includes("buet") || t.includes("ckruet");
        if (target === "medical") return t.includes("মেডিকেল") || t.includes("mat");
        if (target === "board") return t.includes("বোর্ড") || t.includes("বো.");
        if (target === "varsity") return t.includes("du") || t.includes("ঢাবি") || t.includes("gst");
        return true;
      });
    }

    if (pool.length === 0) {
      alert("আপনার নির্বাচিত ফিল্টারে ডাটাবেজে কোনো প্রশ্ন পাওয়া যায়নি। অন্য অধ্যায় বা ফিল্টার নির্বাচন করুন।");
      return;
    }

    // Shuffle and pick real questions
    pool.sort(() => Math.random() - 0.5);
    const selected = pool.slice(0, questionCount);

    const chapterObj = chapters.find((c) => c.id === chapterId);

    setActiveExam({
      id: `custom_${Date.now()}`,
      title: title || "কাস্টম প্র্যাকটিস টেস্ট",
      chapter: chapterObj ? chapterObj.title : "সম্মিলিত অধ্যায়",
      paper: paper === "all" ? 1 : Number(paper),
      tag: target === "all" ? "কাস্টম টেস্ট" : target.toUpperCase(),
      durationMinutes,
      negativeMarking: 0.25,
      questions: selected,
    });
  };

  // Boss selection & start battle (preserves per-boss HP & Shield progress)
  const handleSelectBoss = (boss) => {
    setSelectedBossId(boss.id);
    const saved = bossProgressMap[boss.id];
    if (saved) {
      setBossHp(saved.hp);
      setBossShield(saved.shield);
    } else if (defeatedBossIds.includes(boss.id)) {
      setBossHp(0);
      setBossShield(100);
    } else {
      setBossHp(boss.maxHp);
      setBossShield(100);
    }
  };

  const handleStartBossFight = (boss) => {
    if (!boss.questions || boss.questions.length === 0) {
      alert(`"${boss.chapterName}" অধ্যায়ের কোনো প্রশ্ন ডাটাবেজে পাওয়া যায়নি। অ্যাডমিন কর্তৃক প্রশ্ন যোগ করা হলে এই বস আনলক হবে।`);
      return;
    }

    // Rematch on an already defeated boss resets HP & Shield cleanly
    if (bossHp === 0 || defeatedBossIds.includes(boss.id)) {
      setBossHp(boss.maxHp);
      setBossShield(100);
      setBossProgressMap((prev) => ({
        ...prev,
        [boss.id]: { hp: boss.maxHp, shield: 100 },
      }));
    }

    // Shuffle up to 8 questions from database for a fast, high-stakes boss battle
    const battleQuestionCount = Math.min(8, boss.questions.length);
    const shuffled = [...boss.questions]
      .sort(() => Math.random() - 0.5)
      .slice(0, battleQuestionCount);

    setActiveExam({
      id: `boss_${boss.id}`,
      title: `বস ফাইট: ${boss.name}`,
      chapter: boss.chapterName,
      paper: boss.paper,
      tag: "Boss Arena",
      durationMinutes: Math.max(5, battleQuestionCount),
      negativeMarking: 0.25,
      questions: shuffled,
      isBossBattle: true,
      bossData: boss,
    });
  };

  // Exam Finish Callback (80%+ accuracy defeats boss in 1 round; wrong answers drain shield & trigger boss heal)
  const handleExamFinish = async (results) => {
    if (activeExam?.isBossBattle && activeExam?.bossData) {
      const currentBoss = activeExam.bossData;
      const totalQ = Math.max(1, results.totalQuestions || 5);
      const currentSaved = bossProgressMap[currentBoss.id] || {
        hp: defeatedBossIds.includes(currentBoss.id) ? currentBoss.maxHp : bossHp,
        shield: bossShield,
      };

      // 80%+ correct deals full maxHp damage; partial correct deals proportional damage
      const targetForKill = Math.max(1, Math.ceil(totalQ * 0.8));
      const damagePerCorrect = Math.ceil(currentBoss.maxHp / targetForKill);
      const totalDamage = (results.correctCount || 0) * damagePerCorrect;

      // Each wrong answer drains 25% shield; if shield breaks (0%), boss counter-heals 15% HP
      const shieldLoss = (results.wrongCount || 0) * 25;
      const newShield = Math.max(0, currentSaved.shield - shieldLoss);
      const bossHeal = newShield === 0 && totalDamage < currentSaved.hp
        ? Math.round(currentBoss.maxHp * 0.15)
        : 0;

      const newHp = Math.min(
        currentBoss.maxHp,
        Math.max(0, currentSaved.hp - totalDamage + bossHeal)
      );

      setBossHp(newHp);
      setBossShield(newShield);
      setBossProgressMap((prev) => ({
        ...prev,
        [currentBoss.id]: { hp: newHp, shield: newShield },
      }));

      if (newHp === 0) {
        const isFirstDefeat = !defeatedBossIds.includes(currentBoss.id);
        if (isFirstDefeat) {
          const nextDefeated = [...defeatedBossIds, currentBoss.id];
          setDefeatedBossIds(nextDefeated);
          try {
            localStorage.setItem(
              `chemchamp_defeated_bosses_${user?.uid || "guest"}`,
              JSON.stringify(nextDefeated)
            );
          } catch {
            // ignore
          }
        }
      }
    }

    // Refresh history, mistakes, and stats
    const hist = examHistoryService.getHistory(user?.uid);
    setExamHistory(hist);
    const st = examHistoryService.getStats(user?.uid);
    setExamStats(st);
    const mList = await mistakeService.fetchMistakes(user?.uid);
    setMistakesList(mList);
  };

  const handleClearHistory = () => {
    examHistoryService.clearHistory(user?.uid);
    setExamHistory([]);
    setExamStats({
      totalExams: 0,
      averageAccuracy: 0,
      highestScore: 0,
      totalXpEarned: 0,
    });
  };

  const toBnDigits = (val) =>
    String(val).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);

  const formatCqAnswer = (raw = "") => {
    const text = String(raw || "").trim();
    if (!text) return "";
    // If already structured with line breaks or markdown lists, render as-is
    if (text.includes("\n")) return text;
    // For single-paragraph board solutions, split cleanly into readable paragraphs
    if (text.length > 130) {
      return text
        .replace(/।\s+(?=(সুতরাং|অতএব|ফলে|অন্যদিকে|আবার|কিন্তু|এক্ষেত্রে|বিক্রিয়া|পানির সাথে|সমীকরণ))/g, "।\n\n")
        .replace(/।\s+(?=[^।]{45,})/g, "।\n\n");
    }
    return text;
  };

  const toggleCqSolution = (key) => {
    setRevealedCqMap((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleAllCqSolutions = (cqKey, subCount) => {
    setRevealedCqMap((prev) => {
      const allOpen = Array.from({ length: subCount }).every(
        (_, i) => !!prev[`${cqKey}_${i}`]
      );
      const next = { ...prev };
      for (let i = 0; i < subCount; i++) {
        next[`${cqKey}_${i}`] = !allOpen;
      }
      return next;
    });
  };

  return (
    <div className="text-slate-100 pb-3 md:pb-10 pt-2.5 sm:pt-5 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-3.5 sm:space-y-5">
      <Seo title="এক্সাম রুম" noindex />
      {/* গ্লোবাল ব্রডকাস্ট নোটিশ ব্যানার */}
      <GlobalAnnouncementBanner />

      {/* ১. ইন্টিগ্রেটেড স্টুডিও হেডার ও কুইক অ্যাকশন বার */}
      <header className="space-y-3 sm:space-y-4">
        <div className="md:p-5 md:rounded-2xl md:bg-gradient-to-r md:from-slate-900/95 md:via-slate-900/80 md:to-slate-950 md:border md:border-slate-800 md:shadow-xl md:backdrop-blur-md flex flex-col gap-3 sm:gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="hidden md:flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 text-emerald-400 border border-emerald-500/30 shadow-inner flex items-center justify-center shrink-0">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h1 className="text-lg md:text-xl font-black text-white tracking-tight">
                  কেমিস্ট্রি এক্সাম রুম
                </h1>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 flex items-center gap-1 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live DB
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  ({allQuestions.length}টি প্রশ্ন)
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                বোর্ড, বুয়েট, মেডিকেল ও ভার্সিটি স্ট্যান্ডার্ড মক টেস্ট, CQ ব্যাংক ও গ্যামিফায়েড বস ফাইট
              </p>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="grid grid-cols-2 gap-2 w-full md:w-auto md:flex md:items-center md:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsHistoryOpen(true)}
              className="h-10 sm:h-auto px-3 sm:py-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-slate-200 hover:text-white transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-95 whitespace-nowrap"
            >
              <History className="w-3.5 h-3.5 text-teal-400 shrink-0" />
              <span>রেকর্ড ({examHistory.length})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!canUseFeature("customExam")) {
                  openUpgradeModal({
                    featureName: "কাস্টম এক্সাম বিল্ডার",
                    reason:
                      "নিজের পছন্দমতো অধ্যায়, প্রশ্নসংখ্যা ও সময় দিয়ে কাস্টম টেস্ট তৈরি করতে ChemChamp PRO আনলক করুন।",
                  });
                  return;
                }
                setIsCustomExamOpen(true);
              }}
              className={`h-10 sm:h-auto px-3 sm:py-2.5 rounded-xl font-black text-xs transition-all flex items-center justify-center gap-1.5 shadow-lg active:scale-95 whitespace-nowrap cursor-pointer ${
                !canUseFeature("customExam")
                  ? "bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 shadow-amber-500/10"
                  : "bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 shadow-amber-500/20"
              }`}
            >
              {!canUseFeature("customExam") ? (
                <Lock className="w-3.5 h-3.5 shrink-0 text-amber-400" />
              ) : (
                <Zap className="w-3.5 h-3.5 fill-slate-950 shrink-0" />
              )}
              <span className="sm:hidden">কাস্টম টেস্ট</span>
              <span className="hidden sm:inline">নিজের মতো টেস্ট</span>
              {!canUseFeature("customExam") && (
                <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-[9px] font-black text-amber-200">
                  PRO
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Live Performance Stats Micro-Strip (Mobile: Compact 4-Col Bar) */}
        <div className="grid grid-cols-4 divide-x divide-slate-800/80 rounded-2xl bg-slate-900/75 border border-slate-800/80 py-2.5 px-1 sm:hidden">
          <div className="flex flex-col items-center justify-center px-1">
            <span className="text-sm font-black font-mono text-white leading-tight">
              {examStats.totalExams}
            </span>
            <span className="text-[10px] text-slate-400 font-medium mt-0.5">টেস্ট</span>
          </div>
          <div className="flex flex-col items-center justify-center px-1">
            <span className="text-sm font-black font-mono text-emerald-400 leading-tight">
              {examStats.averageAccuracy}%
            </span>
            <span className="text-[10px] text-slate-400 font-medium mt-0.5">নির্ভুলতা</span>
          </div>
          <div className="flex flex-col items-center justify-center px-1">
            <span className="text-sm font-black font-mono text-amber-400 leading-tight">
              +{examStats.totalXpEarned}
            </span>
            <span className="text-[10px] text-slate-400 font-medium mt-0.5">XP</span>
          </div>
          <button
            type="button"
            onClick={() => handleTabChange("mistakes")}
            className="flex flex-col items-center justify-center px-1 active:scale-95 transition-transform"
          >
            <span className="text-sm font-black font-mono text-rose-400 leading-tight">
              {mistakesList.length}
            </span>
            <span className="text-[10px] text-rose-300/80 font-medium mt-0.5">ভুল ➔</span>
          </button>
        </div>

        {/* Live Performance Stats Micro-Strip (Desktop: 4 Rich Cards) */}
        <div className="hidden sm:grid sm:grid-cols-4 gap-2.5">
          <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800/80 flex items-center gap-2.5 shadow-sm">
            <div className="w-8 h-8 rounded-lg bg-teal-500/10 text-teal-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] text-slate-400 block font-medium truncate">মোট সম্পন্ন</span>
              <span className="text-sm font-black text-white font-mono truncate block">
                {examStats.totalExams} টি টেস্ট
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800/80 flex items-center gap-2.5 shadow-sm">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
              <Trophy className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] text-slate-400 block font-medium truncate">গড় নির্ভুলতা</span>
              <span className="text-sm font-black text-emerald-400 font-mono truncate block">
                {examStats.averageAccuracy}%
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800/80 flex items-center gap-2.5 shadow-sm">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] text-slate-400 block font-medium truncate">মোট অর্জিত XP</span>
              <span className="text-sm font-black text-amber-400 font-mono truncate block">
                +{examStats.totalXpEarned} XP
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleTabChange("mistakes")}
            className="p-3 rounded-xl bg-slate-900/70 border border-slate-800/80 hover:border-rose-500/40 flex items-center gap-2.5 text-left transition-colors group cursor-pointer shadow-sm active:scale-95"
          >
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <AlertCircle className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] text-slate-400 block font-medium truncate">মিস্টেক বক্স</span>
              <span className="text-sm font-black text-rose-400 font-mono truncate block">
                {mistakesList.length} টি ভুল ➔
              </span>
            </div>
          </button>
        </div>

        {/* ২. সেগমেন্টেড ৪-মোড নেভিগেশন ট্যাব */}
        <div className="p-1 bg-slate-900/90 border border-slate-800/90 rounded-2xl shadow-sm grid grid-cols-4 gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={() => handleTabChange("tests")}
            className={`py-2 px-1 sm:px-3 rounded-xl transition-all flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 whitespace-nowrap min-h-[42px] sm:min-h-[38px] text-[11px] sm:text-xs font-bold active:scale-95 ${
              activeTab === "tests"
                ? "bg-gradient-to-r from-emerald-500/20 to-teal-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm font-black"
                : "text-slate-400 hover:text-white hover:bg-slate-800/50 border border-transparent"
            }`}
          >
            <span className="flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="sm:hidden text-[10px] font-mono opacity-80">{filteredExams.length}</span>
            </span>
            <span className="sm:hidden leading-none">মক টেস্ট</span>
            <span className="hidden sm:inline">মক ও প্র্যাকটিস টেস্ট</span>
            <span className="hidden sm:inline-flex px-1.5 py-0.2 rounded-md text-[10px] bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 font-mono">
              {filteredExams.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange("cq")}
            className={`py-2 px-1 sm:px-3 rounded-xl transition-all flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 whitespace-nowrap min-h-[42px] sm:min-h-[38px] text-[11px] sm:text-xs font-bold active:scale-95 ${
              activeTab === "cq"
                ? "bg-gradient-to-r from-teal-500/20 to-cyan-500/20 text-teal-300 border border-teal-500/40 shadow-sm font-black"
                : "text-slate-400 hover:text-white hover:bg-slate-800/50 border border-transparent"
            }`}
          >
            <span className="flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-teal-400 shrink-0" />
              <span className="sm:hidden text-[10px] font-mono opacity-80">{cqList.length}</span>
            </span>
            <span className="sm:hidden leading-none">CQ ব্যাংক</span>
            <span className="hidden sm:inline">সৃজনশীল (CQ) ব্যাংক</span>
            <span className="hidden sm:inline-flex px-1.5 py-0.2 rounded-md text-[10px] bg-teal-500/10 text-teal-300 border border-teal-500/20 font-mono">
              {cqList.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange("boss")}
            className={`py-2 px-1 sm:px-3 rounded-xl transition-all flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 whitespace-nowrap min-h-[42px] sm:min-h-[38px] text-[11px] sm:text-xs font-bold active:scale-95 ${
              activeTab === "boss"
                ? "bg-gradient-to-r from-amber-500/20 to-orange-500/20 text-amber-300 border border-amber-500/40 shadow-sm font-black"
                : "text-slate-400 hover:text-white hover:bg-slate-800/50 border border-transparent"
            }`}
          >
            <span className="flex items-center gap-1">
              <Swords className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="sm:hidden text-[10px] font-mono opacity-80">{databaseChapterBosses.length}</span>
            </span>
            <span className="sm:hidden leading-none">বস ফাইট</span>
            <span className="hidden sm:inline">অধ্যায় বস ফাইট</span>
            {!canUseFeature("bossFight") ? (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[9px] font-black bg-amber-500/15 text-amber-300 border border-amber-500/35">
                <Lock className="w-2.5 h-2.5" />
                PRO
              </span>
            ) : (
              <span className="hidden sm:inline-flex px-1.5 py-0.2 rounded-md text-[10px] bg-amber-500/10 text-amber-300 border border-amber-500/20 font-mono">
                {databaseChapterBosses.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleTabChange("mistakes")}
            className={`py-2 px-1 sm:px-3 rounded-xl transition-all flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 whitespace-nowrap min-h-[42px] sm:min-h-[38px] text-[11px] sm:text-xs font-bold active:scale-95 ${
              activeTab === "mistakes"
                ? "bg-gradient-to-r from-rose-500/20 to-red-500/20 text-rose-300 border border-rose-500/40 shadow-sm font-black"
                : "text-slate-400 hover:text-white hover:bg-slate-800/50 border border-transparent"
            }`}
          >
            <span className="flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span className="sm:hidden text-[10px] font-mono opacity-80">{mistakesList.length}</span>
            </span>
            <span className="sm:hidden leading-none">মিস্টেক</span>
            <span className="hidden sm:inline">মিস্টেক বক্স</span>
            <span className="hidden sm:inline-flex px-1.5 py-0.2 rounded-md text-[10px] bg-rose-500/10 text-rose-300 border border-rose-500/20 font-mono">
              {mistakesList.length}
            </span>
          </button>
        </div>
      </header>

      <AnimatePresence mode="wait">
        {/* ট্যাব ১: ডাইনামিক MCQ মক টেস্ট (অ্যাডমিন প্রকাশিত টেস্ট) */}
        {activeTab === "tests" && (
          <motion.section
            key="tests"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-4 sm:space-y-6"
          >
            {/* অফিশিয়াল মক টেস্ট শিডিউল সেকশন */}
            <div className="space-y-3">
              <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="text-xs sm:text-sm font-bold text-white">
                    অফিশিয়াল মক টেস্ট শিডিউল
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                    {filteredExams.length}টি
                  </span>
                </div>

                {/* এক সারিতে ২টি ড্রপডাউন ফিল্টার (1-Row Dropdowns) */}
                <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
                  {/* ড্রপডাউন ১: পেপার ফিল্টার */}
                  <div className="relative flex-1 sm:flex-none">
                    <select
                      value={selectedPaper}
                      onChange={(e) => setSelectedPaper(e.target.value)}
                      className="w-full sm:w-36 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 font-semibold focus:outline-none focus:border-emerald-500 transition-colors cursor-pointer appearance-none pr-8 shadow-sm"
                    >
                      <option value="all">📚 উভয় পত্র</option>
                      <option value="1">📖 ১ম পত্র</option>
                      <option value="2">📖 ২য় পত্র</option>
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>

                  {/* ড্রপডাউন ২: ক্যাটাগরি ফিল্টার */}
                  <div className="relative flex-1 sm:flex-none">
                    <select
                      value={selectedTagFilter}
                      onChange={(e) => setSelectedTagFilter(e.target.value)}
                      className="w-full sm:w-44 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 font-semibold focus:outline-none focus:border-teal-500 transition-colors cursor-pointer appearance-none pr-8 shadow-sm"
                    >
                      <option value="all">🎯 সকল ক্যাটাগরি</option>
                      <option value="board">বোর্ড স্ট্যান্ডার্ড</option>
                      <option value="buet">বুয়েট ও ইঞ্জি.</option>
                      <option value="medical">মেডিকেল স্পেশাল</option>
                      <option value="varsity">ভার্সিটি 'ক'</option>
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* মক এক্সাম কার্ড গ্রিড (Firestore Data Only) */}
              {isLoadingData && filteredExams.length === 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <SkeletonCard key={i} />
                  ))}
                </div>
              ) : filteredExams.length === 0 ? (
                <div className="py-12 px-6 text-center rounded-2xl bg-slate-900/40 border border-slate-800/80 space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-slate-800/80 border border-slate-700/60 flex items-center justify-center mx-auto text-amber-400">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-200">
                    এই মুহূর্তে কোনো অফিশিয়াল টেস্ট শিডিউল নেই
                  </h4>
                  <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                    অ্যাডমিন প্যানেল থেকে নতুন মক টেস্ট পাবলিশ করা হলে তা সরাসরি এখানে যুক্ত হবে। আপনি চাইলে যেকোনো সময় নিজের মতো কাস্টম টেস্ট তৈরি করে অনুশীলন শুরু করতে পারেন।
                  </p>
                  <div className="flex items-center justify-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!canUseFeature("customExam")) {
                          openUpgradeModal({
                            featureName: "কাস্টম এক্সাম বিল্ডার",
                            reason:
                              "নিজের পছন্দমতো অধ্যায়, প্রশ্নসংখ্যা ও সময় দিয়ে কাস্টম মক টেস্ট তৈরি করতে ChemChamp PRO আনলক করুন।",
                          });
                          return;
                        }
                        setIsCustomExamOpen(true);
                      }}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black transition-all shadow-md active:scale-95 cursor-pointer ${
                        !canUseFeature("customExam")
                          ? "bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300"
                          : "bg-gradient-to-r from-amber-500 to-emerald-500 text-slate-950 shadow-emerald-500/20"
                      }`}
                    >
                      {!canUseFeature("customExam") ? (
                        <Lock className="w-3.5 h-3.5 text-amber-400" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      <span>কাস্টম মক টেস্ট শুরু করুন</span>
                      {!canUseFeature("customExam") && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-[9px] font-black text-amber-200">
                          PRO
                        </span>
                      )}
                    </button>
                    {(selectedPaper !== "all" || selectedTagFilter !== "all") && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPaper("all");
                          setSelectedTagFilter("all");
                        }}
                        className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all"
                      >
                        ফিল্টার রিসেট ↺
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredExams.map((exam, examIdx) => (
                    <MockExamCard
                      key={exam.id}
                      exam={exam}
                      onStart={handleStartExam}
                      isLocked={!isPro && examIdx >= (freeLimits?.mockExamLimit ?? 1)}
                    />
                  ))}
                </div>
              )}
            </div>
          </motion.section>
        )}

      {/* ট্যাব ২: ফিল্টারেবল ও সার্চেবল সৃজনশীল (CQ) ব্যাংক (Firestore Data Only) */}
      {activeTab === "cq" && (
        <motion.section
          key="cq"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-4"
        >
          {/* Smart Borderless CQ Search & Filter Bar */}
          {(() => {
            const activeExtraFilters =
              (cqPaperFilter !== "all" ? 1 : 0) +
              (cqChapterFilter !== "all" ? 1 : 0) +
              (cqTagFilter !== "all" ? 1 : 0);
            const hasAnyFilter = activeExtraFilters > 0 || Boolean(cqSearchQuery.trim());

            return (
              <div className="space-y-2.5">
                {/* 1. Compact Header Row */}
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-4 h-4 text-teal-400 shrink-0" />
                    <h3 className="text-sm font-black text-white tracking-tight truncate">
                      সৃজনশীল (CQ) ব্যাংক
                    </h3>
                    <span className="text-[11px] font-bold text-teal-400 bg-teal-500/10 px-2 py-0.5 rounded-full shrink-0">
                      {toBnDigits(cqList.length)}টি
                    </span>
                  </div>

                  {hasAnyFilter && (
                    <button
                      type="button"
                      onClick={() => {
                        setCqPaperFilter("all");
                        setCqChapterFilter("all");
                        setCqTagFilter("all");
                        setCqSearchQuery("");
                      }}
                      className="text-[11px] font-bold text-slate-400 hover:text-rose-400 transition-colors cursor-pointer shrink-0"
                    >
                      রিসেট ↺
                    </button>
                  )}
                </div>

                {/* 2. Unified Search Input + Smart Filter Toggle */}
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-500 absolute top-1/2 -translate-y-1/2 left-3 pointer-events-none" />
                    <input
                      type="text"
                      value={cqSearchQuery}
                      onChange={(e) => setCqSearchQuery(e.target.value)}
                      placeholder="উদ্দীপক বা টপিক খুঁজুন..."
                      className="w-full h-10 bg-slate-900/75 rounded-xl pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-teal-500/60 transition-all"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setCqFiltersOpen((o) => !o)}
                    aria-label="অধ্যায় ও বোর্ড ফিল্টার"
                    className={`h-10 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 shrink-0 cursor-pointer ${
                      cqFiltersOpen || activeExtraFilters > 0
                        ? "bg-teal-500/15 text-teal-300 ring-1 ring-teal-500/40"
                        : "bg-slate-900/75 text-slate-300 hover:text-white"
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>ফিল্টার</span>
                    {activeExtraFilters > 0 && (
                      <span className="w-4 h-4 rounded-full bg-teal-400 text-slate-950 text-[10px] font-black flex items-center justify-center">
                        {toBnDigits(activeExtraFilters)}
                      </span>
                    )}
                  </button>
                </div>

                {/* 3. Active Filter Chips (Only shown when a filter is active) */}
                {activeExtraFilters > 0 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
                    {cqPaperFilter !== "all" && (
                      <button
                        type="button"
                        onClick={() => setCqPaperFilter("all")}
                        className="px-2.5 py-1 rounded-full bg-teal-500/15 text-teal-300 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <span>{cqPaperFilter === "1" ? "১ম পত্র" : "২য় পত্র"}</span>
                        <span>×</span>
                      </button>
                    )}

                    {cqChapterFilter !== "all" && (
                      <button
                        type="button"
                        onClick={() => setCqChapterFilter("all")}
                        className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <span className="max-w-[140px] truncate">{cqChapterFilter}</span>
                        <span>×</span>
                      </button>
                    )}

                    {cqTagFilter !== "all" && (
                      <button
                        type="button"
                        onClick={() => setCqTagFilter("all")}
                        className="px-2.5 py-1 rounded-full bg-sky-500/15 text-sky-300 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <span>{cqTagFilter}</span>
                        <span>×</span>
                      </button>
                    )}
                  </div>
                )}

                {/* 4. Native Mobile Bottom-Sheet / Desktop Filter Popup */}
                {cqFiltersOpen &&
                  createPortal(
                    <div
                      className="fixed inset-0 z-[110] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
                      onClick={() => setCqFiltersOpen(false)}
                    >
                      <div
                        className="w-full sm:max-w-md bg-slate-900 border-t sm:border border-white/10 rounded-t-3xl sm:rounded-2xl p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:p-5 shadow-2xl space-y-5 animate-sheet-up sm:animate-none max-h-[85dvh] flex flex-col"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {/* Mobile Drag Handle */}
                        <div className="sm:hidden w-10 h-1 rounded-full bg-slate-700 mx-auto shrink-0" />

                        {/* Popup Header */}
                        <div className="flex items-center justify-between gap-2 shrink-0">
                          <div>
                            <h4 className="text-sm font-black text-white">সৃজনশীল (CQ) ফিল্টার</h4>
                            <p className="text-[11px] text-slate-400">পত্র, অধ্যায় ও বোর্ড অনুযায়ী বাছাই করুন</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setCqFiltersOpen(false)}
                            aria-label="বন্ধ করুন"
                            className="w-8 h-8 rounded-xl bg-slate-950 text-slate-400 hover:text-white flex items-center justify-center active:scale-90 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Scrollable Filter Sections */}
                        <div className="flex-1 overflow-y-auto scrollbar-none space-y-5 pr-0.5">
                          {/* Section 1: Paper */}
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
                                  onClick={() => setCqPaperFilter(p.id)}
                                  className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    cqPaperFilter === p.id
                                      ? "bg-teal-500 text-slate-950 font-black shadow-sm"
                                      : "text-slate-400 hover:text-white"
                                  }`}
                                >
                                  {p.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Section 2: Chapters */}
                          <div className="space-y-2">
                            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                              অধ্যায়
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                onClick={() => setCqChapterFilter("all")}
                                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                                  cqChapterFilter === "all"
                                    ? "bg-emerald-500 text-slate-950 font-black"
                                    : "bg-slate-950/80 text-slate-300 hover:text-white"
                                }`}
                              >
                                সকল অধ্যায়
                              </button>
                              {chapters
                                .filter((ch) => cqPaperFilter === "all" || String(ch.paper) === cqPaperFilter)
                                .map((ch) => (
                                  <button
                                    key={ch.id}
                                    type="button"
                                    onClick={() => setCqChapterFilter(ch.title)}
                                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                                      cqChapterFilter === ch.title
                                        ? "bg-emerald-500 text-slate-950 font-black"
                                        : "bg-slate-950/80 text-slate-300 hover:text-white"
                                    }`}
                                  >
                                    {ch.title}
                                  </button>
                                ))}
                            </div>
                          </div>

                          {/* Section 3: Boards & Years */}
                          {availableCqTags.length > 0 && (
                            <div className="space-y-2">
                              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                                বোর্ড ও সাল
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setCqTagFilter("all")}
                                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                                    cqTagFilter === "all"
                                      ? "bg-sky-400 text-slate-950 font-black"
                                      : "bg-slate-950/80 text-slate-300 hover:text-white"
                                  }`}
                                >
                                  সকল বোর্ড
                                </button>
                                {availableCqTags.map((tag) => (
                                  <button
                                    key={tag}
                                    type="button"
                                    onClick={() => setCqTagFilter(tag)}
                                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                                      cqTagFilter === tag
                                        ? "bg-sky-400 text-slate-950 font-black"
                                        : "bg-slate-950/80 text-slate-300 hover:text-white"
                                    }`}
                                  >
                                    {tag}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Popup Footer Actions */}
                        <div className="pt-3 border-t border-white/[0.08] flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setCqPaperFilter("all");
                              setCqChapterFilter("all");
                              setCqTagFilter("all");
                            }}
                            className="px-4 py-2.5 rounded-xl bg-slate-950 text-slate-300 hover:text-white text-xs font-bold active:scale-95 transition-all cursor-pointer"
                          >
                            রিসেট
                          </button>
                          <button
                            type="button"
                            onClick={() => setCqFiltersOpen(false)}
                            className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 text-xs font-black active:scale-[0.98] transition-all shadow-md shadow-emerald-500/20 cursor-pointer"
                          >
                            ফলাফল দেখুন ({toBnDigits(cqList.length)}টি)
                          </button>
                        </div>
                      </div>
                    </div>,
                    document.body
                  )}
              </div>
            );
          })()}

          {/* CQ লিস্ট ডিসপ্লে */}
          {cqList.length === 0 ? (
            <div className="py-16 text-center rounded-2xl bg-slate-900/50 border border-slate-800 p-6 space-y-3">
              <FileText className="w-8 h-8 text-slate-600 mx-auto" />
              <h4 className="text-sm font-bold text-slate-300">কোনো সৃজনশীল প্রশ্ন পাওয়া যায়নি</h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                ডাটাবেজে এখনো কোনো সৃজনশীল (CQ) প্রশ্ন যোগ করা হয়নি। অ্যাডমিন স্টুডিও থেকে JSON আপলোড বা প্রশ্ন ব্যাংকের মাধ্যমে CQ যোগ করা হলে তা এখানে স্বয়ংক্রিয়ভাবে প্রদর্শিত হবে।
              </p>
              {(cqPaperFilter !== "all" || cqChapterFilter !== "all" || cqTagFilter !== "all" || cqSearchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setCqPaperFilter("all");
                    setCqChapterFilter("all");
                    setCqTagFilter("all");
                    setCqSearchQuery("");
                  }}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-teal-300 text-xs font-bold rounded-xl transition-colors"
                >
                  ফিল্টার রিসেট করুন ↺
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {cqList.map((cq, idx) => {
                const cqKey = cq.id || idx;
                const subQuestions = cq.subQuestions || cq.cqData?.subQuestions || [];
                const allRevealed =
                  subQuestions.length > 0 &&
                  subQuestions.every((_, sIdx) => !!revealedCqMap[`${cqKey}_${sIdx}`]);

                return (
                  <article
                    key={cqKey}
                    className="rounded-2xl bg-slate-900/55 border border-white/[0.07] p-4 sm:p-5 space-y-4"
                  >
                    {/* 1. Minimal Borderless Header */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex items-center gap-1.5 text-xs">
                        <span className="font-black text-emerald-400 shrink-0">
                          সৃজনশীল #{toBnDigits(idx + 1)}
                        </span>
                        <span className="text-slate-600">•</span>
                        <span className="text-slate-400 font-medium truncate">
                          {cq.chapterTitle || "সাধারণ রসায়ন"}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-white/[0.05] text-sky-300 whitespace-nowrap">
                          {cq.tag || "বোর্ড সৃজনশীল"}
                        </span>
                        {subQuestions.length > 0 && (
                          <button
                            type="button"
                            onClick={() => toggleAllCqSolutions(cqKey, subQuestions.length)}
                            className={`text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                              allRevealed
                                ? "text-emerald-400"
                                : "text-amber-400 hover:text-amber-300"
                            }`}
                          >
                            {allRevealed ? (
                              <>
                                <EyeOff className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">লুকান</span>
                              </>
                            ) : (
                              <>
                                <Eye className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">সব সমাধান</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 2. Clean Editorial উদ্দীপক (No Nested Box) */}
                    <div className="pl-3.5 border-l-2 border-emerald-500/70 space-y-1.5">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-400/90">
                        উদ্দীপক
                      </span>
                      <div className="text-[13.5px] sm:text-[15px] text-slate-100 leading-relaxed overflow-x-auto scrollbar-none">
                        <KaTeXMath math={cq.stem} />
                      </div>

                      {(cq.imageUrl || cq.cqData?.stimulusImage) && (
                        <div className="pt-2">
                          <img
                            src={cq.imageUrl || cq.cqData?.stimulusImage}
                            alt="সৃজনশীল উদ্দীপক চিত্র"
                            className="max-h-52 rounded-xl object-contain bg-slate-950/60 p-1.5"
                          />
                        </div>
                      )}
                    </div>

                    {/* 3. Borderless Paper-Style Question List (ক, খ, গ, ঘ) */}
                    <div className="divide-y divide-white/[0.06] pt-1">
                      {subQuestions.map((sub, sIdx) => {
                        const toggleKey = `${cqKey}_${sIdx}`;
                        const isOpen = !!revealedCqMap[toggleKey];
                        const marks = sub.marks || sIdx + 1;

                        return (
                          <div key={sIdx}>
                            <button
                              type="button"
                              onClick={() => toggleCqSolution(toggleKey)}
                              className="w-full text-left py-3 px-1.5 -mx-1.5 rounded-xl flex items-start gap-2.5 hover:bg-white/[0.03] active:bg-white/[0.05] transition-colors cursor-pointer"
                            >
                              {/* Clean Typography Part Letter (ক. / খ. / গ. / ঘ.) */}
                              <span
                                className={`w-5 text-[13.5px] sm:text-sm font-black shrink-0 pt-[1px] transition-colors ${
                                  isOpen ? "text-emerald-400" : "text-teal-400"
                                }`}
                              >
                                {sub.part}.
                              </span>

                              {/* Question Text */}
                              <div className="flex-1 min-w-0 text-[13.5px] sm:text-sm font-medium text-slate-100 leading-relaxed">
                                <KaTeXMath math={sub.question} />
                              </div>

                              {/* Right: Minimal Marks + Chevron */}
                              <div className="shrink-0 flex items-center gap-1.5 pt-0.5">
                                <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                                  {toBnDigits(marks)}
                                </span>
                                <ChevronDown
                                  className={`w-4 h-4 transition-transform duration-200 ${
                                    isOpen ? "rotate-180 text-emerald-400" : "text-slate-500"
                                  }`}
                                />
                              </div>
                            </button>

                            {/* Full-Width Editorial Model Solution */}
                            {isOpen && (
                              <div className="pb-3.5 pt-1 animate-in fade-in duration-150">
                                <div className="pl-3.5 py-2.5 pr-2 border-l-2 border-emerald-500/70 bg-emerald-500/[0.04] rounded-r-xl space-y-2 overflow-x-auto scrollbar-none">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-extrabold text-emerald-400 tracking-wide">
                                      ✓ বোর্ড আদর্শ সমাধান ({sub.part})
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => toggleCqSolution(toggleKey)}
                                      className="text-[10.5px] font-bold text-slate-500 hover:text-slate-300 cursor-pointer"
                                    >
                                      লুকান
                                    </button>
                                  </div>
                                  <ChemistryMarkdownViewer
                                    content={formatCqAnswer(sub.answer)}
                                    className="!text-[13.5px] sm:!text-[14.5px] !leading-[1.85] !text-slate-200 [&>p]:mb-2 [&>p:last-child]:mb-0"
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </motion.section>
      )}

      {/* ট্যাব ৩: ডাটাবেজের অধ্যায়ভিত্তিক ডাইনামিক বস ফাইট (Boss Arena) */}
      {activeTab === "boss" && (
        <motion.section
          key="boss"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-4xl mx-auto space-y-4"
        >
          <BossFightArena
            bosses={databaseChapterBosses}
            selectedBoss={selectedBoss}
            onSelectBoss={handleSelectBoss}
            hp={bossHp}
            maxHp={selectedBoss?.maxHp || 1000}
            shield={bossShield}
            onStart={handleStartBossFight}
            defeatedBossIds={defeatedBossIds}
          />
        </motion.section>
      )}

      {/* ট্যাব ৪: স্মার্ট মিস্টেক বক্স (Leitner System - Real Mistakes Only) */}
      {activeTab === "mistakes" && (
        <motion.section
          key="mistakes"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-4xl mx-auto"
        >
          {mistakesList.length === 0 ? (
            <div className="py-16 text-center rounded-2xl bg-slate-900/60 border border-slate-800 p-6 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-white">আপনার মিস্টেক বক্স বর্তমানে সম্পূর্ণ খালি! 🎉</h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                আপনি যখন কোনো মক টেস্ট বা মডেল টেস্টে ভুল উত্তর দেবেন, তখন সিস্টেম স্বয়ংক্রিয়ভাবে সেই প্রশ্নগুলোকে এখানে Leitner রিভিশন বক্সে সাজিয়ে রাখবে।
              </p>
            </div>
          ) : (
            <MistakeBoxList
              questions={mistakesList}
              onUpdateMistake={async (updated) => {
                const nextList = await mistakeService.updateMistake(user?.uid, updated);
                setMistakesList(nextList);
              }}
              onClearMistake={async (mistakeId) => {
                const nextList = await mistakeService.removeMistake(user?.uid, mistakeId);
                setMistakesList(nextList);
              }}
            />
          )}
        </motion.section>
      )}
      </AnimatePresence>

      {/* লাইভ এক্সাম রানার মোডাল */}
      {activeExam && (
        <ExamRunnerModal
          examData={activeExam}
          onClose={() => setActiveExam(null)}
          onFinish={handleExamFinish}
        />
      )}

      {/* কাস্টম এক্সাম ক্রিয়েটর মোডাল (Real DB Questions) */}
      <CustomExamModal
        isOpen={isCustomExamOpen}
        chapters={chapters}
        onClose={() => setIsCustomExamOpen(false)}
        onStartCustomExam={handleStartCustomExam}
      />

      {/* পরীক্ষার ইতিহাস মোডাল */}
      <ExamHistoryModal
        isOpen={isHistoryOpen}
        history={examHistory}
        stats={examStats}
        onClose={() => setIsHistoryOpen(false)}
        onClearHistory={handleClearHistory}
      />
    </div>
  );
}

