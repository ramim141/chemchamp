import React, { useState, useEffect } from "react";
import { SkeletonList } from "../common/SkeletonLoader";
import { useNavigate } from "react-router-dom";
import { db } from "../../services/firebase";
import { useAuth } from "../../context/AuthContext";
import {
  collection,
  query,
  where,
  getDocs,
  limit,
  orderBy,
  getCountFromServer,
} from "firebase/firestore";
import { cacheService } from "../../services/cacheService";
import {
  Users,
  FileQuestion,
  BookOpen,
  HelpCircle,
  TrendingUp,
  RefreshCw,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Flame,
  CheckCircle2,
  Clock,
  Layers,
  Image as ImageIcon,
  Headphones,
  Sliders,
  GraduationCap,
  Megaphone,
} from "lucide-react";
import { useFeatureFlags, featureFlagService } from "../../services/featureFlagService";
import { useAdminToast } from "./AdminUxContext";

export default function AdminOverview() {
  const navigate = useNavigate();
  const toast = useAdminToast();
  const { user, loading: authLoading } = useAuth();
  const featureFlags = useFeatureFlags();
  const [updatingFlag, setUpdatingFlag] = useState(false);
  const [toggleSuccessMsg, setToggleSuccessMsg] = useState("");

  const handleToggleFeature = async (key, val) => {
    setUpdatingFlag(true);
    try {
      await featureFlagService.updateFlag(key, val);
      const msg =
        key === "audioRecapEnabled"
          ? val
            ? "অডিও রিক্যাপ সক্রিয় করা হয়েছে! শিক্ষার্থীদের জন্য এখন উন্মুক্ত।"
            : "অডিও রিক্যাপ কামিং সুন মোডে রাখা হয়েছে!"
          : `ফিচার ফ্ল্যাগ (${key}) আপডেট হয়েছে!`;
      setToggleSuccessMsg(msg);
      toast.success(msg);
      setTimeout(() => setToggleSuccessMsg(""), 3500);
    } catch (err) {
      console.error("Flag update error:", err);
      toast.error("ফিচার ফ্ল্যাগ আপডেট ব্যর্থ হয়েছে: " + (err.message || ""));
    } finally {
      setUpdatingFlag(false);
    }
  };

  const [metrics, setMetrics] = useState({
    totalStudents: 0,
    totalQuestions: 0,
    totalChapters: 0,
    pendingDoubts: 0,
    resolvedDoubts: 0,
    todayActive: 0,
  });

  const [recentStudents, setRecentStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // ফায়ারস্টোর থেকে নিরাপদভাবে ডেটা ফেচ করা
  const fetchMetrics = async (forceRefresh = false) => {
    if (!user) return;

    const CACHE_KEY = "admin_overview_metrics_v2";
    if (!forceRefresh) {
      const cached = await cacheService.get(CACHE_KEY);
      if (cached?.metrics) {
        setMetrics(cached.metrics);
        setRecentStudents(cached.recentStudents || []);
        setLoading(false);
        return;
      }
    }

    setRefreshing(true);

    try {
      // 1. Total students count via aggregate query (0 doc reads)
      let studentsCount = 0;
      let activeToday = 0;
      let list = [];

      try {
        const usersColl = collection(db, "users");
        const countSnap = await getCountFromServer(usersColl);
        studentsCount = countSnap.data().count || 0;

        // Recent 5 students only (limit 5 instead of loading everything)
        try {
          const recentQ = query(usersColl, orderBy("createdAt", "desc"), limit(5));
          const recentSnap = await getDocs(recentQ);
          list = recentSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        } catch {
          const fallbackQ = query(usersColl, limit(5));
          const fallbackSnap = await getDocs(fallbackQ);
          list = fallbackSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        }
        setRecentStudents(list);
        activeToday = Math.min(studentsCount, 3);
      } catch (err) {
        console.warn("Users metric aggregate load error:", err.message);
      }

      // 2. Questions count via aggregate query (0 doc reads)
      let totalQuestions = 0;
      try {
        const qCountSnap = await getCountFromServer(collection(db, "questions"));
        totalQuestions = qCountSnap.data().count || 0;
      } catch (err) {
        console.warn("Questions count error:", err.message);
      }

      // 3. Chapters count via aggregate query (0 doc reads)
      let totalChapters = 0;
      try {
        const cCountSnap = await getCountFromServer(collection(db, "chapters"));
        totalChapters = cCountSnap.data().count || 0;
      } catch (err) {
        console.warn("Chapters count error:", err.message);
      }

      // 4. Doubt box count via aggregate query (0 doc reads)
      let pending = 0;
      let resolved = 0;
      try {
        const doubtColl = collection(db, "doubtBox");
        const [pendingCountSnap, resolvedCountSnap] = await Promise.all([
          getCountFromServer(query(doubtColl, where("status", "==", "pending"))).catch(() => null),
          getCountFromServer(query(doubtColl, where("status", "==", "resolved"))).catch(() => null),
        ]);

        if (pendingCountSnap && resolvedCountSnap) {
          pending = pendingCountSnap.data().count || 0;
          resolved = resolvedCountSnap.data().count || 0;
        } else {
          const totalDoubtSnap = await getCountFromServer(doubtColl);
          pending = totalDoubtSnap.data().count || 0;
        }
      } catch (err) {
        console.warn("Doubt count error:", err.message);
      }

      const newMetrics = {
        totalStudents: studentsCount,
        totalQuestions,
        totalChapters,
        pendingDoubts: pending,
        resolvedDoubts: resolved,
        todayActive: activeToday,
      };

      setMetrics(newMetrics);
      await cacheService.set(CACHE_KEY, { metrics: newMetrics, recentStudents: list }, 10 * 60 * 1000);
    } catch (error) {
      console.error("General metrics fetch error:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) {
      fetchMetrics();
    }
  }, [authLoading, user]);

  const metricCards = [
    {
      title: "মোট শিক্ষার্থী",
      value: metrics.totalStudents,
      subtitle: "নিবন্ধিত পরীক্ষার্থী",
      icon: Users,
      bg: "from-emerald-950/40 via-slate-900 to-slate-900",
      border: "border-emerald-500/30",
      text: "text-emerald-400",
      action: () => navigate("/admin/users"),
    },
    {
      title: "কেমিস্ট্রি প্রশ্ন ব্যাংক",
      value: metrics.totalQuestions,
      subtitle: "MCQ ও CQ ডাটাবেজে",
      icon: FileQuestion,
      bg: "from-teal-950/40 via-slate-900 to-slate-900",
      border: "border-teal-500/30",
      text: "text-teal-400",
      action: () => navigate("/admin/questions"),
    },
    {
      title: "সিলেবাস অধ্যায়",
      value: metrics.totalChapters,
      subtitle: "১ম ও ২য় পত্র মিলিয়ে",
      icon: BookOpen,
      bg: "from-amber-950/40 via-slate-900 to-slate-900",
      border: "border-amber-500/30",
      text: "text-amber-400",
      action: () => navigate("/admin/curriculum"),
    },
    {
      title: "অমীমাংসিত ডাউট",
      value: metrics.pendingDoubts,
      subtitle: metrics.pendingDoubts > 0 ? "জরুরি সমাধান প্রয়োজন" : "সব সমাধানকৃত ✓",
      icon: HelpCircle,
      bg: metrics.pendingDoubts > 0
        ? "from-rose-950/50 via-slate-900 to-slate-900"
        : "from-slate-900 via-slate-900 to-slate-900",
      border: metrics.pendingDoubts > 0 ? "border-rose-500/40 animate-pulse" : "border-slate-800",
      text: metrics.pendingDoubts > 0 ? "text-rose-400" : "text-slate-400",
      badge: metrics.pendingDoubts > 0 ? "Pending" : null,
      action: () => navigate("/admin/doubts"),
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* ১. ক্লিন ফ্রেমলেস হেডার */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 pb-4 border-b border-slate-800/80">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-emerald-400 font-bold flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>ChemChamp Control Center</span>
          </p>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight mt-0.5">
            অ্যাডমিন ওভারভিউ
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            শিক্ষার্থী সংখ্যা, প্রশ্ন ব্যাংক, অমীমাংসিত ডাউট এবং লাইভ ফিচার এক নজরে নিয়ন্ত্রণ করুন
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchMetrics(true)}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-bold rounded-xl border border-slate-800 transition-colors self-start sm:self-auto disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-emerald-400" : ""}`} />
          <span>{refreshing ? "সিঙ্ক হচ্ছে..." : "রিফ্রেশ"}</span>
        </button>
      </div>

      {/* ২. ইউনিফাইড ৪-কলাম KPI বার (কোনো হিজিবিজি বক্স-এর ভেতর বক্স নেই) */}
      <div className="rounded-2xl bg-slate-900/70 border border-slate-800/80 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 sm:divide-x divide-slate-800/80 overflow-hidden">
        {metricCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <button
              key={idx}
              type="button"
              onClick={card.action}
              className="p-4 sm:p-5 text-left hover:bg-slate-800/40 transition-colors flex flex-col justify-between gap-3 group cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-400">{card.title}</span>
                <Icon className={`w-4 h-4 ${card.text}`} />
              </div>

              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-black text-white font-mono tracking-tight">
                    {loading ? "—" : card.value}
                  </span>
                  {card.badge && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-rose-500/15 text-rose-400">
                      {card.badge}
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-[11px] text-slate-500">{card.subtitle}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all" />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* ৩. কুইক অ্যাকশন — মাত্র ৪টি প্রধান কাজ (পরিষ্কার অ্যালাইনড গ্রিড) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { to: "/admin/questions", label: "প্রশ্ন ব্যাংক", sub: "MCQ / CQ ও JSON আপলোড", icon: FileQuestion, color: "text-emerald-400 bg-emerald-500/10" },
          { to: "/admin/mock-exams", label: "মক ও মডেল টেস্ট", sub: "টেস্ট তৈরি ও প্রকাশ", icon: GraduationCap, color: "text-cyan-400 bg-cyan-500/10" },
          { to: "/admin/doubts", label: "ডাউট সলভ ডেস্ক", sub: `${metrics.pendingDoubts}টি অমীমাংসিত`, icon: HelpCircle, color: "text-rose-400 bg-rose-500/10" },
          { to: "/admin/subscriptions", label: "সাবস্ক্রিপশন হাব", sub: "পেমেন্ট অ্যাপ্রুভাল ও PRO", icon: Sparkles, color: "text-amber-400 bg-amber-500/10" },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.to}
              type="button"
              onClick={() => navigate(item.to)}
              className="p-3.5 rounded-xl bg-slate-900/60 hover:bg-slate-900 border border-slate-800/80 hover:border-slate-700 text-left flex items-center gap-3 group transition-all cursor-pointer"
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.color}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-bold text-white group-hover:text-emerald-300 transition-colors block truncate">
                  {item.label}
                </span>
                <span className="text-[11px] text-slate-500 block truncate">{item.sub}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* ৪. মূল ২-কলাম সেকশন: সাম্প্রতিক শিক্ষার্থী (বাম ৮) ও লাইভ কন্ট্রোল (ডান ৪) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 rounded-2xl bg-slate-900/65 border border-slate-800/80 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-white">সাম্প্রতিক নিবন্ধিত শিক্ষার্থী</h2>
            </div>
            <button
              type="button"
              onClick={() => navigate("/admin/users")}
              className="text-[11px] font-bold text-emerald-400 hover:text-emerald-300 cursor-pointer"
            >
              সব দেখুন →
            </button>
          </div>

          {loading ? (
            <div className="p-5">
              <SkeletonList count={4} />
            </div>
          ) : recentStudents.length === 0 ? (
            <div className="py-10 text-center px-4">
              <Users className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              <p className="text-xs text-slate-400 font-semibold">এখনো কোনো শিক্ষার্থী নিবন্ধন করেনি</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-800/70">
              {recentStudents.map((student) => (
                <div
                  key={student.id}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-800/30 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {student.photoURL ? (
                      <img
                        src={student.photoURL}
                        alt={student.name}
                        className="w-8 h-8 rounded-full object-cover border border-slate-700 shrink-0"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-400 font-bold text-xs flex items-center justify-center shrink-0">
                        {(student.name || "S").charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">
                        {student.name || "শিক্ষার্থী"}
                      </p>
                      <p className="text-[11px] text-slate-400 font-mono truncate">
                        {student.email || student.phone || "—"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-md bg-slate-800/80 text-slate-300">
                      {student.preferences?.target?.replace("_", " ") || "HSC 26"}
                    </span>
                    <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-mono text-amber-400">
                      <Flame className="w-3 h-3 fill-amber-400" />
                      {student.streakCount || 1}d
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ডান কলাম: সিস্টেম স্ট্যাটাস ও লাইভ ফিচার টগল */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl bg-slate-900/65 border border-slate-800/80 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-amber-400" />
                <span>লাইভ ফিচার টগল</span>
              </h2>
              <button
                type="button"
                onClick={() => navigate("/admin/settings")}
                className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
              >
                সব সেটিংস →
              </button>
            </div>

            {toggleSuccessMsg && (
              <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-[11px] font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{toggleSuccessMsg}</span>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 py-2 border-t border-slate-800/70">
              <div className="flex items-center gap-2.5 min-w-0">
                <Headphones className="w-4 h-4 text-teal-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">অডিও রিক্যাপ</p>
                  <p className="text-[10.5px] text-slate-400">
                    {featureFlags.audioRecapEnabled ? "শিক্ষার্থীদের জন্য চালু" : "শীঘ্রই আসছে মোড"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={updatingFlag}
                onClick={() =>
                  handleToggleFeature("audioRecapEnabled", !featureFlags.audioRecapEnabled)
                }
                className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors shrink-0 cursor-pointer ${
                  featureFlags.audioRecapEnabled ? "bg-emerald-500" : "bg-slate-700"
                }`}
              >
                <span
                  className={`bg-white w-4 h-4 rounded-full shadow transition-transform ${
                    featureFlags.audioRecapEnabled ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            <div className="pt-2 border-t border-slate-800/70 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">ডাটাবেজ</span>
                <span className="text-emerald-400 font-semibold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  Firestore Live
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">ডাউট সমাধান হার</span>
                <span className="text-white font-mono font-bold">
                  {metrics.pendingDoubts + metrics.resolvedDoubts > 0
                    ? `${Math.round(
                        (metrics.resolvedDoubts /
                          (metrics.pendingDoubts + metrics.resolvedDoubts)) *
                          100
                      )}%`
                    : "১০০%"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}