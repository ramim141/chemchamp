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
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3.5 py-1 rounded-full">
          <BookOpen className="w-3 h-3" />
          সিলেবাস রোডম্যাপ
        </span>
        <h2 className="text-2xl sm:text-4xl md:text-[2.75rem] font-black text-white tracking-tight mt-4 leading-tight">
          এইচএসসি ও এডমিশনের{" "}
          <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
            পূর্ণাঙ্গ অধ্যায়ভিত্তিক সিলেবাস
          </span>
        </h2>
        <p className="text-xs sm:text-sm md:text-base text-slate-400 mt-3 max-w-2xl mx-auto leading-relaxed">
          এনসিটিবি পাঠ্যক্রম ও বিগত ২০ বছরের বুয়েট, মেডিকেল ও ঢাবি ট্রেন্ড অনুসারে প্রতিটি অধ্যায়ের নোটস, প্রশ্নব্যাংক ও দাগানো বই সাজানো।
        </p>
      </div>

      {/* Animated Paper Switcher Tabs */}
      <div className="flex justify-center mb-8 sm:mb-10">
        <div className="p-1.5 bg-slate-900/90 border border-slate-800 rounded-2xl inline-flex items-center gap-1 shadow-lg">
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
                className={`relative px-4 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  isActive ? "text-slate-950 font-black" : "text-slate-400 hover:text-white"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="syllabus-paper-tab"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 shadow-sm"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Chapter Cards Grid */}
      <AnimatePresence mode="wait">
        <motion.div
          key={selectedPaper}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5"
        >
          {chapters.map((ch) => (
            <Link
              key={ch.num}
              to={ch.slug}
              className="landing-card p-5 sm:p-6 rounded-3xl bg-slate-900/75 border border-slate-800/90 hover:border-emerald-500/45 hover:bg-slate-900 flex flex-col justify-between group shadow-md overflow-hidden"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3.5">
                  <span className="w-9 h-9 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-xs font-mono font-black text-emerald-400 shrink-0 group-hover:scale-105 group-hover:border-emerald-500/40 transition-all">
                    {ch.num}
                  </span>
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    {ch.tag}
                  </span>
                </div>

                <h3 className="text-sm sm:text-base font-extrabold text-white mb-1.5 group-hover:text-emerald-300 transition-colors">
                  {ch.title}
                </h3>

                <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-amber-400 mb-3.5">
                  <Sparkles className="w-3 h-3" />
                  গুরুত্ব: {ch.weight}
                </span>

                {/* Topic Pills */}
                <div className="flex flex-wrap gap-1.5">
                  {ch.topics.map((topic) => (
                    <span
                      key={topic}
                      className="text-[11px] text-slate-300 bg-slate-950/80 border border-slate-800/80 px-2.5 py-1 rounded-lg"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 pt-3.5 border-t border-slate-800/70 flex items-center justify-between text-xs font-bold text-emerald-400">
                <span>MCQ + CQ + দাগানো বই</span>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}

          {/* Direct Full Curriculum Explorer Card */}
          <Link
            to="/chemistry"
            className="landing-card p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-emerald-500/12 via-slate-900 to-slate-950 border border-emerald-500/30 hover:border-emerald-400/60 flex flex-col justify-between group"
          >
            <div>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 flex items-center justify-center mb-4 shadow-md">
                <ArrowUpRight className="w-5 h-5" />
              </div>
              <h3 className="text-base font-black text-white mb-2">
                সকল অধ্যায়ের ফ্রি নোটস ও গাইড
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                লগইন ছাড়াই প্রতিটি অধ্যায়ের গুরুত্বপূর্ণ টপিক, সমীকরণ ও ভর্তি পরীক্ষার ফোকাস পয়েন্টগুলো এক নজরে পড়ে নিন।
              </p>
            </div>
            <div className="mt-5 pt-3.5 border-t border-emerald-500/20 flex items-center justify-between text-xs font-black text-emerald-400">
              <span>কেমিস্ট্রি ইনডেক্স দেখুন</span>
              <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
          </Link>
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
