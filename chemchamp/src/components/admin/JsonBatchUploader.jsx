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
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* ১. কমপ্যাক্ট ও তাৎক্ষণিক অধ্যায়-টপিক সিলেক্টর */}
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

      {/* ২. ক্লিন সেগমেন্টেড মোড সুইচ */}
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-900/70 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab("bank")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold ${
              activeTab === "bank"
                ? "bg-emerald-500 text-slate-950"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <ListFilter className="w-3.5 h-3.5" />
            <span>প্রশ্ন ব্যাংক</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("batch")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold ${
              activeTab === "batch"
                ? "bg-emerald-500 text-slate-950"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>JSON বাল্ক আপলোড</span>
          </button>
        </div>
      </div>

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
