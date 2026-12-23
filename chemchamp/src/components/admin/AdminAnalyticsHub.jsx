import React, { useState, useEffect, useMemo } from "react";
import { db } from "../../services/firebase";
import { collection, getDocs, query, limit } from "firebase/firestore";
import { cacheService } from "../../services/cacheService";
import {
  BarChart3,
  RefreshCw,
  TrendingDown,
  Award,
  Users,
  AlertTriangle,
  Target,
  CheckCircle2,
} from "lucide-react";
import { SkeletonList } from "../common/SkeletonLoader";
import { useAdminToast } from "./AdminUxContext";
import { isUserActivePro } from "../../utils/subscriptionHelpers";

export default function AdminAnalyticsHub() {
  const toast = useAdminToast();
  const [loading, setLoading] = useState(true);
  const [attempts, setAttempts] = useState([]);
  const [usersCount, setUsersCount] = useState({ total: 0, pro: 0, hsc25: 0, hsc26: 0 });

  const loadAnalytics = async (forceRefresh = false) => {
    setLoading(true);
    try {
      const fetcher = async () => {
        const [attSnap, userSnap] = await Promise.all([
          getDocs(query(collection(db, "examAttempts"), limit(250))),
          getDocs(query(collection(db, "users"), limit(250))),
        ]);

        const attList = attSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        let total = 0;
        let pro = 0;
        let hsc25 = 0;
        let hsc26 = 0;
        userSnap.docs.forEach((d) => {
          const u = d.data();
          total += 1;
          if (isUserActivePro(u)) pro += 1;
          const batch = String(u.batch || "").toUpperCase();
          if (batch.includes("25")) hsc25 += 1;
          else if (batch.includes("26")) hsc26 += 1;
        });

        return { attList, counts: { total, pro, hsc25, hsc26 } };
      };

      const res = forceRefresh
        ? await fetcher()
        : await cacheService.getOrFetch("admin_analytics_hub_v1", fetcher, 10 * 60 * 1000);

      if (forceRefresh) {
        await cacheService.set("admin_analytics_hub_v1", res, 10 * 60 * 1000);
      }

      setAttempts(res?.attList || []);
      setUsersCount(res?.counts || { total: 0, pro: 0, hsc25: 0, hsc26: 0 });
    } catch (err) {
      console.error("Analytics fetch error:", err);
      toast.error("অ্যানালিটিক্স ডেটা লোড করতে সমস্যা হয়েছে।");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const summary = useMemo(() => {
    if (attempts.length === 0) {
      return { avgAccuracy: 0, suspiciousRate: 0, totalAttempts: 0, examBreakdown: [] };
    }

    let accSum = 0;
    let suspicious = 0;
    const byExam = new Map();

    attempts.forEach((a) => {
      const acc =
        typeof a.accuracy === "number"
          ? a.accuracy
          : a.totalQuestions > 0
          ? Math.round(((Number(a.correctCount) || Number(a.score) || 0) / a.totalQuestions) * 100)
          : 0;
      accSum += acc;
      if ((Number(a.tabSwitchCount) || 0) >= 3) suspicious += 1;

      const key = a.examTitle || a.chapterTitle || a.examId || "সাধারণ পরীক্ষা";
      if (!byExam.has(key)) {
        byExam.set(key, { title: key, count: 0, accSum: 0, scoreSum: 0, suspicious: 0 });
      }
      const bucket = byExam.get(key);
      bucket.count += 1;
      bucket.accSum += acc;
      bucket.scoreSum += Number(a.score) || 0;
      if ((Number(a.tabSwitchCount) || 0) >= 3) bucket.suspicious += 1;
    });

    const examBreakdown = Array.from(byExam.values())
      .map((b) => ({
        title: b.title,
        attempts: b.count,
        avgAccuracy: Math.round(b.accSum / b.count),
        avgScore: Number((b.scoreSum / b.count).toFixed(1)),
        suspicious: b.suspicious,
      }))
      .sort((a, b) => a.avgAccuracy - b.avgAccuracy); // Weakest first!

    return {
      avgAccuracy: Math.round(accSum / attempts.length),
      suspiciousRate: Math.round((suspicious / attempts.length) * 100),
      totalAttempts: attempts.length,
      examBreakdown,
    };
  }, [attempts]);

  const weakestExams = summary.examBreakdown.slice(0, 8);
  const strongestExams = [...summary.examBreakdown].sort((a, b) => b.avgAccuracy - a.avgAccuracy).slice(0, 5);

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Header */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-white">
              উইক-টপিক ও পারফরম্যান্স অ্যানালিটিক্স
            </h2>
            <p className="text-xs text-slate-400">
              কোন পরীক্ষা ও টপিকে শিক্ষার্থীরা সবচেয়ে বেশি ভুল করছে তা বিশ্লেষণ করুন
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadAnalytics}
          disabled={loading}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-sky-400" : ""}`} />
          <span>রিফ্রেশ</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>মোট অ্যাটেম্পট</span>
            <Target className="w-4 h-4 text-teal-400" />
          </div>
          <span className="text-2xl font-black font-mono text-white">
            {loading ? "..." : summary.totalAttempts}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>গড় একিউরেসি</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <span className="text-2xl font-black font-mono text-emerald-400">
            {loading ? "..." : `${summary.avgAccuracy}%`}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>PRO কনভার্সন</span>
            <Users className="w-4 h-4 text-amber-400" />
          </div>
          <span className="text-2xl font-black font-mono text-amber-400">
            {loading
              ? "..."
              : `${usersCount.pro}/${usersCount.total}`}
          </span>
          <span className="text-[11px] text-slate-500 block mt-0.5">
            HSC-25: {usersCount.hsc25} • HSC-26: {usersCount.hsc26}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>সন্দেহজনক (৩+ সুইচ)</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <span className="text-2xl font-black font-mono text-rose-400">
            {loading ? "..." : `${summary.suspiciousRate}%`}
          </span>
        </div>
      </div>

      {loading ? (
        <SkeletonList count={5} />
      ) : summary.examBreakdown.length === 0 ? (
        <div className="py-12 text-center bg-slate-900/60 rounded-2xl border border-slate-800 text-xs text-slate-400">
          অ্যানালিটিক্স দেখানোর জন্য এখনো পর্যাপ্ত পরীক্ষার ফলাফল জমা হয়নি।
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Weakest Topics / Exams */}
          <div className="lg:col-span-7 p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-rose-400" />
              <h3 className="text-sm font-bold text-white">
                সবচেয়ে কঠিন / দুর্বল পরীক্ষা ও টপিক (কম একিউরেসি আগে)
              </h3>
            </div>

            <div className="space-y-3">
              {weakestExams.map((item) => (
                <div key={item.title} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-semibold text-slate-200 truncate">{item.title}</span>
                    <span className="font-mono font-bold text-slate-300 shrink-0">
                      {item.avgAccuracy}%{" "}
                      <span className="text-slate-500 font-normal">({item.attempts} জন)</span>
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
                    <div
                      className={`h-full rounded-full transition-all ${
                        item.avgAccuracy < 50
                          ? "bg-rose-500"
                          : item.avgAccuracy < 75
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                      }`}
                      style={{ width: `${Math.max(5, Math.min(100, item.avgAccuracy))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Strongest Exams */}
          <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-bold text-white">সেরা পারফরম্যান্স টপিকসমূহ</h3>
            </div>

            <div className="space-y-2.5">
              {strongestExams.map((item, idx) => (
                <div
                  key={item.title}
                  className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-white block truncate">
                      {idx + 1}. {item.title}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      অংশগ্রহণ: {item.attempts} জন • গড় স্কোর: {item.avgScore}
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono font-bold shrink-0">
                    {item.avgAccuracy}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
