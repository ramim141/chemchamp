import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { ShieldAlert, LogOut, Wrench, RefreshCw } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useSiteSettings } from "../../services/siteSettingsService";
import { AppInitialSkeleton } from "./SkeletonLoader";

export const ProtectedRoute = () => {
  const { user, profile, loading, profileLoading, logout } = useAuth();
  const siteSettings = useSiteSettings();

  if (loading || (user && (profileLoading || !profile || profile.uid !== user.uid))) {
    return <AppInitialSkeleton />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // ব্যান করা ইউজারদের অ্যাক্সেস ব্লক করা
  if (profile?.isBanned === true) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-slate-900 border border-rose-500/30 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base font-black text-white">অ্যাকাউন্ট সাময়িকভাবে স্থগিত</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              {profile?.banReason ||
                "নীতিমালা লঙ্ঘনের কারণে আপনার অ্যাকাউন্টটি অ্যাডমিন কর্তৃক স্থগিত করা হয়েছে। সহায়তার জন্য অ্যাডমিনের সাথে যোগাযোগ করুন।"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => logout()}
            className="w-full py-2.5 px-4 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-95"
          >
            <LogOut className="w-4 h-4" />
            <span>লগআউট করুন</span>
          </button>
        </div>
      </div>
    );
  }

  // যদি স্টুডেন্ট হয় এবং অনবোর্ডিং বাকি থাকে
  const isAdminUser = ["admin", "super_admin"].includes(profile?.role);

  // মেইনটেন্যান্স মোড চালু থাকলে শুধু অ্যাডমিন ছাড়া বাকি সবাই মেইনটেন্যান্স স্ক্রিন দেখবে
  if (siteSettings?.maintenanceMode && !isAdminUser) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900 border border-amber-500/30 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
            <Wrench className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base font-black text-white">সিস্টেম মেইনটেন্যান্স চলছে</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              {siteSettings.maintenanceMessage ||
                "সিস্টেম আপগ্রেডের কাজ চলছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>পুনরায় চেষ্টা করুন</span>
          </button>
        </div>
      </div>
    );
  }

  if (!isAdminUser && !profile?.onboardingCompleted) {
    return <Navigate to="/onboarding" replace />;
  }

  return <Outlet />;
};

export const AdminRoute = () => {
  const { user, profile, loading, profileLoading } = useAuth();

  if (loading || (user && (profileLoading || !profile || profile.uid !== user.uid))) {
    return <AppInitialSkeleton />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!["admin", "super_admin", "moderator"].includes(profile?.role)) {
    // সাধারণ স্টুডেন্ট যদি সরাসরি /admin ইউআরএলে ঢোকার চেষ্টা করে
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};
