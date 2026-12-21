import React, { useState, useEffect, useMemo, useRef, Suspense } from "react";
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
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  Command,
  CornerDownLeft,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import ThemeToggle from "../components/common/ThemeToggle";
import { AdminToastProvider } from "../components/admin/AdminUxContext";

const NAV_GROUPS = [
  {
    title: "ওভারভিউ",
    items: [
      {
        to: "/admin/overview",
        label: "ওভারভিউ ড্যাশবোর্ড",
        keywords: "overview dashboard stats home ওভারভিউ ড্যাশবোর্ড",
        icon: LayoutDashboard,
        badge: "Live",
      },
    ],
  },
  {
    title: "কনটেন্ট ও প্রশ্ন",
    items: [
      {
        to: "/admin/questions",
        label: "প্রশ্ন ব্যাংক (JSON)",
        keywords: "questions mcq cq sq json batch bank প্রশ্ন ব্যাংক",
        icon: FileQuestion,
      },
      {
        to: "/admin/curriculum",
        label: "অধ্যায় ও সিলেবাস",
        keywords: "curriculum chapter topic subtopic syllabus অধ্যায় সিলেবাস নোট",
        icon: BookOpen,
      },
      {
        to: "/admin/vault",
        label: "শর্টকাট ও ফর্মুলা ভল্ট",
        keywords: "vault formula reaction periodic exception ফর্মুলা বিক্রিয়া",
        icon: Zap,
      },
      {
        to: "/admin/admission-edge",
        label: "অ্যাডমিশন স্পেশাল এজ",
        keywords: "admission edge matrix hack অ্যাডমিশন",
        icon: TrendingUp,
        badge: "নতুন",
      },
    ],
  },
  {
    title: "শিক্ষার্থী ও পরীক্ষা",
    items: [
      {
        to: "/admin/mock-exams",
        label: "মক ও মডেল টেস্ট",
        keywords: "mock exam model test quiz মক টেস্ট পরীক্ষা",
        icon: GraduationCap,
      },
      {
        to: "/admin/results",
        label: "রেজাল্ট ও মেরিট লিস্ট",
        keywords: "results merit leaderboard score রেজাল্ট মেরিট",
        icon: BarChart3,
        badge: "নতুন",
      },
      {
        to: "/admin/users",
        label: "শিক্ষার্থী ও ইউজার (CRM)",
        keywords: "users students crm pro ban role শিক্ষার্থী ইউজার",
        icon: Users,
      },
      {
        to: "/admin/doubts",
        label: "ডাউট ডেস্ক",
        keywords: "doubts ask teacher reply ডাউট প্রশ্ন",
        icon: HelpCircle,
      },
    ],
  },
  {
    title: "প্ল্যাটফর্ম ও মিডিয়া",
    items: [
      {
        to: "/admin/announcements",
        label: "নোটিশ ও ব্রডকাস্ট",
        keywords: "announcements notice broadcast banner নোটিশ",
        icon: Megaphone,
        badge: "লাইভ",
      },
      {
        to: "/admin/landing-manager",
        label: "হোম পেজ ও ল্যান্ডিং কন্ট্রোল",
        keywords: "landing homepage hero faq testimonial ল্যান্ডিং হোম",
        icon: Sliders,
        badge: "লাইভ",
      },
      {
        to: "/admin/media",
        label: "ImgBB ইমেজ হাব",
        keywords: "imgbb image upload photo diagram ইমেজ ছবি",
        icon: ImageIcon,
      },
    ],
  },
];

