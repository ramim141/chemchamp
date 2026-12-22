import React, { useState, useEffect, useMemo } from "react";
import { db } from "../../services/firebase";
import {
  collection,
  getDocs,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import {
  Flag,
  RefreshCw,
  CheckCircle2,
  Edit2,
  Trash2,
  Clock,
  AlertTriangle,
  Search,
  X,
} from "lucide-react";
import { SkeletonList } from "../common/SkeletonLoader";
import KaTeXMath from "../common/KaTeXMath";
import SingleQuestionModal from "./questions/SingleQuestionModal";
import { useAdminToast } from "./AdminUxContext";
import { cacheService } from "../../services/cacheService";
import { contentVersionService } from "../../services/contentVersionService";

export default function AdminQuestionReports() {
  const toast = useAdminToast();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("pending"); // pending | resolved | all
  const [searchQuery, setSearchQuery] = useState("");
  const [editModal, setEditModal] = useState({ open: false, question: null, reportId: null });

  const fetchReports = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, "questionReports"));
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() || 0;
        const tb = b.createdAt?.toMillis?.() || 0;
        return tb - ta;
      });
      setReports(list);
    } catch (err) {
      console.error("Fetch reports error:", err);
      toast.error("রিপোর্ট তালিকা লোড করতে সমস্যা হয়েছে।");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const counts = useMemo(() => {
    const pending = reports.filter((r) => (r.status || "pending") === "pending").length;
    const resolved = reports.filter((r) => r.status === "resolved").length;
    return { pending, resolved, all: reports.length };
  }, [reports]);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports.filter((r) => {
      const st = r.status || "pending";
      if (statusFilter !== "all" && st !== statusFilter) return false;
      if (q) {
        return (
          (r.stemPreview || "").toLowerCase().includes(q) ||
          (r.reason || "").toLowerCase().includes(q) ||
          (r.details || "").toLowerCase().includes(q) ||
          (r.topicTitle || "").toLowerCase().includes(q) ||
          (r.reporterName || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [reports, statusFilter, searchQuery]);

  const handleOpenQuestionEdit = async (report) => {
    if (!report.questionId) {
      toast.error("এই রিপোর্টে প্রশ্ন ID সংযুক্ত নেই।");
      return;
    }
    try {
      const snap = await getDoc(doc(db, "questions", report.questionId));
      if (!snap.exists()) {
        toast.error("প্রশ্নটি ডাটাবেজে আর বিদ্যমান নেই (হয়তো ডিলিট করা হয়েছে)।");
        return;
      }
      setEditModal({
        open: true,
        question: { id: snap.id, ...snap.data() },
        reportId: report.id,
      });
    } catch (err) {
      toast.error("প্রশ্ন লোড ব্যর্থ: " + err.message);
    }
  };

  const handleSaveFixedQuestion = async (formData) => {
    try {
      const qId = formData.id;
      if (!qId) return;
      await setDoc(
        doc(db, "questions", qId),
        {
          ...formData,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      cacheService.remove("chemchamp_all_questions");
      contentVersionService.bumpVersion("questions");

      if (editModal.reportId) {
        await updateDoc(doc(db, "questionReports", editModal.reportId), {
          status: "resolved",
          resolvedAt: serverTimestamp(),
        });
        setReports((prev) =>
          prev.map((r) => (r.id === editModal.reportId ? { ...r, status: "resolved" } : r))
        );
      }
      setEditModal({ open: false, question: null, reportId: null });
      toast.success("প্রশ্ন সংশোধন হয়েছে এবং রিপোর্ট 'সমাধানকৃত' মার্ক করা হয়েছে!");
    } catch (err) {
      toast.error("সংরক্ষণ ব্যর্থ: " + err.message);
    }
  };

  const handleToggleStatus = async (report) => {
    const nextStatus = (report.status || "pending") === "pending" ? "resolved" : "pending";
    try {
      await updateDoc(doc(db, "questionReports", report.id), {
        status: nextStatus,
        resolvedAt: nextStatus === "resolved" ? serverTimestamp() : null,
      });
      setReports((prev) =>
        prev.map((r) => (r.id === report.id ? { ...r, status: nextStatus } : r))
      );
      toast.success(nextStatus === "resolved" ? "সমাধানকৃত হিসেবে মার্ক করা হয়েছে।" : "পেন্ডিং-এ ফেরত নেওয়া হয়েছে।");
    } catch (err) {
      toast.error("স্ট্যাটাস আপডেট ব্যর্থ: " + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("এই রিপোর্টটি মুছে ফেলতে চান?")) return;
    try {
      await deleteDoc(doc(db, "questionReports", id));
      setReports((prev) => prev.filter((r) => r.id !== id));
      toast.success("রিপোর্ট মুছে ফেলা হয়েছে।");
    } catch (err) {
      toast.error("ডিলিট ব্যর্থ: " + err.message);
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Header */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <Flag className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-white">
              প্রশ্ন ভুল রিপোর্ট ইনবক্স
            </h2>
            <p className="text-xs text-slate-400">
              শিক্ষার্থীদের রিপোর্ট করা ভুল উত্তর বা টাইপো সরাসরি এখান থেকেই এডিট ও ফিক্স করুন
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchReports}
          disabled={loading}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-rose-400" : ""}`} />
          <span>রিফ্রেশ</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800 text-xs font-bold">
          {[
            { id: "pending", label: `অমীমাংসিত (${counts.pending})` },
            { id: "resolved", label: `সমাধানকৃত (${counts.resolved})` },
            { id: "all", label: `সব (${counts.all})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg ${
                statusFilter === tab.id
                  ? "bg-emerald-500 text-slate-950 font-bold"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 sm:max-w-xs">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="প্রশ্ন, কারণ বা টপিক খুঁজুন..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-8 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500"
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
      </div>

      {/* Report Cards */}
      {loading ? (
        <SkeletonList count={4} />
      ) : filteredReports.length === 0 ? (
        <div className="py-12 text-center bg-slate-900/60 rounded-2xl border border-slate-800 space-y-2">
          <CheckCircle2 className="w-9 h-9 text-emerald-400 mx-auto opacity-80" />
          <p className="text-sm font-bold text-white">
            {statusFilter === "pending" ? "কোনো অমীমাংসিত রিপোর্ট নেই!" : "কোনো রিপোর্ট পাওয়া যায়নি"}
          </p>
          <p className="text-xs text-slate-400">
            শিক্ষার্থীরা অনুশীলন জোন থেকে কোনো প্রশ্নে ভুল রিপোর্ট করলে এখানে সরাসরি দেখাবে।
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredReports.map((r) => {
            const isResolved = r.status === "resolved";
            return (
              <div
                key={r.id}
                className={`p-4 rounded-2xl border bg-slate-900 space-y-3 ${
                  isResolved ? "border-emerald-500/25 opacity-80" : "border-rose-500/30"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold text-[11px] flex items-center gap-1 border ${
                        isResolved
                          ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                          : "bg-rose-500/15 text-rose-300 border-rose-500/30"
                      }`}
                    >
                      {isResolved ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                      <span>{r.reason || "ভুল রিপোর্ট"}</span>
                    </span>

                    <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-amber-300 font-bold text-[10px]">
                      {r.questionType || "MCQ"}
                    </span>

                    {r.topicTitle && (
                      <span className="text-[11px] text-slate-400 truncate max-w-[220px]">
                        📚 {r.topicTitle}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenQuestionEdit(r)}
                      className="px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center gap-1"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>প্রশ্ন এডিট করুন</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleStatus(r)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold ${
                        isResolved
                          ? "bg-slate-800 border-slate-700 text-slate-300"
                          : "bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25"
                      }`}
                    >
                      {isResolved ? "পুনরায় খুলুন" : "সমাধান মার্ক"}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(r.id)}
                      className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400"
                      title="মুছে ফেলুন"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-200 line-clamp-3">
                  <KaTeXMath math={r.stemPreview || "প্রশ্নের টেক্সট পাওয়া যায়নি"} />
                </div>

                {r.details && (
                  <p className="text-xs text-amber-200/90 bg-amber-500/5 border border-amber-500/20 rounded-xl px-3 py-2">
                    <strong>শিক্ষার্থীর মন্তব্য:</strong> {r.details}
                  </p>
                )}

                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>রিপোর্টকারী: {r.reporterName || r.reporterEmail || "শিক্ষার্থী"}</span>
                  {r.createdAt?.toDate && (
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {r.createdAt.toDate().toLocaleString("bn-BD")}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Direct Question Fix Modal */}
      {editModal.open && editModal.question && (
        <SingleQuestionModal
          isOpen={true}
          data={editModal.question}
          chapterTitle={editModal.question.chapterTitle}
          topicTitle={editModal.question.topicTitle}
          onClose={() => setEditModal({ open: false, question: null, reportId: null })}
          onSave={handleSaveFixedQuestion}
        />
      )}
    </div>
  );
}
