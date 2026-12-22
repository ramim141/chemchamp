import React, { useState, useMemo } from "react";
import { X, Sparkles, Copy, Check } from "lucide-react";
import { useEscClose, useAdminToast } from "../AdminUxContext";

const LEVEL_OPTIONS = [
  "HSC বোর্ড স্ট্যান্ডার্ড (সকল বোর্ড)",
  "মেডিকেল ভর্তি পরীক্ষা (Medical)",
  "বুয়েট ও ইঞ্জিনিয়ারিং (BUET/CKRUET)",
  "বিশ্ববিদ্যালয় ভর্তি (ঢাবি / GST)",
];

export default function AiPromptBuilderModal({
  isOpen,
  onClose,
  selectedPaper = 1,
  selectedChapter,
  selectedTopic,
  selectedSubtopic,
  selectedType = "MCQ",
}) {
  useEscClose(isOpen, onClose);
  const toast = useAdminToast();

  const [count, setCount] = useState(selectedType === "CQ" ? 4 : 15);
  const [level, setLevel] = useState(LEVEL_OPTIONS[0]);
  const [includeTable, setIncludeTable] = useState(selectedType === "CQ");
  const [extraNote, setExtraNote] = useState("");
  const [copied, setCopied] = useState(false);

  const generatedPrompt = useMemo(() => {
    const paperName = selectedPaper === 2 ? "রসায়ন ২য় পত্র" : "রসায়ন ১ম পত্র";
    const chapterName = selectedChapter?.title || "[অধ্যায়ের নাম]";
    const topicName = selectedTopic?.title || "[টপিকের নাম]";
    const subtopicPart = selectedSubtopic?.title ? ` (সাব-টপিক: ${selectedSubtopic.title})` : "";

    const schemaBlock =
      selectedType === "MCQ"
        ? `[
  {
    "type": "MCQ",
    "stem": "প্রশ্নের মূল বাক্য (গণিত/রাসায়নিক সংকেত $H_2SO_4$ বা $\\\\frac{a}{b}$ ফরম্যাটে)",
    "imageUrl": "",
    "options": ["অপশন ক", "অপশন খ", "অপশন গ", "অপশন ঘ"],
    "answerIndex": 0,
    "explanation": "সংক্ষিপ্ত ও স্পষ্ট ব্যাখ্যা (সূত্র ও হিসাবসহ)",
    "tag": "ঢাকা বোর্ড '২৪"
  }
]`
        : selectedType === "CQ"
        ? `[
  {
    "type": "CQ",
    "stem": "সৃজনশীল উদ্দীপক${includeTable ? " (প্রয়োজনে Markdown টেবিল ব্যবহার করো, প্রতিটি সারির মাঝে \\\\n দাও)" : ""}",
    "imageUrl": "",
    "subQuestions": [
      { "part": "ক", "question": "জ্ঞানমূলক প্রশ্ন", "answer": "সংক্ষিপ্ত সঠিক উত্তর", "marks": 1 },
      { "part": "খ", "question": "অনুধাবনমূলক প্রশ্ন", "answer": "ব্যাখ্যামূলক উত্তর", "marks": 2 },
      { "part": "গ", "question": "প্রয়োগমূলক প্রশ্ন", "answer": "ধাপে ধাপে গাণিতিক/ব্যাখ্যামূলক সমাধান", "marks": 3 },
      { "part": "ঘ", "question": "উচ্চতর দক্ষতামূলক প্রশ্ন", "answer": "বিশ্লেষণধর্মী সমাধান", "marks": 4 }
    ],
    "tag": "সকল বোর্ড '২৪"
  }
]`
        : `[
  {
    "type": "SQ",
    "stem": "সংক্ষিপ্ত প্রশ্ন",
    "imageUrl": "",
    "answer": "স্পষ্ট ও টু-দ্য-পয়েন্ট উত্তর",
    "subCategory": "জ্ঞানমূলক",
    "marks": 1,
    "tag": "ঢাকা বোর্ড '২৩"
  }
]`;

    return `তুমি একজন অভিজ্ঞ HSC ও অ্যাডমিশন রসায়ন (Chemistry) শিক্ষক।
নিচের বিষয়বস্তুর ওপর **${count}টি উচ্চমানের ${selectedType} প্রশ্ন** তৈরি করে শুধুমাত্র **Valid JSON Array** আকারে দাও (অতিরিক্ত কোনো লেখা নয়):

- **পত্র:** ${paperName}
- **অধ্যায়:** ${chapterName}
- **টপিক:** ${topicName}${subtopicPart}
- **লেভেল:** ${level}${includeTable && selectedType === "CQ" ? "\n- উদ্দীপকে উপযোগী ক্ষেত্রে Markdown Table (| কলাম ১ | কলাম ২ |) ব্যবহার করো।" : ""}${extraNote.trim() ? `\n- **অতিরিক্ত নির্দেশনা:** ${extraNote.trim()}` : ""}

### কঠোর ফরম্যাট নিয়মাবলি:
1. শুধুমাত্র valid JSON array দাও। কোনো trailing comma থাকবে না।
2. সব LaTeX ব্যাকস্ল্যাশ JSON-এ ডাবল এসকেপ (\\\\) করো — যেমন \`\\\\frac{w}{M}\`, \`\\\\text{ g}\`, \`\\\\implies\`, \`\\\\Delta\`, \`\\\\rightarrow\`।
3. ইনলাইন সমীকরণে \`$...$\` এবং আলাদা লাইনের বড় সমীকরণে \`$$...$$\` ব্যবহার করো। \`$$...$$\` এর পরে নতুন লাইন (\\\\n) দাও।
4. প্রতিটি প্রশ্নের উত্তর ১০০% নির্ভুল ও এনসিটিবি (হাজারী-নাগ / গুহ স্যার) মানদণ্ড অনুযায়ী হবে।

### JSON Schema:
\`\`\`json
${schemaBlock}
\`\`\``;
  }, [selectedPaper, selectedChapter, selectedTopic, selectedSubtopic, selectedType, count, level, includeTable, extraNote]);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedPrompt);
    setCopied(true);
    toast.success("AI প্রম্পট কপি হয়েছে! এখন ChatGPT বা Gemini-তে পেস্ট করুন।");
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">AI JSON প্রম্পট বিল্ডার ({selectedType})</h3>
              <p className="text-[11px] text-slate-400">
                {selectedChapter?.title || "অধ্যায়"} ➔ {selectedTopic?.title || "টপিক"}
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

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">প্রশ্নের সংখ্যা</label>
              <div className="flex items-center gap-1.5">
                {[4, 5, 10, 15, 20].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setCount(n)}
                    className={`flex-1 py-1.5 rounded-lg font-mono font-bold border transition-all ${
                      count === n
                        ? "bg-amber-500 text-slate-950 border-amber-400"
                        : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">পরীক্ষার মানদণ্ড</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-white focus:outline-none focus:border-amber-500"
              >
                {LEVEL_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
            <input
              type="text"
              value={extraNote}
              onChange={(e) => setExtraNote(e.target.value)}
              placeholder="অতিরিক্ত নির্দেশনা (ঐচ্ছিক, যেমন: গাণিতিক সমস্যা বেশি রাখো, ব্যতিক্রম যোগ করো)..."
              className="flex-1 w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
            {selectedType === "CQ" && (
              <label className="flex items-center gap-2 text-slate-300 font-semibold shrink-0 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeTable}
                  onChange={(e) => setIncludeTable(e.target.checked)}
                  className="rounded border-slate-700 accent-amber-500"
                />
                <span>টেবিল উদ্দীপক</span>
              </label>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-slate-400 font-semibold">কপি-রেডি প্রম্পট প্রিভিউ</span>
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition-all active:scale-95"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? "কপি হয়েছে!" : "প্রম্পট কপি করুন"}</span>
              </button>
            </div>
            <pre className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-[11.5px] font-mono text-slate-200 whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto">
              {generatedPrompt}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
