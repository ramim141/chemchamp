import React, { useState, useEffect } from "react";
import { db } from "../../../services/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import { X, FolderInput, Loader2, ArrowRight } from "lucide-react";
import { useEscClose } from "../AdminUxContext";

export default function BulkMoveQuestionsModal({
  isOpen,
  selectedCount = 0,
  initialPaper = 1,
  onClose,
  onConfirmMove,
}) {
  useEscClose(isOpen, onClose);

  const [paper, setPaper] = useState(Number(initialPaper) || 1);
  const [chapters, setChapters] = useState([]);
  const [topics, setTopics] = useState([]);
  const [subtopics, setSubtopics] = useState([]);

  const [chapterId, setChapterId] = useState("");
  const [topicId, setTopicId] = useState("");
  const [subtopicId, setSubtopicId] = useState("");

  const [loading, setLoading] = useState(false);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLoading(true);
    getDocs(query(collection(db, "chapters"), where("paper", "==", Number(paper))))
      .then((snap) => {
        if (!active) return;
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (Number(a.sequenceOrder) || 0) - (Number(b.sequenceOrder) || 0));
        setChapters(list);
        setChapterId(list[0]?.id || "");
      })
      .catch(() => {
        if (active) setChapters([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, paper]);

  useEffect(() => {
    if (!isOpen || !chapterId) {
      setTopics([]);
      setTopicId("");
      return;
    }
    let active = true;
    getDocs(query(collection(db, "topics"), where("chapterId", "==", chapterId)))
      .then((snap) => {
        if (!active) return;
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (Number(a.sequenceOrder) || 0) - (Number(b.sequenceOrder) || 0));
        setTopics(list);
        setTopicId(list[0]?.id || "");
      })
      .catch(() => {
        if (active) setTopics([]);
      });
    return () => {
      active = false;
    };
  }, [isOpen, chapterId]);

  useEffect(() => {
    if (!isOpen || !topicId) {
      setSubtopics([]);
      setSubtopicId("");
      return;
    }
    let active = true;
    getDocs(query(collection(db, "subtopics"), where("topicId", "==", topicId)))
      .then((snap) => {
        if (!active) return;
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (Number(a.sequenceOrder) || 0) - (Number(b.sequenceOrder) || 0));
        setSubtopics(list);
        setSubtopicId("");
      })
      .catch(() => {
        if (active) setSubtopics([]);
      });
    return () => {
      active = false;
    };
  }, [isOpen, topicId]);

  if (!isOpen) return null;

  const selectedChapter = chapters.find((c) => c.id === chapterId);
  const selectedTopic = topics.find((t) => t.id === topicId);
  const selectedSubtopic = subtopics.find((s) => s.id === subtopicId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedChapter || !selectedTopic) return;
    setMoving(true);
    try {
      await onConfirmMove({
        paper: Number(paper),
        chapterId: selectedChapter.id,
        chapterTitle: selectedChapter.title || "",
        topicId: selectedTopic.id,
        topicTitle: selectedTopic.title || "",
        subtopicId: selectedSubtopic?.id || "",
        subtopicTitle: selectedSubtopic?.title || "",
      });
    } finally {
      setMoving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-teal-500/10 text-teal-400 border border-teal-500/20">
              <FolderInput className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">অন্য অধ্যায় / টপিকে মুভ করুন</h3>
              <p className="text-[11px] text-slate-400">
                নির্বাচিত <strong className="text-teal-300">{selectedCount}টি</strong> প্রশ্ন নতুন গন্তব্যে স্থানান্তর হবে
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          {/* পত্র নির্বাচন */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950 rounded-xl border border-slate-800">
            {[1, 2].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPaper(p)}
                className={`py-2 rounded-lg font-bold transition-all ${
                  paper === p
                    ? "bg-amber-500 text-slate-950 shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                রসায়ন {p === 1 ? "১ম" : "২য়"} পত্র
              </button>
            ))}
          </div>

          {/* অধ্যায় */}
          <div>
            <label className="block text-slate-300 font-semibold mb-1">টার্গেট অধ্যায় *</label>
            <select
              value={chapterId}
              onChange={(e) => setChapterId(e.target.value)}
              disabled={loading || chapters.length === 0}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-teal-500"
            >
              {chapters.length === 0 ? (
                <option value="">অধ্যায় পাওয়া যায়নি</option>
              ) : (
                chapters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.sequenceOrder || 1}. {c.title}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* টপিক */}
          <div>
            <label className="block text-slate-300 font-semibold mb-1">টার্গেট টপিক *</label>
            <select
              value={topicId}
              onChange={(e) => setTopicId(e.target.value)}
              disabled={topics.length === 0}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-teal-500"
            >
              {topics.length === 0 ? (
                <option value="">এই অধ্যায়ে কোনো টপিক নেই</option>
              ) : (
                topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.sequenceOrder || 1}. {t.title}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* সাব-টপিক */}
          <div>
            <label className="block text-slate-300 font-semibold mb-1">সাব-টপিক (ঐচ্ছিক)</label>
            <select
              value={subtopicId}
              onChange={(e) => setSubtopicId(e.target.value)}
              disabled={!topicId}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-teal-500"
            >
              <option value="">-- সাধারণ / মূল টপিক --</option>
              {subtopics.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.sequenceOrder || 1}. {s.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={moving || !selectedChapter || !selectedTopic}
              className="px-5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold flex items-center gap-1.5 disabled:opacity-50"
            >
              {moving ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
              <span>{moving ? "মুভ হচ্ছে..." : `${selectedCount}টি মুভ করুন`}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
