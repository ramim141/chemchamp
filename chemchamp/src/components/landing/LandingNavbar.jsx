import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Menu, X, Sparkles, ChevronRight, LogIn, FlaskConical } from "lucide-react";
import ThemeToggle from "../common/ThemeToggle";

export default function LandingNavbar({ toggles = {} }) {
  const { user, profile, loginWithGoogle } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleAction = async () => {
    if (user) {
      if (profile?.onboardingCompleted) {
        navigate("/dashboard");
      } else {
        navigate("/onboarding");
      }
    } else {
      try {
        await loginWithGoogle();
      } catch (err) {
        console.error("Login failed:", err);
      }
    }
  };

  const navLinks = [
    { name: "কেমিস্ট্রি পাঠ", href: "/chemistry", isRouterLink: true },
    toggles.showFeatures !== false && { name: "ফিচারসমূহ", href: "#features" },
    toggles.showTracks !== false && { name: "টার্গেট ট্র্যাক", href: "#tracks" },
    toggles.showDemo !== false && { name: "লাইভ ডেমো", href: "#demo" },
    toggles.showSyllabus !== false && { name: "সিলেবাস", href: "#syllabus" },
    Boolean(toggles.showTestimonials) && { name: "সাফল্যের গল্প", href: "#testimonials" },
    toggles.showFAQ !== false && { name: "প্রশ্নোত্তর", href: "#faq" },
  ].filter(Boolean);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 transition-all duration-300 pt-2.5 sm:pt-3.5 px-3 sm:px-6">
      <div
        className={`max-w-6xl mx-auto rounded-2xl px-3.5 sm:px-5 h-14 sm:h-16 flex items-center justify-between transition-all duration-300 backdrop-blur-xl border ${
          scrolled
            ? "bg-slate-950/90 border-slate-800/90 shadow-2xl shadow-black/50"
            : "bg-slate-950/70 border-slate-800/60 shadow-lg shadow-black/20"
        }`}
      >
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-emerald-500 via-teal-400 to-cyan-400 flex items-center justify-center text-slate-950 shadow-md shadow-emerald-500/25 group-hover:scale-105 transition-transform">
            <FlaskConical className="w-4 h-4 sm:w-[18px] sm:h-[18px] stroke-[2.5]" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="text-sm sm:text-base font-black tracking-tight text-white group-hover:text-emerald-400 transition-colors">
                ChemChamp
              </span>
              <span className="text-[9px] uppercase font-extrabold tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-1.5 py-0.5 rounded-md">
                PRO
              </span>
            </div>
            <span className="text-[10px] text-slate-400 font-medium hidden sm:block">
              HSC & Admission Chemistry
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <div className="hidden lg:flex items-center gap-0.5 bg-slate-900/70 p-1 rounded-xl border border-slate-800/70">
          {navLinks.map((link) =>
            link.isRouterLink ? (
              <Link
                key={link.name}
                to={link.href}
                className="text-xs font-bold text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 px-3 py-1.5 rounded-lg transition-all"
              >
                {link.name}
              </Link>
            ) : (
              <a
                key={link.name}
                href={link.href}
                className="text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800/70 px-3 py-1.5 rounded-lg transition-all"
              >
                {link.name}
              </a>
            )
          )}
        </div>

        {/* Right CTA / Auth Button */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <ThemeToggle />
          <button
            onClick={handleAction}
            className="flex items-center gap-1.5 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 hover:from-emerald-400 hover:to-teal-300 text-slate-950 text-xs font-black py-2.5 px-4 rounded-xl shadow-md shadow-emerald-500/20 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            {user ? (
              <>
                <span>ড্যাশবোর্ড</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                <LogIn className="w-3.5 h-3.5" />
                <span>ফ্রি শুরু করুন</span>
              </>
            )}
          </button>
        </div>

        {/* Mobile quick action + drawer toggle */}
        <div className="flex md:hidden items-center gap-1.5">
          <ThemeToggle className="!w-8 !h-8 !rounded-lg" />
          <button
            onClick={handleAction}
            className="text-[11px] font-black bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 px-3 py-1.5 rounded-lg shadow-sm shadow-emerald-500/20 flex items-center gap-1 active:scale-95 cursor-pointer"
          >
            <span>{user ? "ড্যাশবোর্ড" : "শুরু করুন"}</span>
            <ChevronRight className="w-3 h-3" />
          </button>

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1.5 text-slate-300 hover:text-white rounded-lg bg-slate-900 border border-slate-800 active:scale-95 cursor-pointer"
            aria-label="মেনু"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden max-w-6xl mx-auto mt-2 bg-slate-900/95 border border-slate-800/90 rounded-2xl p-4 backdrop-blur-2xl shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="grid grid-cols-2 gap-2 mb-3">
            {navLinks.map((link) =>
              link.isRouterLink ? (
                <Link
                  key={link.name}
                  to={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center text-xs font-bold text-emerald-400 py-2.5 px-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 transition-all"
                >
                  {link.name}
                </Link>
              ) : (
                <a
                  key={link.name}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center text-xs font-semibold text-slate-300 hover:text-emerald-400 py-2.5 px-3 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-emerald-500/30 transition-all"
                >
                  {link.name}
                </a>
              )
            )}
          </div>
          <button
            onClick={() => {
              setMobileMenuOpen(false);
              handleAction();
            }}
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 font-black py-2.5 rounded-xl text-xs shadow-md shadow-emerald-500/20 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>{user ? "ড্যাশবোর্ডে প্রবেশ করুন" : "গুগল দিয়ে শুরু করুন (১০০% ফ্রি)"}</span>
          </button>
        </div>
      )}
    </nav>
  );
}
