import React, { useState, useEffect, useMemo } from "react";
import { db } from "../../../services/firebase";
import {
  collection,
  getDocs,
  doc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";
import {
  BookOpen,
  FolderPlus,
  Plus,
  FileText,
  X,
  RefreshCw,
} from "lucide-react";
import ChapterModal from "../curriculum/ChapterModal";
import TopicModal from "../curriculum/TopicModal";
import { cacheService } from "../../../services/cacheService";
import { contentVersionService } from "../../../services/contentVersionService";
import { useAdminToast, useEscClose } from "../AdminUxContext";

function SubtopicQuickModal({
  isOpen,
  chapterTitle,
  topicTitle,
  defaultSequence,
  onClose,
  onSave,
}) {
  useEscClose(isOpen, onClose);
  const [title, setTitle] = useState("");
  const [sequenceOrder, setSequenceOrder] = useState(defaultSequence || 1);
  const [videoUrl, setVideoUrl] = useState("");

  useEffect(() => {
    if (isOpen) {
      setTitle("");
      setSequenceOrder(defaultSequence || 1);
      setVideoUrl("");
    }
  }, [isOpen, defaultSequence]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      sequenceOrder: Number(sequenceOrder) || 1,
      videoUrl: videoUrl.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-[120] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-sm p-5 shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>

        <h3 className="text-sm font-bold text-white mb-0.5 flex items-center gap-1.5">
          <FileText className="w-4 h-4 text-purple-400" />
          <span>নতুন সাব-টপিক তৈরি</span>
        </h3>
        <p className="text-[11px] text-slate-400 mb-3 truncate">
          {chapterTitle} ➔ {topicTitle}
        </p>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="text-slate-300 block mb-1 font-semibold">সাব-টপিকের শিরোনাম</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="যেমন: ১.১ পরমাণু মডেলের ইতিহাস"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="text-slate-300 block mb-1 font-semibold">ক্রম নম্বর</label>
            <input
              type="number"
              required
              value={sequenceOrder}
              onChange={(e) => setSequenceOrder(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="text-slate-300 block mb-1 font-semibold">ভিডিও লিংক (ঐচ্ছিক)</label>
            <input
              type="url"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="https://youtube.com/..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-purple-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-xl text-slate-400 hover:text-white"
            >
              বাতিল
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-bold shadow-md active:scale-95"
            >
              সংরক্ষণ করুন ✓
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/**
 * Zero-Waterfall Parallel Chapter / Topic / Subtopic Selector.
 * Loads the full curriculum tree once in parallel so switching Paper/Chapter/Topic is 0ms instant.
 */
export default function ChapterTopicSelector({
  selectedPaper,
  onChangePaper,
  selectedChapter,
  onSelectChapter,
  selectedTopic,
  onSelectTopic,
  selectedSubtopic,
  onSelectSubtopic,
  onReadyChange,
  onSubtopicsChange,
}) {
  const toast = useAdminToast();
  const [allChapters, setAllChapters] = useState([]);
  const [allTopics, setAllTopics] = useState([]);
  const [allSubtopics, setAllSubtopics] = useState([]);
  const [loadingTree, setLoadingTree] = useState(true);

  const [showAddChapter, setShowAddChapter] = useState(false);
  const [showAddTopic, setShowAddTopic] = useState(false);
  const [showAddSubtopic, setShowAddSubtopic] = useState(false);

  const loadCurriculumTree = async () => {
    setLoadingTree(true);
    try {
      const [chapSnap, topSnap, subSnap] = await Promise.all([
        getDocs(collection(db, "chapters")),
        getDocs(collection(db, "topics")),
        getDocs(collection(db, "subtopics")),
      ]);

      const chList = chapSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (Number(a.sequenceOrder) || 0) - (Number(b.sequenceOrder) || 0));
      const topList = topSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (Number(a.sequenceOrder) || 0) - (Number(b.sequenceOrder) || 0));
      const subList = subSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (Number(a.sequenceOrder) || 0) - (Number(b.sequenceOrder) || 0));

      setAllChapters(chList);
      setAllTopics(topList);
      setAllSubtopics(subList);
    } catch (err) {
      console.error("Curriculum tree load error:", err);
      toast.error("সিলেবাস লোড করতে সমস্যা হয়েছে।");
    } finally {
      setLoadingTree(false);
      if (onReadyChange) onReadyChange(true);
    }
  };

  useEffect(() => {
    loadCurriculumTree();
  }, []);

  const chapters = useMemo(
    () => allChapters.filter((c) => Number(c.paper) === Number(selectedPaper)),
    [allChapters, selectedPaper]
  );

  const topics = useMemo(
    () => (selectedChapter?.id ? allTopics.filter((t) => t.chapterId === selectedChapter.id) : []),
    [allTopics, selectedChapter?.id]
  );

  const subtopics = useMemo(
    () => (selectedTopic?.id ? allSubtopics.filter((s) => s.topicId === selectedTopic.id) : []),
    [allSubtopics, selectedTopic?.id]
  );

  // Sync subtopics upward so QuestionBankList doesn't need to re-fetch them
  useEffect(() => {
    if (onSubtopicsChange) onSubtopicsChange(subtopics);
  }, [subtopics, onSubtopicsChange]);

  // Auto-select saved or first chapter when paper or tree changes
  useEffect(() => {
    if (loadingTree) return;
    if (chapters.length === 0) {
      onSelectChapter(null);
      onSelectTopic(null);
      if (onSelectSubtopic) onSelectSubtopic(null);
      return;
    }
    const stillValid = selectedChapter && chapters.find((c) => c.id === selectedChapter.id);
    if (stillValid) return;

    let savedChId = "";
    try {
      savedChId = localStorage.getItem(`cc_admin_q_ch_${selectedPaper}`) || "";
    } catch {
      // ignore
    }
    const nextCh = chapters.find((c) => c.id === savedChId) || chapters[0];
    onSelectChapter(nextCh);
  }, [loadingTree, selectedPaper, chapters]);

  // Auto-select saved or first topic when chapter changes
  useEffect(() => {
    if (loadingTree) return;
    if (!selectedChapter?.id || topics.length === 0) {
      onSelectTopic(null);
      if (onSelectSubtopic) onSelectSubtopic(null);
      return;
    }
    const stillValid = selectedTopic && topics.find((t) => t.id === selectedTopic.id);
    if (stillValid) return;

    let savedTopId = "";
    try {
      savedTopId = localStorage.getItem(`cc_admin_q_top_${selectedChapter.id}`) || "";
    } catch {
      // ignore
    }
    const nextTop = topics.find((t) => t.id === savedTopId) || topics[0];
    onSelectTopic(nextTop);
  }, [loadingTree, selectedChapter?.id, topics]);

  // Reset subtopic if it no longer belongs to current topic
  useEffect(() => {
    if (selectedSubtopic && !subtopics.some((s) => s.id === selectedSubtopic.id)) {
      if (onSelectSubtopic) onSelectSubtopic(null);
    }
  }, [subtopics, selectedSubtopic]);

  // Quick Add Handlers
  const handleSaveNewChapter = async (formData) => {
    try {
      const id = `ch_${Date.now()}`;
      const newCh = {
        id,
        paper: Number(selectedPaper),
        title: formData.title,
        sequenceOrder: Number(formData.sequenceOrder) || chapters.length + 1,
        description: formData.description || "",
        createdAt: serverTimestamp(),
      };
      await setDoc(doc(db, "chapters", id), newCh);
      cacheService.invalidatePattern("chapter_");
      contentVersionService.bumpVersion("curriculum");
      setAllChapters((prev) =>
        [...prev, newCh].sort((a, b) => (Number(a.sequenceOrder) || 0) - (Number(b.sequenceOrder) || 0))
      );
      onSelectChapter(newCh);
      setShowAddChapter(false);
      toast.success(`"${newCh.title}" অধ্যায় তৈরি হয়েছে!`);
    } catch (err) {
      toast.error("অধ্যায় তৈরি ব্যর্থ: " + err.message);
    }
  };

  const handleSaveNewTopic = async (formData) => {
    if (!selectedChapter) return;
    try {
      const id = `top_${Date.now()}`;
      const newTop = {
        id,
        chapterId: selectedChapter.id,
        paper: Number(selectedPaper),
        title: formData.title,
        sequenceOrder: Number(formData.sequenceOrder) || topics.length + 1,
        createdAt: serverTimestamp(),
      };
      await setDoc(doc(db, "topics", id), newTop);
      cacheService.invalidatePattern("chapter_");
      contentVersionService.bumpVersion("curriculum");
      setAllTopics((prev) =>
        [...prev, newTop].sort((a, b) => (Number(a.sequenceOrder) || 0) - (Number(b.sequenceOrder) || 0))
      );
      onSelectTopic(newTop);
      setShowAddTopic(false);
      toast.success(`"${newTop.title}" টপিক তৈরি হয়েছে!`);
    } catch (err) {
      toast.error("টপিক তৈরি ব্যর্থ: " + err.message);
    }
  };

  const handleSaveNewSubtopic = async (formData) => {
    if (!selectedChapter || !selectedTopic) return;
    try {
      const id = `sub_${Date.now()}`;
      const newSub = {
        id,
        chapterId: selectedChapter.id,
        topicId: selectedTopic.id,
        paper: Number(selectedPaper),
        title: formData.title,
        sequenceOrder: Number(formData.sequenceOrder) || subtopics.length + 1,
        videoUrl: formData.videoUrl || "",
        createdAt: serverTimestamp(),
      };
      await setDoc(doc(db, "subtopics", id), newSub);
      cacheService.invalidatePattern("chapter_");
      contentVersionService.bumpVersion("curriculum");
      setAllSubtopics((prev) =>
        [...prev, newSub].sort((a, b) => (Number(a.sequenceOrder) || 0) - (Number(b.sequenceOrder) || 0))
      );
      if (onSelectSubtopic) onSelectSubtopic(newSub);
      setShowAddSubtopic(false);
      toast.success(`"${newSub.title}" সাব-টপিক তৈরি হয়েছে!`);
    } catch (err) {
      toast.error("সাব-টপিক তৈরি ব্যর্থ: " + err.message);
    }
  };

  return (
    <>
      <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-3.5">
        {/* Compact Top Strip: Paper Switch + Breadcrumb + Quick Refresh */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-950/80 rounded-xl">
            {[1, 2].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => onChangePaper(p)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${
                  selectedPaper === p
                    ? "bg-emerald-500 text-slate-950"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                রসায়ন {p === 1 ? "১ম" : "২য়"} পত্র
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            {selectedChapter && (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-slate-400 truncate max-w-md">
                <span className="text-slate-200 font-semibold truncate">{selectedChapter.title}</span>
                {selectedTopic && (
                  <>
                    <span className="text-slate-600">/</span>
                    <span className="text-emerald-400 font-semibold truncate">{selectedTopic.title}</span>
                  </>
                )}
              </span>
            )}
            <button
              type="button"
              onClick={loadCurriculumTree}
              title="সিলেবাস রিফ্রেশ"
              className="p-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] text-slate-400 hover:text-white"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingTree ? "animate-spin text-emerald-400" : ""}`} />
            </button>
          </div>
        </div>

        {/* 3 Clean Inline Selectors */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* অধ্যায় */}
          <div className="space-y-1">
            <div className="flex items-center justify-between px-0.5">
              <label className="text-[11px] text-slate-400 font-semibold flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                <span>অধ্যায়</span>
              </label>
              <button
                type="button"
                onClick={() => setShowAddChapter(true)}
                className="text-[11px] text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-0.5"
              >
                <Plus className="w-3 h-3" /> নতুন
              </button>
            </div>
            <select
              value={selectedChapter?.id || ""}
              onChange={(e) => {
                const ch = chapters.find((c) => c.id === e.target.value) || null;
                try {
                  if (ch?.id) localStorage.setItem(`cc_admin_q_ch_${selectedPaper}`, ch.id);
                } catch {
                  // ignore
                }
                onSelectChapter(ch);
              }}
              disabled={loadingTree || chapters.length === 0}
              className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 disabled:opacity-50"
            >
              {loadingTree ? (
                <option>লোড হচ্ছে...</option>
              ) : chapters.length === 0 ? (
                <option value="">কোনো অধ্যায় নেই</option>
              ) : (
                chapters.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.sequenceOrder || 1}. {ch.title}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* টপিক */}
          <div className="space-y-1">
            <div className="flex items-center justify-between px-0.5">
              <label className="text-[11px] text-slate-400 font-semibold flex items-center gap-1.5">
                <FolderPlus className="w-3.5 h-3.5 text-slate-400" />
                <span>টপিক</span>
              </label>
              <button
                type="button"
                disabled={!selectedChapter}
                onClick={() => setShowAddTopic(true)}
                className="text-[11px] text-emerald-400 hover:text-emerald-300 disabled:text-slate-600 font-semibold flex items-center gap-0.5"
              >
                <Plus className="w-3 h-3" /> নতুন
              </button>
            </div>
            <select
              value={selectedTopic?.id || ""}
              onChange={(e) => {
                const top = topics.find((t) => t.id === e.target.value) || null;
                try {
                  if (selectedChapter?.id && top?.id) {
                    localStorage.setItem(`cc_admin_q_top_${selectedChapter.id}`, top.id);
                  }
                } catch {
                  // ignore
                }
                onSelectTopic(top);
              }}
              disabled={loadingTree || topics.length === 0}
              className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 disabled:opacity-50"
            >
              {loadingTree ? (
                <option>লোড হচ্ছে...</option>
              ) : topics.length === 0 ? (
                <option value="">কোনো টপিক নেই</option>
              ) : (
                topics.map((top) => (
                  <option key={top.id} value={top.id}>
                    {top.sequenceOrder || 1}. {top.title}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* সাব-টপিক */}
          <div className="space-y-1">
            <div className="flex items-center justify-between px-0.5">
              <label className="text-[11px] text-slate-400 font-semibold flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-400" />
                <span>সাব-টপিক (ঐচ্ছিক)</span>
              </label>
              <button
                type="button"
                disabled={!selectedTopic}
                onClick={() => setShowAddSubtopic(true)}
                className="text-[11px] text-emerald-400 hover:text-emerald-300 disabled:text-slate-600 font-semibold flex items-center gap-0.5"
              >
                <Plus className="w-3 h-3" /> নতুন
              </button>
            </div>
            <select
              value={selectedSubtopic?.id || ""}
              onChange={(e) => {
                const sub = e.target.value
                  ? subtopics.find((s) => s.id === e.target.value) || null
                  : null;
                if (onSelectSubtopic) onSelectSubtopic(sub);
              }}
              disabled={loadingTree || !selectedTopic}
              className="w-full bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-2 text-slate-100 disabled:opacity-50"
            >
              <option value="">সকল সাব-টপিক ({subtopics.length})</option>
              {subtopics.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.sequenceOrder || 1}. {sub.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <ChapterModal
        isOpen={showAddChapter}
        defaultSequence={chapters.length + 1}
        onClose={() => setShowAddChapter(false)}
        onSave={handleSaveNewChapter}
      />

      <TopicModal
        isOpen={showAddTopic}
        chapterTitle={selectedChapter?.title || "অধ্যায়"}
        defaultSequence={topics.length + 1}
        onClose={() => setShowAddTopic(false)}
        onSave={handleSaveNewTopic}
      />

      <SubtopicQuickModal
        isOpen={showAddSubtopic}
        chapterTitle={selectedChapter?.title || "অধ্যায়"}
        topicTitle={selectedTopic?.title || "টপিক"}
        defaultSequence={subtopics.length + 1}
        onClose={() => setShowAddSubtopic(false)}
        onSave={handleSaveNewSubtopic}
      />
    </>
  );
}
