import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Search,
  Sparkles,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  GraduationCap,
  Clock,
  FlaskConical,
  CheckCircle2,
  X,
  FileText,
  Layers,
} from "lucide-react";
import Seo from "../components/common/Seo";
import ThemeToggle from "../components/common/ThemeToggle";
import { BrandMark } from "../components/common/BrandLogo";
import { useAuth } from "../context/AuthContext";
import { PUBLIC_CHAPTERS } from "../data/publicChapters";

const toBnDigits = (num) =>
  String(num).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);

export default function PublicChemistryIndex() {
  const { user } = useAuth();
  const [selectedPaper, setSelectedPaper] = useState("all"); // "all" | "1" | "2"
  const [searchQuery, setSearchQuery] = useState("");

  const paper1Count = useMemo(
    () => PUBLIC_CHAPTERS.filter((c) => Number(c.paper) === 1).length,
    []
  );
  const paper2Count = useMemo(
    () => PUBLIC_CHAPTERS.filter((c) => Number(c.paper) === 2).length,
    []
  );
  const totalConcepts = useMemo(
    () => PUBLIC_CHAPTERS.reduce((sum, c) => sum + (c.keyConcepts?.length || 0), 0),
    []
  );
  const totalMcqs = useMemo(
    () => PUBLIC_CHAPTERS.reduce((sum, c) => sum + (c.sampleMcqs?.length || 0), 0),
    []
  );

  const filtered = useMemo(() => {
    return PUBLIC_CHAPTERS.filter((ch) => {
      const matchPaper = selectedPaper === "all" || String(ch.paper) === selectedPaper;
      const q = searchQuery.trim().toLowerCase();
      const matchQuery =
        !q ||
        ch.title.toLowerCase().includes(q) ||
        ch.summary.toLowerCase().includes(q) ||
        ch.englishTitle.toLowerCase().includes(q) ||
        (ch.keyConcepts || []).some((kc) => kc.title.toLowerCase().includes(q));
      return matchPaper && matchQuery;
    });
  }, [selectedPaper, searchQuery]);

  const breadcrumbs = [
    { name: "হোম", item: "/" },
    { name: "রসায়ন পাঠসমূহ", item: "/chemistry" },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "HSC ও এডমিশন কেমিস্ট্রি অধ্যায়ভিত্তিক পাঠ ও সিলেবাস",
    description:
      "HSC রসায়ন ১ম ও ২য় পত্রের অধ্যায়ভিত্তিক সম্পূর্ণ সিলেবাস, মূল ধারণাসমূহ, সূত্র ও বিগত বছরের বোর্ড-বুয়েট স্ট্যান্ডার্ড মডেল প্রশ্ন।",
    url: "https://chemchamp.com/chemistry",
    provider: {
      "@type": "EducationalOrganization",
      name: "ChemChamp",
      url: "https://chemchamp.com",
    },
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-emerald-500/30 selection:text-emerald-300 pb-24 md:pb-0 overflow-x-clip">
      <Seo
        title="HSC কেমিস্ট্রি অধ্যায়ভিত্তিক পাঠ ও সিলেবাস"
        description="HSC রসায়ন ১ম ও ২য় পত্রের সম্পূর্ণ অধ্যায়ভিত্তিক সিলেবাস নোট, গুরুত্বপূর্ণ সূত্র এবং বিগত বছরের বোর্ড ও এডমিশন স্ট্যান্ডার্ড প্রশ্নব্যাংক।"
        path="/chemistry"
        breadcrumbs={breadcrumbs}
        jsonLd={jsonLd}
      />

      {/* Clean Sticky Header */}
      <nav className="border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/" className="inline-flex items-center gap-2 shrink-0 group">
              <BrandMark size={30} />
              <span
                className="text-base font-normal text-white tracking-wide"
                style={{ fontFamily: "'Righteous', 'Outfit', sans-serif" }}
              >
                Chem<span className="text-emerald-400">Champ</span>
              </span>
            </Link>
            <span className="hidden sm:inline text-slate-700">/</span>
            <span className="hidden sm:inline text-xs font-bold text-slate-400 truncate">
              কেমিস্ট্রি পাঠাগার
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggle />
            <Link
              to={user ? "/dashboard" : "/login"}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs inline-flex items-center gap-1.5 transition-all active:scale-95 shadow-sm"
            >
              <span>{user ? "ড্যাশবোর্ডে যান" : "৩ দিন ফ্রি শুরু করুন"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </nav>

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 flex-1 w-full space-y-8">
        {/* Editorial Hero Section */}
        <header className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-end pb-6 border-b border-slate-800/70">
          <div className="lg:col-span-8 space-y-3.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-[11px] font-bold">
              <BookOpen className="w-3.5 h-3.5" />
              <span>HSC ও এডমিশন কেমিস্ট্রি পাঠাগার</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-[1.2]">
              কেমিস্ট্রি অধ্যায়ভিত্তিক{" "}
              <span className="text-emerald-400">সিলেবাস ও কনসেপ্ট বুক</span>
            </h1>

            <p className="text-xs sm:text-sm text-slate-400 max-w-2xl leading-relaxed">
              এনসিটিবি (NCTB) পাঠ্যক্রম এবং বিগত ২০ বছরের বুয়েট, মেডিকেল ও ঢাকা বিশ্ববিদ্যালয়ের ভর্তি পরীক্ষার ট্রেন্ড বিশ্লেষণ করে সাজানো অধ্যায়ভিত্তিক কনসেপ্ট নোট, গুরুত্বপূর্ণ সূত্র ও মডেল MCQ।
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-[11.5px] font-semibold text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                বোর্ড + এডমিশন ফোকাসড
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                গুরুত্বপূর্ণ সূত্র ও ব্যাখ্যা
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                সম্পূর্ণ ফ্রি রিডিং অ্যাক্সেস
              </span>
            </div>
          </div>

          {/* Compact Syllabus Overview Stats Card */}
          <div className="lg:col-span-4 grid grid-cols-3 gap-2.5">
            <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800 text-center space-y-0.5">
              <p className="text-xl sm:text-2xl font-black text-white font-mono">
                {toBnDigits(PUBLIC_CHAPTERS.length)}
              </p>
              <p className="text-[11px] font-semibold text-slate-400">মোট অধ্যায়</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800 text-center space-y-0.5">
              <p className="text-xl sm:text-2xl font-black text-emerald-400 font-mono">
                {toBnDigits(totalConcepts)}+
              </p>
              <p className="text-[11px] font-semibold text-slate-400">মূল কনসেপ্ট</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800 text-center space-y-0.5">
              <p className="text-xl sm:text-2xl font-black text-sky-400 font-mono">
                {toBnDigits(totalMcqs)}+
              </p>
              <p className="text-[11px] font-semibold text-slate-400">মডেল MCQ</p>
            </div>
          </div>
        </header>

        {/* Clean Integrated Filter & Search Toolbar */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold">
            {[
              { id: "all", label: `সব অধ্যায় (${toBnDigits(PUBLIC_CHAPTERS.length)})` },
              { id: "1", label: `১ম পত্র (${toBnDigits(paper1Count)})` },
              { id: "2", label: `২য় পত্র (${toBnDigits(paper2Count)})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedPaper(tab.id)}
                className={`flex-1 md:flex-initial px-3.5 py-2 rounded-lg transition-all cursor-pointer ${
                  selectedPaper === tab.id
                    ? "bg-emerald-500 text-slate-950 font-black shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 left-3.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="অধ্যায়, টপিক বা ইংরেজি নাম খুঁজুন..."
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-10 pr-9 py-2.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="সার্চ মুছুন"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Chapters Grid */}
        {filtered.length === 0 ? (
          <div className="p-10 rounded-2xl bg-slate-900/60 border border-slate-800 text-center space-y-3">
            <FlaskConical className="w-8 h-8 text-slate-500 mx-auto" />
            <p className="text-sm font-bold text-white">কোনো অধ্যায় খুঁজে পাওয়া যায়নি</p>
            <p className="text-xs text-slate-400">
              অন্য কোনো কীওয়ার্ড দিয়ে চেষ্টা করুন অথবা ফিল্টার রিসেট করুন।
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedPaper("all");
                setSearchQuery("");
              }}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs cursor-pointer"
            >
              সব অধ্যায় দেখুন
            </button>
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {filtered.map((ch) => {
              const isPaperTwo = Number(ch.paper) === 2;
              const bnTitle = ch.title.replace(/\s*\([^)]*\)\s*$/, "").trim();
              const formulaCount = ch.importantFormulas?.length || 0;

              return (
                <Link
                  key={ch.slug}
                  to={`/chemistry/${ch.slug}`}
                  className={`group relative p-5 sm:p-6 rounded-2xl bg-slate-900/70 border transition-all duration-200 flex flex-col justify-between gap-4 hover:-translate-y-0.5 ${
                    isPaperTwo
                      ? "border-slate-800 hover:border-sky-500/45 hover:bg-slate-900"
                      : "border-slate-800 hover:border-emerald-500/45 hover:bg-slate-900"
                  }`}
                >
                  <div className="space-y-3">
                    {/* Top Meta Bar */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-7 h-7 rounded-lg font-mono text-xs font-black flex items-center justify-center shrink-0 ${
                            isPaperTwo
                              ? "bg-sky-500/15 text-sky-400 border border-sky-500/30"
                              : "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                          }`}
                        >
                          {String(ch.chapterNumber).padStart(2, "0")}
                        </span>
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${
                            isPaperTwo
                              ? "text-sky-400 bg-sky-500/10 border-sky-500/20"
                              : "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
                          }`}
                        >
                          {ch.paperName} • অধ্যায় {toBnDigits(ch.chapterNumber)}
                        </span>
                      </div>

                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 shrink-0">
                        <Clock className="w-3 h-3" />
                        <span>{ch.readTime}</span>
                      </span>
                    </div>

                    {/* Title & English Subtitle */}
                    <div className="space-y-0.5">
                      <h2
                        className={`text-base sm:text-lg font-extrabold text-white transition-colors leading-snug ${
                          isPaperTwo
                            ? "group-hover:text-sky-400"
                            : "group-hover:text-emerald-400"
                        }`}
                      >
                        {bnTitle}
                      </h2>
                      <p className="text-[11px] font-mono text-slate-400">
                        {ch.englishTitle}
                      </p>
                    </div>

                    {/* Summary */}
                    <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                      {ch.summary}
                    </p>

                    {/* Key Concept Chips */}
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {(ch.keyConcepts || []).slice(0, 3).map((kc, idx) => (
                        <span
                          key={idx}
                          className="text-[11px] text-slate-300 bg-slate-950/90 px-2.5 py-1 rounded-lg border border-slate-800/90 font-medium"
                        >
                          {kc.title}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="pt-3.5 border-t border-slate-800/80 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5 text-slate-500" />
                        {toBnDigits(ch.sampleMcqs?.length || 0)}টি MCQ
                      </span>
                      {formulaCount > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <Layers className="w-3.5 h-3.5 text-slate-500" />
                          {toBnDigits(formulaCount)}টি সূত্র
                        </span>
                      )}
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 text-xs font-extrabold transition-transform group-hover:translate-x-0.5 ${
                        isPaperTwo ? "text-sky-400" : "text-emerald-400"
                      }`}
                    >
                      <span>অধ্যায় পড়ুন</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </section>
        )}

        {/* Conversion CTA Strip */}
        <section className="p-6 sm:p-7 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-slate-900 to-sky-500/10 border border-emerald-500/25 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black text-emerald-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>ইন্টারেক্টিভ প্র্যাকটিস ও রিয়েল OMR পরীক্ষা</span>
            </span>
            <h2 className="text-lg sm:text-xl font-black text-white leading-snug">
              শুধু পড়া নয়—টাইমারযুক্ত OMR মক টেস্ট, ৩ডি ল্যাব ও মিস্টেক বক্সে প্রস্তুতি নিন
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              নতুন অ্যাকাউন্ট খুললেই পাচ্ছেন ৩ দিনের ফ্রি PRO ট্রায়াল। কোনো কার্ডের প্রয়োজন নেই।
            </p>
          </div>
          <Link
            to={user ? "/dashboard" : "/login"}
            className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-1.5 shrink-0 transition-all active:scale-95 shadow-md"
          >
            <span>{user ? "ড্যাশবোর্ডে প্রবেশ করুন" : "বিনামূল্যে শুরু করুন"}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </section>

        {/* Informative Educational Prose for SEO Depth */}
        <section className="p-6 rounded-2xl bg-slate-900/50 border border-slate-800/80 text-slate-300 space-y-3 text-xs sm:text-sm leading-relaxed">
          <h2 className="text-sm sm:text-base font-extrabold text-white flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>HSC ও এডমিশন কেমিস্ট্রি প্রস্তুতি নির্দেশিকা</span>
          </h2>
          <p>
            এইচএসসি রসায়ন প্রথম ও দ্বিতীয় পত্রে ভালো ফলাফল অর্জন এবং প্রকৌশল ও মেডিকেল ভর্তি পরীক্ষায় সফল হওয়ার জন্য মূল বইয়ের প্রতিটি ধারণার ওপর সুস্পষ্ট দখল থাকা প্রয়োজন। প্রথম পত্রের ক্ষেত্রে পর্যায়বৃত্ত ধর্ম, কোয়ান্টাম সংখ্যা এবং রাসায়নিক পরিবর্তনের সাম্যবস্থা (K<sub>p</sub> ও K<sub>c</sub>) সংক্রান্ত গাণিতিক সমস্যাগুলো সর্বাধিক গুরুত্ব বহন করে। অন্যদিকে দ্বিতীয় পত্রের জৈব রসায়ন অংশে নামীয় বিক্রিয়া ও সমাণুতা এবং পরিমাণগত রসায়ন অংশে টাইট্রেশন ও জারণ-বিজারণ সমতাকরণ অপরিহার্য।
          </p>
          <p>
            ChemChamp প্ল্যাটফর্মের মাধ্যমে শিক্ষার্থীরা কেবল তাত্ত্বিক ধারণাই নয়, বরং রিয়েল ওএমআর শিটে টাইমারযুক্ত মক টেস্ট এবং ভুল প্রশ্নের খাতা (Mistake Box) ব্যবহারের মাধ্যমে তাদের প্রস্তুতিকে শতভাগ নিখুঁত করতে পারে।
          </p>
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-slate-800/80 py-6 px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} ChemChamp. সর্বস্বত্ব সংরক্ষিত।</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/" className="hover:text-emerald-400 transition-colors">হোম</Link>
            <Link to="/privacy" className="hover:text-emerald-400 transition-colors">প্রাইভেসি পলিসি</Link>
            <Link to="/terms" className="hover:text-emerald-400 transition-colors">ব্যবহারের নিয়মাবলি</Link>
            <Link to="/refund-policy" className="hover:text-emerald-400 transition-colors">রিফান্ড পলিসি</Link>
          </div>
        </div>
      </footer>

      {/* Mobile App Floating Bottom Dock */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 px-3 pb-[calc(0.65rem+env(safe-area-inset-bottom,0px))] pt-1 pointer-events-none">
        <div className="max-w-md mx-auto pointer-events-auto bg-slate-900/95 backdrop-blur-2xl border border-slate-800 rounded-2xl p-2 shadow-2xl flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 pl-0.5">
            <Link
              to="/"
              aria-label="হোম"
              className="p-2 rounded-xl text-slate-400 hover:text-emerald-400 transition-all"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={() => setSelectedPaper(selectedPaper === "1" ? "all" : "1")}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                selectedPaper === "1"
                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/35"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              ১ম পত্র
            </button>
            <button
              type="button"
              onClick={() => setSelectedPaper(selectedPaper === "2" ? "all" : "2")}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                selectedPaper === "2"
                  ? "bg-sky-500/20 text-sky-400 border border-sky-500/35"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              ২য় পত্র
            </button>
          </div>

          <Link
            to={user ? "/dashboard" : "/login"}
            className="flex-1 py-2 px-3 bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-black text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{user ? "ড্যাশবোর্ড" : "ফ্রি প্র্যাকটিস"}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
