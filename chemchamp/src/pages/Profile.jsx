import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useAuth, getRpgRankInfo, isSyntheticPhoneEmail, formatAccountIdentifier } from "../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import Seo from "../components/common/Seo";
import ThemeToggle from "../components/common/ThemeToggle";
import { SkeletonList } from "../components/common/SkeletonLoader";
import {
  LayoutGrid,
  Pencil,
  LogOut,
  Flame,
  Award,
  Camera,
  HelpCircle,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  MessageSquare,
  Clock,
  Sparkles,
  Settings,
  Volume2,
  VolumeX,
  Bell,
  BellRing,
  BookOpen,
  ChevronRight,
  Save,
  RefreshCw,
  Copy,
  Check,
  Trash2,
  Target,
  AlertCircle,
  FileCheck2,
  ArrowUpRight,
  RotateCcw,
  GraduationCap,
  Timer,
  CheckSquare,
  Zap,
} from "lucide-react";
import { db } from "../services/firebase";
import { collection, query, where, getDocs, limit } from "firebase/firestore";
import KaTeXMath from "../components/common/KaTeXMath";
import { soundService } from "../services/soundService";
import { notificationService } from "../services/notificationService";
import { cacheService } from "../services/cacheService";
import { examHistoryService } from "../services/examHistoryService";
import { mistakeService } from "../services/mistakeService";

const PRESET_AVATARS = ["🧪", "👩‍🔬", "👨‍🔬", "⚡", "🧬", "🪐", "🏆", "⚗️"];

const TARGET_BATCH_OPTIONS = [
  { id: "HSC_26", label: "HSC 26" },
  { id: "HSC_27", label: "HSC 27" },
  { id: "Admission", label: "অ্যাডমিশন" },
];

const PAPER_FOCUS_OPTIONS = [
  { id: "paper1", label: "১ম পত্র" },
  { id: "paper2", label: "২য় পত্র" },
  { id: "both", label: "উভয় পত্র" },
];

const BD_PHONE_REGEX = /^(?:\+?88)?01[3-9]\d{8}$/;

function BentoXpRing({ percent = 0, xp = 0, size = 84 }) {
  const stroke = 7;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.max(0, Math.min(100, percent)) / 100) * circ;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-slate-800/80"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#bentoXpGrad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          className="transition-all duration-700"
        />
        <defs>
          <linearGradient id="bentoXpGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-none">
        <span className="text-base font-black text-slate-50">{percent}%</span>
        <span className="text-[9.5px] font-bold text-slate-400 mt-0.5">{xp} XP</span>
      </div>
    </div>
  );
}

