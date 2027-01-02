import React, { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { db } from "../services/firebase";
import {
  collection,
  addDoc,
  getDoc,
  setDoc,
  doc,
  serverTimestamp,
} from "firebase/firestore";
import {
  Crown,
  CheckCircle2,
  Copy,
  Check,
  Sparkles,
  Ticket,
  Clock,
  ShieldCheck,
  Send,
  AlertCircle,
  Loader2,
  Zap,
  Gift,
  Mail,
  MessageCircle,
  Image as ImageIcon,
  X,
} from "lucide-react";
import Seo from "../components/common/Seo";
import { useAuth } from "../context/AuthContext";
import { useSubscription } from "../context/SubscriptionContext";
import { useSiteSettings } from "../services/siteSettingsService";
import { uploadToImgBB } from "../utils/imgbb";

function BkashIcon({ className = "w-8 h-8" }) {
  return (
    <span
      className={`${className} rounded-xl bg-[#E2136E] text-white preserve-white inline-flex items-center justify-center shrink-0 shadow-sm`}
      aria-hidden="true"
    >
      <svg className="w-[62%] h-[62%]" viewBox="0 0 32 32" fill="none">
        <path d="M5 7.5L15.2 14.2L11.6 21.8L5 7.5Z" fill="white" fillOpacity="0.95" />
        <path d="M15.2 14.2L26.5 9.2L19.4 18.6L15.2 14.2Z" fill="white" fillOpacity="0.82" />
        <path d="M11.6 21.8L19.4 18.6L14.8 25.5L11.6 21.8Z" fill="white" />
        <path d="M26.5 9.2L29 10.6L24.8 14.2L26.5 9.2Z" fill="#FFD1E4" />
      </svg>
    </span>
  );
}

function NagadIcon({ className = "w-8 h-8" }) {
  return (
    <span
      className={`${className} rounded-xl bg-gradient-to-br from-[#F6921E] to-[#ED1C24] text-white preserve-white inline-flex items-center justify-center shrink-0 shadow-sm`}
      aria-hidden="true"
    >
      <svg className="w-[62%] h-[62%]" viewBox="0 0 32 32" fill="none">
        <circle cx="16" cy="18" r="8.5" stroke="white" strokeWidth="2.4" />
        <path
          d="M16 4.5C18.8 7.5 20.5 10.4 18.7 13.3C17.8 14.7 16.4 15.2 16 15.2C14.1 13.4 13.2 10.8 14.7 7.8C15.1 6.8 15.6 5.6 16 4.5Z"
          fill="white"
        />
        <circle cx="16" cy="18" r="2.6" fill="white" />
      </svg>
    </span>
  );
}

export default function Pricing() {
  const { user, profile } = useAuth();
  const siteSettings = useSiteSettings();
  const {
    config,
    isPaidPro,
    isProPaused,
    isProExpired,
    isTrial,
    daysLeft,
    proPlanName,
    freeLimits,
    freeFeatures,
    myPaymentRequests: myRequests = [],
  } = useSubscription();

  const [searchParams] = useSearchParams();
  const plans = (config?.plans || []).filter((p) => p.enabled !== false);
  const urlPlanId = searchParams.get("plan");
  const [selectedPlanId, setSelectedPlanId] = useState(
    () =>
      (urlPlanId && plans.some((p) => p.id === urlPlanId) ? urlPlanId : null) ||
      plans.find((p) => p.popular)?.id ||
      plans[0]?.id ||
      "hsc_6m"
  );
  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || plans[0];

  // Sync selected plan when navigating to /pricing?plan=... under Keep-Alive layout
  useEffect(() => {
    if (urlPlanId && plans.some((p) => p.id === urlPlanId)) {
      setSelectedPlanId(urlPlanId);
    }
  }, [urlPlanId, plans.length]);

  // Coupon state
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponMsg, setCouponMsg] = useState(null); // { type: 'ok'|'err', text }

  // Payment form state
  const [paymentMethod, setPaymentMethod] = useState("bkash"); // bkash | nagad
  const [accountEmail, setAccountEmail] = useState(user?.email || profile?.email || "");
  const [senderNumber, setSenderNumber] = useState(profile?.phone || "");
  const [trxId, setTrxId] = useState("");
  const [referralCode, setReferralCode] = useState(() => {
    try {
      return localStorage.getItem("chemchamp_ref_code") || "";
    } catch {
      return "";
    }
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitFeedback, setSubmitFeedback] = useState(null);
  const [lastSubmittedReq, setLastSubmittedReq] = useState(null);
  const [copiedNum, setCopiedNum] = useState("");
  const [screenshotFile, setScreenshotFile] = useState(null);
  const [screenshotPreview, setScreenshotPreview] = useState("");

  const myReferralCode = user?.uid ? `CHEM-${user.uid.slice(0, 6).toUpperCase()}` : "";
  const siteBase = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, "");
  const myReferralLink = myReferralCode ? `${siteBase}/login?ref=${myReferralCode}` : "";

  useEffect(() => {
    if (!accountEmail && (user?.email || profile?.email)) {
      setAccountEmail(user?.email || profile?.email || "");
    }
  }, [user?.email, profile?.email, accountEmail]);

  // Payment requests come from the single shared listener in SubscriptionContext (zero duplicate Firestore listeners)

  const handleCopyNumber = (num, key) => {
    navigator.clipboard?.writeText(num);
    setCopiedNum(key);
    setTimeout(() => setCopiedNum(""), 2000);
  };

  const handleApplyCoupon = async () => {
    const clean = couponInput.trim().toUpperCase();
    if (!clean) return;
    setCouponLoading(true);
    setCouponMsg(null);
    try {
      const snap = await getDoc(doc(db, "coupons", clean));
      if (!snap.exists()) {
        setAppliedCoupon(null);
        setCouponMsg({ type: "err", text: "কুপন কোডটি সঠিক নয়।" });
        return;
      }
      const data = snap.data();
      if (!data.isActive) {
        setAppliedCoupon(null);
        setCouponMsg({ type: "err", text: "এই কুপনটি বর্তমানে নিষ্ক্রিয়।" });
        return;
      }
      if (data.expiresAt && new Date(data.expiresAt) < new Date()) {
        setAppliedCoupon(null);
        setCouponMsg({ type: "err", text: "কুপনটির মেয়াদ শেষ হয়ে গেছে।" });
        return;
      }
      if (Number(data.maxUses) > 0 && Number(data.usedCount || 0) >= Number(data.maxUses)) {
        setAppliedCoupon(null);
        setCouponMsg({ type: "err", text: "কুপনটির ব্যবহার সীমা শেষ হয়ে গেছে।" });
        return;
      }

      setAppliedCoupon({ id: snap.id, ...data });
      if (data.rewardType === "discount") {
        setCouponMsg({
          type: "ok",
          text: `${data.rewardValue}% ডিসকাউন্ট অ্যাপ্লাই হয়েছে!`,
        });
      } else {
        setCouponMsg({
          type: "ok",
          text: `${data.rewardValue} দিন বোনাস PRO কুপন যুক্ত হয়েছে! অ্যাডমিন অ্যাপ্রুভ করলে যুক্ত হবে।`,
        });
      }
    } catch {
      setCouponMsg({ type: "err", text: "কুপন যাচাই করা যায়নি, আবার চেষ্টা করুন।" });
    } finally {
      setCouponLoading(false);
    }
  };

  const basePrice = Number(selectedPlan?.price) || 0;
  const discountAmount =
    appliedCoupon?.rewardType === "discount"
      ? Math.round((basePrice * Number(appliedCoupon.rewardValue || 0)) / 100)
      : 0;
  const finalAmount = Math.max(0, basePrice - discountAmount);
  const bonusDays =
    appliedCoupon?.rewardType === "pro_days" ? Number(appliedCoupon.rewardValue || 0) : 0;

  const handleSubmitPayment = async (e) => {
    e.preventDefault();
    if (!user?.uid) {
      setSubmitFeedback({
        type: "err",
        text: "PRO কিনতে আগে লগইন করুন।",
      });
      return;
    }
    const cleanEmail = accountEmail.trim().toLowerCase();
    // Strip spaces, dashes, and parentheses so formats like 01712-345678 or 01712 345 678 work smoothly
    const cleanPhone = senderNumber.replace(/[\s\-()]/g, "").trim();
    const isFreeCouponOrder = finalAmount === 0 && Boolean(appliedCoupon);
    const cleanTrx = isFreeCouponOrder
      ? (trxId.trim().toUpperCase() || `COUPON-${appliedCoupon?.code || appliedCoupon?.id || "FREE"}`)
      : trxId.trim().toUpperCase();
    const cleanRef = referralCode.trim().toUpperCase();

    if (cleanRef && cleanRef === myReferralCode) {
      setSubmitFeedback({
        type: "err",
        text: "নিজের রেফারেল কোড নিজে ব্যবহার করা যাবে না। বন্ধুর কোড দিন অথবা খালি রাখুন।",
      });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setSubmitFeedback({
        type: "err",
        text: "যে অ্যাকাউন্টে PRO চালু করবেন তার সঠিক ইমেইল ঠিকানা দিন।",
      });
      return;
    }

    if (!isFreeCouponOrder && !/^(?:\+?88)?01[3-9]\d{8}$/.test(cleanPhone)) {
      setSubmitFeedback({
        type: "err",
        text: "সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।",
      });
      return;
    }

    if (!isFreeCouponOrder && cleanTrx.length < 5) {
      setSubmitFeedback({
        type: "err",
        text: "সঠিক Transaction ID (TrxID) লিখুন (কমপক্ষে ৫ অক্ষর)।",
      });
      return;
    }

    const alreadySubmitted =
      !isFreeCouponOrder &&
      myRequests.some(
        (r) => String(r.trxId || "").toUpperCase() === cleanTrx && r.status !== "rejected"
      );
    if (alreadySubmitted) {
      setSubmitFeedback({
        type: "err",
        text: "এই Transaction ID দিয়ে ইতিপূর্বে একটি রিকোয়েস্ট জমা দেওয়া আছে।",
      });
      return;
    }

    if (!isFreeCouponOrder && config?.paymentMethods?.requireScreenshot && !screenshotFile) {
      setSubmitFeedback({
        type: "err",
        text: "পেমেন্টের স্ক্রিনশট আপলোড করা বাধ্যতামূলক। অনুগ্রহ করে স্ক্রিনশট যুক্ত করুন।",
      });
      return;
    }

    setSubmitting(true);
    setSubmitFeedback(null);
    try {
      // Global unique TrxID guard (prevents different students from reusing the same TrxID)
      if (!isFreeCouponOrder) {
        try {
          const trxRef = doc(db, "usedTrxIds", cleanTrx);
          const trxSnap = await getDoc(trxRef);
          if (trxSnap.exists() && trxSnap.data()?.status !== "rejected") {
            setSubmitFeedback({
              type: "err",
              text: "এই Transaction ID (TrxID) ইতিপূর্বে ব্যবহৃত হয়েছে। অনুগ্রহ করে সঠিক নতুন TrxID দিন।",
            });
            setSubmitting(false);
            return;
          }
        } catch {
          // Graceful fallback if usedTrxIds rule isn't deployed yet
        }
      }

      let screenshotUrl = "";
      if (screenshotFile) {
        try {
          screenshotUrl = await uploadToImgBB(screenshotFile);
        } catch (uploadErr) {
          console.warn("Screenshot upload warning:", uploadErr);
        }
      }

      const submittedByEmail = (user.email || profile?.email || "").trim().toLowerCase();
      const resolvedTargetUid = cleanEmail === submittedByEmail ? user.uid : null;
      const resolvedTargetName = profile?.name || user.displayName || "শিক্ষার্থী";

      const payload = {
        uid: user.uid,
        targetUid: resolvedTargetUid,
        studentName: resolvedTargetName,
        email: cleanEmail,
        submittedByEmail,
        planId: selectedPlan?.id || "monthly",
        planName: selectedPlan?.name || "ChemChamp PRO",
        durationDays: (Number(selectedPlan?.durationDays) || 30) + bonusDays,
        amount: finalAmount,
        method: isFreeCouponOrder ? "coupon" : paymentMethod,
        senderNumber: cleanPhone || "N/A",
        trxId: cleanTrx,
        screenshotUrl: screenshotUrl || "",
        couponCode: appliedCoupon?.code || appliedCoupon?.id || "",
        referralCode: cleanRef,
        status: "pending",
        createdAt: serverTimestamp(),
        createdAtMs: Date.now(),
      };

      const docRef = await addDoc(collection(db, "paymentRequests"), payload);
      if (!isFreeCouponOrder) {
        setDoc(
          doc(db, "usedTrxIds", cleanTrx),
          {
            uid: user.uid,
            email: cleanEmail,
            requestId: docRef.id,
            status: "pending",
            createdAt: serverTimestamp(),
          },
          { merge: true }
        ).catch(() => {});
      }
      const savedReq = { id: docRef.id, ...payload };
      setLastSubmittedReq(savedReq);
      setTrxId("");
      setScreenshotFile(null);
      setScreenshotPreview("");
      setSubmitFeedback({
        type: "ok",
        text: `আপনার পেমেন্ট রিকোয়েস্ট সফলভাবে জমা হয়েছে! অ্যাডমিন ভেরিফাই করলেই "${cleanEmail}" অ্যাকাউন্টে PRO অ্যাক্সেস চালু হয়ে যাবে।`,
      });
    } catch (err) {
      setSubmitFeedback({
        type: "err",
        text: "রিকোয়েস্ট পাঠাতে সমস্যা হয়েছে: " + err.message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const pm = config?.paymentMethods || {};
  const referralEnabled = siteSettings.referralEnabled !== false;
  const referralBonusDays = siteSettings.referralBonusDays || 7;
  const supportEmail = siteSettings.supportEmail || import.meta.env.VITE_SUPPORT_EMAIL || "support@chemchamp.com";
  const rawWhatsapp =
    (pm.supportWhatsapp && !pm.supportWhatsapp.includes("01700-000000") ? pm.supportWhatsapp : "") ||
    siteSettings.supportWhatsapp ||
    import.meta.env.VITE_SUPPORT_WHATSAPP ||
    "";
  const cleanWhatsappDigits = rawWhatsapp.replace(/[^\d]/g, "");
  const whatsappNumber = cleanWhatsappDigits.startsWith("01")
    ? `88${cleanWhatsappDigits}`
    : cleanWhatsappDigits;

  const buildWhatsappConfirmUrl = (req) => {
    if (!whatsappNumber) return "";
    const msg = [
      "আসসালামু আলাইকুম, আমি ChemChamp PRO-এর জন্য পেমেন্ট করেছি:",
      `• প্ল্যান: ${req.planName}`,
      `• পরিমাণ: ৳${req.amount} (${String(req.method || "").toUpperCase()})`,
      `• প্রেরক নম্বর: ${req.senderNumber}`,
      `• TrxID: ${req.trxId}`,
      `• অ্যাকাউন্ট ইমেইল: ${req.email}`,
    ].join("\n");
    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div className="max-w-7xl mx-auto w-full px-3 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-6 text-slate-100">
      <Seo title="ChemChamp PRO সাবস্ক্রিপশন" />

      {/* Flash Sale Banner (Admin Configurable) */}
      {config?.flashSale?.enabled && (
        <div className="rounded-2xl bg-gradient-to-r from-amber-500/20 via-rose-500/15 to-emerald-500/20 border border-amber-400/40 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-black text-amber-200">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{config.flashSale.label || "সীমিত সময়ের স্পেশাল অফার চলছে!"}</span>
          </div>
          {config.flashSale.endsAt && (
            <span className="px-2.5 py-0.5 rounded-full bg-slate-950/70 border border-amber-500/30 text-amber-300 font-mono font-bold text-[11px]">
              শেষ তারিখ: {config.flashSale.endsAt}
            </span>
          )}
        </div>
      )}

      {/* Current Status Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/50 border border-white/10 p-6 sm:p-8">
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-amber-500/10 blur-3xl rounded-full pointer-events-none" />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-black">
              <Crown className="w-3.5 h-3.5" />
              <span>
                {isPaidPro
                  ? `PRO সক্রিয় • ${proPlanName}`
                  : isProPaused
                  ? "PRO সাময়িকভাবে পজড • সাপোর্টে যোগাযোগ করুন"
                  : isProExpired
                  ? "PRO মেয়াদোত্তীর্ণ • এখনই রিনিউ করুন"
                  : isTrial
                  ? `ফ্রি ট্রায়াল চালু • ${daysLeft} দিন বাকি`
                  : "বর্তমান প্ল্যান: ফ্রি টিয়ার"}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              HSC ও এডমিশন কেমিস্ট্রিতে আনলিমিটেড প্রস্তুতি
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              {isPaidPro && daysLeft !== null
                ? `আপনার PRO সাবস্ক্রিপশনের আরও ${daysLeft} দিন বাকি আছে। চাইলে এখনই রিনিউ করতে পারেন।`
                : "পকেট-ফ্রেন্ডলি সাবস্ক্রিপশনে আনলক করুন সব অধ্যায়ের নোট, আনলিমিটেড প্রশ্ন ব্যাংক, OMR মডেল টেস্ট, বস ফাইট, ৩ডি ল্যাব ও স্যারের ডাউট সাপোর্ট।"}
            </p>
          </div>
        </div>
      </div>

      {/* Live Free Tier vs PRO Summary Strip */}
      <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 sm:p-5">
        <h2 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-emerald-400" />
          ফ্রি টিয়ার বনাম ChemChamp PRO তুলনা
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-center">
          {[
            { label: "প্রতি পত্রে অধ্যায়", free: `${freeLimits.chaptersPerPaper}টি`, pro: "সব অধ্যায়" },
            { label: "প্রশ্ন ব্যাংক", free: `${freeLimits.dailyMcqLimit}টি`, pro: "আনলিমিটেড" },
            { label: "মডেল টেস্ট", free: `${freeLimits.mockExamLimit}টি`, pro: "আনলিমিটেড" },
            { label: "৩ডি ল্যাব মডেল", free: `${freeLimits.lab3dModelsLimit}টি`, pro: "সব মডেল" },
            { label: "ফর্মুলা ভল্ট", free: `${freeLimits.vaultCardsLimit}টি`, pro: "সব কার্ড" },
            {
              label: "ডাউট সাপোর্ট",
              free: `${freeLimits.monthlyDoubtsLimit}টি/মাস`,
              pro: freeFeatures.bossFight ? "আনলিমিটেড" : "আনলিমিটেড + বস ফাইট",
            },
          ].map((row, idx) => (
            <div
              key={idx}
              className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-1"
            >
              <p className="text-[11px] font-bold text-slate-400">{row.label}</p>
              <p className="text-[11px] text-slate-500">ফ্রি: {row.free}</p>
              <p className="text-xs font-black text-emerald-400">PRO: {row.pro}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Pricing Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {plans.map((plan) => {
          const isSelected = selectedPlan?.id === plan.id;
          return (
            <div
              key={plan.id}
              onClick={() => setSelectedPlanId(plan.id)}
              className={`relative rounded-3xl p-6 border transition-all cursor-pointer flex flex-col justify-between ${
                isSelected
                  ? "bg-gradient-to-b from-emerald-500/15 via-slate-900 to-slate-900 border-emerald-400/60 shadow-xl shadow-emerald-500/10 scale-[1.01]"
                  : "bg-slate-900/80 border-slate-800 hover:border-slate-700"
              }`}
            >
              {plan.popular && (
                <span className="absolute -top-3 right-5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-white preserve-white text-[10px] font-black shadow-md">
                  {plan.badge || "সবচেয়ে জনপ্রিয়"}
                </span>
              )}

              <div>
                <p className="text-xs font-bold text-emerald-400">{plan.durationLabel}</p>
                <h3 className="text-lg font-black text-white mt-0.5">{plan.name}</h3>

                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-3xl font-black text-white font-mono">৳{plan.price}</span>
                  {plan.originalPrice > plan.price && (
                    <span className="text-sm text-slate-500 line-through font-mono">
                      ৳{plan.originalPrice}
                    </span>
                  )}
                </div>

                <ul className="mt-5 space-y-2.5">
                  {(plan.highlights || []).map((h, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => setSelectedPlanId(plan.id)}
                className={`mt-6 w-full py-2.5 rounded-xl text-xs font-black transition cursor-pointer ${
                  isSelected
                    ? "bg-emerald-500 text-white preserve-white shadow-md shadow-emerald-500/20"
                    : "bg-slate-800 text-slate-200 hover:bg-slate-700"
                }`}
              >
                {isSelected ? "নির্বাচিত প্ল্যান ✓" : "এই প্ল্যান বেছে নিন"}
              </button>
            </div>
          );
        })}
      </div>

      {/* Checkout & Coupon Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Step 1 (Payment Method & Numbers) + Promo & Referral */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="rounded-2xl bg-slate-900/80 border border-slate-800/80 p-5 flex-1 flex flex-col gap-4 shadow-[0_4px_16px_-6px_rgba(2,6,23,0.4)]">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                ১. পেমেন্ট করার নিয়ম
              </h3>
              <span className="text-[10.5px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-full">
                Send Money
              </span>
            </div>

            {/* Compact 3-Step Strip */}
            <div className="grid grid-cols-3 gap-1.5 text-center">
              {[
                { n: "১", t: "নম্বর কপি" },
                { n: "২", t: "Send Money" },
                { n: "৩", t: "TrxID দিন" },
              ].map((s) => (
                <div
                  key={s.n}
                  className="py-1.5 px-2 rounded-xl bg-slate-950/75 border border-slate-800/80"
                >
                  <span className="text-[10px] font-black text-emerald-400 font-mono">
                    ধাপ {s.n}
                  </span>
                  <p className="text-[11px] font-bold text-slate-200 mt-0.5 truncate">
                    {s.t}
                  </p>
                </div>
              ))}
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">{pm.instructions}</p>

            <div className="space-y-2.5 mt-auto">
              {/* bKash Number Card */}
              <div
                onClick={() => setPaymentMethod("bkash")}
                className={`p-3 rounded-xl border flex items-center justify-between gap-2.5 transition-all cursor-pointer ${
                  paymentMethod === "bkash"
                    ? "bg-[#E2136E]/12 border-[#E2136E]/55 shadow-sm"
                    : "bg-slate-950/70 border-slate-800/80 hover:border-[#E2136E]/35"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <BkashIcon className="w-9 h-9" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-black text-[#f45b9a] flex items-center gap-1.5">
                      <span>bKash • {pm.bkashType || "Personal"}</span>
                      {paymentMethod === "bkash" && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#f45b9a] shrink-0" />
                      )}
                    </p>
                    <p className="text-sm font-mono font-black text-white tracking-wide truncate">
                      {pm.bkashNumber}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPaymentMethod("bkash");
                    handleCopyNumber(pm.bkashNumber, "bkash");
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#E2136E]/15 hover:bg-[#E2136E]/25 border border-[#E2136E]/35 text-[#f45b9a] text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                >
                  {copiedNum === "bkash" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedNum === "bkash" ? "কপি হয়েছে" : "কপি"}
                </button>
              </div>

              {/* Nagad Number Card */}
              <div
                onClick={() => setPaymentMethod("nagad")}
                className={`p-3 rounded-xl border flex items-center justify-between gap-2.5 transition-all cursor-pointer ${
                  paymentMethod === "nagad"
                    ? "bg-[#F6921E]/12 border-[#F6921E]/55 shadow-sm"
                    : "bg-slate-950/70 border-slate-800/80 hover:border-[#F6921E]/35"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <NagadIcon className="w-9 h-9" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-black text-orange-400 flex items-center gap-1.5">
                      <span>Nagad • {pm.nagadType || "Personal"}</span>
                      {paymentMethod === "nagad" && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                      )}
                    </p>
                    <p className="text-sm font-mono font-black text-white tracking-wide truncate">
                      {pm.nagadNumber}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPaymentMethod("nagad");
                    handleCopyNumber(pm.nagadNumber, "nagad");
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-orange-500/15 hover:bg-orange-500/25 border border-orange-500/35 text-orange-400 text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                >
                  {copiedNum === "nagad" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedNum === "nagad" ? "কপি হয়েছে" : "কপি"}
                </button>
              </div>

              {/* Rocket Number Card (Shown when configured by admin) */}
              {pm.rocketNumber && (
                <div
                  onClick={() => setPaymentMethod("rocket")}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-2.5 transition-all cursor-pointer ${
                    paymentMethod === "rocket"
                      ? "bg-[#8C3494]/15 border-[#8C3494]/60 shadow-sm"
                      : "bg-slate-950/70 border-slate-800/80 hover:border-[#8C3494]/40"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-[#8C3494] text-white preserve-white font-black text-xs inline-flex items-center justify-center shrink-0">
                      RKT
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-black text-purple-300 flex items-center gap-1.5">
                        <span>Rocket • {pm.rocketType || "Personal"}</span>
                        {paymentMethod === "rocket" && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                        )}
                      </p>
                      <p className="text-sm font-mono font-black text-white tracking-wide truncate">
                        {pm.rocketNumber}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPaymentMethod("rocket");
                      handleCopyNumber(pm.rocketNumber, "rocket");
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/35 text-purple-300 text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                  >
                    {copiedNum === "rocket" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedNum === "rocket" ? "কপি হয়েছে" : "কপি"}
                  </button>
                </div>
              )}

              {/* Upay Number Card (Shown when configured by admin) */}
              {pm.upayNumber && (
                <div
                  onClick={() => setPaymentMethod("upay")}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-2.5 transition-all cursor-pointer ${
                    paymentMethod === "upay"
                      ? "bg-[#FFD100]/12 border-[#FFD100]/55 shadow-sm"
                      : "bg-slate-950/70 border-slate-800/80 hover:border-[#FFD100]/35"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-[#0057A8] text-[#FFD100] font-black text-xs inline-flex items-center justify-center shrink-0">
                      UPAY
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-black text-amber-300 flex items-center gap-1.5">
                        <span>Upay • {pm.upayType || "Personal"}</span>
                        {paymentMethod === "upay" && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        )}
                      </p>
                      <p className="text-sm font-mono font-black text-white tracking-wide truncate">
                        {pm.upayNumber}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPaymentMethod("upay");
                      handleCopyNumber(pm.upayNumber, "upay");
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                  >
                    {copiedNum === "upay" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedNum === "upay" ? "কপি হয়েছে" : "কপি"}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Unified Promo Coupon & Referral Box */}
          <div className="rounded-2xl bg-slate-900/80 border border-slate-800/80 p-5 space-y-4 shadow-[0_4px_16px_-6px_rgba(2,6,23,0.4)]">
            <div className="space-y-2.5">
              <h3 className="text-xs font-black text-white flex items-center gap-1.5">
                <Ticket className="w-4 h-4 text-purple-400" />
                প্রোমো / কুপন কোড আছে?
              </h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="যেমন: CHEM-XXXXX"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono uppercase text-white shadow-sm focus:outline-none focus:border-purple-400"
                />
                <button
                  type="button"
                  disabled={couponLoading}
                  onClick={handleApplyCoupon}
                  className="px-3.5 py-2 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/40 text-purple-300 text-xs font-black transition cursor-pointer shrink-0"
                >
                  {couponLoading ? "..." : "অ্যাপ্লাই"}
                </button>
              </div>
              {couponMsg && (
                <p
                  className={`text-xs font-bold ${
                    couponMsg.type === "ok" ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {couponMsg.text}
                </p>
              )}
            </div>

            {referralEnabled && (
              <div className="pt-3.5 border-t border-slate-800/80 space-y-2">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Gift className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>বন্ধুর রেফারেল কোড (ঐচ্ছিক — +{referralBonusDays} দিন ফ্রি)</span>
                </label>
                <input
                  type="text"
                  placeholder="যেমন: CHEM-AB12CD (না থাকলে খালি রাখুন)"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono uppercase text-white shadow-sm focus:outline-none focus:border-amber-400 transition-colors"
                />
              </div>
            )}
          </div>
        </div>

        {/* Right: Step 2 (TrxID Submission Form) */}
        <form
          onSubmit={handleSubmitPayment}
          className="lg:col-span-7 rounded-2xl bg-slate-900/80 border border-slate-800/80 p-5 sm:p-6 flex flex-col gap-4 shadow-[0_4px_18px_-6px_rgba(2,6,23,0.45)]"
        >
          {/* Order Summary Header */}
          <div className="flex items-center justify-between gap-3 border-b border-slate-800/80 pb-3.5">
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black text-white">২. পেমেন্ট কনফার্ম করুন</h3>
              <p className="text-xs text-slate-400 mt-0.5 truncate">
                প্ল্যান: <strong className="text-emerald-400">{selectedPlan?.name}</strong>
              </p>
            </div>
            <div className="text-right shrink-0 px-3 py-1.5 rounded-xl bg-slate-950/75 border border-slate-800/80">
              <p className="text-[10px] font-semibold text-slate-400">মোট প্রদেয়</p>
              <div className="flex items-baseline justify-end gap-1.5">
                {appliedCoupon && selectedPlan?.price > finalAmount && (
                  <span className="text-xs text-slate-500 line-through font-mono">
                    ৳{selectedPlan.price}
                  </span>
                )}
                <p className="text-lg sm:text-xl font-black text-amber-400 font-mono leading-none">
                  ৳{finalAmount}
                </p>
              </div>
            </div>
          </div>

          {/* Compact Payment Method Pills */}
          <div className="space-y-1.5">
            <p className="text-xs font-bold text-slate-300">পেমেন্ট মাধ্যম নির্বাচন করুন</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod("bkash")}
                className={`flex-1 min-w-[120px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2 transition-all cursor-pointer ${
                  paymentMethod === "bkash"
                    ? "bg-[#E2136E]/12 border-[#E2136E]/60 text-white shadow-sm"
                    : "bg-slate-950/75 border-slate-800/80 text-slate-400 hover:text-slate-200 hover:border-slate-700"
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <BkashIcon className="w-6 h-6" />
                  <span className="text-xs font-black truncate">bKash</span>
                </span>
                {paymentMethod === "bkash" && (
                  <CheckCircle2 className="w-4 h-4 text-[#f45b9a] shrink-0" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("nagad")}
                className={`flex-1 min-w-[120px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2 transition-all cursor-pointer ${
                  paymentMethod === "nagad"
                    ? "bg-[#F6921E]/12 border-[#F6921E]/60 text-white shadow-sm"
                    : "bg-slate-950/75 border-slate-800/80 text-slate-400 hover:text-slate-200 hover:border-slate-700"
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <NagadIcon className="w-6 h-6" />
                  <span className="text-xs font-black truncate">Nagad</span>
                </span>
                {paymentMethod === "nagad" && (
                  <CheckCircle2 className="w-4 h-4 text-orange-400 shrink-0" />
                )}
              </button>

              {pm.rocketNumber && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod("rocket")}
                  className={`flex-1 min-w-[120px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2 transition-all cursor-pointer ${
                    paymentMethod === "rocket"
                      ? "bg-[#8C3494]/15 border-[#8C3494]/60 text-white shadow-sm"
                      : "bg-slate-950/75 border-slate-800/80 text-slate-400 hover:text-slate-200 hover:border-slate-700"
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-[#8C3494] text-white preserve-white font-black text-[9px] inline-flex items-center justify-center shrink-0">
                      RKT
                    </span>
                    <span className="text-xs font-black truncate">Rocket</span>
                  </span>
                  {paymentMethod === "rocket" && (
                    <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
                  )}
                </button>
              )}

              {pm.upayNumber && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod("upay")}
                  className={`flex-1 min-w-[120px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2 transition-all cursor-pointer ${
                    paymentMethod === "upay"
                      ? "bg-[#FFD100]/12 border-[#FFD100]/60 text-white shadow-sm"
                      : "bg-slate-950/75 border-slate-800/80 text-slate-400 hover:text-slate-200 hover:border-slate-700"
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-[#0057A8] text-[#FFD100] font-black text-[8px] inline-flex items-center justify-center shrink-0">
                      UPAY
                    </span>
                    <span className="text-xs font-black truncate">Upay</span>
                  </span>
                  {paymentMethod === "upay" && (
                    <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                  )}
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-emerald-400" />
              <span>কোন ইমেইল অ্যাকাউন্টে PRO চালু হবে?</span>
            </label>
            <input
              type="email"
              required
              placeholder="student@gmail.com"
              value={accountEmail}
              onChange={(e) => setAccountEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-white shadow-sm focus:outline-none focus:border-emerald-400 transition-colors"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              নিশ্চিত করুন এই ইমেইল দিয়েই ChemChamp-এ লগইন করা আছে (অন্য অ্যাকাউন্টে চাইলে সেই ইমেইল দিন)।
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                যে নম্বর থেকে টাকা পাঠিয়েছেন
              </label>
              <input
                type="tel"
                required={!(finalAmount === 0 && Boolean(appliedCoupon))}
                placeholder="017XXXXXXXX"
                value={senderNumber}
                onChange={(e) => setSenderNumber(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-white shadow-sm focus:outline-none focus:border-emerald-400 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Transaction ID (TrxID)
              </label>
              <input
                type="text"
                required={!(finalAmount === 0 && Boolean(appliedCoupon))}
                placeholder="যেমন: 9K7A2BC3DE"
                value={trxId}
                onChange={(e) => setTrxId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono uppercase text-white shadow-sm focus:outline-none focus:border-emerald-400 transition-colors"
              />
            </div>
          </div>

          {/* Payment Screenshot Upload (Optional or Required by Admin) */}
          {!(finalAmount === 0 && Boolean(appliedCoupon)) && (
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
                <span>
                  পেমেন্ট স্ক্রিনশট {pm.requireScreenshot ? "(বাধ্যতামূলক *)" : "(ঐচ্ছিক — দ্রুত ভেরিফিকেশনের জন্য)"}
                </span>
              </label>
              {screenshotPreview ? (
                <div className="relative inline-flex items-center gap-3 p-2 rounded-xl bg-slate-950 border border-emerald-500/35">
                  <img
                    src={screenshotPreview}
                    alt="Payment screenshot"
                    className="w-14 h-14 object-cover rounded-lg"
                  />
                  <div className="text-[11px] text-slate-300 pr-2">
                    <p className="font-bold text-emerald-400">স্ক্রিনশট সংযুক্ত ✓</p>
                    <p className="text-slate-400 truncate max-w-[180px]">{screenshotFile?.name}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setScreenshotFile(null);
                      setScreenshotPreview("");
                    }}
                    className="p-1 rounded-lg bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 cursor-pointer"
                    aria-label="মুছুন"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (file.size > 5 * 1024 * 1024) {
                      setSubmitFeedback({ type: "err", text: "ছবির সাইজ সর্বোচ্চ ৫MB হতে পারবে।" });
                      return;
                    }
                    setScreenshotFile(file);
                    setScreenshotPreview(URL.createObjectURL(file));
                  }}
                  className="w-full text-xs text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-slate-800 file:text-emerald-300 hover:file:bg-slate-700 bg-slate-950 border border-slate-800 rounded-xl p-2 cursor-pointer"
                />
              )}
            </div>
          )}

          {submitFeedback && (
            <div
              className={`p-3 rounded-xl text-xs font-bold space-y-2.5 border ${
                submitFeedback.type === "ok"
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                  : "bg-rose-500/10 border-rose-500/30 text-rose-300"
              }`}
            >
              <div className="flex items-start gap-2">
                {submitFeedback.type === "ok" ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{submitFeedback.text}</span>
              </div>
              {submitFeedback.type === "ok" && lastSubmittedReq && whatsappNumber && (
                <a
                  href={buildWhatsappConfirmUrl(lastSubmittedReq)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>দ্রুত অ্যাক্টিভেশনের জন্য WhatsApp-এ পাঠান</span>
                </a>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-auto w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white preserve-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition disabled:opacity-60 cursor-pointer"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>{submitting ? "জমা হচ্ছে..." : "পেমেন্ট ভেরিফিকেশন রিকোয়েস্ট পাঠান"}</span>
          </button>
        </form>
      </div>

      {/* Live 3-Step Payment Verification Tracker for Latest Request */}
      {myRequests.length > 0 && myRequests[0].status !== "rejected" && (
        <div className="rounded-2xl bg-gradient-to-r from-slate-900/90 via-emerald-950/25 to-slate-900/90 border border-emerald-500/25 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-black text-white flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              লাইভ পেমেন্ট স্ট্যাটাস ট্র্যাকার
            </h3>
            <span className="text-[11px] font-mono text-slate-400">
              TrxID: <strong className="text-emerald-300">{myRequests[0].trxId}</strong>
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {[
              {
                step: 1,
                label: "রিকোয়েস্ট জমা",
                sub: "সফলভাবে গৃহীত",
                done: true,
                active: false,
              },
              {
                step: 2,
                label: "অ্যাডমিন যাচাই",
                sub: myRequests[0].status === "approved" ? "যাচাই সম্পন্ন" : "১০–৩০ মি. সময় লাগে",
                done: myRequests[0].status === "approved",
                active: myRequests[0].status === "pending",
              },
              {
                step: 3,
                label: "PRO সক্রিয়",
                sub: myRequests[0].status === "approved" ? "সব ফিচার আনলকড!" : "ভেরিফিকেশনের পর",
                done: myRequests[0].status === "approved",
                active: false,
              },
            ].map((item) => (
              <div
                key={item.step}
                className={`p-3 rounded-xl border transition-all ${
                  item.done
                    ? "bg-emerald-500/12 border-emerald-500/40"
                    : item.active
                    ? "bg-amber-500/10 border-amber-500/40"
                    : "bg-slate-950/60 border-slate-800/80 opacity-70"
                }`}
              >
                <div className="flex items-center gap-1.5 mb-1">
                  <span
                    className={`w-5 h-5 rounded-full text-[10px] font-black flex items-center justify-center shrink-0 ${
                      item.done
                        ? "bg-emerald-500 text-slate-950"
                        : item.active
                        ? "bg-amber-400 text-slate-950 animate-pulse"
                        : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {item.done ? "✓" : item.step}
                  </span>
                  <span className="text-[11px] font-black text-white truncate">{item.label}</span>
                </div>
                <p className="text-[10px] text-slate-400 truncate">{item.sub}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Student's Payment History */}
      {myRequests.length > 0 && (
        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 space-y-3">
          <h3 className="text-xs font-black text-slate-300 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            আপনার পেমেন্ট রিকোয়েস্ট হিস্ট্রি
          </h3>
          <div className="space-y-2">
            {myRequests.map((r) => (
              <div
                key={r.id}
                className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-black text-white">{r.planName}</span>
                    <span className="text-amber-300 font-mono font-bold">৳{r.amount}</span>
                    <span className="text-slate-400 font-mono">TrxID: {r.trxId}</span>
                    {r.email && (
                      <span className="text-emerald-300 font-mono text-[11px]">
                        PRO ইমেইল: {r.email}
                      </span>
                    )}
                  </div>
                  {r.status === "rejected" && r.rejectionReason && (
                    <p className="text-[11px] text-rose-400">
                      কারণ: {r.rejectionReason}
                    </p>
                  )}
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                    r.status === "approved"
                      ? "bg-emerald-500/15 text-emerald-300"
                      : r.status === "rejected"
                      ? "bg-rose-500/15 text-rose-300"
                      : "bg-amber-500/15 text-amber-300"
                  }`}
                >
                  {r.status === "approved"
                    ? "অ্যাপ্রুভড ✓"
                    : r.status === "rejected"
                    ? "রিজেক্টেড"
                    : "ভেরিফিকেশন পেন্ডিং"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* Friend Referral Program Card */}
      {referralEnabled && myReferralCode && (
        <div className="rounded-2xl bg-gradient-to-r from-amber-500/10 via-slate-900/90 to-emerald-500/10 border border-amber-500/25 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-amber-300 text-xs font-black">
              <Gift className="w-4 h-4" />
              <span>বন্ধুকে রেফার করুন — দুজনেই পান +{referralBonusDays} দিন ফ্রি PRO!</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
              তোমার রেফারেল কোড বা লিংক ব্যবহার করে কোনো বন্ধু PRO প্ল্যান নিলে, অ্যাপ্রুভ হওয়ার সাথে সাথে তুমি এবং তোমার বন্ধু দুজনেই অটোমেটিক <strong className="text-emerald-300">+{referralBonusDays} দিন বোনাস PRO</strong> পাবে!
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 font-mono text-xs font-black text-amber-300">
              {myReferralCode}
            </span>
            <button
              type="button"
              onClick={() => handleCopyNumber(myReferralLink, "ref")}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedNum === "ref" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedNum === "ref" ? "লিংক কপি হয়েছে" : "লিংক কপি"}</span>
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `HSC ও এডমিশন কেমিস্ট্রি প্রস্তুতির জন্য ChemChamp দারুণ! আমার রেফারেল কোড ${myReferralCode} দিয়ে PRO নিলে তুমি +৭ দিন বোনাস পাবে: ${myReferralLink}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp শেয়ার</span>
            </a>
          </div>
        </div>
      )}

      {/* Payment Support & Policy Trust Bar */}
      <div className="rounded-2xl bg-slate-900/60 border border-slate-800/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400">
        <div className="space-y-0.5">
          <p className="font-bold text-slate-200">পেমেন্ট নিয়ে কোনো সমস্যা হচ্ছে?</p>
          <p className="text-[11px] text-slate-400">
            TrxID ও আপনার ইমেইল সহ আমাদের সাপোর্টে যোগাযোগ করলে দ্রুত সমাধান পাবেন।
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {whatsappNumber && (
            <a
              href={`https://wa.me/${whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 font-bold transition-colors inline-flex items-center gap-1.5"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp সাপোর্ট</span>
            </a>
          )}
          <a
            href={`mailto:${supportEmail}`}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 font-bold transition-colors"
          >
            সাপোর্ট ইমেইল
          </a>
          <Link
            to="/refund-policy"
            className="px-3 py-1.5 rounded-lg bg-slate-800/70 hover:bg-slate-700 text-slate-300 font-semibold transition-colors"
          >
            রিফান্ড পলিসি
          </Link>
          <Link
            to="/terms"
            className="px-3 py-1.5 rounded-lg bg-slate-800/70 hover:bg-slate-700 text-slate-300 font-semibold transition-colors"
          >
            নিয়মাবলি
          </Link>
        </div>
      </div>
    </div>
  );
}
