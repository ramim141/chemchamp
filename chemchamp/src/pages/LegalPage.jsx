import { Link } from "react-router-dom";
import { ArrowLeft, ShieldCheck, FileText, RotateCcw, Mail, MessageCircle } from "lucide-react";
import Seo from "../components/common/Seo";
import { BrandMark } from "../components/common/BrandLogo";

const SUPPORT_EMAIL = import.meta.env.VITE_SUPPORT_EMAIL || "support@chemchamp.com";
const SUPPORT_WHATSAPP = import.meta.env.VITE_SUPPORT_WHATSAPP || "";

const LEGAL_DOCS = {
  privacy: {
    path: "/privacy",
    title: "প্রাইভেসি পলিসি",
    subtitle: "ChemChamp কীভাবে আপনার ব্যক্তিগত তথ্য সংগ্রহ, সংরক্ষণ ও সুরক্ষা করে",
    icon: ShieldCheck,
    sections: [
      {
        heading: "১. আমরা কী কী তথ্য সংগ্রহ করি",
        body: "অ্যাকাউন্ট তৈরি ও লগইনের সময় আমরা আপনার নাম, ইমেইল ঠিকানা এবং প্রোফাইল ছবি (Google Sign-In ব্যবহার করলে) সংগ্রহ করি। এছাড়া আপনার শেখার অগ্রগতি—যেমন এক্সাম স্কোর, মিস্টেক বক্স, ডেইলি স্ট্রিক ও XP—আপনার অভিজ্ঞতা উন্নত করার জন্য সংরক্ষণ করা হয়।",
      },
      {
        heading: "২. তথ্যের ব্যবহার ও সুরক্ষা",
        body: "আপনার তথ্য শুধুমাত্র ChemChamp প্ল্যাটফর্মে পড়াশোনার অগ্রগতি ট্র্যাক করা, লিডারবোর্ড প্রদর্শন, পেমেন্ট ভেরিফিকেশন এবং কাস্টমার সাপোর্ট দেওয়ার কাজে ব্যবহৃত হয়। আমরা কোনো অবস্থাতেই শিক্ষার্থীর ব্যক্তিগত তথ্য তৃতীয় পক্ষের কাছে বিক্রি বা শেয়ার করি না।",
      },
      {
        heading: "৩. কুকি ও অফলাইন ক্যাশ",
        body: "দ্রুত লোডিং এবং দুর্বল ইন্টারনেটেও নিরবচ্ছিন্ন পড়ার সুবিধার জন্য ChemChamp ব্রাউজারের localStorage, IndexedDB এবং Service Worker ব্যবহার করে। আপনি যেকোনো সময় ব্রাউজার সেটিংস থেকে এই ক্যাশ মুছে ফেলতে পারেন।",
      },
      {
        heading: "৪. অ্যাকাউন্ট ও ডেটা মুছে ফেলা",
        body: "আপনি যদি আপনার অ্যাকাউন্ট বা ব্যক্তিগত ডেটা স্থায়ীভাবে মুছে ফেলতে চান, তবে আমাদের সাপোর্ট ইমেইলে যোগাযোগ করলে ৭ কার্যদিবসের মধ্যে তা সম্পন্ন করা হবে।",
      },
    ],
  },
  terms: {
    path: "/terms",
    title: "ব্যবহারের নিয়মাবলি",
    subtitle: "ChemChamp প্ল্যাটফর্ম ও এর কনটেন্ট ব্যবহারের শর্তাবলি",
    icon: FileText,
    sections: [
      {
        heading: "১. অ্যাকাউন্ট ব্যবহারের নিয়ম",
        body: "প্রতিটি অ্যাকাউন্ট একজন শিক্ষার্থীর ব্যক্তিগত ব্যবহারের জন্য। একই PRO অ্যাকাউন্ট একাধিক ব্যক্তির মধ্যে শেয়ার করা বা অটোমেটেড স্ক্রিপ্ট দিয়ে প্রশ্ন/কনটেন্ট স্ক্র্যাপ করা সম্পূর্ণ নিষিদ্ধ। নীতিমালা লঙ্ঘন করলে অ্যাকাউন্ট সাময়িক বা স্থায়ীভাবে স্থগিত করা হতে পারে।",
      },
      {
        heading: "২. মেধাস্বত্ব ও কনটেন্ট",
        body: "ChemChamp-এর সকল নোটস, ফ্ল্যাশকার্ড, ফর্মুলা শিট, মক টেস্ট এবং ৩ডি ল্যাব কনটেন্ট শিক্ষামূলক উদ্দেশ্যে প্রস্তুত। অনুমতি ছাড়া বাণিজ্যিকভাবে কপি বা পুনঃবিতরণ করা যাবে না।",
      },
      {
        heading: "৩. PRO সাবস্ক্রিপশন ও পেমেন্ট",
        body: "bKash বা Nagad-এর মাধ্যমে পেমেন্ট সাবমিট করার পর অ্যাডমিন টিম Transaction ID যাচাই করে সাধারণত ১–৬ ঘণ্টার মধ্যে (সর্বোচ্চ ২৪ ঘণ্টা) PRO অ্যাক্সেস অ্যাক্টিভ করে থাকেন। ভুয়া বা ভুল TrxID প্রদান করলে রিকোয়েস্ট বাতিল করা হবে।",
      },
      {
        heading: "৪. সেবার পরিবর্তন",
        body: "শিক্ষার্থীদের অভিজ্ঞতা আরও ভালো করতে ChemChamp যেকোনো সময় ফিচার, সিলেবাস বা প্ল্যানের শর্তাবলি হালনাগাদ করার অধিকার সংরক্ষণ করে।",
      },
    ],
  },
  refund: {
    path: "/refund-policy",
    title: "রিফান্ড পলিসি",
    subtitle: "PRO সাবস্ক্রিপশন ও পেমেন্ট সংক্রান্ত রিফান্ড নীতিমালা",
    icon: RotateCcw,
    sections: [
      {
        heading: "১. কখন রিফান্ড প্রযোজ্য হবে",
        body: "যদি একই প্ল্যানের জন্য ভুলবশত দুইবার টাকা পাঠানো হয় (ডুপ্লিকেট পেমেন্ট), অথবা পেমেন্ট অ্যাপ্রুভ হওয়ার পরও প্রযুক্তিগত ত্রুটির কারণে ৪৮ ঘণ্টার মধ্যে PRO অ্যাক্সেস চালু না হয়, তবে সম্পূর্ণ টাকা রিফান্ড করা হবে।",
      },
      {
        heading: "২. কখন রিফান্ড প্রযোজ্য হবে না",
        body: "PRO অ্যাক্সেস চালু হয়ে যাওয়ার পর এবং ডিজিটাল কনটেন্ট/মক টেস্ট ব্যবহার শুরু করার পর সাধারণত সাবস্ক্রিপশন ফি রিফান্ডযোগ্য নয়। তাই কেনার আগে ফ্রি ফিচার ও প্ল্যানের বিবরণ ভালোভাবে দেখে নেওয়ার অনুরোধ করা হলো।",
      },
      {
        heading: "৩. রিফান্ড আবেদন প্রক্রিয়া",
        body: "রিফান্ড বা পেমেন্ট সংক্রান্ত যেকোনো সমস্যার জন্য আপনার রেজিস্টার্ড ইমেইল, প্রেরকের মোবাইল নম্বর এবং Transaction ID (TrxID) সহ ৪৮ ঘণ্টার মধ্যে আমাদের সাপোর্টে যোগাযোগ করুন। যাচাই শেষে ৩–৫ কার্যদিবসের মধ্যে একই bKash/Nagad নম্বরে রিফান্ড পাঠানো হবে।",
      },
    ],
  },
};

