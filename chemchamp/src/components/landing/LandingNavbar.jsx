import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Menu, X, Sparkles, ChevronRight, LogIn, FlaskConical } from "lucide-react";
import ThemeToggle from "../common/ThemeToggle";
import BrandLogo from "../common/BrandLogo";

export default function LandingNavbar({ toggles = {} }) {
  const { user, profile, loginWithGoogle } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let rafId = null;
    const onScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        const next = window.scrollY > 18;
        setScrolled((prev) => (prev === next ? prev : next));
        rafId = null;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const prefetchTarget = () => {
    if (user) {
      import("../../pages/Dashboard");
    } else {
      import("../../pages/Login");
    }
  };

  const handleAction = () => {
    if (user) {
      if (profile?.onboardingCompleted) {
        navigate("/dashboard");
      } else {
        navigate("/onboarding");
      }
    } else {
      navigate("/login");
    }
  };

  const navLinks = [
    { name: "নতুন (3D + PDF)", href: "#whats-new", isNew: true },
    toggles.showFeatures !== false && { name: "ফিচারসমূহ", href: "#features" },
    { name: "AI টিউটর", href: "#ai-tutor" },
    toggles.showSyllabus !== false && { name: "সিলেবাস", href: "#syllabus" },
    { name: "প্রাইসিং (PRO)", href: "#pricing" },
    Boolean(toggles.showTestimonials) && { name: "সাফল্যের গল্প", href: "#testimonials" },
    toggles.showFAQ !== false && { name: "প্রশ্নোত্তর", href: "#faq" },
  ].filter(Boolean);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 transition-all duration-300 pt-2.5 sm:pt-3.5 px-3 sm:px-6">
      <div
        className={`max-w-6xl mx-auto rounded-2xl px-3.5 sm:px-5 h-14 sm:h-15 flex items-center justify-between transition-all duration-300 backdrop-blur-xl border ${
          scrolled
            ? "bg-slate-950/92 border-slate-800 shadow-[0_4px_16px_-4px_rgba(15,23,42,0.18)]"
            : "bg-slate-950/80 border-slate-800/80 shadow-sm"
        }`}
      >
        {/* Brand Logo */}
        <Link to="/" className="shrink-0">
          <BrandLogo size="sm" badge="PRO" subtitle="HSC & Admission Chemistry" />
        </Link>

        {/* Desktop Links */}
        <div className="hidden lg:flex items-center gap-0.5">
          {navLinks.map((link) =>
            link.isRouterLink ? (
              <Link
                key={link.name}
                to={link.href}
                className="text-xs font-bold text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 px-3 py-1.5 rounded-lg transition-colors"
              >
                {link.name}
              </Link>
            ) : (
              <a
                key={link.name}
                href={link.href}
                className={`text-xs px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                  link.isNew
                    ? "font-semibold text-slate-100 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08]"
                    : "font-medium text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]"
                }`}
              >
                {link.isNew && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />}
                <span>{link.name}</span>
              </a>
            )
          )}
        </div>

        {/* Right CTA / Auth Button */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <ThemeToggle className="shadow-sm" />
          <button
            onClick={handleAction}
            onMouseEnter={prefetchTarget}
            onFocus={prefetchTarget}
            className="flex items-center gap-1.5 bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-bold py-2 px-4 rounded-xl active:scale-[0.98] transition-colors duration-150 cursor-pointer"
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

        {/* Mobile quick action + drawer toggle (Zero overflow on narrow screens) */}
        <div className="flex md:hidden items-center gap-2 shrink-0">
          <ThemeToggle className="!w-8 !h-8 !rounded-xl" />
          <button
            type="button"
            onClick={handleAction}
            className="hidden sm:inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-xs font-black bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-3 py-1.5 rounded-xl shadow-sm active:scale-95 cursor-pointer"
          >
            <span>{user ? "ড্যাশবোর্ড" : "শুরু করুন"}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="w-8 h-8 flex items-center justify-center text-slate-300 hover:text-white rounded-xl bg-slate-900 border border-slate-800 active:scale-95 cursor-pointer shrink-0"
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
                  className={`text-center text-xs py-2.5 px-3 rounded-xl border transition-colors flex items-center justify-center gap-1.5 ${
                    link.isNew
                      ? "font-semibold text-slate-100 bg-white/[0.05] border-white/[0.12]"
                      : "font-medium text-slate-300 hover:text-white bg-slate-950/70 border-slate-800 hover:border-white/[0.14]"
                  }`}
                >
                  {link.isNew && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />}
                  <span>{link.name}</span>
                </a>
              )
            )}
          </div>
          <button
            onClick={() => {
              setMobileMenuOpen(false);
              handleAction();
            }}
            className="w-full flex items-center justify-center gap-2 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>{user ? "ড্যাশবোর্ডে প্রবেশ করুন" : "গুগল দিয়ে শুরু করুন (১০০% ফ্রি)"}</span>
          </button>
        </div>
      )}
    </nav>
  );
}
