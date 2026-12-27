import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useSiteSettings } from "../../services/siteSettingsService";
import {
  Heart,
  Sparkles,
  ShieldCheck,
  GraduationCap,
  ChevronRight,
} from "lucide-react";
import BrandLogo from "../common/BrandLogo";

export default function LandingFooter() {
  const { user } = useAuth();
  const siteSettings = useSiteSettings();
  const supportEmail = siteSettings.supportEmail || "support@chemchamp.com";
  return (
    <footer className="border-t border-slate-800/80 bg-slate-950 text-slate-400 pt-16 pb-12 px-4 sm:px-6 relative overflow-hidden">
      {/* Subtle Ambient Bottom Glow */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[640px] h-32 bg-emerald-500/5 blur-3xl pointer-events-none -z-10" />

      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10 mb-12">
          {/* Column 1: Brand & Mission */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-flex">
              <BrandLogo
                size="md"
                badge="PRO"
                subtitle="HSC ও এডমিশন কেমিস্ট্রির স্মার্ট প্ল্যাটফর্ম"
              />
            </Link>

            <p className="text-xs text-slate-300 leading-relaxed">
              বাংলাদেশের শিক্ষার্থীদের রসায়নের ভীতি দূর করে আত্মবিশ্বাসী করে তোলার জন্য নির্মিত একটি আধুনিক, ডেটা-ড্রাইভেন ও গেমিফাইড লার্নিং প্ল্যাটফর্ম। এনসিটিবি অনুমোদিত শীর্ষ শিক্ষকদের দাগানো বই ও বিগত ২০ বছরের বুয়েট/মেডিকেল ট্রেন্ড অনুসারে প্রস্তুত।
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1 text-[10.5px] font-mono">
              <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-emerald-400">
                ✓ ৩ দিন ফ্রি ট্রায়াল
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-teal-400">
                ✓ Offline Cached
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-amber-400">
                ✓ KaTeX LaTeX
              </span>
            </div>
          </div>

          {/* Column 2: Platform Modules / Public Content */}
          <div className="lg:col-span-3 space-y-3.5">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-white flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>{user ? "প্ল্যাটফর্ম মডিউল" : "কেমিস্ট্রি অধ্যায় ও নোটস"}</span>
            </h4>
            <ul className="space-y-2.5 text-xs">
              {[
                {
                  to: user ? "/dashboard" : "/chemistry",
                  label: user ? "ড্যাশবোর্ড ও ডেইলি মিশন" : "সকল কেমিস্ট্রি অধ্যায় (সিলেবাস)",
                },
                {
                  to: user ? "/study" : "/chemistry/qualitative-chemistry",
                  label: user ? "সিলেবাস ও স্টাডি হাব" : "গুণগত রসায়ন (১ম পত্র)",
                },
                {
                  to: user ? "/exams" : "/chemistry/organic-chemistry",
                  label: user ? "এক্সাম রুম ও প্রশ্নব্যাংক" : "জৈব রসায়ন ও সমীকরণ (২য় পত্র)",
                },
                {
                  to: user ? "/vault" : "/chemistry/chemical-changes",
                  label: user ? "কেমিস্ট্রি ফর্মুলা ভল্ট" : "রাসায়নিক পরিবর্তন ও বাফার",
                },
                {
                  to: user ? "/leaderboard" : "/chemistry/environmental-chemistry",
                  label: user ? "অল-বাংলাদেশ লিডারবোর্ড" : "পরিবেশ রসায়ন ও গ্যাস সূত্র",
                },
                {
                  to: user ? "/profile" : "/login",
                  label: user ? "মিস্টেক খাতা (Leitner Box)" : "ফ্রি একাউন্ট / লগইন করুন",
                },
              ].map((item) => (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    className="hover:text-emerald-400 transition-colors flex items-center gap-1.5 group"
                  >
                    <ChevronRight className="w-3 h-3 text-slate-600 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Admission & Target Tracks */}
          <div className="lg:col-span-3 space-y-3.5">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-white flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-teal-400" />
              <span>টার্গেট ট্র্যাক</span>
            </h4>
            <ul className="space-y-2.5 text-xs">
              {[
                { href: "#tracks", label: "ইঞ্জিনিয়ারিং রসায়ন (BUET / CKRUET)" },
                { href: "#tracks", label: "মেডিকেল রসায়ন (DMC / MATS)" },
                { href: "#tracks", label: "ভার্সিটি 'ক' ও গুচ্ছ (DU KA / GST)" },
                { href: "#syllabus", label: "HSC '২৬ ও '২৭ বোর্ড স্পেশাল" },
                { href: "#features", label: "হাজারী-নাগ ও সঞ্জিত স্যারের দাগানো লাইন" },
                { href: "#demo", label: "জৈব রসায়ন ৫০+ ফ্লিপকার্ড ডেক" },
              ].map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    className="hover:text-teal-400 transition-colors flex items-center gap-1.5 group"
                  >
                    <ChevronRight className="w-3 h-3 text-slate-600 group-hover:text-teal-400 group-hover:translate-x-0.5 transition-all" />
                    <span>{item.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Support & Contact */}
          <div className="lg:col-span-2 space-y-3.5">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-white flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              <span>সহায়তা ও যোগাযোগ</span>
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <a href="#faq" className="hover:text-amber-400 transition-colors flex items-center gap-1.5 group">
                  <ChevronRight className="w-3 h-3 text-slate-600 group-hover:text-amber-400 transition-colors" />
                  <span>সাধারণ প্রশ্নোত্তর (FAQ)</span>
                </a>
              </li>
              <li>
                <Link to="/login" className="hover:text-amber-400 transition-colors flex items-center gap-1.5 group">
                  <ChevronRight className="w-3 h-3 text-slate-600 group-hover:text-amber-400 transition-colors" />
                  <span>শিক্ষার্থী লগইন</span>
                </Link>
              </li>
              <li>
                <a
                  href={`mailto:${supportEmail}`}
                  className="hover:text-amber-400 transition-colors flex items-center gap-1.5 group"
                >
                  <ChevronRight className="w-3 h-3 text-slate-600 group-hover:text-amber-400 transition-colors" />
                  <span>হেল্প ও ফিডব্যাক ডেস্ক</span>
                </a>
              </li>
              <li>
                <Link
                  to="/privacy"
                  className="hover:text-amber-400 transition-colors flex items-center gap-1.5 group"
                >
                  <ChevronRight className="w-3 h-3 text-slate-600 group-hover:text-amber-400 transition-colors" />
                  <span>প্রাইভেসি পলিসি</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/terms"
                  className="hover:text-amber-400 transition-colors flex items-center gap-1.5 group"
                >
                  <ChevronRight className="w-3 h-3 text-slate-600 group-hover:text-amber-400 transition-colors" />
                  <span>ব্যবহারের নিয়মাবলি</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/refund-policy"
                  className="hover:text-amber-400 transition-colors flex items-center gap-1.5 group"
                >
                  <ChevronRight className="w-3 h-3 text-slate-600 group-hover:text-amber-400 transition-colors" />
                  <span>রিফান্ড পলিসি</span>
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 text-[11.5px]">
            <p>© {new Date().getFullYear()} ChemChamp. সর্বস্বত্ব সংরক্ষিত।</p>
            <span className="hidden sm:inline text-slate-700">•</span>
            <div className="flex items-center gap-1.5 text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-mono text-[11px]">সকল সিস্টেম সচল</span>
            </div>
          </div>

          <p className="text-[11.5px] text-slate-400 flex items-center gap-1.5">
            <span>বাংলাদেশের শিক্ষার্থীদের জন্য ভালোবাসায় নির্মিত</span>
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
          </p>
        </div>
      </div>
    </footer>
  );
}
