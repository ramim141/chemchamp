import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import Seo from "../components/common/Seo";
import { useAuth, getRpgRankInfo } from "../context/AuthContext";
import { useSubscription } from "../context/SubscriptionContext";
import {
  Flame,
  ChevronRight,
  Atom,
  Share2,
  FileSpreadsheet,
  AlertCircle,
  HelpCircle,
  Trophy,
  Swords,
  Clock,
  Target,
  X,
  Camera,
  Copy,
  Check,
  Sparkles,
  Activity,
  SlidersHorizontal,
  ArrowRight,
  BookOpen,
  Zap,
  GraduationCap,
  FlaskConical,
  CheckCircle2,
  CalendarClock,
  Crown,
  Lock,
  Bot,
} from "lucide-react";
import ExamCountdownBanner from "../components/dashboard/ExamCountdownBanner";
import DailyHabitChecklist from "../components/dashboard/DailyHabitChecklist";
import MorningCapsuleCard from "../components/dashboard/MorningCapsuleCard";
import CoStudyCounter from "../components/dashboard/CoStudyCounter";
import WeaknessHeatmapCard from "../components/dashboard/WeaknessHeatmapCard";
import AdmissionEdgeCard from "../components/dashboard/AdmissionEdgeCard";
import OfflineBandwidthWidget from "../components/dashboard/OfflineBandwidthWidget";
import ResumeStudyHeroCard from "../components/dashboard/ResumeStudyHeroCard";
import AiChemistryTutorCard from "../components/dashboard/AiChemistryTutorCard";
import ProgressLineGraph from "../components/dashboard/ProgressLineGraph";
import MorningReminderPopup from "../components/dashboard/MorningReminderPopup";
import PomodoroStudyModal from "../components/dashboard/PomodoroStudyModal";
import GlobalAnnouncementBanner from "../components/common/GlobalAnnouncementBanner";
import { soundService } from "../services/soundService";
import { notificationService } from "../services/notificationService";
import { useSiteSettings } from "../services/siteSettingsService";
import { ScrollReveal } from "../components/common/MotionScroll";

