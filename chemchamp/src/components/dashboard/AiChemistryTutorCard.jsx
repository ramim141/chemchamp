import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Bot,
  Sparkles,
  AlertCircle,
  Loader2,
  Lock,
  Crown,
  RotateCcw,
  Send,
  Copy,
  Check,
  Clock,
  Settings,
} from "lucide-react";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "../../services/firebase";
import { cacheService } from "../../services/cacheService";
import { useAuth } from "../../context/AuthContext";
import { useSubscription } from "../../context/SubscriptionContext";
import { useSiteSettings } from "../../services/siteSettingsService";
import { askAiChemistryTutor } from "../../services/aiTutorService";
import { soundService } from "../../services/soundService";
import KaTeXMath from "../common/KaTeXMath";

const FALLBACK_CHAPTERS = {
  1: [
    { id: "p1_ch1", title: "ল্যাবরেটরির নিরাপদ ব্যবহার" },
    { id: "p1_ch2", title: "গুণগত রসায়ন" },
    { id: "p1_ch3", title: "মৌলের পর্যায়বৃত্ত ধর্ম ও রাসায়নিক বন্ধন" },
    { id: "p1_ch4", title: "রাসায়নিক পরিবর্তন" },
    { id: "p1_ch5", title: "কর্মমুখী রসায়ন" },
  ],
  2: [
    { id: "p2_ch1", title: "পরিবেশ রসায়ন" },
    { id: "p2_ch2", title: "জৈব রসায়ন" },
    { id: "p2_ch3", title: "পরিমাণগত রসায়ন" },
    { id: "p2_ch4", title: "তড়িৎ রসায়ন" },
    { id: "p2_ch5", title: "অর্থনৈতিক রসায়ন" },
  ],
};

