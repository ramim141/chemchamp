import React, { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { BookOpen, ChevronRight, ArrowUpRight, Sparkles } from "lucide-react";

const PAPER_1_CHAPTERS = [
  {
    num: "০১",
    title: "ল্যাবরেটরির নিরাপদ ব্যবহার",
    weight: "১টি CQ + ২-৩টি MCQ",
    tag: "বোর্ড ও মেডিকেল",
    slug: "/chemistry",
    topics: ["সেফটি গ্লাস", "বুনসেন বার্নার", "দ্রাবক নিষ্কাশন", "প্রাথমিক চিকিৎসা"],
  },
  {
    num: "০২",
    title: "গুণগত রসায়ন (Qualitative Chem)",
    weight: "২টি CQ + ৪-৫টি MCQ",
    tag: "বুয়েট ও মেডিকেল মাস্ট",
    slug: "/chemistry/qualitative-chemistry",
    topics: ["বোর মডেল", "কোয়ান্টাম সংখ্যা", "হুন্ডের নীতি", "দ্রাব্যতা ও Ksp"],
  },
  {
    num: "০৩",
    title: "মৌলের পর্যায়বৃত্ত ধর্ম ও বন্ধন",
    weight: "২টি CQ + ৪-৫টি MCQ",
    tag: "বুয়েট রিটেন ফেভারিট",
    slug: "/chemistry",
    topics: ["s, p, d, f ব্লক", "আয়নীকরণ শক্তি", "ফাজানের নীতি", "সংকরায়ণ"],
  },
  {
    num: "০৪",
    title: "রাসায়নিক পরিবর্তন (Chemical Change)",
    weight: "২টি CQ + ৪-৫টি MCQ",
    tag: "ম্যাথ ও বাফার স্পেশাল",
    slug: "/chemistry/chemical-changes",
    topics: ["লা-শাতেলিয়ার", "Kp ও Kc হিসাব", "pH ও বাফার", "আর্হেনিয়াস সমীকরণ"],
  },
  {
    num: "০৫",
    title: "কর্মমুখী রসায়ন (Applied Chemistry)",
    weight: "১টি CQ + ৩টি MCQ",
    tag: "মেডিকেল ইনফো ব্যাংক",
    slug: "/chemistry",
    topics: ["খাদ্য নিরাপত্তা", "প্রিজারভেটিভস", "কোলয়েড", "টয়লেট্রিজ প্রস্তুতি"],
  },
];

const PAPER_2_CHAPTERS = [
  {
    num: "০১",
    title: "পরিবেশ রসায়ন (Environmental Chem)",
    weight: "২টি CQ + ৪টি MCQ",
    tag: "গ্যাস সূত্র ও ডাল্টন",
    slug: "/chemistry/environmental-chemistry",
    topics: ["বয়েল ও চার্লস", "গ্রাহামের ব্যাপন", "ভ্যান ডার ওয়ালস", "এসিড বৃষ্টি"],
  },
  {
    num: "০২",
    title: "জৈব রসায়ন (Organic Chemistry)",
    weight: "৩টি CQ + ৬-৭টি MCQ",
    tag: "সর্বোচ্চ মার্কস",
    slug: "/chemistry/organic-chemistry",
    topics: ["আইসোমারিজম", "মার্কনিকভ নীতি", "অ্যারোমেটিসিটি", "পলিমার ও বিক্রিয়া"],
  },
  {
    num: "০৩",
    title: "পরিমাণগত রসায়ন (Quantitative Chem)",
    weight: "২টি CQ + ৪-৫টি MCQ",
    tag: "টাইট্রেশন ও ম্যাথ",
    slug: "/chemistry",
    topics: ["মোলারিটি", "অম্ল-ক্ষার টাইট্রেশন", "জারণ-বিজারণ", "বিয়ার-ল্যাম্বার্ট"],
  },
  {
    num: "০৪",
    title: "তড়িৎ রসায়ন (Electrochemistry)",
    weight: "১টি CQ + ৩-৪টি MCQ",
    tag: "নার্নস্ট ও ফুয়েল সেল",
    slug: "/chemistry",
    topics: ["ফ্যারাডের সূত্র", "প্রমাণ কোষ বিভব", "নার্নস্ট সমীকরণ", "ফুয়েল সেল"],
  },
  {
    num: "০৫",
    title: "অর্থনৈতিক রসায়ন (Economic Chem)",
    weight: "১টি CQ + ২-৩টি MCQ",
    tag: "শিল্প ও পরিবেশ",
    slug: "/chemistry",
    topics: ["ইউরিয়া সার", "সিমেন্ট ও কাচ", "চামড়া ট্যানিং", "বর্জ্য পরিশোধন"],
  },
];

export default function SyllabusSection() {
  const [selectedPaper, setSelectedPaper] = useState("paper1");
  const chapters = selectedPaper === "paper1" ? PAPER_1_CHAPTERS : PAPER_2_CHAPTERS;

  return (
    <section id="syllabus" className="py-16 sm:py-24 px-4 sm:px-6 max-w-6xl mx-auto">
      <div className="text-center mb-10 sm:mb-12">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-400">
          সিলেবাস রোডম্যাপ
        </p>
        <h2 className="text-2xl sm:text-4xl md:text-[2.6rem] font-black text-slate-50 tracking-tight mt-3 leading-tight">
          এইচএসসি ও এডমিশনের{" "}
          <span className="text-emerald-400">
            পূর্ণাঙ্গ অধ্যায়ভিত্তিক সিলেবাস
          </span>
        </h2>
        <p className="text-xs sm:text-sm md:text-base text-slate-400 mt-3 max-w-2xl mx-auto leading-relaxed">
          এনসিটিবি পাঠ্যক্রম ও বিগত ২০ বছরের বুয়েট, মেডিকেল ও ঢাবি ট্রেন্ড অনুসারে প্রতিটি অধ্যায়ের নোটস, প্রশ্নব্যাংক ও দাগানো বই সাজানো।
        </p>
      </div>

      {/* Animated Paper Switcher Tabs */}
      <div className="flex justify-center mb-8 sm:mb-10">
        <div className="p-1 bg-slate-900 border border-slate-800 rounded-xl inline-flex items-center gap-1">
          {[
            { id: "paper1", label: "রসায়ন ১ম পত্র (৫ অধ্যায়)" },
            { id: "paper2", label: "রসায়ন ২য় পত্র (৫ অধ্যায়)" },
          ].map((tab) => {
            const isActive = selectedPaper === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedPaper(tab.id)}
                className={`relative px-4 sm:px-6 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  isActive ? "text-slate-950 font-black" : "text-slate-400 hover:text-slate-100"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="syllabus-paper-tab"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-emerald-500"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Clean Architectural Chapter List (Zero Box-in-Box Clutter) */}
      <AnimatePresence mode="wait">
        <motion.div
          key={selectedPaper}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="rounded-xl bg-slate-900 border border-slate-800 divide-y divide-slate-800/80 overflow-hidden"
        >
          {chapters.map((ch) => (
            <Link
              key={ch.num}
              to={ch.slug}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-6 py-4 sm:py-5 hover:bg-slate-950/60 transition-colors group"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <span className="w-9 h-9 rounded-lg bg-emerald-500/12 text-emerald-400 flex items-center justify-center text-xs font-black shrink-0 mt-0.5 tabular-nums">
                  {ch.num}
                </span>

                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-50 group-hover:text-emerald-400 transition-colors">
                      {ch.title}
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/12 text-emerald-400 shrink-0">
                      {ch.tag}
                    </span>
                  </div>

                  <p className="text-[11px] font-semibold text-amber-400 mt-1">
                    {ch.weight}
                  </p>

                  <p className="text-[11.5px] text-slate-400 mt-1.5 leading-relaxed">
                    {ch.topics.join("  •  ")}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2 pl-12 sm:pl-0 shrink-0 text-xs font-bold text-emerald-400">
                <span className="sm:hidden text-[11px]">অধ্যায় পড়ুন</span>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}

          {/* Footer Full Index Row */}
          <Link
            to="/chemistry"
            className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 bg-emerald-500/[0.06] hover:bg-emerald-500/10 transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0">
                <ArrowUpRight className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-black text-slate-50">
                  সকল অধ্যায়ের ফ্রি নোটস ও গাইড দেখুন
                </h3>
                <p className="text-[11px] text-slate-400">
                  লগইন ছাড়াই কেমিস্ট্রি ইনডেক্স এক্সপ্লোর করুন
                </p>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-emerald-400 shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </Link>
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