export default function LegalPage({ type = "privacy" }) {
  const docData = LEGAL_DOCS[type] || LEGAL_DOCS.privacy;
  const Icon = docData.icon;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 px-4 py-8 sm:py-12">
      <Seo
        title={docData.title}
        description={docData.subtitle}
        path={docData.path}
      />

      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-emerald-400 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>হোম পেজে ফিরে যান</span>
          </Link>

          <Link to="/" className="inline-flex items-center gap-2">
            <BrandMark size={28} />
            <span className="text-sm font-bold text-white">ChemChamp</span>
          </Link>
        </div>

        {/* Navigation tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { key: "privacy", to: "/privacy", label: "প্রাইভেসি পলিসি" },
            { key: "terms", to: "/terms", label: "ব্যবহারের নিয়মাবলি" },
            { key: "refund", to: "/refund-policy", label: "রিফান্ড পলিসি" },
          ].map((tab) => (
            <Link
              key={tab.key}
              to={tab.to}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                type === tab.key
                  ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                  : "bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200"
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </div>

        {/* Main Content Card */}
        <article className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xl">
          <header className="space-y-2 border-b border-slate-800 pb-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-[11px] font-bold">
              <Icon className="w-3.5 h-3.5" />
              <span>ChemChamp অফিসিয়াল নীতিমালা</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
              {docData.title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">{docData.subtitle}</p>
          </header>

          <div className="space-y-5">
            {docData.sections.map((sec) => (
              <section key={sec.heading} className="space-y-1.5">
                <h2 className="text-sm sm:text-base font-bold text-emerald-300">
                  {sec.heading}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {sec.body}
                </p>
              </section>
            ))}
          </div>

          <footer className="pt-5 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400">
            <span>যেকোনো প্রশ্ন বা সহায়তার জন্য যোগাযোগ করুন:</span>
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 font-semibold transition-colors"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{SUPPORT_EMAIL}</span>
              </a>
              {SUPPORT_WHATSAPP && (
                <a
                  href={`https://wa.me/${SUPPORT_WHATSAPP.replace(/[^\d]/g, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 font-semibold transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp সাপোর্ট</span>
                </a>
              )}
            </div>
          </footer>
        </article>
      </div>
    </div>
  );
}
