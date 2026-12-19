import React, { useState, useEffect, Suspense } from "react";
import { createPortal } from "react-dom";
import { NavLink, Link, Outlet, useNavigate, useLocation } from "react-router-dom";
import Seo from "../components/common/Seo";
import { AdminPageSkeleton } from "../components/common/SkeletonLoader";
import {
  LayoutDashboard,
  FileQuestion,
  BookOpen,
  GraduationCap,
  HelpCircle,
  Image as ImageIcon,
  Zap,
  LogOut,
  ArrowLeft,
  Menu,
  X,
  ShieldCheck,
  ExternalLink,
  TrendingUp,
  Sliders,
  Users,
  Megaphone,
  BarChart3,
  LayoutGrid,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import ThemeToggle from "../components/common/ThemeToggle";

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);

  // Close drawers/sheets on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setMoreSheetOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const navLinks = [
    {
      to: "/admin/overview",
      label: "ওভারভিউ ড্যাশবোর্ড",
      icon: LayoutDashboard,
      badge: "Live",
    },
    {
      to: "/admin/questions",
      label: "প্রশ্ন ব্যাংক (JSON)",
      icon: FileQuestion,
    },
    {
      to: "/admin/curriculum",
      label: "অধ্যায় ও সিলেবাস",
      icon: BookOpen,
    },
    {
      to: "/admin/mock-exams",
      label: "মক ও মডেল টেস্ট",
      icon: GraduationCap,
    },
    {
      to: "/admin/vault",
      label: "শর্টকাট ও ফর্মুলা ভল্ট",
      icon: Zap,
    },
    {
      to: "/admin/admission-edge",
      label: "অ্যাডমিশন স্পেশাল এজ",
      icon: TrendingUp,
      badge: "নতুন",
    },
    {
      to: "/admin/users",
      label: "শিক্ষার্থী ও ইউজার (CRM)",
      icon: Users,
    },
    {
      to: "/admin/results",
      label: "রেজাল্ট ও মেরিট লিস্ট",
      icon: BarChart3,
      badge: "নতুন",
    },
    {
      to: "/admin/announcements",
      label: "নোটিশ ও ব্রডকাস্ট",
      icon: Megaphone,
      badge: "লাইভ",
    },
    {
      to: "/admin/landing-manager",
      label: "হোম পেজ ও ল্যান্ডিং কন্ট্রোল",
      icon: Sliders,
      badge: "লাইভ",
    },
    {
      to: "/admin/doubts",
      label: "ডাউট ডেস্ক",
      icon: HelpCircle,
    },
    {
      to: "/admin/media",
      label: "ImgBB ইমেজ হাব",
      icon: ImageIcon,
    },
  ];

  const activeNav = navLinks.find((item) => location.pathname.startsWith(item.to)) || navLinks[0];

  const mobilePrimaryTabs = [
    { to: "/admin/overview", label: "ওভারভিউ", icon: LayoutDashboard },
    { to: "/admin/curriculum", label: "সিলেবাস", icon: BookOpen },
    { to: "/admin/questions", label: "প্রশ্ন", icon: FileQuestion },
    { to: "/admin/doubts", label: "ডাউট", icon: HelpCircle },
  ];

  const primaryPaths = mobilePrimaryTabs.map((t) => t.to);
  const moreAdminModules = navLinks.filter((item) => !primaryPaths.includes(item.to));
  const isMoreActive = moreAdminModules.some((item) => location.pathname.startsWith(item.to));

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row selection:bg-amber-500/30 selection:text-amber-300 overflow-x-clip">
      <Seo title="অ্যাডমিন স্টুডিও" noindex />
      
      {/* ১. মোবাইল ড্রয়ারের জন্য ব্যাকড্রপ */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-40 md:hidden animate-in fade-in"
        />
      )}

      {/* ২. সাইডবার (Desktop Persistent + Mobile Drawer) */}
      <aside
        className={`fixed md:sticky top-0 left-0 h-screen w-64 bg-slate-900 border-r border-slate-800/90 z-50 flex flex-col justify-between transition-transform duration-300 ease-in-out ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div className="flex flex-col flex-1 min-h-0">
          {/* ব্র্যান্ড হেডার */}
          <div className="p-4 border-b border-slate-800 flex items-center justify-between shrink-0">
            <Link to="/admin/overview" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-400 flex items-center justify-center font-bold text-slate-950 text-base shadow-lg shadow-amber-500/20">
                🛡️
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-black text-white tracking-tight">ChemChamp</span>
                  <span className="text-[9px] font-extrabold uppercase bg-amber-500/10 border border-amber-500/30 text-amber-400 px-1.5 py-0.5 rounded">
                    Studio
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 block -mt-0.5">Admin Control Hub</span>
              </div>
            </Link>

            {/* মোবাইল ক্লোজ বাটন */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="p-1 text-slate-400 hover:text-white md:hidden"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* স্টুডেন্ট অ্যাপে ফেরত যাওয়ার লিংক */}
          <div className="px-3 pt-3 shrink-0">
            <Link
              to="/dashboard"
              className="w-full flex items-center justify-between p-2 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-emerald-500/40 text-xs font-semibold text-slate-300 hover:text-emerald-400 transition-all group"
            >
              <span className="flex items-center gap-2">
                <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
                <span>স্টুডেন্ট ড্যাশবোর্ড</span>
              </span>
              <ExternalLink className="w-3 h-3 text-slate-500 group-hover:text-emerald-400" />
            </Link>
          </div>

          {/* সাইডবার মেনু নেভিগেশন লিংকস */}
          <nav className="p-3 space-y-1 mt-1 flex-1 overflow-y-auto scrollbar-none">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-2 block mb-1">
              প্রধান মেনু
            </span>
            {navLinks.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname.startsWith(item.to);

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? "bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/20"
                      : "text-slate-400 hover:text-white hover:bg-slate-850"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </div>

                  {item.badge && (
                    <span
                      className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
                        isActive
                          ? "bg-slate-950 text-amber-400"
                          : "bg-slate-950 text-slate-400 border border-slate-800"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* সাইডবার ফুটার (ইউজার প্রোফাইল ও লগআউট) */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/40 space-y-2">
          <ThemeToggle variant="pill" className="bg-slate-950/70 border border-slate-800/80" />

          <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-950/70 border border-slate-800/80">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 font-bold text-xs flex items-center justify-center shrink-0">
                🛡️
              </div>
              <div className="min-w-0">
                <span className="text-xs font-bold text-white block truncate">
                  {user?.displayName || "সুপার অ্যাডমিন"}
                </span>
                <span className="text-[10px] text-slate-500 font-mono block truncate">
                  {user?.email}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 text-xs font-bold transition-all active:scale-98"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>অ্যাডমিন লগআউট</span>
          </button>
        </div>
      </aside>

      {/* ৩. মূল কনটেন্ট এরিয়া */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Native Mobile App Top Bar (Route-Aware) */}
        <header className="md:hidden sticky top-0 z-30 bg-slate-950/92 backdrop-blur-2xl border-b border-white/10 shadow-[0_4px_20px_rgba(0,0,0,0.45)] px-3 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="অ্যাডমিন মেনু"
              className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-amber-400 flex items-center justify-center shrink-0 active:scale-90 transition-all"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="text-[13px] font-black text-white tracking-tight truncate">
                  {activeNav?.label || "অ্যাডমিন স্টুডিও"}
                </span>
              </div>
              <span className="text-[9.5px] font-mono text-amber-400/80 block leading-none mt-0.5">
                ChemChamp Studio
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              to="/dashboard"
              title="স্টুডেন্ট অ্যাপ"
              aria-label="স্টুডেন্ট অ্যাপ"
              className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-800 text-emerald-400 flex items-center justify-center active:scale-90 transition-all"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <ThemeToggle className="!w-8 !h-8 !rounded-xl" />
            <button
              type="button"
              onClick={handleLogout}
              title="লগআউট"
              aria-label="লগআউট"
              className="w-8 h-8 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-400 flex items-center justify-center active:scale-90 transition-all"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* সাব-রাউটের কনটেন্ট রেন্ডারিং */}
        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 pb-24 md:pb-8 max-w-7xl w-full mx-auto">
          <Suspense fallback={<AdminPageSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      {/* ৪. Native 5-Tab Mobile Bottom App Bar for Admin Studio */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 px-3 pb-[calc(0.6rem+env(safe-area-inset-bottom,0px))] pt-1 pointer-events-none">
        <nav className="max-w-md mx-auto pointer-events-auto bg-slate-950/92 backdrop-blur-2xl border border-white/10 rounded-3xl px-1.5 py-1.5 shadow-[0_-10px_35px_rgba(0,0,0,0.75),0_8px_24px_rgba(0,0,0,0.5)] grid grid-cols-5 items-center ring-1 ring-white/5">
          {mobilePrimaryTabs.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center py-1 rounded-2xl transition-all duration-200 active:scale-90 select-none ${
                    isActive ? "text-amber-400 font-black" : "text-slate-400 font-medium"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div
                      className={`p-1.5 rounded-xl transition-all duration-200 ${
                        isActive
                          ? "bg-amber-500/20 text-amber-400 ring-1 ring-amber-500/35 shadow-sm shadow-amber-500/20"
                          : "text-slate-400"
                      }`}
                    >
                      <Icon className={`w-[18px] h-[18px] ${isActive ? "stroke-[2.5]" : "stroke-[1.9]"}`} />
                    </div>
                    <span
                      className={`text-[10px] mt-0.5 leading-none truncate ${
                        isActive ? "text-amber-400 font-extrabold" : "text-slate-400"
                      }`}
                    >
                      {item.label}
                    </span>
                  </>
                )}
              </NavLink>
            );
          })}

          {/* 5th Slot: "আরও" Bottom Sheet Trigger */}
          <button
            type="button"
            onClick={() => setMoreSheetOpen((o) => !o)}
            className={`flex flex-col items-center justify-center py-1 rounded-2xl transition-all duration-200 active:scale-90 select-none cursor-pointer ${
              moreSheetOpen || isMoreActive ? "text-amber-400 font-black" : "text-slate-400 font-medium"
            }`}
          >
            <div
              className={`p-1.5 rounded-xl transition-all duration-200 ${
                moreSheetOpen || isMoreActive
                  ? "bg-amber-500/20 text-amber-400 ring-1 ring-amber-500/35 shadow-sm shadow-amber-500/20"
                  : "text-slate-400"
              }`}
            >
              <LayoutGrid className={`w-[18px] h-[18px] ${moreSheetOpen || isMoreActive ? "stroke-[2.5]" : "stroke-[1.9]"}`} />
            </div>
            <span
              className={`text-[10px] mt-0.5 leading-none ${
                moreSheetOpen || isMoreActive ? "text-amber-400 font-extrabold" : "text-slate-400"
              }`}
            >
              আরও
            </span>
          </button>
        </nav>
      </div>

      {/* ৫. Native Slide-Up Bottom Sheet for Remaining Admin Modules */}
      {moreSheetOpen &&
        createPortal(
          <div
            className="md:hidden fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-sm flex items-end justify-center animate-in fade-in duration-150"
            onClick={() => setMoreSheetOpen(false)}
          >
            <div
              className="w-full max-w-md bg-slate-900 border-t border-x border-slate-800 rounded-t-3xl p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] shadow-2xl space-y-3.5 animate-sheet-up max-h-[82dvh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-10 h-1 rounded-full bg-slate-700 mx-auto shrink-0" />

              <div className="flex items-center justify-between shrink-0">
                <div>
                  <h3 className="text-sm font-black text-white">অ্যাডমিন মডিউলসমূহ</h3>
                  <p className="text-[11px] text-slate-400">এক ট্যাপেই প্রয়োজনীয় ম্যানেজারে যান</p>
                </div>
                <button
                  type="button"
                  onClick={() => setMoreSheetOpen(false)}
                  aria-label="বন্ধ করুন"
                  className="w-8 h-8 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-white flex items-center justify-center active:scale-90"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 overflow-y-auto scrollbar-none py-0.5">
                {moreAdminModules.map((item) => {
                  const Icon = item.icon;
                  const isActive = location.pathname.startsWith(item.to);
                  return (
                    <button
                      key={item.to}
                      type="button"
                      onClick={() => {
                        setMoreSheetOpen(false);
                        navigate(item.to);
                      }}
                      className={`p-3 rounded-2xl border text-left flex items-center gap-2.5 active:scale-[0.97] transition-all cursor-pointer ${
                        isActive
                          ? "bg-amber-500/15 border-amber-500/40 text-amber-300"
                          : "bg-slate-950/80 border-slate-800/90 hover:border-amber-500/35 text-slate-200"
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                          isActive
                            ? "bg-amber-500/20 border-amber-500/40 text-amber-400"
                            : "bg-slate-900 border-slate-800 text-amber-400"
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[11.5px] font-bold block truncate">{item.label}</span>
                        {item.badge && (
                          <span className="text-[9px] font-mono text-amber-400/90 block">{item.badge}</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2 shrink-0">
                <Link
                  to="/dashboard"
                  onClick={() => setMoreSheetOpen(false)}
                  className="flex-1 py-2 px-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>স্টুডেন্ট অ্যাপ</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="py-2 px-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs font-bold flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>লগআউট</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}