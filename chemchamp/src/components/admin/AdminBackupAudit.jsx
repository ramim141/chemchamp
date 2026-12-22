import React, { useState, useEffect, useMemo } from "react";
import { db } from "../../services/firebase";
import { collection, getDocs, limit, orderBy, query } from "firebase/firestore";
import {
  Database,
  Download,
  History,
  RefreshCw,
  ShieldCheck,
  Loader2,
  Clock,
  Search,
  X,
} from "lucide-react";
import { SkeletonList } from "../common/SkeletonLoader";
import { useAdminToast } from "./AdminUxContext";
import { logAdminAction } from "../../services/adminAuditService";

const BACKUP_COLLECTIONS = [
  { id: "chapters", label: "অধ্যায় (Chapters)" },
  { id: "topics", label: "টপিক (Topics)" },
  { id: "subtopics", label: "সাব-টপিক ও নোট (Subtopics)" },
  { id: "questions", label: "প্রশ্ন ব্যাংক (Questions)" },
  { id: "mockExams", label: "মক টেস্ট (Mock Exams)" },
  { id: "formulas", label: "ফর্মুলা ভল্ট (Formulas)" },
  { id: "flashcards", label: "জৈব ফ্লিপকার্ড (Flashcards)" },
  { id: "periodicElements", label: "পর্যায় সারণি (Periodic)" },
  { id: "coupons", label: "কুপন কোড (Coupons)" },
];

export default function AdminBackupAudit() {
  const toast = useAdminToast();
  const [exporting, setExporting] = useState("");
  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchLogs = async () => {
    setLoadingLogs(true);
    try {
      let snap;
      try {
        snap = await getDocs(
          query(collection(db, "adminAuditLogs"), orderBy("createdAt", "desc"), limit(80))
        );
      } catch {
        snap = await getDocs(query(collection(db, "adminAuditLogs"), limit(80)));
      }
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
      setLogs(list);
    } catch (err) {
      console.warn("Audit log fetch warning:", err);
      setLogs([]);
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const downloadJson = (data, filename) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFullBackup = async () => {
    setExporting("ALL");
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        app: "ChemChamp",
        collections: {},
      };
      let totalDocs = 0;

      for (const col of BACKUP_COLLECTIONS) {
        const snap = await getDocs(collection(db, col.id));
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        payload.collections[col.id] = items;
        totalDocs += items.length;
      }

      const dateTag = new Date().toISOString().split("T")[0];
      downloadJson(payload, `chemchamp_full_backup_${dateTag}.json`);
      await logAdminAction("FULL_DB_BACKUP", `${totalDocs} ডকুমেন্ট`, "সম্পূর্ণ JSON ব্যাকআপ ডাউনলোড");
      toast.success(`সম্পূর্ণ ব্যাকআপ ডাউনলোড সম্পন্ন! (${totalDocs}টি ডকুমেন্ট)`);
      fetchLogs();
    } catch (err) {
      toast.error("ব্যাকআপ ব্যর্থ: " + err.message);
    } finally {
      setExporting("");
    }
  };

  const handleSingleCollectionExport = async (col) => {
    setExporting(col.id);
    try {
      const snap = await getDocs(collection(db, col.id));
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const dateTag = new Date().toISOString().split("T")[0];
      downloadJson(items, `chemchamp_${col.id}_${dateTag}.json`);
      toast.success(`${col.label} ব্যাকআপ ডাউনলোড হয়েছে (${items.length}টি)!`);
    } catch (err) {
      toast.error("এক্সপোর্ট ব্যর্থ: " + err.message);
    } finally {
      setExporting("");
    }
  };

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (l) =>
        (l.action || "").toLowerCase().includes(q) ||
        (l.target || "").toLowerCase().includes(q) ||
        (l.details || "").toLowerCase().includes(q) ||
        (l.actorName || "").toLowerCase().includes(q) ||
        (l.actorEmail || "").toLowerCase().includes(q)
    );
  }, [logs, searchQuery]);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* ১. One-Click Database Backup Section */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white">
                ডাটাবেজ ব্যাকআপ ও সেফটি সেন্টার
              </h2>
              <p className="text-xs text-slate-400">
                এক ক্লিকে পুরো ChemChamp ডাটাবেজ নিরাপদ JSON ফাইল হিসেবে সংরক্ষণ করুন
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={Boolean(exporting)}
            onClick={handleFullBackup}
            className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all disabled:opacity-50"
          >
            {exporting === "ALL" ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>{exporting === "ALL" ? "ব্যাকআপ তৈরি হচ্ছে..." : "সম্পূর্ণ ডাটাবেজ ব্যাকআপ (JSON)"}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {BACKUP_COLLECTIONS.map((col) => (
            <button
              key={col.id}
              type="button"
              disabled={Boolean(exporting)}
              onClick={() => handleSingleCollectionExport(col)}
              className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-emerald-500/40 flex items-center justify-between text-xs font-semibold text-slate-200 transition-all disabled:opacity-50"
            >
              <span>{col.label}</span>
              {exporting === col.id ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
              ) : (
                <Download className="w-3.5 h-3.5 text-emerald-400" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ২. Admin Activity Audit Trail */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <History className="w-4 h-4 text-amber-400" />
            <div>
              <h3 className="text-sm font-bold text-white">অ্যাডমিন অ্যাক্টিভিটি লগ (Audit Trail)</h3>
              <p className="text-[11px] text-slate-400">
                কে কখন গুরুত্বপূর্ণ পরিবর্তন, ব্যাকআপ বা কুপন তৈরি করেছে তার রেকর্ড
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="লগ খুঁজুন..."
                className="bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-7 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={fetchLogs}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
              title="রিফ্রেশ"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? "animate-spin text-amber-400" : ""}`} />
            </button>
          </div>
        </div>

        {loadingLogs ? (
          <SkeletonList count={4} />
        ) : filteredLogs.length === 0 ? (
          <div className="py-10 text-center bg-slate-950/60 rounded-xl border border-slate-800 text-xs text-slate-400 space-y-1">
            <ShieldCheck className="w-7 h-7 text-slate-600 mx-auto" />
            <p>এখনো কোনো অ্যাক্টিভিটি লগ রেকর্ড হয়নি।</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/70 rounded-xl border border-slate-800 bg-slate-950/60 overflow-hidden">
            {filteredLogs.map((log) => (
              <div
                key={log.id}
                className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono font-bold text-[10px]">
                      {log.action}
                    </span>
                    {log.target && <span className="font-bold text-white">{log.target}</span>}
                  </div>
                  {log.details && <p className="text-slate-400">{log.details}</p>}
                </div>

                <div className="text-[11px] text-slate-500 flex items-center gap-2 shrink-0">
                  <span>{log.actorName || log.actorEmail}</span>
                  {log.createdAt?.toDate && (
                    <span className="flex items-center gap-1 font-mono">
                      <Clock className="w-3 h-3" />
                      {log.createdAt.toDate().toLocaleString("bn-BD")}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