const ALL_NAV_LINKS = NAV_GROUPS.flatMap((g) => g.items);

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [cmdIndex, setCmdIndex] = useState(0);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem("cc_admin_sidebar_collapsed") === "1";
    } catch {
      return false;
    }
  });
  const cmdInputRef = useRef(null);

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("cc_admin_sidebar_collapsed", next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Close drawers/sheets/palette on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setMoreSheetOpen(false);
    setCmdOpen(false);
  }, [location.pathname]);

  // Global Ctrl+K / Cmd+K Command Palette & Esc closer
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => {
          const next = !prev;
          if (next) {
            setCmdQuery("");
            setCmdIndex(0);
          }
          return next;
        });
        return;
      }
      if (e.key === "Escape") {
        if (cmdOpen) setCmdOpen(false);
        else if (moreSheetOpen) setMoreSheetOpen(false);
        else if (mobileMenuOpen) setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [cmdOpen, moreSheetOpen, mobileMenuOpen]);

  useEffect(() => {
    if (cmdOpen) {
      window.setTimeout(() => cmdInputRef.current?.focus(), 20);
    }
  }, [cmdOpen]);

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const navLinks = ALL_NAV_LINKS;

  const filteredCmdLinks = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    if (!q) return navLinks;
    return navLinks.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.keywords || "").toLowerCase().includes(q) ||
        item.to.toLowerCase().includes(q)
    );
  }, [cmdQuery, navLinks]);

  useEffect(() => {
    setCmdIndex(0);
  }, [cmdQuery]);

  const handleCmdKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setCmdIndex((prev) => (filteredCmdLinks.length ? (prev + 1) % filteredCmdLinks.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setCmdIndex((prev) =>
        filteredCmdLinks.length ? (prev - 1 + filteredCmdLinks.length) % filteredCmdLinks.length : 0
      );
    } else if (e.key === "Enter" && filteredCmdLinks[cmdIndex]) {
      e.preventDefault();
      navigate(filteredCmdLinks[cmdIndex].to);
      setCmdOpen(false);
    }
  };

  const activeNav = navLinks.find((item) => location.pathname.startsWith(item.to)) || navLinks[0];
  const ActiveIcon = activeNav?.icon || ShieldCheck;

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
    <AdminToastProvider>
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row selection:bg-amber-500/30 selection:text-amber-300 overflow-x-clip">
      <Seo title="অ্যাডমিন স্টুডিও" noindex />
      
      {/* ১. মোবাইল ড্রয়ারের জন্য ব্যাকড্রপ */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-40 md:hidden animate-in fade-in"
        />
      )}

      {/* ২. সাইডবার (Desktop Collapsible + Mobile Drawer) */}
      <aside
        className={`fixed md:sticky top-0 left-0 h-screen bg-slate-900 border-r border-slate-800/90 z-50 flex flex-col justify-between transition-all duration-200 ease-in-out ${
          sidebarCollapsed ? "md:w-[72px] w-64" : "w-64"
        } ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}
      >
        <div className="flex flex-col flex-1 min-h-0">
          {/* ব্র্যান্ড হেডার */}
          <div className="p-3.5 border-b border-slate-800 flex items-center justify-between shrink-0">
            <Link to="/admin/overview" className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-400 flex items-center justify-center font-bold text-slate-950 text-base shadow-lg shadow-amber-500/20 shrink-0">
                🛡️
              </div>
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-black text-white tracking-tight">ChemChamp</span>
                    <span className="text-[9px] font-extrabold uppercase bg-amber-500/10 border border-amber-500/30 text-amber-400 px-1.5 py-0.5 rounded">
                      Studio
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 block -mt-0.5">Admin Control Hub</span>
                </div>
              )}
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

          {/* স্টুডেন্ট অ্যাপে ফেরত যাওয়ার লিংক + কুইক সার্চ */}
          <div className="px-2.5 pt-2.5 space-y-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setCmdQuery("");
                setCmdIndex(0);
                setCmdOpen(true);
              }}
              title="দ্রুত পেজ খুঁজুন (Ctrl+K)"
              className={`w-full flex items-center ${
                sidebarCollapsed ? "justify-center p-2" : "justify-between px-2.5 py-2"
              } rounded-xl bg-slate-950/80 border border-slate-800 hover:border-amber-500/40 text-xs text-slate-400 hover:text-white transition-all cursor-pointer`}
            >
              <span className="flex items-center gap-2">
                <Search className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                {!sidebarCollapsed && <span>কুইক জাম্প...</span>}
              </span>
              {!sidebarCollapsed && (
                <kbd className="text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-400">
                  Ctrl+K
                </kbd>
              )}
            </button>

            <Link
              to="/dashboard"
              title="স্টুডেন্ট ড্যাশবোর্ড"
              className={`w-full flex items-center ${
                sidebarCollapsed ? "justify-center p-2" : "justify-between px-2.5 py-2"
              } rounded-xl bg-slate-950/60 border border-slate-800 hover:border-emerald-500/40 text-xs font-semibold text-slate-300 hover:text-emerald-400 transition-all group`}
            >
              <span className="flex items-center gap-2">
                <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform shrink-0" />
                {!sidebarCollapsed && <span>স্টুডেন্ট ড্যাশবোর্ড</span>}
              </span>
              {!sidebarCollapsed && (
                <ExternalLink className="w-3 h-3 text-slate-500 group-hover:text-emerald-400" />
              )}
            </Link>
          </div>

          {/* সাইডবার মেনু নেভিগেশন লিংকস (গ্রুপ করা) */}
          <nav className="p-2.5 space-y-3 mt-1 flex-1 overflow-y-auto scrollbar-none">
            {NAV_GROUPS.map((group) => (
              <div key={group.title} className="space-y-0.5">
                {!sidebarCollapsed && (
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-2.5 block mb-1">
                    {group.title}
                  </span>
                )}
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = location.pathname.startsWith(item.to);

                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      title={sidebarCollapsed ? item.label : undefined}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center ${
                        sidebarCollapsed ? "justify-center p-2.5" : "justify-between px-3 py-2"
                      } rounded-xl text-xs font-semibold transition-all ${
                        isActive
                          ? "bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/20"
                          : "text-slate-400 hover:text-white hover:bg-slate-800/70"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </div>

                      {!sidebarCollapsed && item.badge && (
                        <span
                          className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0 ${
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
              </div>
            ))}
          </nav>
        </div>

        {/* সাইডবার ফুটার (ইউজার প্রোফাইল ও লগআউট) */}
        <div className="p-2.5 border-t border-slate-800 bg-slate-950/40 space-y-2">
          {sidebarCollapsed ? (
            <div className="flex flex-col items-center gap-2">
              <ThemeToggle className="!w-9 !h-9 !rounded-xl" />
              <button
                type="button"
                onClick={handleLogout}
                title="অ্যাডমিন লগআউট"
                className="w-9 h-9 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 flex items-center justify-center transition-all"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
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
            </>
          )}
        </div>
      </aside>

      {/* ৩. মূল কনটেন্ট এরিয়া */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Desktop Sticky Top Header */}
        <header className="hidden md:flex sticky top-0 z-30 h-14 px-6 bg-slate-950/88 backdrop-blur-xl border-b border-slate-800/80 items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              title={sidebarCollapsed ? "সাইডবার বড় করুন" : "সাইডবার ছোট করুন"}
              className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition-all cursor-pointer"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
                <ActiveIcon className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-extrabold text-white block truncate">
                  {activeNav?.label || "অ্যাডমিন স্টুডিও"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setCmdQuery("");
                setCmdIndex(0);
                setCmdOpen(true);
              }}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500/40 text-xs text-slate-400 hover:text-white transition-all cursor-pointer"
            >
              <Command className="w-3.5 h-3.5 text-amber-400" />
              <span>যেকোনো পেজে যান</span>
              <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-400">
                Ctrl+K
              </kbd>
            </button>
            <ThemeToggle className="!w-8 !h-8 !rounded-xl" />
          </div>
        </header>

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
      {/* ৬. Global Ctrl+K Command Palette */}
      {cmdOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[150] bg-slate-950/75 backdrop-blur-sm flex items-start justify-center pt-[12vh] px-3 animate-in fade-in duration-150"
            onClick={() => setCmdOpen(false)}
          >
            <div
              className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-800">
                <Search className="w-4 h-4 text-amber-400 shrink-0" />
                <input
                  ref={cmdInputRef}
                  type="text"
                  value={cmdQuery}
                  onChange={(e) => setCmdQuery(e.target.value)}
                  onKeyDown={handleCmdKeyDown}
                  placeholder="পেজের নাম লিখুন (যেমন: প্রশ্ন, সিলেবাস, মক, ইউজার, ImgBB)..."
                  className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
                />
                <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-400">
                  Esc
                </kbd>
              </div>

              <div className="max-h-80 overflow-y-auto p-2 space-y-1">
                {filteredCmdLinks.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-500">
                    কোনো মডিউল পাওয়া যায়নি।
                  </p>
                ) : (
                  filteredCmdLinks.map((item, idx) => {
                    const Icon = item.icon;
                    const active = idx === cmdIndex;
                    return (
                      <button
                        key={item.to}
                        type="button"
                        onMouseEnter={() => setCmdIndex(idx)}
                        onClick={() => {
                          navigate(item.to);
                          setCmdOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition-all cursor-pointer ${
                          active
                            ? "bg-amber-500/15 text-amber-300 border border-amber-500/35"
                            : "text-slate-300 hover:bg-slate-800/60 border border-transparent"
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{item.label}</span>
                        </span>
                        {active && <CornerDownLeft className="w-3.5 h-3.5 text-amber-400" />}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
    </AdminToastProvider>
  );
}