export default function Dashboard() {
  const { user, profile, syncUserProfile } = useAuth();
  const siteSettings = useSiteSettings();
  const aiTutorEnabled = siteSettings?.aiTutorEnabled === true;
  const {
    isPro,
    isPaidPro,
    isTrial,
    daysLeft,
    paywallEnabled,
    freeLimits,
    monthlyDoubtsUsed,
    canUseFeature,
    openUpgradeModal,
    isPreviewFreeMode,
    togglePreviewFreeMode,
  } = useSubscription();

  const [showShareModal, setShowShareModal] = useState(false);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [showPomodoro, setShowPomodoro] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);

  // Smart Learning Hub Tabs: "vault" | "heatmap" | "admission"
  const [activeHubTab, setActiveHubTab] = useState("vault");
  // Minimal Mobile Dashboard Switcher: "today" | "insights"
  const [mobileDashTab, setMobileDashTab] = useState("today");

  const preferences = profile?.preferences || {
    target: "HSC_26",
    paper: "both",
    dailyGoalMinutes: 45,
    deadlineDays: 90,
  };

  const [planForm, setPlanForm] = useState({
    target: preferences.target || "HSC_26",
    paper: preferences.paper || "both",
    dailyGoalMinutes: String(preferences.dailyGoalMinutes || 45),
    deadlineDays: String(preferences.deadlineDays || 90),
  });

  const streakCount = profile?.streakCount || profile?.gamification?.streakCount || 1;
  const xp = profile?.gamification?.currentXP || 120;
  const totalSolvedMCQ = profile?.stats?.totalSolvedMCQ ?? 24;
  const accuracyRate = profile?.stats?.accuracyRate ?? 88;
  const totalStudyMinutes = profile?.stats?.totalStudyMinutes ?? 45;

  // Check evening streak reminder
  useEffect(() => {
    notificationService.checkAndSendStreakReminder(streakCount, true);
  }, [streakCount]);

  const currentRank = getRpgRankInfo(xp);
  const xpInCurrentTier = Math.max(0, xp - currentRank.minXp);
  const tierSpan = Math.max(1, currentRank.nextXp - currentRank.minXp);
  const levelProgressPercent = Math.min(100, Math.round((xpInCurrentTier / tierSpan) * 100));

  const handleStreakUpdate = async (newStreakVal) => {
    if (syncUserProfile) {
      await syncUserProfile({
        streakCount: newStreakVal,
        gamification: { streakCount: newStreakVal },
      });
    }
  };

  const handleSavePlan = async (e) => {
    e.preventDefault();
    const updatedPrefs = {
      ...preferences,
      target: planForm.target,
      paper: planForm.paper,
      dailyGoalMinutes: Number(planForm.dailyGoalMinutes),
      deadlineDays: Number(planForm.deadlineDays),
    };
    // Reset deadline cache so countdown recalculates cleanly
    try {
      localStorage.removeItem(
        `chemchamp_deadline_${updatedPrefs.target}_${updatedPrefs.deadlineDays}`
      );
    } catch {
      // ignore
    }
    if (syncUserProfile) {
      await syncUserProfile({
        preferences: updatedPrefs,
        onboardingCompleted: true,
      });
    }
    setShowPlanModal(false);
  };

  const shareReportText = `🧪 আমার ChemChamp সাপ্তাহিক রিপোর্ট:\n🔥 স্ট্রিক: ${streakCount} দিন\n⚔️ পদবি: ${currentRank.title} (${xp} XP)\n🎯 MCQ এক্যুরেসি: ${accuracyRate}% (${totalSolvedMCQ}টি সমাধান)\n⏱️ মোট ফোকাস রিডিং: ${totalStudyMinutes} মিনিট!`;

  const handleShareSocial = (platform) => {
    const encodedText = encodeURIComponent(shareReportText);
    const encodedUrl = encodeURIComponent(window.location.origin);

    if (platform === "whatsapp") {
      window.open(`https://wa.me/?text=${encodedText}%20${encodedUrl}`, "_blank");
    } else if (platform === "facebook") {
      window.open(
        `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`,
        "_blank"
      );
    } else if (navigator.share) {
      navigator
        .share({
          title: "আমার ChemChamp প্রগ্রেস কার্ড",
          text: shareReportText,
          url: window.location.origin,
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(shareReportText);
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 2500);
    }
  };

  const rawDisplayName = user?.displayName || profile?.name || "কেমিস্ট্রি চ্যাম্পিয়ন";
  const idMatch = rawDisplayName.match(/^(.*?)\s*(\([0-9-]+\))$/);
  const cleanName = idMatch ? idMatch[1] : rawDisplayName;
  const studentIdBadge = idMatch ? idMatch[2] : null;

  // Time-aware Bangla greeting
  const currentHour = new Date().getHours();
  const timeGreeting =
    currentHour < 5
      ? "শুভ রাত্রি"
      : currentHour < 12
      ? "শুভ সকাল"
      : currentHour < 17
      ? "শুভ দুপুর"
      : currentHour < 20
      ? "শুভ সন্ধ্যা"
      : "শুভ রাত্রি";

  const openPlanEditor = () => {
    soundService.playClick();
    setPlanForm({
      target: preferences.target || "HSC_26",
      paper: preferences.paper || "both",
      dailyGoalMinutes: String(preferences.dailyGoalMinutes || 45),
      deadlineDays: String(preferences.deadlineDays || 90),
    });
    setShowPlanModal(true);
  };

  const quickLaunchItems = [
    {
      to: "/study",
      title: "অধ্যায় পড়ুন",
      subtitle: "নোট ও লেসন",
      icon: BookOpen,
      accent: "emerald",
      badge: "সিলেবাস",
    },
    {
      to: "/exams",
      title: "মডেল টেস্ট",
      subtitle: "OMR ও MCQ",
      icon: GraduationCap,
      accent: "amber",
      badge: "প্র্যাকটিস",
    },
    {
      to: "/vault",
      title: "ফর্মুলা ভল্ট",
      subtitle: "বিক্রিয়া ও সূত্র",
      icon: FlaskConical,
      accent: "teal",
      badge: "রিভিশন",
    },
    {
      onClick: () => {
        soundService.playClick();
        setShowPomodoro(true);
      },
      title: "ফোকাস ল্যাব",
      subtitle: "২৫ মি. টাইমার",
      icon: Clock,
      accent: "indigo",
      badge: "পোমোডোরো",
    },
    {
      onClick: () => {
        soundService.playClick();
        setMobileDashTab("today");
        setTimeout(() => {
          const el = document.getElementById("ai-tutor");
          if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
          const input = document.getElementById("ai-tutor-input");
          if (input) input.focus({ preventScroll: true });
        }, 80);
      },
      title: "AI টিউটর",
      subtitle: aiTutorEnabled ? "তাৎক্ষণিক সমাধান" : "শীঘ্রই আসছে",
      icon: Bot,
      accent: aiTutorEnabled ? "cyan" : "amber",
      badge: aiTutorEnabled ? "AI" : "শীঘ্রই",
    },
  ];

  const accentStyles = {
    emerald:
      "from-emerald-500/15 to-teal-500/5 border-emerald-500/25 hover:border-emerald-500/50 text-emerald-400",
    amber:
      "from-amber-500/15 to-orange-500/5 border-amber-500/25 hover:border-amber-500/50 text-amber-400",
    teal:
      "from-teal-500/15 to-cyan-500/5 border-teal-500/25 hover:border-teal-500/50 text-teal-400",
    indigo:
      "from-indigo-500/15 to-purple-500/5 border-indigo-500/25 hover:border-indigo-500/50 text-indigo-400",
    cyan:
      "from-cyan-500/15 to-emerald-500/5 border-cyan-500/25 hover:border-cyan-500/50 text-cyan-400",
  };

  return (
    <div className="text-slate-100 pb-3 md:pb-10 pt-3 sm:pt-5 px-3 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-5">
      <Seo title="ড্যাশবোর্ড" noindex />
      {/* গ্লোবাল ব্রডকাস্ট নোটিশ ব্যানার */}
      <GlobalAnnouncementBanner />

      {/* 1. Unified Welcome Cockpit & Quick Launchpad (Borderless Native Mobile Feel) */}
      <header className="space-y-4">
        {/* Hero Greeting & Key Metrics */}
        <div className="relative sm:overflow-hidden sm:p-5 sm:rounded-2xl sm:bg-slate-900/55 sm:border sm:border-white/[0.07] space-y-4">
          <div className="hidden sm:block absolute -top-16 -right-16 w-48 h-48 bg-emerald-500/10 blur-3xl rounded-full pointer-events-none" />

          {/* Top Row: Avatar + Greeting + Name + Quick Actions */}
          <div className="relative space-y-2.5">
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-3 min-w-0">
                {user?.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || "Student"}
                    loading="lazy"
                    decoding="async"
                    className="w-11 h-11 sm:w-13 sm:h-13 rounded-2xl object-cover ring-2 ring-emerald-500/35 shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center font-bold text-slate-950 text-lg shrink-0">
                    🧪
                  </div>
                )}

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] sm:text-xs font-semibold text-emerald-400">
                      {timeGreeting},
                    </span>
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/12 text-emerald-300 leading-none">
                      {preferences.target?.replace("_", " ") || "HSC 26"}
                    </span>
                  </div>
                  <h1 className="text-base sm:text-xl font-black text-white tracking-tight truncate mt-0.5">
                    {cleanName}
                  </h1>
                </div>
              </div>

              {/* Right Quick Controls (Borderless Soft Pills) */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={openPlanEditor}
                  title="স্টাডি প্ল্যান ও লক্ষ্য পরিবর্তন করুন"
                  className="flex items-center gap-1.5 h-9 w-9 sm:w-auto sm:px-3 rounded-xl bg-slate-900/75 text-xs font-bold text-slate-300 hover:text-white hover:bg-slate-900 justify-center transition-all active:scale-95 cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-emerald-400 shrink-0" />
                  <span className="hidden sm:inline">প্ল্যান</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    setShowShareModal(true);
                  }}
                  title="সাপ্তাহিক রিপোর্ট কার্ড শেয়ার করুন"
                  className="flex items-center gap-1.5 h-9 w-9 sm:w-auto sm:px-3 rounded-xl bg-slate-900/75 text-xs font-bold text-emerald-400 hover:bg-slate-900 justify-center transition-all active:scale-95 cursor-pointer"
                >
                  <Share2 className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
                  <span className="hidden sm:inline">শেয়ার</span>
                </button>
              </div>
            </div>

            {/* Clean Borderless Status Meta Row */}
            <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
              <span className="font-bold px-2.5 py-0.5 rounded-full bg-white/[0.06] text-emerald-300 whitespace-nowrap">
                ⚔️ {currentRank.title} ({currentRank.levelBn})
              </span>
              <span className="font-bold px-2.5 py-0.5 rounded-full bg-amber-500/12 text-amber-300 font-mono inline-flex items-center gap-1 whitespace-nowrap">
                <Flame className="w-3 h-3 text-amber-400 fill-amber-400" />
                {streakCount} দিন স্ট্রিক
              </span>
              {studentIdBadge && (
                <span className="text-[10.5px] font-mono text-slate-500 whitespace-nowrap pl-0.5">
                  ID: {studentIdBadge.replace(/[()]/g, "")}
                </span>
              )}
            </div>
          </div>

          {/* Borderless 4-Stat Strip on Mobile */}
          <div className="sm:hidden grid grid-cols-4 divide-x divide-white/[0.06] rounded-2xl bg-slate-900/55 py-3 text-center">
            <div className="px-1">
              <p className="text-[13px] font-black text-amber-400 font-mono leading-tight">{xp}</p>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">এক্সপি</p>
            </div>
            <div className="px-1">
              <p className="text-[13px] font-black text-emerald-400 font-mono leading-tight">{totalSolvedMCQ}</p>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">MCQ</p>
            </div>
            <div className="px-1">
              <p className="text-[13px] font-black text-teal-400 font-mono leading-tight">{accuracyRate}%</p>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">সঠিকতা</p>
            </div>
            <div className="px-1">
              <p className="text-[13px] font-black text-indigo-400 font-mono leading-tight">{totalStudyMinutes}মি.</p>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">ফোকাস</p>
            </div>
          </div>

          <div className="hidden sm:grid sm:grid-cols-4 gap-2.5 pt-3 border-t border-white/[0.06]">
            <div className="p-3 rounded-xl bg-slate-950/60 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-500/12 text-amber-400 flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4 fill-amber-400/30" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold text-slate-400 truncate">মোট এক্সপি</p>
                <p className="text-base font-black text-white font-mono leading-tight">
                  {xp} <span className="text-[10px] font-bold text-amber-400">XP</span>
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/60 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/12 text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold text-slate-400 truncate">সমাধানকৃত MCQ</p>
                <p className="text-base font-black text-white font-mono leading-tight">
                  {totalSolvedMCQ}টি
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/60 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-teal-500/12 text-teal-400 flex items-center justify-center shrink-0">
                <Target className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold text-slate-400 truncate">সঠিকতার হার</p>
                <p className="text-base font-black text-white font-mono leading-tight">
                  {accuracyRate}%
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/60 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/12 text-indigo-400 flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold text-slate-400 truncate">মোট ফোকাস</p>
                <p className="text-base font-black text-white font-mono leading-tight">
                  {totalStudyMinutes} <span className="text-[10px] font-normal text-slate-400">মি.</span>
                </p>
              </div>
            </div>
          </div>

          {/* Mobile: Native App-Icon 5-Shortcut Row (Zero Outer Boxes, Zero Borders!) */}
          <div className="sm:hidden grid grid-cols-5 gap-1.5 pt-0.5">
            {quickLaunchItems.map((item) => {
              const Icon = item.icon;
              const iconBg =
                item.accent === "emerald"
                  ? "bg-emerald-500/15 text-emerald-400"
                  : item.accent === "amber"
                  ? "bg-amber-500/15 text-amber-400"
                  : item.accent === "teal"
                  ? "bg-teal-500/15 text-teal-400"
                  : item.accent === "cyan"
                  ? "bg-cyan-500/15 text-cyan-400"
                  : "bg-indigo-500/15 text-indigo-400";
              const shortLabel =
                item.accent === "emerald"
                  ? "পড়ুন"
                  : item.accent === "amber"
                  ? "এক্সাম"
                  : item.accent === "teal"
                  ? "ভল্ট"
                  : item.accent === "cyan"
                  ? "AI টিউটর"
                  : "ফোকাস";
              const inner = (
                <>
                  <span className={`w-12 h-12 rounded-2xl flex items-center justify-center ${iconBg}`}>
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-bold text-slate-300 mt-1.5 leading-none">
                    {shortLabel}
                  </span>
                </>
              );
              return item.to ? (
                <Link
                  key={item.title}
                  to={item.to}
                  onClick={() => soundService.playClick()}
                  className="py-1 flex flex-col items-center justify-center active:scale-90 transition-transform"
                >
                  {inner}
                </Link>
              ) : (
                <button
                  key={item.title}
                  type="button"
                  onClick={item.onClick}
                  className="py-1 flex flex-col items-center justify-center active:scale-90 transition-transform cursor-pointer"
                >
                  {inner}
                </button>
              );
            })}
          </div>

          {/* Desktop: Full 1-Tap Quick Launchpad */}
          <div className="hidden sm:grid sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {quickLaunchItems.map((item) => {
              const Icon = item.icon;
              const style = accentStyles[item.accent];
              const cardContent = (
                <>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="p-2 rounded-xl bg-slate-950/80 border border-slate-800/80 group-hover:scale-105 transition-transform">
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-[10px] font-bold text-slate-400 bg-slate-950/60 px-2 py-0.5 rounded-full border border-slate-800/80">
                      {item.badge}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-white truncate">
                        {item.title}
                      </h3>
                      <p className="text-[11px] text-slate-400 truncate">
                        {item.subtitle}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:translate-x-0.5 transition-transform shrink-0" />
                  </div>
                </>
              );

              return item.to ? (
                <Link
                  key={item.title}
                  to={item.to}
                  onClick={() => soundService.playClick()}
                  className={`group p-3 rounded-xl bg-gradient-to-br border transition-all active:scale-[0.97] ${style}`}
                >
                  {cardContent}
                </Link>
              ) : (
                <button
                  key={item.title}
                  type="button"
                  onClick={item.onClick}
                  className={`group text-left p-3 rounded-xl bg-gradient-to-br border transition-all active:scale-[0.97] ${style}`}
                >
                  {cardContent}
                </button>
              );
            })}
          </div>
        </div>

        {/* Non-PRO Student Plan & Live Free-Tier Quota Card */}
        {paywallEnabled && !isPaidPro && (
          <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-3 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
                  <Crown className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-black text-white">
                      {isTrial
                        ? `ফ্রি PRO ট্রায়াল চলছে (${daysLeft} দিন বাকি)`
                        : "আপনি ফ্রি টিয়ার প্ল্যানে আছেন"}
                    </h2>
                    {isPreviewFreeMode && (
                      <button
                        type="button"
                        onClick={togglePreviewFreeMode}
                        className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-[10px] font-black text-amber-400 hover:bg-amber-500/25 cursor-pointer"
                      >
                        প্রিভিউ বন্ধ করুন ×
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                    {isTrial
                      ? "ট্রায়াল চলাকালীন সব PRO অধ্যায়, মডেল টেস্ট, বস ফাইট ও ৩ডি ল্যাব আনলক আছে।"
                      : "ফ্রি লিমিট দিয়ে প্রস্তুতি শুরু করুন, আর সব অধ্যায় ও আনলিমিটেড মক টেস্টের জন্য PRO নিন।"}
                  </p>
                </div>
              </div>

              <Link
                to="/pricing"
                onClick={() => soundService.playClick()}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white preserve-white font-black text-xs flex items-center justify-center gap-1.5 shrink-0 shadow-md shadow-emerald-500/20 transition active:scale-95"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isTrial ? "PRO প্ল্যান দেখুন" : "PRO আনলক করুন"}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {!isPro && (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2.5 border-t border-slate-800 text-[11px]">
                <div className="px-2.5 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800/80 flex items-center justify-between gap-1">
                  <span className="text-slate-400">অধ্যায়/পত্র</span>
                  <span className="font-mono font-black text-emerald-400">
                    {freeLimits.chaptersPerPaper}টি
                  </span>
                </div>
                <div className="px-2.5 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800/80 flex items-center justify-between gap-1">
                  <span className="text-slate-400">প্রশ্ন ব্যাংক</span>
                  <span className="font-mono font-black text-emerald-400">
                    {freeLimits.dailyMcqLimit}টি
                  </span>
                </div>
                <div className="px-2.5 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800/80 flex items-center justify-between gap-1">
                  <span className="text-slate-400">মক টেস্ট</span>
                  <span className="font-mono font-black text-emerald-400">
                    {freeLimits.mockExamLimit}টি
                  </span>
                </div>
                <div className="px-2.5 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800/80 flex items-center justify-between gap-1">
                  <span className="text-slate-400">৩ডি মডেল</span>
                  <span className="font-mono font-black text-emerald-400">
                    {freeLimits.lab3dModelsLimit}টি
                  </span>
                </div>
                <div className="col-span-2 sm:col-span-1 px-2.5 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800/80 flex items-center justify-between gap-1">
                  <span className="text-slate-400">ডাউট/মাস</span>
                  <span className="font-mono font-black text-amber-400">
                    {monthlyDoubtsUsed}/{freeLimits.monthlyDoubtsLimit}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Minimal Mobile 2-Tab View Switcher (Borderless Soft Pill) */}
        <div className="lg:hidden grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-900/70">
          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              setMobileDashTab("today");
            }}
            className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              mobileDashTab === "today"
                ? "bg-emerald-500 text-slate-950 font-black shadow-sm"
                : "text-slate-400 hover:text-white"
            }`}
          >
            আজকের পড়া
          </button>
          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              setMobileDashTab("insights");
            }}
            className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              mobileDashTab === "insights"
                ? "bg-emerald-500 text-slate-950 font-black shadow-sm"
                : "text-slate-400 hover:text-white"
            }`}
          >
            অ্যানালাইসিস ও টুলস
          </button>
        </div>
      </header>

      {/* Morning Reminder Popup for remaining missions */}
      <MorningReminderPopup />

      {/* Pomodoro Focus Study Mode Modal */}
      <PomodoroStudyModal isOpen={showPomodoro} onClose={() => setShowPomodoro(false)} />

      {/* 2. Structured 2-Column Workspace (Desktop: side-by-side, Mobile: clean 2-tab minimal flow) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* Left Column */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-4 sm:space-y-5">
          {/* Core Today Study Flow (Visible in Mobile "today" tab & always on Desktop) */}
          <div className={`${mobileDashTab === "today" ? "block" : "hidden lg:block"} space-y-4 sm:space-y-5`}>
            <ResumeStudyHeroCard />
            <DailyHabitChecklist onStreakUpdate={handleStreakUpdate} />
            <AiChemistryTutorCard />
          </div>

          {/* Analytics & Learning Hub (Visible in Mobile "insights" tab & always on Desktop) */}
          <div className={`${mobileDashTab === "insights" ? "block" : "hidden lg:block"} space-y-4 sm:space-y-5`}>
            <ProgressLineGraph
              currentRank={currentRank}
              xp={xp}
              levelProgressPercent={levelProgressPercent}
              totalSolvedMCQ={totalSolvedMCQ}
              accuracyRate={accuracyRate}
              totalStudyMinutes={totalStudyMinutes}
              onOpenPomodoro={() => {
                soundService.playClick();
                setShowPomodoro(true);
              }}
            />

            {/* Section D: Smart Modular Learning Center (Segmented Tab Controller) */}
            <div className="space-y-3.5 pt-1">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs sm:text-sm font-black text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span>স্মার্ট লার্নিং ও অ্যানালাইসিস হাব</span>
              </h2>
            </div>

            {/* Segmented Tab Navigation Bar (Borderless) */}
            <div className="bg-slate-900/70 p-1 rounded-2xl grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setActiveHubTab("vault");
                }}
                className={`w-full flex items-center justify-center gap-1.5 sm:gap-2 py-2 sm:py-2.5 px-2 sm:px-3 rounded-xl text-xs sm:text-[13px] font-bold transition-all whitespace-nowrap min-h-[40px] active:scale-95 cursor-pointer ${
                  activeHubTab === "vault"
                    ? "bg-emerald-500/18 text-emerald-300 font-black"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 shrink-0" />
                <span className="sm:hidden">ভল্ট</span>
                <span className="hidden sm:inline whitespace-nowrap">ভল্ট ও টুলস</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setActiveHubTab("heatmap");
                }}
                className={`w-full flex items-center justify-center gap-1.5 sm:gap-2 py-2 sm:py-2.5 px-2 sm:px-3 rounded-xl text-xs sm:text-[13px] font-bold transition-all whitespace-nowrap min-h-[40px] active:scale-95 cursor-pointer ${
                  activeHubTab === "heatmap"
                    ? "bg-amber-500/18 text-amber-300 font-black"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Activity className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
                <span className="sm:hidden truncate">উইকনেস</span>
                <span className="hidden sm:inline whitespace-nowrap">উইকনেস অ্যানালাইসিস</span>
                {!canUseFeature("weaknessHeatmap") && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/35 text-[9px] font-black text-amber-300 shrink-0">
                    <Lock className="w-2.5 h-2.5" />
                    <span className="hidden sm:inline">PRO</span>
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setActiveHubTab("admission");
                }}
                className={`w-full flex items-center justify-center gap-1.5 sm:gap-2 py-2 sm:py-2.5 px-2 sm:px-3 rounded-xl text-xs sm:text-[13px] font-bold transition-all whitespace-nowrap min-h-[40px] active:scale-95 cursor-pointer ${
                  activeHubTab === "admission"
                    ? "bg-teal-500/18 text-teal-300 font-black"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Target className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-teal-400 shrink-0" />
                <span className="sm:hidden truncate">অ্যাডমিশন</span>
                <span className="hidden sm:inline whitespace-nowrap">অ্যাডমিশন স্পেশাল এজ</span>
              </button>
            </div>

            {/* Animated Tab Content with Smooth Height & Fluid Fade/Glide Transition */}
            <motion.div layout transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }} className="min-h-[260px]">
              <AnimatePresence mode="wait">
                {/* Tab 1 Content: Special Chemistry Vault Hub Shortcuts */}
                {activeHubTab === "vault" && (
                  <motion.div
                    key="vault"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2 px-1">
                      <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5 min-w-0 truncate">
                        <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span className="truncate">কেমিস্ট্রি পাওয়ার টুল ও রিভিশন ভল্ট</span>
                      </span>
                      <Link
                        to="/vault"
                        className="text-xs font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-0.5 shrink-0 whitespace-nowrap group"
                      >
                        <span className="sm:hidden">সব দেখুন</span>
                        <span className="hidden sm:inline">ভল্ট এক্সপ্লোর করুন</span>
                        <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </Link>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <Link
                        to="/vault?tab=reactions"
                        className="group p-3.5 rounded-2xl bg-slate-900/55 hover:bg-slate-900 transition-all flex flex-col justify-between gap-2.5 active:scale-[0.97]"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                            <Zap className="w-4 h-4" />
                          </span>
                          <span className="text-[10px] text-emerald-400/90 font-bold whitespace-nowrap">
                            ফ্লিপকার্ড
                          </span>
                        </div>
                        <div>
                          <h4 className="text-xs font-extrabold text-slate-100 group-hover:text-emerald-300 transition-colors leading-snug">
                            জৈব রসায়ন ফ্লিপকার্ড
                          </h4>
                          <p className="text-[10.5px] text-slate-400 mt-0.5 leading-snug line-clamp-1">
                            বিক্রিয়া ও মেকানিজম নোট
                          </p>
                        </div>
                      </Link>

                      <Link
                        to="/vault?tab=periodic"
                        className="group p-3.5 rounded-2xl bg-slate-900/55 hover:bg-slate-900 transition-all flex flex-col justify-between gap-2.5 active:scale-[0.97]"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="w-9 h-9 rounded-xl bg-teal-500/15 text-teal-400 flex items-center justify-center shrink-0">
                            <Atom className="w-4 h-4" />
                          </span>
                          <span className="text-[10px] text-teal-400/90 font-bold whitespace-nowrap">
                            ব্যতিক্রম
                          </span>
                        </div>
                        <div>
                          <h4 className="text-xs font-extrabold text-slate-100 group-hover:text-teal-300 transition-colors leading-snug">
                            পর্যায় সারণি
                          </h4>
                          <p className="text-[10.5px] text-slate-400 mt-0.5 leading-snug line-clamp-1">
                            Cr, Cu, N বনাম O অ্যালার্ট
                          </p>
                        </div>
                      </Link>

                      <Link
                        to="/vault?tab=formulas"
                        className="group p-3.5 rounded-2xl bg-slate-900/55 hover:bg-slate-900 transition-all flex flex-col justify-between gap-2.5 active:scale-[0.97]"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
                            <FileSpreadsheet className="w-4 h-4" />
                          </span>
                          <span className="text-[10px] text-amber-400/90 font-bold whitespace-nowrap">
                            ম্যাথ হ্যাকস
                          </span>
                        </div>
                        <div>
                          <h4 className="text-xs font-extrabold text-slate-100 group-hover:text-amber-300 transition-colors leading-snug">
                            ফর্মুলা ভল্ট
                          </h4>
                          <p className="text-[10.5px] text-slate-400 mt-0.5 leading-snug line-clamp-1">
                            বাফার, গ্যাস ও ফ্যারাডে সূত্র
                          </p>
                        </div>
                      </Link>

                      <Link
                        to="/exams?tab=mistakes"
                        className="group p-3.5 rounded-2xl bg-slate-900/55 hover:bg-slate-900 transition-all flex flex-col justify-between gap-2.5 active:scale-[0.97]"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="w-9 h-9 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center shrink-0">
                            <AlertCircle className="w-4 h-4" />
                          </span>
                          <span className="text-[10px] text-rose-400/90 font-mono font-bold whitespace-nowrap">
                            Leitner
                          </span>
                        </div>
                        <div>
                          <h4 className="text-xs font-extrabold text-slate-100 group-hover:text-rose-300 transition-colors leading-snug">
                            স্মার্ট মিস্টেক বক্স
                          </h4>
                          <p className="text-[10.5px] text-slate-400 mt-0.5 leading-snug line-clamp-1">
                            ১, ৩, ৭ ও ২১ দিনের রিভিশন
                          </p>
                        </div>
                      </Link>
                    </div>

                    {/* Printable A4 Cheat Sheet Quick Bar */}
                    <div className="p-4 rounded-2xl bg-gradient-to-r from-teal-950/40 via-slate-900 to-emerald-950/30 border border-teal-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start sm:items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-teal-500/15 border border-teal-500/30 text-teal-400 flex items-center justify-center shrink-0">
                          <FileSpreadsheet className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h5 className="text-xs sm:text-sm font-extrabold text-white leading-snug">
                            ওয়ান-ক্লিক A4 প্রিন্টযোগ্য চিটশিট
                          </h5>
                          <p className="text-[11px] text-slate-400 leading-relaxed mt-0.5">
                            পছন্দের অধ্যায় ও ফর্মুলা সিলেক্ট করে পরীক্ষার আগের রাতে পড়ার A4 শিট প্রিন্ট করুন
                          </p>
                        </div>
                      </div>
                      <Link
                        to="/vault"
                        className="w-full sm:w-auto px-4 py-2 rounded-xl bg-teal-500/20 border border-teal-500/40 text-teal-300 hover:bg-teal-500/30 font-bold text-xs shrink-0 flex items-center justify-center gap-1.5 transition-all active:scale-95"
                      >
                        <span>বানিয়ে নিন</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </motion.div>
                )}

                {/* Tab 2 Content: Weakness Heatmap */}
                {activeHubTab === "heatmap" && (
                  <motion.div
                    key="heatmap"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  >
                    {canUseFeature("weaknessHeatmap") ? (
                      <WeaknessHeatmapCard />
                    ) : (
                      <div className="relative rounded-2xl overflow-hidden border border-amber-500/25 bg-slate-950/70">
                        <div className="pointer-events-none select-none blur-[5px] opacity-40">
                          <WeaknessHeatmapCard />
                        </div>
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 bg-slate-950/60 backdrop-blur-[2px] space-y-3">
                          <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/35 text-amber-400 flex items-center justify-center">
                            <Lock className="w-5 h-5" />
                          </div>
                          <div className="space-y-1 max-w-sm">
                            <h3 className="text-sm font-black text-white">
                              অধ্যায়ভিত্তিক উইকনেস হিটম্যাপ (PRO)
                            </h3>
                            <p className="text-xs text-slate-300 leading-relaxed">
                              কোন অধ্যায়ে আপনার দুর্বলতা বেশি এবং কোথায় বেশি রিভিশন দরকার—তা অটোমেটিক ট্র্যাক করতে PRO আনলক করুন।
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              openUpgradeModal({
                                featureName: "উইকনেস হিটম্যাপ অ্যানালিটিক্স",
                                reason:
                                  "আপনার দুর্বল অধ্যায় ও টপিকগুলোর লাইভ হিটম্যাপ দেখতে ChemChamp PRO আনলক করুন।",
                              })
                            }
                            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white preserve-white font-black text-xs flex items-center gap-1.5 transition cursor-pointer shadow-md"
                          >
                            <Crown className="w-3.5 h-3.5" />
                            <span>হিটম্যাপ আনলক করুন</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}

                {/* Tab 3 Content: Admission Special Edge Matrix */}
                {activeHubTab === "admission" && (
                  <motion.div
                    key="admission"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <AdmissionEdgeCard totalSolved={totalSolvedMCQ} accuracy={accuracyRate} />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
          </div>
        </div>

        {/* Right Column (Companion Sidebar) */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-4 sm:space-y-5">
          {/* Morning Capsule stays in Today tab on mobile for quick daily practice */}
          <div className={mobileDashTab === "today" ? "block lg:hidden" : "hidden"}>
            <MorningCapsuleCard />
          </div>

          {/* Secondary Tools & Community (Visible in Mobile "insights" tab & always on Desktop) */}
          <div className={`${mobileDashTab === "insights" ? "block" : "hidden lg:block"} space-y-4 sm:space-y-5`}>
            {/* 1. Exam Target Countdown & Syllabus Pace */}
            <ExamCountdownBanner preferences={preferences} onEditPlan={openPlanEditor} />

            {/* 2. Morning Chemistry Micro-Capsule (Desktop placement) */}
            <div className="hidden lg:block">
              <MorningCapsuleCard />
            </div>

          {/* 3. 1v1 Quiz Battle Duel & Live Leaderboard Banner */}
          <Link
            to="/leaderboard"
            className="group block p-4 rounded-xl bg-gradient-to-r from-amber-950/40 via-slate-900 to-rose-950/30 border border-amber-500/30 hover:border-amber-500/50 shadow-md transition-all active:scale-[0.99]"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-md flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5 text-amber-400" /> লাইভ লিডারবোর্ড
              </span>
              <span className="text-[10px] text-rose-400 font-bold bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded-md flex items-center gap-1">
                <Swords className="w-3.5 h-3.5 text-rose-400" /> ১v১ কুইজ ব্যাটল
              </span>
            </div>
            <div className="flex items-center justify-between mt-2">
              <div>
                <h4 className="text-xs md:text-sm font-bold text-white group-hover:text-amber-300 transition-colors">
                  বন্ধুদের সাথে ১v১ কুইজ ডুয়েল ও র‍্যাংকিং
                </h4>
                <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                  হোয়াটসঅ্যাপে রুম কোড পাঠিয়ে ৫টি দ্রুত প্রশ্নের সরাসরি চ্যালেঞ্জ দিন!
                </p>
              </div>
              <span className="p-2 rounded-lg bg-amber-500/10 text-amber-400 group-hover:translate-x-1 transition-transform shrink-0 ml-2">
                <ChevronRight className="w-4 h-4" />
              </span>
            </div>
          </Link>

          {/* 3. Direct Teacher Doubt Box Assistant (Triggers Floating Doubt Modal) */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/30 border border-slate-800 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 group">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center shrink-0">
                <HelpCircle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs sm:text-sm font-extrabold text-white leading-snug">
                  শিক্ষকের কাছে ডাউট বক্স
                </h4>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                  খাতার ম্যাথ বা বিক্রিয়ার ছবি তুলে সরাসরি সাবমিট করুন। ভয়েস নোটে সমাধান মিলবে!
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                window.dispatchEvent(new CustomEvent("open-doubt-modal"));
              }}
              className="w-full sm:w-auto px-4 py-2.5 sm:py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shrink-0 flex items-center justify-center gap-1.5 shadow-sm transition-all active:scale-95 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>ডাউট পাঠান</span>
            </button>
          </div>

          {/* 5. Community Study Pulse */}
          <CoStudyCounter />

            {/* 6. Offline Practice Pack & Low-Bandwidth Mode */}
            <OfflineBandwidthWidget />
          </div>
        </div>
      </div>

      {/* Onboarding / Study Plan Edit Modal (Portaled to document.body, dead-centered with smooth motion) */}
      {createPortal(
        <AnimatePresence>
          {showPlanModal && (
            <motion.div
              key="plan-modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
              onClick={() => setShowPlanModal(false)}
            >
              <motion.div
                key="plan-modal-card"
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 40 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="bg-slate-900 border-t sm:border border-slate-800 rounded-t-[28px] sm:rounded-[24px] max-w-md w-full shadow-2xl relative overflow-hidden flex flex-col max-h-[90dvh]"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Mobile Drag Handle */}
                <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
                  <div className="w-10 h-1 rounded-full bg-slate-700/70" />
                </div>

                {/* Clean Header */}
                <div className="px-5 pt-2.5 sm:pt-4 pb-3.5 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                      <Target className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm sm:text-base font-black text-slate-50 truncate">
                        স্টাডি প্ল্যান কাস্টমাইজ
                      </h3>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">
                        লক্ষ্য, পেপার ফোকাস ও পড়ার সময়সীমা ঠিক করুন
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPlanModal(false)}
                    aria-label="বন্ধ করুন"
                    className="w-8 h-8 rounded-full bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-100 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleSavePlan} className="flex flex-col min-h-0 flex-1">
                  <div className="p-5 space-y-4 text-xs overflow-y-auto flex-1">
                    {/* Target Exam Segmented Control */}
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1.5">
                        টার্গেট পরীক্ষা
                      </label>
                      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800">
                        {[
                          { id: "HSC_26", label: "HSC 26" },
                          { id: "HSC_27", label: "HSC 27" },
                          { id: "Admission", label: "অ্যাডমিশন" },
                        ].map((item) => (
                          <button
                            type="button"
                            key={item.id}
                            onClick={() => {
                              soundService.playClick();
                              setPlanForm({ ...planForm, target: item.id });
                            }}
                            className={`h-9 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              planForm.target === item.id
                                ? "bg-emerald-500 text-slate-950 font-black shadow-sm"
                                : "text-slate-400 hover:text-slate-100"
                            }`}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Paper Focus Segmented Control */}
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1.5">
                        পেপার ফোকাস
                      </label>
                      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800">
                        {[
                          { id: "paper1", label: "১ম পত্র" },
                          { id: "paper2", label: "২য় পত্র" },
                          { id: "both", label: "উভয় পত্র" },
                        ].map((p) => (
                          <button
                            type="button"
                            key={p.id}
                            onClick={() => {
                              soundService.playClick();
                              setPlanForm({ ...planForm, paper: p.id });
                            }}
                            className={`h-9 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              planForm.paper === p.id
                                ? "bg-emerald-500 text-slate-950 font-black shadow-sm"
                                : "text-slate-400 hover:text-slate-100"
                            }`}
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Daily Study Time Chips (Zero awkward native dropdown) */}
                    <div>
                      <label className="text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-emerald-400" />
                        <span>দৈনিক পড়ার সময়</span>
                      </label>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[
                          { val: "30", label: "৩০ মি." },
                          { val: "45", label: "৪৫ মি." },
                          { val: "60", label: "১ ঘণ্টা" },
                          { val: "120", label: "২ ঘণ্টা" },
                        ].map((opt) => {
                          const active = String(planForm.dailyGoalMinutes) === opt.val;
                          return (
                            <button
                              type="button"
                              key={opt.val}
                              onClick={() => {
                                soundService.playClick();
                                setPlanForm({ ...planForm, dailyGoalMinutes: opt.val });
                              }}
                              className={`h-9 rounded-xl text-xs font-bold border transition-all cursor-pointer active:scale-95 ${
                                active
                                  ? "bg-emerald-500/15 border-emerald-500 text-emerald-400 font-black"
                                  : "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700"
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Deadline Days Chips */}
                    <div>
                      <label className="text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                        <CalendarClock className="w-3.5 h-3.5 text-teal-400" />
                        <span>সিলেবাস শেষের সময়সীমা</span>
                      </label>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[
                          { val: "45", label: "৪৫ দিন" },
                          { val: "60", label: "৬০ দিন" },
                          { val: "90", label: "৯০ দিন" },
                          { val: "120", label: "১২০ দিন" },
                        ].map((opt) => {
                          const active = String(planForm.deadlineDays) === opt.val;
                          return (
                            <button
                              type="button"
                              key={opt.val}
                              onClick={() => {
                                soundService.playClick();
                                setPlanForm({ ...planForm, deadlineDays: opt.val });
                              }}
                              className={`h-9 rounded-xl text-xs font-bold border transition-all cursor-pointer active:scale-95 ${
                                active
                                  ? "bg-teal-500/15 border-teal-500 text-teal-400 font-black"
                                  : "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700"
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Live Plan Summary Preview */}
                    <div className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-400 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span>মোট স্টাডি প্ল্যান</span>
                      </span>
                      <span className="text-xs font-black text-emerald-400">
                        ~{Math.round((Number(planForm.dailyGoalMinutes || 45) * Number(planForm.deadlineDays || 90)) / 60)} ঘণ্টা ({planForm.deadlineDays} দিনে)
                      </span>
                    </div>
                  </div>

                  {/* Sticky Safe-Area Footer */}
                  <div className="px-5 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:pb-4 border-t border-slate-800 bg-slate-900 shrink-0">
                    <button
                      type="submit"
                      className="w-full h-11 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm rounded-xl transition-all shadow-md shadow-emerald-500/15 flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>প্ল্যান আপডেট করুন</span>
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Share Weekly Report Card Modal (PRD Module 1 - Portaled to document.body) */}
      {createPortal(
        <AnimatePresence>
          {showShareModal && (
            <motion.div
              key="share-modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
              onClick={() => setShowShareModal(false)}
            >
              <motion.div
                key="share-modal-card"
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 40 }}
                transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                className="bg-slate-900 border-t sm:border border-slate-800 rounded-t-3xl sm:rounded-2xl p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:pb-5 max-w-sm w-full shadow-2xl relative"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="sm:hidden w-10 h-1 rounded-full bg-slate-700 mx-auto mb-3" />
                <button
                  type="button"
                  onClick={() => setShowShareModal(false)}
                  className="absolute top-4 right-4 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>

                <div className="text-center mb-4">
                  <span className="text-4xl">🏆</span>
                  <h3 className="text-base font-bold text-white mt-2">
                    শেয়ারযোগ্য সাপ্তাহিক রিপোর্ট কার্ড
                  </h3>
                  <p className="text-xs text-slate-400">
                    ফেসবুক বা হোয়াটসঅ্যাপে আপনার প্রস্তুতির অগ্রগতি শেয়ার করুন
                  </p>
                </div>

                <div className="bg-gradient-to-br from-slate-950 via-slate-950 to-emerald-950/30 border border-emerald-500/30 rounded-xl p-4 mb-4 space-y-2.5 text-xs shadow-inner">
                  <div className="flex justify-between text-slate-300 border-b border-slate-800/80 pb-2">
                    <span>শিক্ষার্থী:</span>
                    <strong className="text-white">{user?.displayName || profile?.name || "Student"}</strong>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>টার্গেট ব্যাচ:</span>
                    <strong className="text-teal-300">
                      {preferences.target?.replace("_", " ")}
                    </strong>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>ডেইলি স্ট্রিক স্কোর:</span>
                    <strong className="text-amber-400">🔥 {streakCount} দিন</strong>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>বর্তমান RPG পদবি:</span>
                    <strong className="text-emerald-400">
                      ⚔️ {currentRank.title} ({xp} XP)
                    </strong>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>MCQ নির্ভুলতা:</span>
                    <strong className="text-teal-400">
                      {accuracyRate}% এক্যুরেসি ({totalSolvedMCQ}টি সমাধান)
                    </strong>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>ফোকাস স্টাডি সময়:</span>
                    <strong className="text-purple-400">{totalStudyMinutes} মিনিট</strong>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() => handleShareSocial("whatsapp")}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 rounded-xl text-xs transition-all"
                  >
                    WhatsApp শেয়ার 💬
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShareSocial("facebook")}
                    className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 rounded-xl text-xs transition-all"
                  >
                    Facebook শেয়ার 📘
                  </button>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => handleShareSocial("copy")}
                    className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2 rounded-xl text-xs transition-all shadow-md shadow-emerald-500/20 flex items-center justify-center gap-1.5"
                  >
                    {copiedReport ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedReport ? "রিপোর্ট কপি হয়েছে!" : "রিপোর্ট কপি / শেয়ার করুন 📲"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowShareModal(false)}
                    className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold py-2 rounded-xl text-xs transition-all"
                  >
                    বন্ধ করুন
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}

