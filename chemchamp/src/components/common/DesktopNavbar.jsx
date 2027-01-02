import React, { useState, useEffect, useRef, lazy, Suspense } from "react";
import { NavLink, Link, useNavigate, useLocation } from "react-router-dom";
import {
  Home,
  BookOpen,
  GraduationCap,
  Flame,
  Trophy,
  ShieldCheck,
  Zap,
  LogOut,
  Search,
  Volume2,
  VolumeX,
  Bell,
  BellRing,
  User,
  ChevronDown,
  Sparkles,
  Box,
  FlaskConical,
  FileQuestion,
  Crown,
  Bot,
} from "lucide-react";
import { useAuth, getRpgRankInfo } from "../../context/AuthContext";
import { useSubscription } from "../../context/SubscriptionContext";
import { useSiteSettings } from "../../services/siteSettingsService";
import ThemeToggle from "./ThemeToggle";
import BrandLogo, { BrandMark } from "./BrandLogo";
import { soundService } from "../../services/soundService";
import { notificationService } from "../../services/notificationService";

const GlobalSearchModal = lazy(() => import("./GlobalSearchModal"));

export default function DesktopNavbar() {
  const { user, profile, isAdmin, logout } = useAuth();
  const { isPaidPro, isTrial, daysLeft, isPreviewFreeMode, togglePreviewFreeMode } = useSubscription();
  const siteSettings = useSiteSettings();
  const aiTutorEnabled = siteSettings?.aiTutorEnabled === true;
  const navigate = useNavigate();
  const location = useLocation();

  const mobilePageTitles = {
    "/dashboard": null,
    "/study": "স্টাডি হাব",
    "/exams": "এক্সাম রুম",
    "/question-bank": "প্রশ্ন ব্যাংক",
    "/vault": "ফর্মুলা ভল্ট",
    "/3d-lab": "৩ডি ল্যাব",
    "/leaderboard": "লিডারবোর্ড",
    "/profile": "আমার প্রোফাইল",
    "/pricing": "ChemChamp PRO",
  };
  const currentMobileTitle = mobilePageTitles[location.pathname] || null;
  const streak = profile?.streakCount || profile?.gamification?.streakCount || 1;
  const xp = profile?.gamification?.currentXP || 120;
  const currentRank = getRpgRankInfo(xp);

  const [showSearch, setShowSearch] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => soundService.isSoundEnabled());
  const [notifPermission, setNotifPermission] = useState(() => notificationService.getPermission());

  const userMenuRef = useRef(null);
  const mobileMenuRef = useRef(null);

  // Close menus on route change
  useEffect(() => {
    setShowUserMenu(false);
    setShowMobileMenu(false);
  }, [location.pathname]);

  // Close user dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target)) {
        setShowMobileMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Global Ctrl+K / Cmd+K shortcut listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        setShowSearch((prev) => !prev);
      }
      if (e.key === "Escape") {
        setShowUserMenu(false);
        setShowMobileMenu(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleToggleSound = () => {
    const nextState = soundService.toggleSound();
    setSoundEnabled(nextState);
    if (nextState) soundService.playClick();
  };

  const handleToggleNotif = async () => {
    soundService.playClick();
    if (notifPermission !== "granted") {
      const granted = await notificationService.requestPermission();
      setNotifPermission(granted ? "granted" : "denied");
    } else {
      notificationService.sendNotification(
        "রিমাইন্ডার সক্রিয় আছে! 🔔",
        "প্রতিদিন সন্ধ্যা ও সকালে আপনার স্টাডি রিমাইন্ডার পৌঁছে যাবে।"
      );
    }
  };

  const handleLogout = async () => {
    soundService.playClick();
    setShowUserMenu(false);
    setShowMobileMenu(false);
    await logout();
    navigate("/login", { replace: true });
  };

  const navLinks = [
    { to: "/dashboard", label: "হোম", icon: Home, prefetch: () => import("../../pages/Dashboard") },
    { to: "/study", label: "স্টাডি হাব", icon: BookOpen, prefetch: () => import("../../pages/StudyHub") },
    { to: "/exams", label: "এক্সাম রুম", icon: GraduationCap, prefetch: () => import("../../pages/Exams") },
    { to: "/question-bank", label: "প্রশ্ন ব্যাংক", icon: FileQuestion, prefetch: () => import("../../pages/QuestionBank") },
    { to: "/vault", label: "ভল্ট", icon: Flame, prefetch: () => import("../../pages/Vault") },
    { to: "/3d-lab", label: "৩ডি ল্যাব", icon: Box, prefetch: () => import("../../pages/Lab3D") },
    { to: "/leaderboard", label: "লিডারবোর্ড", icon: Trophy, prefetch: () => import("../../pages/Leaderboard") },
  ];

  return (
    <>
      {/* 1. Native Mobile App Bar (Clean, Route-Aware, Zero Overflow) */}
      <header className="desktop-navbar-container md:hidden sticky top-0 z-40 bg-slate-950/90 backdrop-blur-2xl border-b border-white/10 shadow-[0_4px_20px_rgba(0,0,0,0.45)]">
        <div className="px-3 h-14 flex items-center justify-between gap-2">
          {/* Left: Brand Logo or Route-Aware App Title */}
          <Link
            to="/dashboard"
            onClick={() => soundService.playClick()}
            className="flex items-center gap-2 min-w-0 active:scale-95 transition-transform"
          >
            {currentMobileTitle ? (
              <>
                <BrandMark size={32} className="drop-shadow-[0_3px_10px_rgba(16,185,129,0.28)]" />
                <span className="text-sm sm:text-[15px] font-black text-white tracking-tight block truncate">
                  {currentMobileTitle}
                </span>
              </>
            ) : (
              <BrandLogo size="sm" badge={isPaidPro ? "PRO" : ""} />
            )}
          </Link>

          {/* Right: 3 Clean Native App Actions (Search, Streak, Profile Avatar) */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                setShowSearch(true);
              }}
              className="w-8 h-8 rounded-xl bg-slate-900/90 border border-slate-800 text-slate-300 hover:text-emerald-400 flex items-center justify-center transition-all active:scale-90"
              title="সার্চ করুন"
              aria-label="সার্চ করুন"
            >
              <Search className="w-4 h-4" />
            </button>

            <Link
              to="/leaderboard"
              onClick={() => soundService.playClick()}
              className="h-8 flex items-center gap-1 px-2 rounded-xl bg-amber-500/12 border border-amber-500/30 text-amber-300 text-xs font-black font-mono active:scale-90 transition-all"
              title="স্ট্রিক ও লিডারবোর্ড"
            >
              <Flame className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              <span>{streak}</span>
            </Link>

            <div className="relative" ref={mobileMenuRef}>
              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setShowMobileMenu((prev) => !prev);
                }}
                aria-label="প্রোফাইল মেনু"
                aria-expanded={showMobileMenu}
                className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center overflow-hidden shrink-0 active:scale-90 transition-all ring-1 ring-emerald-500/35 cursor-pointer"
                title="প্রোফাইল মেনু"
              >
                {user?.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || "User"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-4 h-4 text-emerald-400" />
                )}
              </button>

              {showMobileMenu && (
                <div className="absolute right-0 top-full mt-2 w-60 rounded-2xl bg-slate-900/95 backdrop-blur-2xl border border-slate-800 shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                  {/* User Info Header */}
                  <div className="p-2.5 rounded-xl bg-slate-950/75 border border-slate-800/80 mb-2">
                    <p className="text-xs font-extrabold text-slate-50 truncate">
                      {user?.displayName || profile?.displayName || profile?.name || "কেমিস্ট্রি শিক্ষার্থী"}
                    </p>
                    <p className="text-[10.5px] text-slate-400 truncate mt-0.5">
                      {user?.email || ""}
                    </p>
                    <div className="flex items-center justify-between gap-1 mt-2 pt-1.5 border-t border-slate-800/80">
                      <span className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded border ${currentRank.color}`}>
                        ⚔️ {currentRank.title}
                      </span>
                      <span className="text-[10.5px] font-bold text-teal-400 flex items-center gap-0.5">
                        <Zap className="w-3 h-3 fill-teal-400/40" />
                        {xp} XP
                      </span>
                    </div>
                  </div>

                  {/* Menu Links */}
                  <div className="space-y-1 text-xs font-semibold">
                    <Link
                      to="/dashboard"
                      onClick={() => {
                        soundService.playClick();
                        setShowMobileMenu(false);
                      }}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-200 hover:bg-slate-800/80 transition-colors"
                    >
                      <Home className="w-4 h-4 text-teal-400" />
                      <span>ড্যাশবোর্ড</span>
                    </Link>

                    <Link
                      to="/profile"
                      onClick={() => {
                        soundService.playClick();
                        setShowMobileMenu(false);
                      }}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-200 hover:bg-slate-800/80 transition-colors"
                    >
                      <User className="w-4 h-4 text-emerald-400" />
                      <span>আমার প্রোফাইল</span>
                    </Link>

                    <Link
                      to="/pricing"
                      onClick={() => {
                        soundService.playClick();
                        setShowMobileMenu(false);
                      }}
                      className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-amber-300 hover:bg-amber-500/10 transition-colors"
                    >
                      <span className="flex items-center gap-2.5">
                        <Crown className="w-4 h-4 text-amber-400" />
                        <span>{isPaidPro ? "আমার PRO সাবস্ক্রিপশন" : "ChemChamp PRO নিন"}</span>
                      </span>
                    </Link>

                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => {
                          soundService.playClick();
                          setShowMobileMenu(false);
                        }}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-amber-400 hover:bg-amber-500/10 transition-colors"
                      >
                        <ShieldCheck className="w-4 h-4 text-amber-400" />
                        <span>অ্যাডমিন স্টুডিও</span>
                      </Link>
                    )}

                    <div className="pt-1">
                      <ThemeToggle variant="pill" />
                    </div>
                  </div>

                  <div className="my-1.5 border-t border-slate-800/80" />

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-rose-400 hover:bg-rose-500/10 rounded-xl transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>লগআউট করুন</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* 2. Desktop Premium Top Navbar */}
      <header className="desktop-navbar-container hidden md:block sticky top-0 z-40 bg-slate-950/85 backdrop-blur-xl border-b border-slate-800/80">
        <div className="max-w-[1440px] mx-auto px-3 lg:px-5 h-16 flex items-center justify-between gap-2 lg:gap-4 min-w-0">
          {/* Left: Logo & Brand */}
          <Link to="/dashboard" className="shrink-0">
            <BrandLogo size="md" badge={isPaidPro ? "PRO" : ""} />
          </Link>

          {/* Center Navigation Links - Balanced & Zero Overflow */}
          <nav className="flex items-center gap-0.5 lg:gap-1 bg-slate-900/60 p-1 rounded-full border border-slate-800/80 min-w-0 overflow-x-auto no-scrollbar shadow-inner shadow-black/20">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onMouseEnter={item.prefetch}
                  onFocus={item.prefetch}
                  className={({ isActive }) =>
                    `px-2.5 lg:px-3 xl:px-3.5 py-1.5 rounded-full text-xs lg:text-[13px] font-medium flex items-center gap-1.5 whitespace-nowrap border transition-colors duration-150 select-none shrink-0 ${
                      isActive
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.12)]"
                        : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border-transparent"
                    }`
                  }
                >
                  <Icon className="w-3.5 h-3.5 lg:w-4 lg:h-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                if (location.pathname !== "/dashboard") {
                  navigate("/dashboard");
                  setTimeout(() => {
                    document.getElementById("ai-tutor")?.scrollIntoView({ behavior: "smooth", block: "center" });
                  }, 180);
                } else {
                  document.getElementById("ai-tutor")?.scrollIntoView({ behavior: "smooth", block: "center" });
                }
              }}
              className="px-2.5 lg:px-3 py-1.5 rounded-full text-xs lg:text-[13px] font-medium flex items-center gap-1.5 whitespace-nowrap border border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 transition-colors duration-150 select-none shrink-0 cursor-pointer"
              title={aiTutorEnabled ? "AI কেমিস্ট্রি টিউটর" : "AI কেমিস্ট্রি টিউটর — শীঘ্রই আসছে"}
            >
              <Bot className={`w-3.5 h-3.5 lg:w-4 lg:h-4 shrink-0 ${aiTutorEnabled ? "text-emerald-400" : "text-amber-400"}`} />
              <span>AI টিউটর</span>
              {!aiTutorEnabled && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[9px] font-black leading-none">
                  শীঘ্রই
                </span>
              )}
            </button>
          </nav>

          {/* Right Action Cluster - Clean, Compact & Guaranteed Inside Viewport */}
          <div className="flex items-center gap-1.5 lg:gap-2 shrink-0">
            {/* Quick Search Button (Cmd+K) */}
            <button
              type="button"
              onClick={() => {
                soundService.playClick();
                setShowSearch(true);
              }}
              className="w-8 h-8 rounded-full bg-slate-900/80 border border-slate-800 text-slate-400 hover:text-emerald-400 hover:border-slate-700 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              title="কুইক স্পটলাইট সার্চ (Ctrl+K বা Cmd+K)"
            >
              <Search className="w-4 h-4 text-emerald-400 shrink-0" />
            </button>

            {/* PRO / Upgrade CTA (Hidden if already paid PRO since BrandLogo displays PRO) */}
            {!isPaidPro && (
              <Link
                to="/pricing"
                onClick={() => soundService.playClick()}
                className="flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 rounded-full text-xs font-black transition-all shrink-0 whitespace-nowrap bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white preserve-white shadow-sm shadow-emerald-500/25"
                title={isTrial ? `ফ্রি ট্রায়াল চলছে (${daysLeft} দিন বাকি)` : "ChemChamp PRO আনলক করুন"}
              >
                <Crown className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden xl:inline">
                  {isTrial ? `ট্রায়াল (${daysLeft}দি)` : "PRO নিন"}
                </span>
                <span className="xl:hidden">PRO</span>
              </Link>
            )}

            {/* Streak Counter Pill */}
            <div
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-400 text-xs font-bold font-mono shrink-0 whitespace-nowrap"
              title={`আপনার বর্তমান স্ট্রিক ${streak} দিন`}
            >
              <Flame className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
              <span>{streak}</span>
              <span className="hidden xl:inline">দিন</span>
            </div>

            {/* Theme Toggle */}
            <ThemeToggle />

            {/* Admin Quick Icon (only on xl+ to keep bar spacious; always available in profile menu) */}
            {isAdmin && (
              <Link
                to="/admin"
                className="hidden xl:flex w-8 h-8 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 hover:bg-amber-500/20 items-center justify-center transition-colors shrink-0"
                title="অ্যাডমিন স্টুডিও"
              >
                <ShieldCheck className="w-4 h-4" />
              </Link>
            )}

            {/* User Profile Avatar with Dropdown Menu */}
            <div className="relative shrink-0" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => {
                  soundService.playClick();
                  setShowUserMenu((prev) => !prev);
                }}
                className="flex items-center gap-1.5 p-1 pl-1 pr-2 rounded-full bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition-colors group shrink-0"
              >
                <div className="relative">
                  {user?.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || "User"}
                      className="w-7 h-7 rounded-full object-cover border border-emerald-500/40"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-400 font-bold text-xs flex items-center justify-center">
                      🧪
                    </div>
                  )}
                  <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 border border-slate-900" />
                </div>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 group-hover:text-white transition-transform duration-200 ${
                    showUserMenu ? "rotate-180 text-emerald-400" : ""
                  }`}
                />
              </button>

              {/* Floating Profile Dropdown Menu */}
              {showUserMenu && (
                <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl bg-slate-900/95 backdrop-blur-2xl border border-slate-800 shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                  {/* User Identity Header Card */}
                  <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 mb-2">
                    <p className="text-xs font-bold text-white truncate">
                      {user?.displayName || profile?.name || "কেমিস্ট্রি চ্যাম্পিয়ন"}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                      {user?.email || "student@chemchamp.com"}
                    </p>

                    <div className="flex items-center justify-between gap-1 mt-2.5 pt-2 border-t border-slate-800/80">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${currentRank.color}`}>
                        ⚔️ {currentRank.title}
                      </span>
                      <span className="text-[11px] font-mono font-bold text-teal-400 flex items-center gap-1">
                        <Zap className="w-3 h-3 fill-teal-400/40" />
                        {xp} XP
                      </span>
                    </div>
                  </div>

                  {/* Links */}
                  <div className="space-y-1 text-xs font-medium">
                    <ThemeToggle variant="pill" />

                    <Link
                      to="/dashboard"
                      onClick={() => setShowUserMenu(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition-all"
                    >
                      <Home className="w-4 h-4 text-teal-400" />
                      <span>ড্যাশবোর্ড</span>
                    </Link>

                    <Link
                      to="/profile"
                      onClick={() => setShowUserMenu(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition-all"
                    >
                      <User className="w-4 h-4 text-emerald-400" />
                      <span>আমার প্রোফাইল ও স্ট্যাটস</span>
                    </Link>

                    <Link
                      to="/pricing"
                      onClick={() => setShowUserMenu(false)}
                      className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-amber-300 hover:bg-amber-500/10 transition-all"
                    >
                      <span className="flex items-center gap-2.5">
                        <Crown className="w-4 h-4 text-amber-400" />
                        <span>{isPaidPro ? "আমার PRO সাবস্ক্রিপশন" : "ChemChamp PRO নিন"}</span>
                      </span>
                      {isPaidPro && (
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                          ACTIVE
                        </span>
                      )}
                    </Link>

                    <div className="grid grid-cols-2 gap-1 pt-0.5">
                      <button
                        type="button"
                        onClick={handleToggleSound}
                        className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-950/60 border border-slate-800 text-[11px] text-slate-300 hover:text-white transition cursor-pointer"
                      >
                        {soundEnabled ? (
                          <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                        )}
                        <span>{soundEnabled ? "সাউন্ড চালু" : "মিউট"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleToggleNotif}
                        className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-950/60 border border-slate-800 text-[11px] text-slate-300 hover:text-white transition cursor-pointer"
                      >
                        {notifPermission === "granted" ? (
                          <BellRing className="w-3.5 h-3.5 text-amber-400" />
                        ) : (
                          <Bell className="w-3.5 h-3.5 text-slate-400" />
                        )}
                        <span>রিমাইন্ডার</span>
                      </button>
                    </div>

                    {isAdmin && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            soundService.playClick();
                            togglePreviewFreeMode();
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            isPreviewFreeMode
                              ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                              : "text-slate-300 hover:bg-slate-800/80"
                          }`}
                        >
                          <span>👁️ ফ্রি ইউজার ভিউ প্রিভিউ</span>
                          <span className="text-[10px] font-black uppercase">
                            {isPreviewFreeMode ? "ON" : "OFF"}
                          </span>
                        </button>

                        <Link
                          to="/admin"
                          onClick={() => setShowUserMenu(false)}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-amber-300 hover:bg-amber-500/10 transition-all"
                        >
                          <ShieldCheck className="w-4 h-4 text-amber-400" />
                          <span>অ্যাডমিন স্টুডিও</span>
                        </Link>
                      </>
                    )}
                  </div>

                  {/* Divider */}
                  <div className="my-1.5 border-t border-slate-800/80" />

                  {/* Logout Button */}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-xl transition-all"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>লগআউট করুন</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Global Quick Search Modal (only downloaded when opened) */}
      {showSearch && (
        <Suspense fallback={null}>
          <GlobalSearchModal isOpen={showSearch} onClose={() => setShowSearch(false)} />
        </Suspense>
      )}
    </>
  );
}
