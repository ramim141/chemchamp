import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Home,
  BookOpen,
  GraduationCap,
  Flame,
  Trophy,
  User,
  Box,
  LayoutGrid,
  X,
  HelpCircle,
  ShieldCheck,
  Volume2,
  VolumeX,
  FileQuestion,
  Crown,
  ListTree,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import ThemeToggle from "./ThemeToggle";
import { soundService } from "../../services/soundService";

const MORE_ROUTES = ["/question-bank", "/vault", "/leaderboard", "/profile", "/pricing"];

export default function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  const [visible, setVisible] = useState(true);
  const [moreOpen, setMoreOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => soundService.isSoundEnabled());
  const lastScrollY = useRef(0);
  const scrollThreshold = 8;

  // Reveal bottom nav & close sheet on route change
  useEffect(() => {
    setVisible(true);
    setMoreOpen(false);
    lastScrollY.current = window.scrollY;
  }, [location.pathname]);

  // Hide on scroll down, reveal on scroll up
  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.scrollY;
          const diff = currentScrollY - lastScrollY.current;
          if (currentScrollY < 50) {
            setVisible(true);
          } else if (diff > scrollThreshold && currentScrollY > 70) {
            setVisible(false);
          } else if (diff < -scrollThreshold) {
            setVisible(true);
          }
          lastScrollY.current = currentScrollY;
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const primaryTabs = [
    { to: "/dashboard", label: "হোম", icon: Home },
    { to: "/study", label: "স্টাডি", icon: BookOpen },
    { to: "/exams", label: "এক্সাম", icon: GraduationCap },
    { to: "/3d-lab", label: "৩ডি ল্যাব", icon: Box },
  ];

  const isMoreActive = MORE_ROUTES.includes(location.pathname);

  const moreApps = [
    {
      label: "ChemChamp PRO",
      sub: "সাবস্ক্রিপশন ও প্ল্যান",
      icon: Crown,
      accent: "bg-amber-500/20 text-amber-300 border-amber-500/40",
      onClick: () => navigate("/pricing"),
    },
    {
      label: "প্রশ্ন ব্যাংক",
      sub: "সব MCQ, CQ ও SQ",
      icon: FileQuestion,
      accent: "bg-indigo-500/15 text-indigo-400 border-indigo-500/30",
      onClick: () => navigate("/question-bank"),
    },
    {
      label: "ফর্মুলা ভল্ট",
      sub: "বিক্রিয়া ও সূত্র",
      icon: Flame,
      accent: "bg-teal-500/15 text-teal-400 border-teal-500/30",
      onClick: () => navigate("/vault"),
    },
    {
      label: "লিডারবোর্ড",
      sub: "অল-বিডি র‍্যাংক",
      icon: Trophy,
      accent: "bg-amber-500/15 text-amber-400 border-amber-500/30",
      onClick: () => navigate("/leaderboard"),
    },
    {
      label: "আমার প্রোফাইল",
      sub: "মিস্টেক খাতা ও স্ট্যাটস",
      icon: User,
      accent: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
      onClick: () => navigate("/profile"),
    },
    {
      label: "ডাউট জিজ্ঞাসা",
      sub: "স্যারের ২৪/৭ সাপোর্ট",
      icon: HelpCircle,
      accent: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",
      onClick: () => {
        setMoreOpen(false);
        window.dispatchEvent(new CustomEvent("open-doubt-modal"));
      },
    },
    ...(isAdmin
      ? [
          {
            label: "অ্যাডমিন স্টুডিও",
            sub: "কনটেন্ট ম্যানেজার",
            icon: ShieldCheck,
            accent: "bg-rose-500/15 text-rose-400 border-rose-500/30",
            onClick: () => navigate("/admin"),
          },
        ]
      : []),
  ];

  const handleToggleSound = () => {
    const next = soundService.toggleSound();
    setSoundEnabled(next);
    if (next) soundService.playClick();
  };

  return (
    <>
      {/* Native 5-Tab Mobile Bottom App Bar */}
      <div
        className={`bottom-nav-container md:hidden fixed bottom-0 left-0 right-0 z-40 px-3 pb-[calc(0.6rem+env(safe-area-inset-bottom,0px))] pt-1 pointer-events-none transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          visible
            ? "translate-y-0 opacity-100"
            : "translate-y-24 opacity-0 pointer-events-none"
        }`}
      >
        <nav className="max-w-md mx-auto pointer-events-auto bg-slate-950/92 backdrop-blur-2xl border border-white/10 rounded-3xl px-1.5 py-1.5 shadow-[0_-10px_35px_rgba(0,0,0,0.75),0_8px_24px_rgba(0,0,0,0.5)] grid grid-cols-5 items-center ring-1 ring-white/5">
          {primaryTabs.map((item) => {
            const isStudyActive = item.to === "/study" && location.pathname === "/study";
            const Icon = isStudyActive ? ListTree : item.icon;
            const displayLabel = isStudyActive ? "টপিক" : item.label;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={(e) => {
                  soundService.playClick();
                  if (isStudyActive) {
                    e.preventDefault();
                    setMoreOpen(false);
                    window.dispatchEvent(new CustomEvent("toggle-study-sidebar-sheet"));
                  }
                }}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center py-1 rounded-2xl transition-all duration-200 relative active:scale-90 select-none ${
                    isActive ? "text-emerald-400 font-black" : "text-slate-400 font-medium"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div
                      className={`p-1.5 rounded-xl transition-all duration-200 ${
                        isActive
                          ? "bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/35 shadow-sm shadow-emerald-500/20"
                          : "text-slate-400"
                      }`}
                    >
                      <Icon className={`w-[18px] h-[18px] ${isActive ? "stroke-[2.5]" : "stroke-[1.9]"}`} />
                    </div>
                    <span
                      className={`text-[10px] mt-0.5 leading-none truncate ${
                        isActive ? "text-emerald-400 font-extrabold" : "text-slate-400"
                      }`}
                    >
                      {displayLabel}
                    </span>
                  </>
                )}
              </NavLink>
            );
          })}

          {/* 5th Slot: Native "আরও" App Drawer Trigger */}
          <button
            type="button"
            onClick={() => {
              soundService.playClick();
              setMoreOpen((o) => !o);
            }}
            className={`flex flex-col items-center justify-center py-1 rounded-2xl transition-all duration-200 relative active:scale-90 select-none cursor-pointer ${
              moreOpen || isMoreActive ? "text-emerald-400 font-black" : "text-slate-400 font-medium"
            }`}
          >
            <div
              className={`p-1.5 rounded-xl transition-all duration-200 ${
                moreOpen || isMoreActive
                  ? "bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/35 shadow-sm shadow-emerald-500/20"
                  : "text-slate-400"
              }`}
            >
              <LayoutGrid className={`w-[18px] h-[18px] ${moreOpen || isMoreActive ? "stroke-[2.5]" : "stroke-[1.9]"}`} />
            </div>
            <span
              className={`text-[10px] mt-0.5 leading-none ${
                moreOpen || isMoreActive ? "text-emerald-400 font-extrabold" : "text-slate-400"
              }`}
            >
              আরও
            </span>
          </button>
        </nav>
      </div>

      {/* Native iOS/Android Slide-Up Bottom Sheet Menu */}
      {moreOpen &&
        createPortal(
          <div
            className="md:hidden fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-sm flex items-end justify-center animate-in fade-in duration-150"
            onClick={() => setMoreOpen(false)}
          >
            <div
              className="w-full max-w-md bg-slate-900 border-t border-x border-slate-800 rounded-t-3xl p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] shadow-2xl space-y-4 animate-sheet-up"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Drag Handle Bar */}
              <div className="w-10 h-1 rounded-full bg-slate-700 mx-auto" />

              {/* Sheet Header */}
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-white">আরও ফিচার ও সেটিংস</h3>
                  <p className="text-[11px] text-slate-400">এক ট্যাপেই প্রয়োজনীয় মডিউলে যান</p>
                </div>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  className="w-8 h-8 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-white flex items-center justify-center active:scale-90"
                  aria-label="বন্ধ করুন"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* App Icon Tile Grid */}
              <div className="grid grid-cols-2 gap-2.5">
                {moreApps.map((app) => {
                  const Icon = app.icon;
                  return (
                    <button
                      key={app.label}
                      type="button"
                      onClick={() => {
                        soundService.playClick();
                        setMoreOpen(false);
                        app.onClick();
                      }}
                      className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800/90 hover:border-emerald-500/35 active:scale-[0.97] transition-all text-left flex items-center gap-3 cursor-pointer"
                    >
                      <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${app.accent}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-extrabold text-white block truncate">{app.label}</span>
                        <span className="text-[10px] text-slate-400 block truncate">{app.sub}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Quick App Settings Row (Theme + Sound) */}
              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-300">অ্যাপ সেটিংস</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleSound}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer ${
                      soundEnabled
                        ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-400"
                        : "bg-slate-950 border-slate-800 text-slate-400"
                    }`}
                  >
                    {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                    <span>{soundEnabled ? "সাউন্ড চালু" : "মিউট"}</span>
                  </button>
                  <ThemeToggle />
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