export default function Profile() {
  const { user, profile, syncUserProfile, logout } = useAuth();
  const navigate = useNavigate();

  // Active Bento View: "bento" | "edit" | "doubts" | "settings"
  const [activeView, setActiveView] = useState("bento");

  // Editable Profile State
  const [displayName, setDisplayName] = useState(
    profile?.displayName || profile?.name || user?.displayName || ""
  );
  const [collegeInput, setCollegeInput] = useState(profile?.college || "");
  const [phoneInput, setPhoneInput] = useState(profile?.phone || "");
  const [selectedAvatar, setSelectedAvatar] = useState(profile?.avatar || "🧪");
  const [targetBatch, setTargetBatch] = useState(
    profile?.preferences?.target || "HSC_26"
  );
  const [paperFocus, setPaperFocus] = useState(
    profile?.preferences?.paper || "both"
  );
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(
    String(profile?.preferences?.dailyGoalMinutes || 45)
  );
  const [deadlineDays, setDeadlineDays] = useState(
    String(profile?.preferences?.deadlineDays || 90)
  );

  const [savingProfile, setSavingProfile] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState(null);

  // Settings State
  const [soundEnabled, setSoundEnabled] = useState(() =>
    soundService.isSoundEnabled()
  );
  const [notifPermission, setNotifPermission] = useState(() =>
    notificationService.getPermission()
  );
  const [copiedUid, setCopiedUid] = useState(false);
  const [cacheClearedMsg, setCacheClearedMsg] = useState(false);

  // Doubt History
  const [myDoubts, setMyDoubts] = useState([]);
  const [loadingDoubts, setLoadingDoubts] = useState(false);
  const [doubtError, setDoubtError] = useState("");
  const [doubtFilter, setDoubtFilter] = useState("all");

  // Logout Modal
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const resetFormFromProfile = useCallback(() => {
    setDisplayName(profile?.displayName || profile?.name || user?.displayName || "");
    setCollegeInput(profile?.college || "");
    setPhoneInput(profile?.phone || "");
    setSelectedAvatar(profile?.avatar || "🧪");
    setTargetBatch(profile?.preferences?.target || "HSC_26");
    setPaperFocus(profile?.preferences?.paper || "both");
    setDailyGoalMinutes(String(profile?.preferences?.dailyGoalMinutes || 45));
    setDeadlineDays(String(profile?.preferences?.deadlineDays || 90));
    setSaveFeedback(null);
  }, [profile, user?.displayName]);

  useEffect(() => {
    if (profile) resetFormFromProfile();
  }, [profile, resetFormFromProfile]);

  const hasUnsavedChanges = useMemo(() => {
    const baseName = profile?.displayName || profile?.name || user?.displayName || "";
    const baseCollege = profile?.college || "";
    const basePhone = profile?.phone || "";
    const baseAvatar = profile?.avatar || "🧪";
    const baseTarget = profile?.preferences?.target || "HSC_26";
    const basePaper = profile?.preferences?.paper || "both";
    const baseGoal = String(profile?.preferences?.dailyGoalMinutes || 45);
    const baseDeadline = String(profile?.preferences?.deadlineDays || 90);

    return (
      displayName.trim() !== baseName.trim() ||
      collegeInput.trim() !== baseCollege.trim() ||
      phoneInput.trim() !== basePhone.trim() ||
      selectedAvatar !== baseAvatar ||
      targetBatch !== baseTarget ||
      paperFocus !== basePaper ||
      dailyGoalMinutes !== baseGoal ||
      deadlineDays !== baseDeadline
    );
  }, [
    profile,
    user?.displayName,
    displayName,
    collegeInput,
    phoneInput,
    selectedAvatar,
    targetBatch,
    paperFocus,
    dailyGoalMinutes,
    deadlineDays,
  ]);

  // Real Aggregated Performance Data
  const {
    streak,
    xp,
    rankInfo,
    progressPercent,
    totalSolvedMCQ,
    accuracyRate,
    totalStudyMinutes,
    examsTaken,
    paper1Progress,
    paper2Progress,
    recentExams,
    mistakesCount,
    isAdmin,
  } = useMemo(() => {
    const uid = user?.uid || "guest";
    const history = examHistoryService.getHistory(uid);
    const localStats = examHistoryService.getStats(uid);
    const mistakes = mistakeService.getLocalMistakes(uid);

    const resolvedStreak =
      Number(profile?.streakCount ?? profile?.gamification?.streakCount ?? 0) || 1;
    const resolvedXp = Math.max(
      Number(profile?.gamification?.currentXP ?? 0),
      localStats.totalXpEarned
    );
    const rank = getRpgRankInfo(resolvedXp);
    const xpInTier = Math.max(0, resolvedXp - rank.minXp);
    const tierRange = Math.max(1, rank.nextXp - rank.minXp);
    const pct = Math.min(100, Math.round((xpInTier / tierRange) * 100));

    const solved = Math.max(
      Number(profile?.stats?.totalSolvedMCQ ?? 0),
      localStats.totalQuestionsAnswered
    );
    const exams = Math.max(
      Number(profile?.stats?.examsTaken ?? 0),
      localStats.totalExams
    );
    const acc =
      localStats.totalExams > 0
        ? localStats.averageAccuracy
        : Number(profile?.stats?.accuracyRate ?? 0);

    const examMinutes = Math.round(
      history.reduce((sum, h) => sum + (Number(h.timeTakenSeconds) || 0), 0) / 60
    );
    const studyMins = Math.max(
      Number(profile?.stats?.totalStudyMinutes ?? 0),
      examMinutes
    );

    const p1Exams = history.filter((h) => Number(h.paper) === 1);
    const p2Exams = history.filter((h) => Number(h.paper) === 2);
    const completedTopics = Array.isArray(profile?.completedTopics)
      ? profile.completedTopics
      : [];
    const p1Topics = completedTopics.filter(
      (id) => String(id).includes("p1") || String(id).includes("1st")
    ).length;
    const p2Topics = completedTopics.filter(
      (id) => String(id).includes("p2") || String(id).includes("2nd")
    ).length;

    const p1AvgAcc = p1Exams.length
      ? Math.round(
          p1Exams.reduce((s, h) => s + (Number(h.accuracy) || 0), 0) / p1Exams.length
        )
      : 0;
    const p2AvgAcc = p2Exams.length
      ? Math.round(
          p2Exams.reduce((s, h) => s + (Number(h.accuracy) || 0), 0) / p2Exams.length
        )
      : 0;

    const p1Pct = Math.min(
      100,
      Math.max(
        Number(profile?.stats?.paper1Progress ?? 0),
        p1Topics > 0 ? Math.min(100, p1Topics * 8) : 0,
        p1Exams.length > 0
          ? Math.min(100, Math.round(p1Exams.length * 14 + p1AvgAcc * 0.25))
          : 0
      )
    );
    const p2Pct = Math.min(
      100,
      Math.max(
        Number(profile?.stats?.paper2Progress ?? 0),
        p2Topics > 0 ? Math.min(100, p2Topics * 8) : 0,
        p2Exams.length > 0
          ? Math.min(100, Math.round(p2Exams.length * 14 + p2AvgAcc * 0.25))
          : 0
      )
    );

    return {
      streak: resolvedStreak,
      xp: resolvedXp,
      rankInfo: rank,
      progressPercent: pct,
      totalSolvedMCQ: solved,
      accuracyRate: acc,
      totalStudyMinutes: studyMins,
      examsTaken: exams,
      paper1Progress: p1Pct,
      paper2Progress: p2Pct,
      recentExams: history.slice(0, 4),
      mistakesCount: mistakes.length,
      isAdmin: profile?.role === "admin",
    };
  }, [profile, user?.uid]);

  // Fetch student's submitted doubts
  const fetchMyDoubts = useCallback(
    async (forceRefresh = false) => {
      if (!user?.uid) return;
      setLoadingDoubts(true);
      setDoubtError("");
      try {
        const cacheKey = `user_doubts_${user.uid}`;
        if (!forceRefresh) {
          const cached = await cacheService.get(cacheKey);
          if (Array.isArray(cached)) {
            setMyDoubts(cached);
            setLoadingDoubts(false);
            return;
          }
        }
        const q = query(
          collection(db, "doubtBox"),
          where("studentUid", "==", user.uid),
          limit(25)
        );
        const snap = await getDocs(q);
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        setMyDoubts(list);
        await cacheService.set(cacheKey, list, 10 * 60 * 1000);
      } catch (err) {
        console.warn("Could not fetch user doubts:", err);
        setDoubtError("ডাউট হিস্টোরি লোড করা যায়নি। পুনরায় চেষ্টা করুন।");
      } finally {
        setLoadingDoubts(false);
      }
    },
    [user?.uid]
  );

  useEffect(() => {
    fetchMyDoubts(false);
  }, [fetchMyDoubts]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    soundService.playClick();
    setSaveFeedback(null);

    const trimmedName = displayName.trim();
    const trimmedPhone = phoneInput.trim();
    const trimmedCollege = collegeInput.trim();

    if (trimmedName.length < 2) {
      setSaveFeedback({
        type: "error",
        text: "অনুগ্রহ করে কমপক্ষে ২ অক্ষরের সঠিক নাম লিখুন।",
      });
      return;
    }

    if (trimmedPhone && !BD_PHONE_REGEX.test(trimmedPhone.replace(/[\s-]/g, ""))) {
      setSaveFeedback({
        type: "error",
        text: "সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।",
      });
      return;
    }

    setSavingProfile(true);
    try {
      const updatedPreferences = {
        ...(profile?.preferences || {}),
        target: targetBatch,
        paper: paperFocus,
        dailyGoalMinutes: Number(dailyGoalMinutes),
        deadlineDays: Number(deadlineDays),
      };

      await syncUserProfile({
        name: trimmedName,
        displayName: trimmedName,
        college: trimmedCollege,
        phone: trimmedPhone,
        avatar: selectedAvatar,
        preferences: updatedPreferences,
      });

      try {
        localStorage.removeItem(`chemchamp_deadline_${targetBatch}_${deadlineDays}`);
      } catch {
        // ignore
      }

      setSaveFeedback({
        type: "success",
        text: "প্রোফাইল ও লক্ষ্য সফলভাবে সংরক্ষিত হয়েছে!",
      });
      setTimeout(() => setSaveFeedback(null), 3500);
    } catch (err) {
      console.error("Failed to save profile:", err);
      setSaveFeedback({
        type: "error",
        text: "সংরক্ষণ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleToggleSound = () => {
    const nextState = soundService.toggleSound();
    setSoundEnabled(nextState);
    if (nextState) soundService.playClick();
  };

  const handleToggleNotif = async () => {
    soundService.playClick();
    if (notifPermission !== "granted") {
      const granted = await notificationService.requestPermission();
      setNotifPermission(granted ? "granted" : "denied");
    } else {
      notificationService.sendNotification(
        "রিমাইন্ডার সক্রিয় আছে! 🔔",
        "প্রতিদিন সন্ধ্যা ও সকালে আপনার স্টাডি রিমাইন্ডার পৌঁছে যাবে।"
      );
    }
  };

  const handleCopyUid = async () => {
    if (!user?.uid) return;
    soundService.playClick();
    try {
      await navigator.clipboard.writeText(user.uid);
      setCopiedUid(true);
      setTimeout(() => setCopiedUid(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleClearCache = async () => {
    soundService.playClick();
    try {
      if (user?.uid) {
        await cacheService.remove?.(`user_doubts_${user.uid}`);
      }
      setCacheClearedMsg(true);
      await fetchMyDoubts(true);
      setTimeout(() => setCacheClearedMsg(false), 2500);
    } catch {
      // ignore
    }
  };

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    await logout();
    navigate("/login", { replace: true });
  };

  const badgesList = useMemo(
    () => [
      {
        id: "badge_novice",
        title: "টেস্ট টিউব নভিস",
        subtitle: "প্ল্যাটফর্মে যাত্রা শুরু",
        icon: "🧪",
        unlocked: true,
        pct: 100,
        progress: "সম্পন্ন",
      },
      {
        id: "badge_catalyst",
        title: "ক্যাটালিস্ট ট্রেইনি",
        subtitle: "২০০+ XP অর্জন",
        icon: "⚡",
        unlocked: xp >= 200,
        pct: Math.min(100, Math.round((xp / 200) * 100)),
        progress: `${Math.min(200, xp)}/200 XP`,
      },
      {
        id: "badge_reaction",
        title: "রিঅ্যাকশন মাস্টার",
        subtitle: "৫০০+ XP অর্জন",
        icon: "⚗️",
        unlocked: xp >= 500,
        pct: Math.min(100, Math.round((xp / 500) * 100)),
        progress: `${Math.min(500, xp)}/500 XP`,
      },
      {
        id: "badge_nobel",
        title: "নোবেল লরিয়েট",
        subtitle: "১০০০+ XP সর্বোচ্চ স্তর",
        icon: "🏆",
        unlocked: xp >= 1000,
        pct: Math.min(100, Math.round((xp / 1000) * 100)),
        progress: `${Math.min(1000, xp)}/1000 XP`,
      },
      {
        id: "badge_streak_3",
        title: "স্ট্রিক অন ফায়ার",
        subtitle: "টানা ৩ দিন পড়াশোনা",
        icon: "🔥",
        unlocked: streak >= 3,
        pct: Math.min(100, Math.round((streak / 3) * 100)),
        progress: `${Math.min(3, streak)}/3 দিন`,
      },
      {
        id: "badge_streak_7",
        title: "স্ট্রিক লেজেন্ড",
        subtitle: "টানা ৭ দিন স্ট্রিক",
        icon: "🌟",
        unlocked: streak >= 7,
        pct: Math.min(100, Math.round((streak / 7) * 100)),
        progress: `${Math.min(7, streak)}/7 দিন`,
      },
      {
        id: "badge_accuracy",
        title: "স্নাইপার এক্যুরেসি",
        subtitle: "৮৫%+ গড় নির্ভুলতা",
        icon: "🎯",
        unlocked: accuracyRate >= 85 && totalSolvedMCQ >= 10,
        pct: Math.min(100, Math.round((accuracyRate / 85) * 100)),
        progress: `${accuracyRate}%/85%`,
      },
      {
        id: "badge_focus",
        title: "ডিপ ফোকাস",
        subtitle: "৩০+ মিনিট স্টাডি",
        icon: "⏱️",
        unlocked: totalStudyMinutes >= 30,
        pct: Math.min(100, Math.round((totalStudyMinutes / 30) * 100)),
        progress: `${Math.min(30, totalStudyMinutes)}/30 মি.`,
      },
    ],
    [xp, streak, accuracyRate, totalSolvedMCQ, totalStudyMinutes]
  );

  const unlockedBadgesCount = badgesList.filter((b) => b.unlocked).length;
  const resolvedDoubtsCount = myDoubts.filter(
    (d) => d.status === "resolved" || Boolean(d.teacherReply)
  ).length;
  const pendingDoubtsCount = myDoubts.length - resolvedDoubtsCount;

  const filteredDoubts = useMemo(() => {
    return myDoubts.filter((item) => {
      const isResolved = item.status === "resolved" || Boolean(item.teacherReply);
      if (doubtFilter === "resolved") return isResolved;
      if (doubtFilter === "pending") return !isResolved;
      return true;
    });
  }, [myDoubts, doubtFilter]);

  const VIEW_PILLS = [
    {
      id: "bento",
      label: "ওভারভিউ",
      mobileLabel: "ওভারভিউ",
      sub: "স্ট্যাট ও ব্যাজ",
      icon: LayoutGrid,
      badge: null,
    },
    {
      id: "edit",
      label: "এডিট প্রোফাইল",
      mobileLabel: "এডিট",
      sub: "নাম ও লক্ষ্য",
      icon: Pencil,
      dot: hasUnsavedChanges,
      badge: null,
    },
    {
      id: "doubts",
      label: "ডাউট বক্স",
      mobileLabel: "ডাউট",
      sub: `${myDoubts.length}টি প্রশ্ন`,
      icon: MessageSquare,
      badge: myDoubts.length > 0 ? String(myDoubts.length) : null,
    },
    {
      id: "settings",
      label: "সেটিংস",
      mobileLabel: "সেটিংস",
      sub: "থিম ও অ্যাকাউন্ট",
      icon: Settings,
      badge: null,
    },
  ];

  const paperLabel =
    paperFocus === "paper1"
      ? "১ম পত্র"
      : paperFocus === "paper2"
      ? "২য় পত্র"
      : "উভয় পত্র";

  return (
    <div className="text-slate-100 pb-24 md:pb-14 pt-3 md:pt-6 px-3.5 sm:px-6 lg:px-8 max-w-6xl mx-auto w-full space-y-4 sm:space-y-5">
      <Seo title="প্রোফাইল" noindex />

      {/* ==================== TOP BENTO HERO ROW (Always Scannable) ==================== */}
      <section className="grid grid-cols-12 gap-3 sm:gap-4">
        {/* BENTO TILE 1: Identity & Quick Actions (6 cols on desktop, full on mobile) */}
        <div className="col-span-12 lg:col-span-6 rounded-[24px] bg-slate-900 border border-slate-800 p-5 sm:p-6 shadow-sm relative overflow-hidden flex flex-col justify-between gap-4">
          <div className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-emerald-500/10 blur-3xl" />

          <div className="flex items-start justify-between gap-3 relative">
            <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
              <div className="w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-[20px] bg-gradient-to-br from-emerald-500/20 to-teal-500/15 border border-emerald-500/30 flex items-center justify-center text-3xl shrink-0 overflow-hidden shadow-sm">
                {user?.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={displayName || "User"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{selectedAvatar}</span>
                )}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-lg sm:text-xl font-black text-slate-50 tracking-tight truncate">
                    {displayName || "কেমিস্ট্রি শিক্ষার্থী"}
                  </h1>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                    PRO
                  </span>
                </div>
                <p className="text-xs text-slate-400 truncate mt-0.5">
                  {collegeInput || "কলেজ যুক্ত করা হয়নি"}
                </p>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  {formatAccountIdentifier(user?.email, profile?.phone)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                setActiveView(activeView === "edit" ? "bento" : "edit");
              }}
              aria-label="প্রোফাইল এডিট করুন"
              className="w-9 h-9 rounded-xl bg-slate-950 border border-slate-800 hover:border-emerald-500/50 text-slate-300 hover:text-emerald-400 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
            </button>
          </div>

          {/* Bottom Tags + Quick Links */}
          <div className="flex items-center justify-between gap-2 flex-wrap pt-3 border-t border-slate-800/80 relative">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-bold text-emerald-400">
                {targetBatch.replace("_", " ")}
              </span>
              <span className="px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-bold text-slate-300">
                {paperLabel}
              </span>
              <span className="px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-bold text-teal-400">
                দৈনিক {dailyGoalMinutes} মি.
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {isAdmin && (
                <Link
                  to="/admin"
                  className="px-2.5 py-1 rounded-xl bg-amber-500/15 text-amber-400 text-[11px] font-bold flex items-center gap-1"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>অ্যাডমিন</span>
                </Link>
              )}
              <Link
                to="/dashboard"
                className="px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-200 text-[11px] font-bold flex items-center gap-0.5 transition-colors"
              >
                <span>ড্যাশবোর্ড</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
              </Link>
            </div>
          </div>
        </div>

        {/* BENTO TILE 2: Circular XP & Rank Progress Ring (3 cols desktop, 6 cols mobile) */}
        <div className="col-span-6 lg:col-span-3 rounded-[24px] bg-slate-900 border border-slate-800 p-4 sm:p-5 shadow-sm flex flex-col items-center justify-between text-center gap-2.5">
          <div className="w-full flex items-center justify-between text-[10.5px] font-bold">
            <span className="text-slate-400">র‍্যাংক লেভেল</span>
            <span className="px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-400">
              {rankInfo.levelBn}
            </span>
          </div>

          <BentoXpRing percent={progressPercent} xp={xp} size={88} />

          <div className="w-full">
            <p className="text-xs sm:text-sm font-black text-slate-50 truncate">
              {rankInfo.title}
            </p>
            <p className="text-[10.5px] text-slate-400 truncate mt-0.5">
              পরবর্তী: {rankInfo.nextXp} XP
            </p>
          </div>
        </div>

        {/* BENTO TILE 3: Streak + Accuracy Split Bento (3 cols desktop, 6 cols mobile) */}
        <div className="col-span-6 lg:col-span-3 grid grid-rows-2 gap-3 sm:gap-4">
          <div className="rounded-[22px] bg-slate-900 border border-slate-800 px-4 py-3.5 shadow-sm flex items-center justify-between gap-2">
            <div>
              <span className="text-[10.5px] font-bold text-slate-400 block">
                স্টাডি স্ট্রিক
              </span>
              <span className="text-xl sm:text-2xl font-black text-amber-400 leading-tight">
                {streak} দিন
              </span>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5 fill-amber-400" />
            </div>
          </div>

          <div className="rounded-[22px] bg-slate-900 border border-slate-800 px-4 py-3.5 shadow-sm flex items-center justify-between gap-2">
            <div>
              <span className="text-[10.5px] font-bold text-slate-400 block">
                গড় নির্ভুলতা
              </span>
              <span className="text-xl sm:text-2xl font-black text-emerald-400 leading-tight">
                {accuracyRate > 0 ? `${accuracyRate}%` : "০%"}
              </span>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5" />
            </div>
          </div>
        </div>
      </section>

      {/* ==================== BENTO 4-TILE NAVIGATION DOCK (Zero Overflow on Mobile) ==================== */}
      <nav
        aria-label="প্রোফাইল সেকশন"
        className="grid grid-cols-4 gap-2 sm:gap-3"
      >
        {VIEW_PILLS.map((pill) => {
          const Icon = pill.icon;
          const active = activeView === pill.id;
          return (
            <button
              key={pill.id}
              type="button"
              onClick={() => {
                soundService.playClick();
                setActiveView(pill.id);
              }}
              className={`relative rounded-2xl sm:rounded-[20px] p-2.5 sm:px-4 sm:py-3 border transition-all cursor-pointer active:scale-95 flex flex-col sm:flex-row items-center sm:items-center justify-center sm:justify-start gap-1.5 sm:gap-3 text-center sm:text-left shadow-sm ${
                active
                  ? "bg-emerald-500/12 border-emerald-500/60 shadow-emerald-500/10"
                  : "bg-slate-900 border-slate-800 hover:border-slate-700"
              }`}
            >
              <div
                className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  active
                    ? "bg-emerald-500 text-slate-950"
                    : "bg-slate-950 border border-slate-800 text-slate-400"
                }`}
              >
                <Icon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                {pill.badge && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-slate-950 text-[9.5px] font-black flex items-center justify-center shadow">
                    {pill.badge}
                  </span>
                )}
                {pill.dot && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-slate-900" />
                )}
              </div>

              <div className="min-w-0">
                <span
                  className={`block text-[11px] sm:text-[13px] font-extrabold truncate leading-tight ${
                    active ? "text-emerald-400" : "text-slate-200"
                  }`}
                >
                  <span className="sm:hidden">{pill.mobileLabel}</span>
                  <span className="hidden sm:inline">{pill.label}</span>
                </span>
                <span className="hidden sm:block text-[10.5px] text-slate-400 truncate mt-0.5">
                  {pill.sub}
                </span>
              </div>
            </button>
          );
        })}
      </nav>

      {/* ==================== VIEW 1: BENTO OVERVIEW MOSAIC ==================== */}
      {activeView === "bento" && (
        <div className="grid grid-cols-12 gap-3 sm:gap-4 animate-in fade-in duration-200">
          {/* 4 Compact Stat Bento Chips (Full 12-col row, 2x2 on mobile) */}
          <div className="col-span-6 sm:col-span-3 rounded-[22px] bg-slate-900 border border-slate-800 p-4 shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/12 text-emerald-400 flex items-center justify-center shrink-0">
              <CheckSquare className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10.5px] font-semibold text-slate-400 block truncate">
                সমাধান MCQ
              </span>
              <span className="text-lg font-black text-slate-50">{totalSolvedMCQ} টি</span>
            </div>
          </div>

          <div className="col-span-6 sm:col-span-3 rounded-[22px] bg-slate-900 border border-slate-800 p-4 shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/12 text-purple-400 flex items-center justify-center shrink-0">
              <Timer className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10.5px] font-semibold text-slate-400 block truncate">
                ফোকাস সময়
              </span>
              <span className="text-lg font-black text-slate-50">{totalStudyMinutes} মি.</span>
            </div>
          </div>

          <div className="col-span-6 sm:col-span-3 rounded-[22px] bg-slate-900 border border-slate-800 p-4 shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/12 text-amber-400 flex items-center justify-center shrink-0">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10.5px] font-semibold text-slate-400 block truncate">
                মক এক্সাম
              </span>
              <span className="text-lg font-black text-slate-50">{examsTaken} টি</span>
            </div>
          </div>

          <div className="col-span-6 sm:col-span-3 rounded-[22px] bg-slate-900 border border-slate-800 p-4 shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/12 text-rose-400 flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10.5px] font-semibold text-slate-400 block truncate">
                মিস্টেক বক্স
              </span>
              <span className="text-lg font-black text-slate-50">{mistakesCount} টি</span>
            </div>
          </div>

          {/* Paper Coverage Bento Tile (7 cols) */}
          <div className="col-span-12 lg:col-span-7 rounded-[24px] bg-slate-900 border border-slate-800 p-5 shadow-sm flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-50 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-400" />
                <span>সিলেবাস ও পেপার অগ্রগতি</span>
              </h2>
              <Link
                to="/study"
                className="text-xs font-bold text-emerald-400 hover:underline flex items-center gap-0.5"
              >
                <span>স্টাডি হাব</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <div className="flex justify-between font-bold text-slate-200 mb-1.5">
                  <span>রসায়ন ১ম পত্র</span>
                  <span className="text-emerald-400">{paper1Progress}%</span>
                </div>
                <div className="h-3 rounded-full bg-slate-950 border border-slate-800 overflow-hidden p-0.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-700"
                    style={{ width: `${paper1Progress}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between font-bold text-slate-200 mb-1.5">
                  <span>রসায়ন ২য় পত্র</span>
                  <span className="text-cyan-400">{paper2Progress}%</span>
                </div>
                <div className="h-3 rounded-full bg-slate-950 border border-slate-800 overflow-hidden p-0.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-teal-500 to-cyan-400 transition-all duration-700"
                    style={{ width: `${paper2Progress}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
              <span className="text-slate-400">
                সিলেবাস ডেডলাইন: <strong className="text-slate-200">{deadlineDays} দিন</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setActiveView("edit");
                }}
                className="text-emerald-400 hover:underline font-bold cursor-pointer"
              >
                লক্ষ্য পরিবর্তন করুন →
              </button>
            </div>
          </div>

          {/* Recent Mock Exams Bento Tile (5 cols) */}
          <div className="col-span-12 lg:col-span-5 rounded-[24px] bg-slate-900 border border-slate-800 p-5 shadow-sm flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-50 flex items-center gap-2">
                <Target className="w-4 h-4 text-amber-400" />
                <span>সাম্প্রতিক মক এক্সাম</span>
              </h2>
              <Link
                to="/exams"
                className="text-xs font-bold text-amber-400 hover:underline"
              >
                সব পরীক্ষা →
              </Link>
            </div>

            {recentExams.length === 0 ? (
              <div className="py-6 text-center space-y-2.5 my-auto">
                <p className="text-xs text-slate-400">
                  এখনো কোনো মক এক্সাম দেওয়া হয়নি।
                </p>
                <Link
                  to="/exams"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-black"
                >
                  প্রথম পরীক্ষা দিন
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-slate-800">
                {recentExams.map((ex) => (
                  <div
                    key={ex.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-100 truncate">
                        {ex.examTitle || ex.chapter}
                      </p>
                      <p className="text-[10.5px] text-slate-400">{ex.dateFormatted}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-xl bg-emerald-500/15 text-emerald-400 text-xs font-black shrink-0">
                      {ex.accuracy}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Achievement Badges Bento Tile (Full 12 cols, 2x4 mobile / 4x2 desktop) */}
          <div className="col-span-12 rounded-[24px] bg-slate-900 border border-slate-800 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold text-slate-50 flex items-center gap-2">
                  <Award className="w-4 h-4 text-purple-400" />
                  <span>অ্যাচিভমেন্ট ব্যাজ</span>
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  বাস্তব অগ্রগতি অনুযায়ী আনলক হয়
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-purple-500/15 text-purple-400 text-xs font-black">
                {unlockedBadgesCount} / {badgesList.length}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
              {badgesList.map((badge) => (
                <div
                  key={badge.id}
                  className={`p-3.5 rounded-2xl border flex flex-col justify-between gap-2.5 transition-all ${
                    badge.unlocked
                      ? "bg-slate-950/75 border-emerald-500/35"
                      : "bg-slate-950/40 border-slate-800/80 opacity-70"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xl w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center">
                      {badge.icon}
                    </span>
                    <span
                      className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full ${
                        badge.unlocked
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-slate-900 text-slate-400"
                      }`}
                    >
                      {badge.unlocked ? "আনলকড ✓" : "লকড"}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xs font-extrabold text-slate-50 leading-snug">
                      {badge.title}
                    </h3>
                    <p className="text-[10.5px] text-slate-400 mt-0.5">
                      {badge.subtitle}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          badge.unlocked ? "bg-emerald-500" : "bg-amber-500/75"
                        }`}
                        style={{ width: `${badge.pct}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 block">
                      {badge.progress}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== VIEW 2: BENTO PROFILE EDITOR ==================== */}
      {activeView === "edit" && (
        <form
          onSubmit={handleSaveProfile}
          className="grid grid-cols-12 gap-3 sm:gap-4 animate-in fade-in duration-200"
        >
          {/* Bento Tile A: Personal Details (7 cols) */}
          <div className="col-span-12 lg:col-span-7 rounded-[24px] bg-slate-900 border border-slate-800 p-5 sm:p-6 shadow-sm space-y-5">
            <div>
              <h2 className="text-sm sm:text-base font-black text-slate-50">
                ব্যক্তিগত তথ্য ও অবতার
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                আপনার নাম, কলেজ ও অবতার লিডারবোর্ডে সিঙ্ক হবে
              </p>
            </div>

            {/* Avatar Row */}
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {PRESET_AVATARS.map((av) => {
                const selected = selectedAvatar === av;
                return (
                  <button
                    type="button"
                    key={av}
                    onClick={() => {
                      soundService.playClick();
                      setSelectedAvatar(av);
                    }}
                    className={`h-11 rounded-2xl text-xl flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
                      selected
                        ? "bg-emerald-500/20 border-2 border-emerald-500 shadow-sm"
                        : "bg-slate-950 border border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    {av}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-300 mb-1.5">
                  পূর্ণ নাম <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="আপনার নাম লিখুন"
                  className="w-full h-11 bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 text-sm text-slate-100 focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1.5">
                  কলেজ / প্রতিষ্ঠান
                </label>
                <input
                  type="text"
                  value={collegeInput}
                  onChange={(e) => setCollegeInput(e.target.value)}
                  placeholder="যেমন: নটর ডেম কলেজ"
                  className="w-full h-11 bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 text-sm text-slate-100 focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1.5">
                  মোবাইল নম্বর
                </label>
                <input
                  type="tel"
                  inputMode="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full h-11 bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 text-sm text-slate-100 focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1.5">
                  {isSyntheticPhoneEmail(user?.email) ? "রেজিস্টার্ড মোবাইল নম্বর" : "রেজিস্টার্ড ইমেইল"}
                </label>
                <input
                  type="text"
                  value={formatAccountIdentifier(user?.email, profile?.phone)}
                  readOnly
                  disabled
                  className="w-full h-11 bg-slate-950/50 border border-slate-800/70 rounded-xl px-3.5 text-sm text-slate-400 cursor-not-allowed"
                />
              </div>
            </div>
          </div>

          {/* Bento Tile B: Academic Targets (5 cols) */}
          <div className="col-span-12 lg:col-span-5 rounded-[24px] bg-slate-900 border border-slate-800 p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-5 text-xs">
            <div className="space-y-4">
              <div>
                <h2 className="text-sm sm:text-base font-black text-slate-50 flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-emerald-400" />
                  <span>অ্যাকাডেমিক লক্ষ্য</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  পরীক্ষা ও দৈনিক পড়ার রুটিন নির্ধারণ করুন
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1.5">
                  টার্গেট ব্যাচ
                </label>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800">
                  {TARGET_BATCH_OPTIONS.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => {
                        soundService.playClick();
                        setTargetBatch(item.id);
                      }}
                      className={`h-9 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        targetBatch === item.id
                          ? "bg-emerald-500 text-slate-950 font-black"
                          : "text-slate-400 hover:text-slate-100"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1.5">
                  পেপার ফোকাস
                </label>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800">
                  {PAPER_FOCUS_OPTIONS.map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => {
                        soundService.playClick();
                        setPaperFocus(p.id);
                      }}
                      className={`h-9 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        paperFocus === p.id
                          ? "bg-emerald-500 text-slate-950 font-black"
                          : "text-slate-400 hover:text-slate-100"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-300 mb-1.5">
                    দৈনিক সময়
                  </label>
                  <select
                    value={dailyGoalMinutes}
                    onChange={(e) => setDailyGoalMinutes(e.target.value)}
                    className="w-full h-11 bg-slate-950 border border-slate-800 rounded-xl px-3 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="30">৩০ মিনিট</option>
                    <option value="45">৪৫ মিনিট</option>
                    <option value="60">১ ঘণ্টা</option>
                    <option value="90">১.৫ ঘণ্টা</option>
                    <option value="120">২ ঘণ্টা</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1.5">
                    সময়সীমা
                  </label>
                  <select
                    value={deadlineDays}
                    onChange={(e) => setDeadlineDays(e.target.value)}
                    className="w-full h-11 bg-slate-950 border border-slate-800 rounded-xl px-3 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="30">৩০ দিন</option>
                    <option value="45">৪৫ দিন</option>
                    <option value="60">৬০ দিন</option>
                    <option value="90">৯০ দিন</option>
                    <option value="120">১২০ দিন</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-slate-800">
              {saveFeedback && (
                <div
                  className={`p-3 rounded-xl flex items-center gap-2 text-xs font-bold ${
                    saveFeedback.type === "success"
                      ? "bg-emerald-500/15 text-emerald-400"
                      : "bg-rose-500/15 text-rose-400"
                  }`}
                >
                  {saveFeedback.type === "success" ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{saveFeedback.text}</span>
                </div>
              )}

              <div className="flex items-center gap-2">
                {hasUnsavedChanges && (
                  <button
                    type="button"
                    onClick={() => {
                      soundService.playClick();
                      resetFormFromProfile();
                    }}
                    className="h-11 px-3.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>রিসেট</span>
                  </button>
                )}

                <button
                  type="submit"
                  disabled={savingProfile || !hasUnsavedChanges}
                  className="flex-1 h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-black text-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:cursor-not-allowed"
                >
                  {savingProfile ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>সেভ হচ্ছে...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>{hasUnsavedChanges ? "পরিবর্তন সেভ করুন" : "আপডেটেড আছে ✓"}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* ==================== VIEW 3: DOUBT BOX BENTO ==================== */}
      {activeView === "doubts" && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="rounded-[24px] bg-slate-900 border border-slate-800 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                <HelpCircle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-black text-slate-50">
                  স্যারের ডাউট বক্স আর্কাইভ
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  পাঠানো প্রশ্ন, খাতার ছবি ও স্যারের ভয়েস/লিখিত সমাধান এখানে সংরক্ষিত থাকে।
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                window.dispatchEvent(new CustomEvent("open-doubt-modal"));
              }}
              className="h-10 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shrink-0 flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all"
            >
              <Camera className="w-4 h-4" />
              <span>নতুন ডাউট পাঠান</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex items-center gap-1 bg-slate-900 border border-slate-800 p-1 rounded-xl">
              {[
                { id: "all", label: `সব (${myDoubts.length})` },
                { id: "resolved", label: `সমাধান (${resolvedDoubtsCount})` },
                { id: "pending", label: `অপেক্ষমাণ (${pendingDoubtsCount})` },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    soundService.playClick();
                    setDoubtFilter(f.id);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    doubtFilter === f.id
                      ? "bg-emerald-500 text-slate-950 font-black"
                      : "text-slate-400 hover:text-slate-100"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={loadingDoubts}
              onClick={() => {
                soundService.playClick();
                fetchMyDoubts(true);
              }}
              className="h-9 px-3 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingDoubts ? "animate-spin" : ""}`} />
              <span>রিফ্রেশ</span>
            </button>
          </div>

          {doubtError && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{doubtError}</span>
            </div>
          )}

          {loadingDoubts ? (
            <SkeletonList count={3} />
          ) : filteredDoubts.length === 0 ? (
            <div className="p-10 rounded-[24px] bg-slate-900 border border-slate-800 text-center space-y-2">
              <MessageSquare className="w-7 h-7 text-slate-500 mx-auto" />
              <p className="text-xs font-semibold text-slate-400">
                এই ফিল্টারে কোনো ডাউট পাওয়া যায়নি।
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredDoubts.map((item) => {
                const isResolved =
                  item.status === "resolved" || Boolean(item.teacherReply);
                return (
                  <div
                    key={item.id}
                    className="p-4 sm:p-5 rounded-[22px] bg-slate-900 border border-slate-800 space-y-3 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-teal-400">
                        {item.chapterName || "রসায়ন প্রশ্ন"}
                      </span>
                      <span
                        className={`text-[10.5px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 ${
                          isResolved
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-amber-500/15 text-amber-400"
                        }`}
                      >
                        {isResolved ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" /> সমাধান প্রাপ্ত
                          </>
                        ) : (
                          <>
                            <Clock className="w-3.5 h-3.5" /> উত্তরের অপেক্ষায়
                          </>
                        )}
                      </span>
                    </div>

                    {item.queryText && (
                      <div className="text-xs text-slate-200 leading-relaxed bg-slate-950/60 border border-slate-800/80 p-3 rounded-xl">
                        <KaTeXMath text={item.queryText} />
                      </div>
                    )}

                    {item.imageUrl && (
                      <a href={item.imageUrl} target="_blank" rel="noreferrer" className="inline-block">
                        <img
                          src={item.imageUrl}
                          alt="Student doubt attachment"
                          className="max-h-36 rounded-xl border border-slate-800 object-contain"
                        />
                      </a>
                    )}

                    {item.teacherReply && (
                      <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 space-y-1.5">
                        <span className="text-xs font-extrabold text-emerald-400 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" /> স্যারের ব্যাখ্যা:
                        </span>
                        <div className="text-xs text-slate-100 leading-relaxed">
                          <KaTeXMath text={item.teacherReply} />
                        </div>
                      </div>
                    )}

                    {item.teacherVoiceUrl && (
                      <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-emerald-500/15 text-emerald-400 shrink-0">
                          <Volume2 className="w-4 h-4" />
                        </div>
                        <audio controls src={item.teacherVoiceUrl} className="h-8 w-full" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== VIEW 4: BENTO SETTINGS ==================== */}
      {activeView === "settings" && (
        <div className="grid grid-cols-12 gap-3 sm:gap-4 animate-in fade-in duration-200">
          {/* Preferences Bento Tile (7 cols) */}
          <div className="col-span-12 lg:col-span-7 rounded-[24px] bg-slate-900 border border-slate-800 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800">
              <h2 className="text-sm font-black text-slate-50">অ্যাপ প্রিফারেন্স</h2>
            </div>

            <div className="divide-y divide-slate-800">
              <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-[13px] font-bold text-slate-50">
                      থিম ও ডিসপ্লে মোড
                    </p>
                    <p className="text-[11px] text-slate-400">
                      লাইট, ডার্ক অথবা সিস্টেম থিম
                    </p>
                  </div>
                </div>
                <ThemeToggle variant="segmented" />
              </div>

              <div className="px-5 py-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                    {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-[13px] font-bold text-slate-50">
                      সাউন্ড ইফেক্ট
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">
                      বাটন ক্লিক ও কুইজ অডিও ফিডব্যাক
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={soundEnabled}
                  onClick={handleToggleSound}
                  className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
                    soundEnabled ? "bg-emerald-500" : "bg-slate-700"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      soundEnabled ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              <div className="px-5 py-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
                    {notifPermission === "granted" ? (
                      <BellRing className="w-4 h-4" />
                    ) : (
                      <Bell className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-[13px] font-bold text-slate-50">
                      ডেইলি স্টাডি রিমাইন্ডার
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">
                      প্রতিদিন সন্ধ্যায় স্ট্রিক নোটিফিকেশন
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleToggleNotif}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer ${
                    notifPermission === "granted"
                      ? "bg-amber-500/15 text-amber-400"
                      : "bg-slate-950 border border-slate-800 text-slate-200"
                  }`}
                >
                  {notifPermission === "granted" ? "সক্রিয় ✓" : "চালু করুন"}
                </button>
              </div>
            </div>
          </div>

          {/* Account & Security Bento Tile (5 cols) */}
          <div className="col-span-12 lg:col-span-5 rounded-[24px] bg-slate-900 border border-slate-800 p-5 shadow-sm flex flex-col justify-between gap-4 text-xs">
            <div className="space-y-3">
              <h2 className="text-sm font-black text-slate-50 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>অ্যাকাউন্ট ও নিরাপত্তা</span>
              </h2>

              <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">ইউজার আইডি:</span>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-slate-200 font-mono text-[11px] truncate max-w-[140px]">
                      {user?.uid || "N/A"}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyUid}
                      aria-label="UID কপি করুন"
                      className="p-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 cursor-pointer"
                    >
                      {copiedUid ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">
                    {isSyntheticPhoneEmail(user?.email) ? "মোবাইল:" : "ইমেইল:"}
                  </span>
                  <span className="text-slate-200 truncate">
                    {formatAccountIdentifier(user?.email, profile?.phone)}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={handleClearCache}
                className="w-full h-10 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-200 font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5 text-slate-400" />
                <span>{cacheClearedMsg ? "ক্যাশ রিফ্রেশ হয়েছে ✓" : "লোকাল ক্যাশ রিফ্রেশ করুন"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setShowLogoutModal(true);
                }}
                className="w-full h-10 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-400 font-black flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>অ্যাকাউন্ট থেকে লগআউট করুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-[26px] p-5 max-w-sm w-full shadow-2xl text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 text-rose-400 flex items-center justify-center mx-auto mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-base font-black text-slate-50 mb-1">
              লগআউট করতে চান?
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed mb-5">
              আপনি কি নিশ্চিতভাবে ChemChamp থেকে সাইন-আউট করতে চাচ্ছেন? পরবর্তীতে পুনরায় লগইন করতে হবে।
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className="h-11 px-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-200 font-bold text-xs transition-colors cursor-pointer"
              >
                বাতিল করুন
              </button>

              <button
                type="button"
                disabled={isLoggingOut}
                onClick={handleConfirmLogout}
                className="h-11 px-3 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-black text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{isLoggingOut ? "লগআউট হচ্ছে..." : "হ্যাঁ, লগআউট"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