export default function AiChemistryTutorCard() {
  const { isAdmin } = useAuth();
  const siteSettings = useSiteSettings();
  const {
    isPro,
    isPreviewFreeMode,
    dailyAiUsed,
    customAiDailyLimit,
    incrementDailyAi,
    openUpgradeModal,
  } = useSubscription();

  const [paper, setPaper] = useState(1);
  const [chapters, setChapters] = useState(() => {
    const cached = cacheService.getSync("chapters_paper_1");
    return Array.isArray(cached) && cached.length > 0 ? cached : FALLBACK_CHAPTERS[1];
  });
  const [selectedChapterId, setSelectedChapterId] = useState("");
  const [topics, setTopics] = useState([]);
  const [selectedTopicId, setSelectedTopicId] = useState("");
  const [loadingChapters, setLoadingChapters] = useState(false);
  const [loadingTopics, setLoadingTopics] = useState(false);

  const [question, setQuestion] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [answer, setAnswer] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [copiedAnswer, setCopiedAnswer] = useState(false);

  const QUICK_PROMPTS = [
    "এই অধ্যায়ের সবচেয়ে গুরুত্বপূর্ণ বোর্ড ও এডমিশন শর্টকাট ট্রিকগুলো বলো",
    "একটি গাণিতিক সমস্যা ধাপে ধাপে সমাধান করে দেখাও",
    "এই টপিকের মূল বিক্রিয়া ও মেকানিজম সহজ বাংলায় ব্যাখ্যা করো",
  ];

  // Load chapters for selected paper (cache-first, shared with StudyHub)
  useEffect(() => {
    let active = true;
    const cacheKey = `chapters_paper_${paper}`;

    const loadChapters = async () => {
      const cached = await cacheService.get(cacheKey);
      if (!active) return;

      if (Array.isArray(cached) && cached.length > 0) {
        setChapters(cached);
        setSelectedChapterId(cached[0].id);
        return;
      }

      setLoadingChapters(true);
      try {
        const snap = await getDocs(
          query(collection(db, "chapters"), where("paper", "==", paper))
        );
        if (!active) return;
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));

        if (list.length > 0) {
          await cacheService.set(cacheKey, list, 24 * 60 * 60 * 1000).catch(() => {});
          setChapters(list);
          setSelectedChapterId(list[0].id);
        } else {
          const fallback = FALLBACK_CHAPTERS[paper] || [];
          setChapters(fallback);
          setSelectedChapterId(fallback[0]?.id || "");
        }
      } catch {
        if (!active) return;
        const fallback = FALLBACK_CHAPTERS[paper] || [];
        setChapters(fallback);
        setSelectedChapterId(fallback[0]?.id || "");
      } finally {
        if (active) setLoadingChapters(false);
      }
    };

    loadChapters();
    return () => {
      active = false;
    };
  }, [paper]);

  // Load topics for selected chapter (cache-first, shared with StudyHub)
  useEffect(() => {
    let active = true;
    const isFallbackChapter =
      !selectedChapterId ||
      selectedChapterId.startsWith("p1_") ||
      selectedChapterId.startsWith("p2_");

    const loadTopics = async () => {
      if (isFallbackChapter) {
        await Promise.resolve();
        if (!active) return;
        setTopics([]);
        setSelectedTopicId("");
        return;
      }

      const cacheKey = `chapter_topics_${selectedChapterId}`;
      const cached = await cacheService.get(cacheKey);
      if (!active) return;

      if (Array.isArray(cached)) {
        setTopics(cached);
        setSelectedTopicId("");
        return;
      }

      setLoadingTopics(true);
      try {
        const snap = await getDocs(
          query(collection(db, "topics"), where("chapterId", "==", selectedChapterId))
        );
        if (!active) return;
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
        if (list.length > 0) {
          await cacheService.set(cacheKey, list, 24 * 60 * 60 * 1000).catch(() => {});
        }
        setTopics(list);
        setSelectedTopicId("");
      } catch {
        if (!active) return;
        setTopics([]);
        setSelectedTopicId("");
      } finally {
        if (active) setLoadingTopics(false);
      }
    };

    loadTopics();
    return () => {
      active = false;
    };
  }, [selectedChapterId]);

  const aiEnabled = siteSettings?.aiTutorEnabled === true;
  const aiFreeLimit = Number(siteSettings?.aiFreeDailyLimit ?? 2);
  const aiProLimit = Number(siteSettings?.aiProDailyLimit ?? 5);

  if (!aiEnabled) {
    return (
      <section
        id="ai-tutor"
        className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900/90 via-slate-900/80 to-amber-950/20 border border-amber-500/25 p-4 sm:p-5 space-y-3.5 shadow-[0_4px_18px_-6px_rgba(2,6,23,0.4)] scroll-mt-24"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/25 text-amber-400 flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-black text-white">
                  AI কেমিস্ট্রি টিউটর
                </h2>
                <span className="inline-flex items-center gap-1 text-[10.5px] font-black px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300">
                  <Clock className="w-3 h-3" />
                  <span>শীঘ্রই আসছে</span>
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-300 mt-1 leading-relaxed">
                {siteSettings?.aiTutorComingSoonMessage ||
                  "AI কেমিস্ট্রি টিউটর আরও নির্ভুল ও দ্রুত করতে আপগ্রেডের কাজ চলছে। খুব শীঘ্রই ফ্রি ও PRO উভয় শিক্ষার্থীর জন্য এটি চালু হবে!"}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="px-2.5 py-1 rounded-lg bg-slate-950/80 border border-slate-800 text-slate-300 font-semibold">
              ফ্রি প্ল্যান: <strong className="text-white font-mono">{aiFreeLimit}টি/দিন</strong>
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 font-bold inline-flex items-center gap-1">
              <Crown className="w-3 h-3 text-amber-400" />
              <span>PRO: {aiProLimit}টি/দিন</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                window.dispatchEvent(new CustomEvent("open-doubt-modal"));
              }}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>স্যারের ডাউট বক্সে প্রশ্ন করুন</span>
            </button>
            {isAdmin && (
              <Link
                to="/admin/settings"
                className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 font-bold text-xs inline-flex items-center gap-1.5 transition"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>অ্যাডমিন থেকে চালু করুন</span>
              </Link>
            )}
          </div>
        </div>
      </section>
    );
  }

  const isUnlimitedAdmin = Boolean(isAdmin && !isPreviewFreeMode);
  const dailyAiLimit = customAiDailyLimit || (isPro ? aiProLimit : aiFreeLimit);
  const dailyAiRemaining = isUnlimitedAdmin
    ? 999
    : Math.max(0, dailyAiLimit - dailyAiUsed);
  const isQuotaReached = !isUnlimitedAdmin && dailyAiRemaining <= 0;

  const paperLabel = paper === 1 ? "রসায়ন ১ম পত্র" : "রসায়ন ২য় পত্র";
  const selectedChapterObj =
    chapters.find((c) => c.id === selectedChapterId) || chapters[0] || null;
  const chapterLabel = selectedChapterObj?.title || selectedChapterObj?.name || "";
  const selectedTopicObj = topics.find((t) => t.id === selectedTopicId) || null;
  const topicLabel = selectedTopicObj?.title || selectedTopicObj?.name || "";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (isQuotaReached) {
      if (!isPro) {
        openUpgradeModal({
          featureName: `প্রতিদিন ${aiProLimit}টি AI কেমিস্ট্রি সমাধান`,
          reason: `ফ্রি প্ল্যানে প্রতিদিন সর্বোচ্চ ${aiFreeLimit}টি AI প্রশ্ন করা যায়। ChemChamp PRO আনলক করলে প্রতিদিন ${aiProLimit}টি AI সমাধান পাবেন।`,
        });
      } else {
        setErrorMessage(
          `আজকের ${aiProLimit}টি AI প্রশ্নের কোটা শেষ হয়েছে। আগামীকাল আবার রিসেট হবে।`
        );
      }
      return;
    }

    if (!question.trim()) {
      setErrorMessage("দয়া করে আপনার রসায়নের প্রশ্নটি লিখুন।");
      return;
    }

    soundService.playClick();
    setIsLoading(true);
    try {
      const res = await askAiChemistryTutor({
        paper: paperLabel,
        chapter: chapterLabel,
        topic: topicLabel,
        question: question.trim(),
      });
      if (!isUnlimitedAdmin) {
        incrementDailyAi(1);
      }
      soundService.playCorrect();
      setAnswer(res.answer);
    } catch (err) {
      console.error("AI Tutor error:", err);
      setErrorMessage(err?.message || "AI থেকে উত্তর আনতে সমস্যা হয়েছে।");
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    soundService.playClick();
    setAnswer("");
    setQuestion("");
    setErrorMessage("");
  };

  return (
    <section
      id="ai-tutor"
      className="rounded-2xl bg-slate-900/75 border border-slate-800/75 p-4 sm:p-5 space-y-4 shadow-[0_4px_18px_-6px_rgba(2,6,23,0.4)] scroll-mt-24"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
            <Bot className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm sm:text-base font-black text-white">
                AI কেমিস্ট্রি টিউটর
              </h2>
              <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-mono">
                {isUnlimitedAdmin
                  ? "Admin"
                  : `আজ বাকি ${dailyAiRemaining}/${dailyAiLimit}`}
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5">
              পত্র, অধ্যায় ও টপিক সিলেক্ট করে প্রশ্ন করুন — নির্ভুল ও ধাপে ধাপে সমাধান পাবেন
            </p>
          </div>
        </div>

        {!isPro && (
          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              openUpgradeModal({
                featureName: `প্রতিদিন ${aiProLimit}টি AI কেমিস্ট্রি সমাধান`,
                reason: `ফ্রি প্ল্যানে দিনে ${aiFreeLimit}টি, আর ChemChamp PRO-তে প্রতিদিন ${aiProLimit}টি AI সমাধান পাবেন।`,
              });
            }}
            className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-[11px] font-black flex items-center gap-1.5 transition cursor-pointer shrink-0"
          >
            <Crown className="w-3.5 h-3.5" />
            <span>PRO: {aiProLimit}টি/দিন</span>
          </button>
        )}
      </div>

      {/* Answer View */}
      {answer ? (
        <div className="space-y-3.5">
          <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800/80 text-xs sm:text-[13.5px] text-slate-200 leading-relaxed overflow-x-auto">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-black text-emerald-400 mb-2.5">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>
                AI সমাধান — {paperLabel}
                {chapterLabel ? ` · ${chapterLabel}` : ""}
                {topicLabel ? ` · ${topicLabel}` : ""}
              </span>
            </div>
            <KaTeXMath text={answer} />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-sm transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>আরেকটি প্রশ্ন করুন</span>
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(answer);
                setCopiedAnswer(true);
                setTimeout(() => setCopiedAnswer(false), 2000);
              }}
              className="px-3.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
            >
              {copiedAnswer ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-slate-400" />
              )}
              <span>{copiedAnswer ? "কপি হয়েছে" : "উত্তর কপি"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                window.dispatchEvent(new CustomEvent("open-doubt-modal"));
              }}
              className="px-3.5 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
            >
              <Send className="w-3.5 h-3.5 text-emerald-400" />
              <span>স্যারকে পাঠান</span>
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* 3-Level Cascading Context Selector: Paper -> Chapter -> Topic */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                পত্র
              </label>
              <select
                value={paper}
                onChange={(e) => {
                  soundService.playClick();
                  setPaper(Number(e.target.value));
                  setSelectedTopicId("");
                }}
                aria-label="পত্র নির্বাচন করুন"
                className="w-full h-10 bg-slate-950 border border-slate-800/80 focus:border-emerald-500 rounded-xl px-3 text-xs text-slate-100 focus:outline-none transition-colors shadow-sm"
              >
                <option value={1}>রসায়ন ১ম পত্র</option>
                <option value={2}>রসায়ন ২য় পত্র</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                অধ্যায়
              </label>
              <select
                value={selectedChapterObj?.id || ""}
                onChange={(e) => {
                  soundService.playClick();
                  setSelectedChapterId(e.target.value);
                  setSelectedTopicId("");
                }}
                disabled={loadingChapters}
                aria-label="অধ্যায় নির্বাচন করুন"
                className="w-full h-10 bg-slate-950 border border-slate-800/80 focus:border-emerald-500 rounded-xl px-3 text-xs text-slate-100 focus:outline-none transition-colors shadow-sm disabled:opacity-60"
              >
                {loadingChapters ? (
                  <option value="">অধ্যায় লোড হচ্ছে...</option>
                ) : (
                  chapters.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      {ch.title || ch.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                টপিক
              </label>
              <select
                value={selectedTopicId}
                onChange={(e) => {
                  soundService.playClick();
                  setSelectedTopicId(e.target.value);
                }}
                disabled={loadingTopics}
                aria-label="টপিক নির্বাচন করুন"
                className="w-full h-10 bg-slate-950 border border-slate-800/80 focus:border-emerald-500 rounded-xl px-3 text-xs text-slate-100 focus:outline-none transition-colors shadow-sm disabled:opacity-60"
              >
                <option value="">
                  {loadingTopics ? "টপিক লোড হচ্ছে..." : "সম্পূর্ণ অধ্যায় (সাধারণ)"}
                </option>
                {topics.map((tp) => (
                  <option key={tp.id} value={tp.id}>
                    {tp.title || tp.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <textarea
            id="ai-tutor-input"
            rows={3}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="আপনার রসায়নের প্রশ্নটি এখানে লিখুন..."
            className="w-full bg-slate-950 border border-slate-800/80 focus:border-emerald-500 rounded-xl p-3 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none transition-colors resize-none shadow-sm leading-relaxed"
          />

          {!question.trim() && (
            <div className="flex flex-wrap items-center gap-1.5">
              {QUICK_PROMPTS.map((chip, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    setQuestion(chip);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-950/80 hover:bg-emerald-500/10 border border-slate-800 hover:border-emerald-500/35 text-[11px] text-slate-300 hover:text-emerald-300 transition cursor-pointer text-left"
                >
                  ✨ {chip}
                </button>
              ))}
            </div>
          )}

          {/* Footer Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <p className="text-[11px] text-slate-400">
              {isQuotaReached
                ? isPro
                  ? `আজকের ${aiProLimit}টি AI প্রশ্নের কোটা শেষ হয়েছে — আগামীকাল রিসেট হবে।`
                  : `আজকের ফ্রি ${aiFreeLimit}টি AI প্রশ্ন শেষ। PRO-তে প্রতিদিন ${aiProLimit}টি পাবেন।`
                : isPro
                ? `PRO সদস্য হিসেবে প্রতিদিন সর্বোচ্চ ${aiProLimit}টি AI সমাধান পাবেন।`
                : `ফ্রি প্ল্যানে প্রতিদিন ${aiFreeLimit}টি, PRO-তে প্রতিদিন ${aiProLimit}টি AI সমাধান।`}
            </p>

            <button
              type="submit"
              disabled={isLoading || (isQuotaReached && isPro)}
              className="h-10 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer shrink-0"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>সমাধান তৈরি হচ্ছে...</span>
                </>
              ) : isQuotaReached && !isPro ? (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  <span>PRO আনলক করুন ({aiProLimit}টি/দিন)</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI থেকে সমাধান নিন</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
