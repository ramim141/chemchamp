import React, { useState, useEffect, useMemo } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ArrowLeft, AlertCircle, CheckCircle2, Copy, Check, ExternalLink, Loader2, Lock, Mail, Phone, User } from "lucide-react";
import Seo from "../components/common/Seo";
import ThemeToggle from "../components/common/ThemeToggle";
import { BrandMark } from "../components/common/BrandLogo";
import TurnstileWidget from "../components/common/TurnstileWidget";

const TURNSTILE_SITE_KEY = String(import.meta.env.VITE_TURNSTILE_SITE_KEY || "").trim();

function detectInAppBrowser() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || navigator.vendor || "";
  return /FBAN|FBAV|FB_IAB|Instagram|Line\/|TikTok|BytedanceWebview|Messenger|Twitter|Snapchat|; wv\)/i.test(ua);
}

export default function Login() {
  const {
    loginWithGoogle,
    loginWithEmail,
    signupWithEmail,
    loginWithPhone,
    signupWithPhone,
    resetPassword,
    user,
    profile,
    loading,
    profileLoading,
    authError,
    clearAuthError,
  } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isInAppBrowser = useMemo(() => detectInAppBrowser(), []);
  const [copiedLink, setCopiedLink] = useState(false);

  const isPreparingAccount = Boolean(user && (profileLoading || !profile || profile.uid !== user.uid) && !authError);

  // Save incoming referral code (?ref=CHEM-XXXXXX) for Pricing bonus
  useEffect(() => {
    const ref = searchParams.get("ref")?.trim().toUpperCase();
    if (ref && ref.length >= 4) {
      try {
        localStorage.setItem("chemchamp_ref_code", ref);
      } catch {
        // ignore storage errors
      }
    }
  }, [searchParams]);

  const [authTab, setAuthTab] = useState("phone"); // "phone" | "email"
  const [isSignUp, setIsSignUp] = useState(false);
  const [isResetMode, setIsResetMode] = useState(false);

  // ফর্ম স্টেট
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [honeypot, setHoneypot] = useState("");

  // Verify IP rate limit & Cloudflare Turnstile token before creating a new account
  const runSignupGuard = async (method) => {
    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      return {
        allowed: false,
        message: "সিকিউরিটি যাচাই সম্পন্ন হচ্ছে... অনুগ্রহ করে ১-২ সেকেন্ড পর আবার চেষ্টা করুন।",
      };
    }
    try {
      const resp = await fetch("/api/signup-guard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method,
          turnstileToken,
          website: honeypot,
        }),
      });
      const contentType = resp.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        // Local Vite dev server does not run Cloudflare Worker /api endpoints
        return { allowed: true };
      }
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data?.allowed) {
        setTurnstileToken("");
        setTurnstileReset((n) => n + 1);
        return {
          allowed: false,
          message: data?.error || "নিরাপত্তা যাচাই ব্যর্থ হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।",
        };
      }
      return { allowed: true };
    } catch {
      return { allowed: true };
    }
  };

  // অটো-রিডাইরেকশন লজিক (PRO প্ল্যান সিলেক্ট করে এলে সরাসরি /pricing-এ নিয়ে যাবে)
  useEffect(() => {
    if (user && profile && profile.uid === user.uid) {
      if (["admin", "super_admin", "moderator"].includes(profile.role)) {
        navigate("/admin", { replace: true });
      } else if (!profile.onboardingCompleted) {
        navigate("/onboarding", { replace: true });
      } else {
        let nextPath = "/dashboard";
        try {
          const intended = sessionStorage.getItem("chemchamp_post_login_redirect");
          if (intended && intended.startsWith("/")) {
            nextPath = intended;
            sessionStorage.removeItem("chemchamp_post_login_redirect");
          }
        } catch {
          // ignore
        }
        navigate(nextPath, { replace: true });
      }
    }
  }, [user, profile, navigate]);

  // গুগল লগইন হ্যান্ডলার
  const handleGoogleLogin = async () => {
    setIsSubmitting(true);
    setErrorMessage("");
    setSuccessMessage("");
    clearAuthError?.();
    const res = await loginWithGoogle();
    if (!res?.success && !res?.cancelled) {
      setErrorMessage(res?.message || "গুগল লগইন ব্যর্থ হয়েছে।");
    }
    setIsSubmitting(false);
  };

  const handleCopyLoginUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // ignore clipboard error
    }
  };

  // মোবাইল নম্বর অথবা ইমেইল ফর্ম সাবমিশন
  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (authTab === "phone") {
      if (!phone.trim() || !password) {
        setErrorMessage("দয়া করে মোবাইল নম্বর ও পাসওয়ার্ড প্রদান করুন।");
        return;
      }
      setIsSubmitting(true);
      if (isSignUp) {
        if (!name.trim()) {
          setErrorMessage("দয়া করে আপনার নাম লিখুন।");
          setIsSubmitting(false);
          return;
        }
        const guard = await runSignupGuard("phone");
        if (!guard.allowed) {
          setErrorMessage(guard.message);
          setIsSubmitting(false);
          return;
        }
        const res = await signupWithPhone(name, phone, password);
        if (!res.success) {
          setErrorMessage(res.message);
          setTurnstileToken("");
          setTurnstileReset((n) => n + 1);
        }
      } else {
        const res = await loginWithPhone(phone, password);
        if (!res.success) setErrorMessage(res.message);
      }
      setIsSubmitting(false);
      return;
    }

    if (isResetMode) {
      if (!email.trim()) {
        setErrorMessage("অনুগ্রহ করে আপনার ইমেইল ঠিকানা লিখুন।");
        return;
      }
      setIsSubmitting(true);
      const res = await resetPassword(email);
      if (res.success) {
        setSuccessMessage(res.message);
      } else {
        setErrorMessage(res.message);
      }
      setIsSubmitting(false);
      return;
    }

    if (!email || !password) {
      setErrorMessage("দয়া করে ইমেইল ও পাসওয়ার্ড প্রদান করুন।");
      return;
    }

    setIsSubmitting(true);

    if (isSignUp) {
      if (!name.trim()) {
        setErrorMessage("দয়া করে আপনার নাম লিখুন।");
        setIsSubmitting(false);
        return;
      }
      const guard = await runSignupGuard("email");
      if (!guard.allowed) {
        setErrorMessage(guard.message);
        setIsSubmitting(false);
        return;
      }
      const res = await signupWithEmail(name, email, password);
      if (!res.success) {
        setErrorMessage(res.message);
        setTurnstileToken("");
        setTurnstileReset((n) => n + 1);
      }
    } else {
      const res = await loginWithEmail(email, password);
      if (!res.success) setErrorMessage(res.message);
    }

    setIsSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-4 relative selection:bg-emerald-500/30 selection:text-emerald-300">
      <Seo title="লগইন" path="/login" noindex />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-[450px] h-[450px] bg-emerald-500/10 blur-[140px] pointer-events-none -z-10" />

      {/* ব্যাক বাটন ও থিম টগল */}
      <div className="w-full max-w-sm mb-4 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-emerald-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>হোম পেজে ফিরে যান</span>
        </Link>
        <ThemeToggle />
      </div>

      <div className="max-w-sm w-full bg-slate-900/90 border border-slate-800/75 p-6 sm:p-7 rounded-2xl shadow-[0_8px_28px_-8px_rgba(2,6,23,0.5)] backdrop-blur-xl relative overflow-hidden">
        {/* লোগো ও ব্র্যান্ড */}
        <div className="text-center mb-5">
          <div className="flex justify-center mb-2.5">
            <BrandMark size={48} className="drop-shadow-[0_6px_18px_rgba(16,185,129,0.32)]" />
          </div>
          <h1
            className="text-2xl font-normal text-white tracking-wide"
            style={{ fontFamily: "'Righteous', 'Outfit', sans-serif" }}
          >
            Chem
            <span className="bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 bg-clip-text text-transparent">
              Champ
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">স্মার্ট এইচএসসি ও এডমিশন কেমিস্ট্রি প্ল্যাটফর্ম</p>
        </div>

        {/* ইন-অ্যাপ ব্রাউজার (Facebook/Messenger/Instagram) সতর্কতা */}
        {isInAppBrowser && (
          <div className="p-3 mb-4 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-200 text-[11px] space-y-2 leading-relaxed">
            <div className="flex items-start gap-2">
              <ExternalLink className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
              <p>
                আপনি Facebook/Messenger বা ইন-অ্যাপ ব্রাউজার ব্যবহার করছেন। এখানে Google লগইন ব্লক হতে পারে — সেরা অভিজ্ঞতার জন্য লিংকটি <strong>Chrome</strong> বা <strong>Safari</strong>-তে ওপেন করুন, অথবা নিচে <strong>মোবাইল নম্বর</strong> বা ইমেইল দিয়ে একাউন্ট খুলুন।
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyLoginUrl}
              className="w-full py-1.5 px-2.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedLink ? "লিংক কপি হয়েছে — Chrome-এ পেস্ট করুন" : "লগইন লিংক কপি করুন"}</span>
            </button>
          </div>
        )}

        {/* গুগল SSO বাটন */}
        <div className="mb-4">
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isSubmitting || loading || isPreparingAccount}
            className="w-full flex items-center justify-center gap-2.5 bg-white hover:bg-slate-100 text-slate-900 font-bold py-2.5 px-4 rounded-xl shadow-[0_2px_8px_-2px_rgba(15,23,42,0.2)] hover:shadow-[0_4px_12px_-2px_rgba(15,23,42,0.28)] transition-colors active:scale-[0.98] disabled:opacity-60 text-xs cursor-pointer"
          >
            {isPreparingAccount ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                <span>অ্যাকাউন্ট প্রস্তুত হচ্ছে...</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                </svg>
                <span>Continue with Google</span>
              </>
            )}
          </button>
        </div>

        <div className="flex items-center gap-2 mb-3.5">
          <div className="h-px bg-slate-800 flex-1" />
          <span className="text-[10px] text-slate-500 uppercase font-mono">অথবা</span>
          <div className="h-px bg-slate-800 flex-1" />
        </div>

        {/* মোবাইল নম্বর বনাম ইমেইল ট্যাব */}
        <div className="grid grid-cols-2 gap-1.5 p-1 mb-4 rounded-xl bg-slate-950 border border-slate-800/80">
          <button
            type="button"
            onClick={() => {
              setAuthTab("phone");
              setIsResetMode(false);
              setErrorMessage("");
              setSuccessMessage("");
            }}
            className={`py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              authTab === "phone"
                ? "bg-emerald-500 text-slate-950 shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Phone className="w-3.5 h-3.5" />
            <span>মোবাইল নম্বর</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthTab("email");
              setErrorMessage("");
              setSuccessMessage("");
            }}
            className={`py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              authTab === "email"
                ? "bg-emerald-500 text-slate-950 shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>ইমেইল</span>
          </button>
        </div>

        {/* এরর / সাকসেস মেসেজ অ্যালার্ট */}
        {(errorMessage || authError) && (
          <div className="p-2.5 mb-3 bg-rose-500/10 border border-rose-500/30 rounded-lg flex items-center gap-2 text-rose-300 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <p className="flex-1">{errorMessage || authError}</p>
          </div>
        )}
        {successMessage && (
          <div className="p-2.5 mb-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg flex items-center gap-2 text-emerald-300 text-xs">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <p className="flex-1">{successMessage}</p>
          </div>
        )}

        {/* ফর্ম */}
        <form onSubmit={handleEmailAuth} className="space-y-3">
          {!isResetMode && isSignUp && (
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">আপনার নাম</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="পূর্ণ নাম লিখুন"
                  className="w-full bg-slate-950 border border-slate-800/80 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-slate-600 shadow-sm focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>
            </div>
          )}

          {authTab === "phone" ? (
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">মোবাইল নম্বর</label>
              <div className="relative flex items-center">
                <span className="absolute left-3 text-xs font-mono font-bold text-emerald-400 select-none">
                  +88
                </span>
                <input
                  type="tel"
                  inputMode="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full bg-slate-950 border border-slate-800/80 rounded-xl pl-11 pr-3 py-2.5 text-xs font-mono text-white placeholder-slate-600 shadow-sm focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>
              <p className="text-[10.5px] text-slate-500 mt-1">
                ইমেইল বা Apple ID ছাড়াই শুধু মোবাইল নম্বর ও পাসওয়ার্ড দিয়ে লগইন করুন।
              </p>
            </div>
          ) : (
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">ইমেইল ঠিকানা</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full bg-slate-950 border border-slate-800/80 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-slate-600 shadow-sm focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>
            </div>
          )}

          {!isResetMode && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-semibold text-slate-400">পাসওয়ার্ড</label>
                {!isSignUp && authTab === "email" && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsResetMode(true);
                      setErrorMessage("");
                      setSuccessMessage("");
                    }}
                    className="text-[11px] text-emerald-400 hover:text-emerald-300 transition-colors"
                  >
                    পাসওয়ার্ড ভুলে গেছেন?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isSignUp ? "অন্তত ৬ অক্ষরের পাসওয়ার্ড" : "••••••••"}
                  className="w-full bg-slate-950 border border-slate-800/80 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-slate-600 shadow-sm focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>
            </div>
          )}

          {isSignUp && !isResetMode && (
            <>
              {/* Invisible honeypot field to trap automated signup bots */}
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                aria-hidden="true"
                className="hidden"
              />
              {TURNSTILE_SITE_KEY && (
                <TurnstileWidget
                  siteKey={TURNSTILE_SITE_KEY}
                  action="signup"
                  resetSignal={turnstileReset}
                  onToken={setTurnstileToken}
                />
              )}
            </>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 font-black text-xs rounded-xl transition-all shadow-[0_2px_8px_-2px_rgba(16,185,129,0.32),inset_0_1px_0_rgba(255,255,255,0.2)] hover:shadow-[0_4px_12px_-2px_rgba(16,185,129,0.38)] active:scale-[0.98] flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 cursor-pointer"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isResetMode ? (
              <span>রিসেট লিংক পাঠান</span>
            ) : isSignUp ? (
              <span>রেজিস্ট্রেশন সম্পন্ন করুন 🚀</span>
            ) : (
              <span>লগইন করুন 🚀</span>
            )}
          </button>
        </form>

        {/* সাইন-ইন / সাইন-আপ / রিসেট টগল */}
        <div className="mt-4 text-center">
          {isResetMode ? (
            <button
              type="button"
              onClick={() => {
                setIsResetMode(false);
                setErrorMessage("");
                setSuccessMessage("");
              }}
              className="text-xs text-slate-400 hover:text-emerald-400 transition-colors"
            >
              লগইন পেজে ফিরে যান
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp);
                setErrorMessage("");
                setSuccessMessage("");
              }}
              className="text-xs text-slate-400 hover:text-emerald-400 transition-colors"
            >
              {isSignUp ? "পূর্বেই একাউন্ট আছে? লগইন করুন" : "নতুন শিক্ষার্থী? একাউন্ট তৈরি করুন"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}