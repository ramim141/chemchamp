import React, { useState, useEffect } from "react";
import ChapterTopicSelector from "./questions/ChapterTopicSelector";
import JsonBatchEditor from "./questions/JsonBatchEditor";
import QuestionBankList from "./questions/QuestionBankList";
import { FileJson, ListFilter } from "lucide-react";

export default function JsonBatchUploader() {
  const [selectedPaper, setSelectedPaper] = useState(() => {
    try {
      const saved = Number(localStorage.getItem("cc_admin_q_paper"));
      return saved === 2 ? 2 : 1;
    } catch {
      return 1;
    }
  });
  const [selectedChapter, setSelectedChapter] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [selectedSubtopic, setSelectedSubtopic] = useState(null);
  const [treeReady, setTreeReady] = useState(false);
  const [subtopics, setSubtopics] = useState([]);

  // সাব-ট্যাব: "bank" = প্রশ্ন ব্যাংক | "batch" = JSON বাল্ক আপলোড
  const [activeTab, setActiveTab] = useState(() => {
    try {
      const saved = localStorage.getItem("cc_admin_q_tab");
      return saved === "batch" ? "batch" : "bank";
    } catch {
      return "bank";
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("cc_admin_q_paper", String(selectedPaper));
    } catch {
      // ignore
    }
  }, [selectedPaper]);

  useEffect(() => {
    try {
      localStorage.setItem("cc_admin_q_tab", activeTab);
    } catch {
      // ignore
    }
  }, [activeTab]);

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* ১. ক্লিন ফ্রেমলেস হেডার + মোড ট্যাব (একই সারিতে) */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-800/80">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            প্রশ্ন ব্যাংক ম্যানেজার
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            প্রথমে পত্র, অধ্যায় ও টপিক সিলেক্ট করুন — তারপর প্রশ্ন দেখুন বা JSON বাল্ক আপলোড করুন
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab("bank")}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              activeTab === "bank"
                ? "bg-emerald-500 text-slate-950"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <ListFilter className="w-3.5 h-3.5" />
            <span>প্রশ্ন তালিকা</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("batch")}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              activeTab === "batch"
                ? "bg-emerald-500 text-slate-950"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>JSON আপলোড</span>
          </button>
        </div>
      </div>

      {/* ২. কমপ্যাক্ট অধ্যায়-টপিক ফিল্টার বার */}
      <ChapterTopicSelector
        selectedPaper={selectedPaper}
        onChangePaper={setSelectedPaper}
        selectedChapter={selectedChapter}
        onSelectChapter={setSelectedChapter}
        selectedTopic={selectedTopic}
        onSelectTopic={setSelectedTopic}
        selectedSubtopic={selectedSubtopic}
        onSelectSubtopic={setSelectedSubtopic}
        onReadyChange={setTreeReady}
        onSubtopicsChange={setSubtopics}
      />

      {/* ৩. সক্রিয় মোডের কনটেন্ট */}
      {activeTab === "batch" ? (
        <JsonBatchEditor
          selectedChapter={selectedChapter}
          selectedTopic={selectedTopic}
          selectedSubtopic={selectedSubtopic}
          selectedPaper={selectedPaper}
          onUploadSuccess={() => setActiveTab("bank")}
        />
      ) : (
        <QuestionBankList
          selectedChapter={selectedChapter}
          selectedTopic={selectedTopic}
          selectedSubtopic={selectedSubtopic}
          selectedPaper={selectedPaper}
          isReady={treeReady}
          subtopics={subtopics}
        />
      )}
    </div>
  );
}
