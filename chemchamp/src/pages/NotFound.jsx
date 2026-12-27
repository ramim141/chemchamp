import { Link } from "react-router-dom";
import { Home, BookOpen, Compass } from "lucide-react";
import Seo from "../components/common/Seo";
import { useAuth } from "../context/AuthContext";

export default function NotFound() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <Seo title="পেজ পাওয়া যায়নি (404)" path="/404" noindex />
      <div className="max-w-md w-full bg-slate-900/90 border border-slate-800 rounded-2xl p-7 text-center shadow-2xl space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
          <Compass className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-widest">
            Error 404
          </p>
          <h1 className="text-xl font-extrabold text-white">
            পেজটি খুঁজে পাওয়া যায়নি
          </h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            আপনি যে লিংকটি খুঁজছেন তা হয়তো সরানো হয়েছে বা ঠিকানাটি সঠিক নয়। নিচের বাটন ব্যবহার করে মূল পেজে ফিরে যান।
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <Link
            to={user ? "/dashboard" : "/"}
            className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-all"
          >
            <Home className="w-4 h-4" />
            <span>{user ? "ড্যাশবোর্ডে যান" : "হোম পেজে যান"}</span>
          </Link>
          <Link
            to="/chemistry"
            className="flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-xs flex items-center justify-center gap-2 transition-all"
          >
            <BookOpen className="w-4 h-4" />
            <span>কেমিস্ট্রি অধ্যায়সমূহ</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
