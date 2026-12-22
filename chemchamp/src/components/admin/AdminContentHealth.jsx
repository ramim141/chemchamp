import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { db } from "../../services/firebase";
import { collection, getDocs } from "firebase/firestore";
import {
  Activity,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  FileWarning,
  Search,
  X,
  ArrowRight,
  FileQuestion,
  BookOpen,
} from "lucide-react";
import { SkeletonList } from "../common/SkeletonLoader";
import { useAdminToast } from "./AdminUxContext";

export default function AdminContentHealth() {
  const navigate = useNavigate();
  const toast = useAdminToast();

  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState([]);
  const [paperFilter, setPaperFilter] = useState("all"); // all | 1 | 2
  const [issueFilter, setIssueFilter] = useState("all"); // all | no_notes | low_mcq | no_cq | healthy
  const [searchQuery, setSearchQuery] = useState("");

  const runAudit = async () => {
    setLoading(true);
    try {
      const [chapSnap, topSnap, subSnap, qSnap] = await Promise.all([
        getDocs(collection(db, "chapters")),
        getDocs(collection(db, "topics")),
        getDocs(collection(db, "subtopics")),
        getDocs(collection(db, "questions")),
      ]);

      const chaptersMap = new Map();
      chapSnap.docs.forEach((d) => {
        chaptersMap.set(d.id, { id: d.id, ...d.data() });
      });

      const subtopicsByTopic = new Map();
      subSnap.docs.forEach((d) => {
        const data = { id: d.id, ...d.data() };
        if (!data.topicId) return;
        if (!subtopicsByTopic.has(data.topicId)) subtopicsByTopic.set(data.topicId, []);
        subtopicsByTopic.get(data.topicId).push(data);
      });

      const countsByTopic = new Map();
      qSnap.docs.forEach((d) => {
        const q = d.data();
        const tid = q.topicId;
        if (!tid) return;
        if (!countsByTopic.has(tid)) countsByTopic.set(tid, { mcq: 0, cq: 0, sq: 0 });
        const bucket = countsByTopic.get(tid);
        const type = q.type || "MCQ";
        if (type === "CQ") bucket.cq += 1;
        else if (type === "SQ") bucket.sq += 1;
        else bucket.mcq += 1;
      });

      const auditRows = topSnap.docs.map((d) => {
        const topic = { id: d.id, ...d.data() };
        const chapter = chaptersMap.get(topic.chapterId) || {};
        const subs = subtopicsByTopic.get(topic.id) || [];
        const counts = countsByTopic.get(topic.id) || { mcq: 0, cq: 0, sq: 0 };

        const hasTopicNote = Boolean(topic.notesMarkdown && topic.notesMarkdown.trim().length > 20);
        const hasSubNote = subs.some((s) => s.notesMarkdown && s.notesMarkdown.trim().length > 20);
        const hasNotes = hasTopicNote || hasSubNote;
        const isHealthy = hasNotes && counts.mcq >= 10 && counts.cq >= 1;

        return {
          topicId: topic.id,
          topicTitle: topic.title || "শিরোনামহীন টপিক",
          topicOrder: Number(topic.sequenceOrder) || 0,
          chapterId: chapter.id || topic.chapterId || "",
          chapterTitle: chapter.title || "অজানা অধ্যায়",
          chapterOrder: Number(chapter.sequenceOrder) || 0,
          paper: Number(chapter.paper) || 1,
          subtopicCount: subs.length,
          hasNotes,
          mcq: counts.mcq,
          cq: counts.cq,
          sq: counts.sq,
          isHealthy,
        };
      });

      auditRows.sort((a, b) => {
        if (a.paper !== b.paper) return a.paper - b.paper;
        if (a.chapterOrder !== b.chapterOrder) return a.chapterOrder - b.chapterOrder;
        return a.topicOrder - b.topicOrder;
      });

      setRows(auditRows);
    } catch (err) {
      console.error("Content health audit error:", err);
      toast.error("কনটেন্ট অডিট লোড করতে সমস্যা হয়েছে।");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runAudit();
  }, []);

  const stats = useMemo(() => {
    const total = rows.length;
    const healthy = rows.filter((r) => r.isHealthy).length;
    const noNotes = rows.filter((r) => !r.hasNotes).length;
    const lowMcq = rows.filter((r) => r.mcq < 10).length;
    const noCq = rows.filter((r) => r.cq === 0).length;
    return { total, healthy, noNotes, lowMcq, noCq };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((r) => {
      if (paperFilter !== "all" && String(r.paper) !== paperFilter) return false;
      if (issueFilter === "no_notes" && r.hasNotes) return false;
      if (issueFilter === "low_mcq" && r.mcq >= 10) return false;
      if (issueFilter === "no_cq" && r.cq > 0) return false;
      if (issueFilter === "healthy" && !r.isHealthy) return false;
      if (q) {
        return (
          r.topicTitle.toLowerCase().includes(q) ||
          r.chapterTitle.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rows, paperFilter, issueFilter, searchQuery]);

  const jumpToQuestions = (row) => {
    try {
      localStorage.setItem("cc_admin_q_paper", String(row.paper));
      if (row.chapterId) localStorage.setItem(`cc_admin_q_ch_${row.paper}`, row.chapterId);
      if (row.chapterId && row.topicId) {
        localStorage.setItem(`cc_admin_q_top_${row.chapterId}`, row.topicId);
      }
      localStorage.setItem("cc_admin_q_tab", "batch");
    } catch {
      // ignore
    }
    navigate("/admin/questions");
  };

  const jumpToCurriculum = (row) => {
    try {
      localStorage.setItem("cc_admin_curr_paper", String(row.paper));
    } catch {
      // ignore
    }
    navigate("/admin/curriculum");
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Header */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-white">
              কনটেন্ট হেলথ ও মিসিং অডিট
            </h2>
            <p className="text-xs text-slate-400">
              কোন টপিকে নোট নেই, MCQ কম বা CQ বাকি — এক নজরে দেখে ১ ক্লিকে পূরণ করুন
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={runAudit}
          disabled={loading}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-emerald-400" : ""}`} />
          <span>{loading ? "স্ক্যান হচ্ছে..." : "পুনরায় স্ক্যান"}</span>
        </button>
      </div>

      {/* Clickable Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {[
          { id: "all", label: "মোট টপিক", val: stats.total, color: "text-white", border: "border-slate-800" },
          { id: "healthy", label: "সম্পূর্ণ ✓", val: stats.healthy, color: "text-emerald-400", border: "border-emerald-500/30" },
          { id: "no_notes", label: "নোট মিসিং", val: stats.noNotes, color: "text-rose-400", border: "border-rose-500/30" },
          { id: "low_mcq", label: "MCQ কম (<১০)", val: stats.lowMcq, color: "text-amber-400", border: "border-amber-500/30" },
          { id: "no_cq", label: "CQ নেই (০)", val: stats.noCq, color: "text-orange-400", border: "border-orange-500/30" },
        ].map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => setIssueFilter(card.id)}
            className={`p-3.5 rounded-2xl bg-slate-900 border text-left transition-all ${
              issueFilter === card.id
                ? `${card.border} ring-1 ring-amber-500/30 bg-slate-900`
                : "border-slate-800 hover:border-slate-700"
            }`}
          >
            <span className="text-[11px] text-slate-400 font-semibold block">{card.label}</span>
            <span className={`text-xl font-black font-mono mt-0.5 block ${card.color}`}>
              {loading ? "..." : card.val}
            </span>
          </button>
        ))}
      </div>

      {/* Filter & Search Bar */}
      <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="অধ্যায় বা টপিকের নাম খুঁজুন..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-8 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800 text-xs font-bold shrink-0">
          {[
            { id: "all", label: "সব পত্র" },
            { id: "1", label: "১ম পত্র" },
            { id: "2", label: "২য় পত্র" },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPaperFilter(p.id)}
              className={`px-3 py-1.5 rounded-lg ${
                paperFilter === p.id
                  ? "bg-emerald-500 text-slate-950 font-bold"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Audit Table */}
      {loading ? (
        <SkeletonList count={6} />
      ) : filteredRows.length === 0 ? (
        <div className="py-12 text-center bg-slate-900/60 rounded-2xl border border-slate-800 text-xs text-slate-400">
          এই ফিল্টারে কোনো টপিক পাওয়া যায়নি।
        </div>
      ) : (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 font-bold">
                <tr>
                  <th className="py-3 px-4">অধ্যায় ও টপিক</th>
                  <th className="py-3 px-3 text-center">নোট</th>
                  <th className="py-3 px-3 text-center">MCQ</th>
                  <th className="py-3 px-3 text-center">CQ</th>
                  <th className="py-3 px-3 text-center">SQ</th>
                  <th className="py-3 px-4 text-right">দ্রুত অ্যাকশন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredRows.map((row) => (
                  <tr key={row.topicId} className="hover:bg-slate-950/40 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mb-0.5">
                        <span className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 font-mono text-[10px] text-amber-300">
                          {row.paper === 1 ? "১ম পত্র" : "২য় পত্র"}
                        </span>
                        <span className="truncate">{row.chapterTitle}</span>
                      </div>
                      <div className="font-bold text-white">{row.topicTitle}</div>
                    </td>

                    <td className="py-3 px-3 text-center">
                      {row.hasNotes ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold text-[11px]">
                          <CheckCircle2 className="w-3 h-3" /> আছে
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30 font-bold text-[11px]">
                          <FileWarning className="w-3 h-3" /> নেই
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-3 text-center font-mono font-bold">
                      <span className={row.mcq >= 10 ? "text-emerald-400" : row.mcq > 0 ? "text-amber-400" : "text-rose-400"}>
                        {row.mcq}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-center font-mono font-bold">
                      <span className={row.cq > 0 ? "text-teal-400" : "text-orange-400"}>
                        {row.cq}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-center font-mono font-bold text-slate-300">
                      {row.sq}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {!row.hasNotes && (
                          <button
                            type="button"
                            onClick={() => jumpToCurriculum(row)}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 font-bold text-[11px] flex items-center gap-1"
                          >
                            <BookOpen className="w-3 h-3" />
                            <span>নোট</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => jumpToQuestions(row)}
                          className="px-2.5 py-1.5 rounded-lg bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/30 text-teal-300 font-bold text-[11px] flex items-center gap-1"
                        >
                          <FileQuestion className="w-3 h-3" />
                          <span>প্রশ্ন</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
