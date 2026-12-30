import React, { useState, useEffect, useRef, lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { SubscriptionProvider } from "./context/SubscriptionContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ProtectedRoute, AdminRoute } from "./components/common/ProtectedRoute";
import BottomNav from "./components/common/BottomNav";
import DesktopNavbar from "./components/common/DesktopNavbar";
import FloatingDoubtButton from "./components/common/FloatingDoubtButton";
import UpgradeModal from "./components/common/UpgradeModal";
import ScrollToTop from "./components/common/ScrollToTop";
import ErrorBoundary from "./components/common/ErrorBoundary";
import OfflineBanner from "./components/common/OfflineBanner";
import SubscriptionUrgencyBanner from "./components/common/SubscriptionUrgencyBanner";
import { RouteSkeleton, PageSkeletonByPath } from "./components/common/SkeletonLoader";

// লেজি-লোড: প্রধান রুটসমূহ (Initial bundle ৫০%+ হালকা করতে আলাদা চাঙ্কে)
const Landing = lazy(() => import("./pages/Landing"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const StudyHub = lazy(() => import("./pages/StudyHub"));

// লেজি-লোড: পাবলিক ও অথ পেজসমূহ
const Login = lazy(() => import("./pages/Login"));
const Onboarding = lazy(() => import("./pages/Onboarding"));
const PublicChemistryIndex = lazy(() => import("./pages/PublicChemistryIndex"));
const PublicChapterDetail = lazy(() => import("./pages/PublicChapterDetail"));
const LegalPage = lazy(() => import("./pages/LegalPage"));
const NotFound = lazy(() => import("./pages/NotFound"));

// লেজি-লোড: সেকেন্ডারি স্টুডেন্ট পেজসমূহ (ভারী বান্ডেল আলাদা চাঙ্কে)
const Exams = lazy(() => import("./pages/Exams"));
const QuestionBank = lazy(() => import("./pages/QuestionBank"));
const Vault = lazy(() => import("./pages/Vault"));
const Lab3D = lazy(() => import("./pages/Lab3D"));
const Leaderboard = lazy(() => import("./pages/Leaderboard"));
const Profile = lazy(() => import("./pages/Profile"));
const Pricing = lazy(() => import("./pages/Pricing"));

// লেজি-লোড: অ্যাডমিন লেআউট ও মডিউলসমূহ (সাধারণ ব্যবহারকারীদের থেকে সম্পূর্ণ আলাদা চাঙ্কে)
const AdminLayout = lazy(() => import("./layouts/AdminLayout"));
const AdminOverview = lazy(() => import("./components/admin/AdminOverview"));
const JsonBatchUploader = lazy(() => import("./components/admin/JsonBatchUploader"));
const ImgBBUploader = lazy(() => import("./components/admin/ImgBBUploader"));
const CurriculumManager = lazy(() => import("./components/admin/CurriculumManager"));
const AdminMockExamManager = lazy(() => import("./components/admin/AdminMockExamManager"));
const AdminDoubtDesk = lazy(() => import("./components/admin/AdminDoubtDesk"));
const AdminVaultStudio = lazy(() => import("./components/admin/AdminVaultStudio"));
const AdminAdmissionEdgeManager = lazy(() => import("./components/admin/AdminAdmissionEdgeManager"));
const AdminLandingManager = lazy(() => import("./components/admin/AdminLandingManager"));
const AdminUserManager = lazy(() => import("./components/admin/AdminUserManager"));
const AdminAnnouncementManager = lazy(() => import("./components/admin/AdminAnnouncementManager"));
const AdminExamResultsManager = lazy(() => import("./components/admin/AdminExamResultsManager"));
const AdminContentHealth = lazy(() => import("./components/admin/AdminContentHealth"));
const AdminQuestionReports = lazy(() => import("./components/admin/AdminQuestionReports"));
const AdminCouponManager = lazy(() => import("./components/admin/AdminCouponManager"));
const AdminSubscriptionManager = lazy(() => import("./components/admin/AdminSubscriptionManager"));
const AdminAnalyticsHub = lazy(() => import("./components/admin/AdminAnalyticsHub"));
const AdminBackupAudit = lazy(() => import("./components/admin/AdminBackupAudit"));
const AdminSettingsManager = lazy(() => import("./components/admin/AdminSettingsManager"));

// লেজি-লোড রুট স্কেলিটন লোডার (প্রতিটি পেজের লেআউট অনুযায়ী)
const RouteLoader = () => <RouteSkeleton />;

// প্রোটেক্টেড স্টুডেন্ট প্রধান ট্যাব কনফিগ (Keep-Alive Memory — Zero-Reload Switching)
const STUDENT_MAIN_TABS = [
  { path: "/dashboard", Component: Dashboard },
  { path: "/study", Component: StudyHub },
  { path: "/exams", Component: Exams },
  { path: "/question-bank", Component: QuestionBank },
  { path: "/vault", Component: Vault },
  { path: "/3d-lab", Component: Lab3D },
  { path: "/leaderboard", Component: Leaderboard },
  { path: "/profile", Component: Profile },
  { path: "/pricing", Component: Pricing },
];

// শিক্ষার্থী শেল লেআউট (Keep-Alive Multi-Tab Memory & Zero-Reload App Experience)
const AppLayout = () => {
  const location = useLocation();
  const currentPath = location.pathname;

  // Track visited tabs to lazy-mount each tab on its first navigation
  const [visitedTabs, setVisitedTabs] = useState(() => new Set([currentPath]));
  const scrollPositions = useRef({});
  const lastPath = useRef(currentPath);

  // Idle-time background prefetch of all student route chunks for instant 0ms tab switches
  useEffect(() => {
    const prefetchAllTabs = () => {
      import("./pages/Dashboard");
      import("./pages/StudyHub");
      import("./pages/Exams");
      import("./pages/QuestionBank");
      import("./pages/Vault");
      import("./pages/Lab3D");
      import("./pages/Leaderboard");
      import("./pages/Profile");
      import("./pages/Pricing");
    };
    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      const id = window.requestIdleCallback(prefetchAllTabs, { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = window.setTimeout(prefetchAllTabs, 800);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    // 1. Save scroll position of previous tab
    if (lastPath.current) {
      scrollPositions.current[lastPath.current] = window.scrollY;
    }

    // 2. Mark current tab as visited so it mounts
    setVisitedTabs((prev) => {
      if (prev.has(currentPath)) return prev;
      const next = new Set(prev);
      next.add(currentPath);
      return next;
    });

    // 3. Restore scroll position of the active tab (or top if first time)
    const targetScroll = scrollPositions.current[currentPath] || 0;
    requestAnimationFrame(() => {
      window.scrollTo({ top: targetScroll, left: 0, behavior: "instant" });
    });

    lastPath.current = currentPath;
  }, [currentPath]);

  const isMainTab = STUDENT_MAIN_TABS.some((tab) => tab.path === currentPath);

  return (
    <div className="relative min-h-screen bg-slate-950 flex flex-col selection:bg-emerald-500/30 selection:text-emerald-200 overflow-x-clip">
      {/* Premium Ambient Atmospheric Glow Background */}
      <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,rgba(16,185,129,0.08),transparent_70%),radial-gradient(ellipse_60%_50%_at_100%_100%,rgba(99,102,241,0.05),transparent_60%)] z-0" />
      <div className="relative z-10 flex flex-col min-h-screen">
        <DesktopNavbar />
        <SubscriptionUrgencyBanner />
        <main className="flex-1 flex flex-col pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] md:pb-0">
          {STUDENT_MAIN_TABS.map(({ path, Component }) => {
            if (!visitedTabs.has(path)) return null;
            const isActive = currentPath === path;
            return (
              <div
                key={path}
                className={`w-full flex-1 flex flex-col ${isActive ? "animate-tab-switch" : ""}`}
                style={{ display: isActive ? "flex" : "none" }}
              >
                <Suspense fallback={<PageSkeletonByPath path={path} />}>
                  <Component />
                </Suspense>
              </div>
            );
          })}

          {/* If route is an auxiliary page under AppLayout, render via Outlet */}
          {!isMainTab && (
            <div key={currentPath} className="w-full flex-1 flex flex-col animate-tab-switch">
              <Suspense fallback={<RouteLoader />}>
                <Outlet />
              </Suspense>
            </div>
          )}
        </main>
        <FloatingDoubtButton />
        <BottomNav />
      </div>
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <SubscriptionProvider>
            <BrowserRouter>
              <OfflineBanner />
              {/* Route smooth auto scroll-to-top */}
              <ScrollToTop />
              <UpgradeModal />

        <Suspense fallback={<RouteLoader />}>
          <Routes>
            {/* পাবলিক রুট */}
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/chemistry" element={<PublicChemistryIndex />} />
            <Route path="/chemistry/:chapterSlug" element={<PublicChapterDetail />} />
            <Route path="/privacy" element={<LegalPage type="privacy" />} />
            <Route path="/terms" element={<LegalPage type="terms" />} />
            <Route path="/refund-policy" element={<LegalPage type="refund" />} />

            {/* প্রোটেক্টেড স্টুডেন্ট শেল (Keep-Alive Zero-Reload Persistence) */}
            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/dashboard" element={<></>} />
                <Route path="/study" element={<></>} />
                <Route path="/exams" element={<></>} />
                <Route path="/question-bank" element={<></>} />
                <Route path="/vault" element={<></>} />
                <Route path="/3d-lab" element={<></>} />
                <Route path="/profile" element={<></>} />
                <Route path="/leaderboard" element={<></>} />
                <Route path="/pricing" element={<></>} />
              </Route>
            </Route>

            {/* প্রোটেক্টেড সুপার অ্যাডমিন রাউটিং */}
            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<Navigate to="/admin/overview" replace />} />
                <Route path="overview" element={<AdminOverview />} />
                <Route path="questions" element={<JsonBatchUploader />} />
                <Route path="curriculum" element={<CurriculumManager />} />
                <Route path="mock-exams" element={<AdminMockExamManager />} />
                <Route path="vault" element={<AdminVaultStudio />} />
                <Route path="admission-edge" element={<AdminAdmissionEdgeManager />} />
                <Route path="landing-manager" element={<AdminLandingManager />} />
                <Route path="users" element={<AdminUserManager />} />
                <Route path="announcements" element={<AdminAnnouncementManager />} />
                <Route path="results" element={<AdminExamResultsManager />} />
                <Route path="doubts" element={<AdminDoubtDesk />} />
                <Route path="content-health" element={<AdminContentHealth />} />
                <Route path="reports" element={<AdminQuestionReports />} />
                <Route path="coupons" element={<Navigate to="/admin/subscriptions?tab=coupons" replace />} />
                <Route path="subscriptions" element={<AdminSubscriptionManager />} />
                <Route path="analytics" element={<AdminAnalyticsHub />} />
                <Route path="backup-audit" element={<AdminBackupAudit />} />
                <Route path="media" element={<ImgBBUploader />} />
                <Route path="settings" element={<AdminSettingsManager />} />
              </Route>
            </Route>

            {/* অজানা লিংকে 404 পেজ */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
      </SubscriptionProvider>
    </AuthProvider>
    </ThemeProvider>
    </ErrorBoundary>
  );
}
