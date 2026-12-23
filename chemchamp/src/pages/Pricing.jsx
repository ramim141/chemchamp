import React, { useState, useEffect } from "react";
import { db } from "../services/firebase";
import {
  collection,
  addDoc,
  getDoc,
  getDocs,
  doc,
  query,
  where,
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
} from "lucide-react";
import Seo from "../components/common/Seo";
import { useAuth } from "../context/AuthContext";
import { useSubscription } from "../context/SubscriptionContext";

export default function Pricing() {
  const { user, profile } = useAuth();
  const {
    config,
    isPaidPro,
    isProExpired,
    isTrial,
    daysLeft,
    proPlanName,
    freeLimits,
    freeFeatures,
  } = useSubscription();

  const plans = (config?.plans || []).filter((p) => p.enabled !== false);
  const [selectedPlanId, setSelectedPlanId] = useState(
    () => plans.find((p) => p.popular)?.id || plans[0]?.id || "hsc_6m"
  );
  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || plans[0];

  // Coupon state
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponMsg, setCouponMsg] = useState(null); // { type: 'ok'|'err', text }

  // Payment form state
  const [paymentMethod, setPaymentMethod] = useState("bkash"); // bkash | nagad
  const [senderNumber, setSenderNumber] = useState(profile?.phone || "");
  const [trxId, setTrxId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitFeedback, setSubmitFeedback] = useState(null);
  const [copiedNum, setCopiedNum] = useState("");

  // Student's own previous payment requests
  const [myRequests, setMyRequests] = useState([]);

  useEffect(() => {
    if (!user?.uid) return;
    const loadMyRequests = async () => {
      try {
        const q = query(collection(db, "paymentRequests"), where("uid", "==", user.uid));
        const snap = await getDocs(q);
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort(
          (a, b) =>
            (b.createdAt?.toMillis?.() || b.createdAtMs || 0) -
            (a.createdAt?.toMillis?.() || a.createdAtMs || 0)
        );
        setMyRequests(list);
      } catch (err) {
        console.warn("Could not load payment history:", err);
      }
    };
    loadMyRequests();
  }, [user?.uid]);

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
    if (!user?.uid) return;
    const cleanPhone = senderNumber.trim();
    const cleanTrx = trxId.trim().toUpperCase();

    if (!/^(?:\+?88)?01[3-9]\d{8}$/.test(cleanPhone)) {
      setSubmitFeedback({
        type: "err",
        text: "সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।",
      });
      return;
    }

    if (cleanTrx.length < 5) {
      setSubmitFeedback({
        type: "err",
        text: "সঠিক Transaction ID (TrxID) লিখুন (কমপক্ষে ৫ অক্ষর)।",
      });
      return;
    }

    const alreadySubmitted = myRequests.some(
      (r) => String(r.trxId || "").toUpperCase() === cleanTrx && r.status !== "rejected"
    );
    if (alreadySubmitted) {
      setSubmitFeedback({
        type: "err",
        text: "এই Transaction ID দিয়ে ইতিপূর্বে একটি রিকোয়েস্ট জমা দেওয়া আছে।",
      });
      return;
    }

    setSubmitting(true);
    setSubmitFeedback(null);
    try {
      const payload = {
        uid: user.uid,
        studentName: profile?.name || user.displayName || "শিক্ষার্থী",
        email: user.email || "",
        planId: selectedPlan?.id || "monthly",
        planName: selectedPlan?.name || "ChemChamp PRO",
        durationDays: (Number(selectedPlan?.durationDays) || 30) + bonusDays,
        amount: finalAmount,
        method: paymentMethod,
        senderNumber: cleanPhone,
        trxId: cleanTrx,
        couponCode: appliedCoupon?.code || "",
        status: "pending",
        createdAt: serverTimestamp(),
        createdAtMs: Date.now(),
      };

      const docRef = await addDoc(collection(db, "paymentRequests"), payload);
      setMyRequests((prev) => [{ id: docRef.id, ...payload }, ...prev]);
      setTrxId("");
      setSubmitFeedback({
        type: "ok",
        text: "আপনার পেমেন্ট রিকোয়েস্ট সফলভাবে জমা হয়েছে! অ্যাডমিন ভেরিফাই করলেই PRO অ্যাক্সেস চালু হয়ে যাবে।",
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

  return (
    <div className="max-w-7xl mx-auto w-full px-3 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-6 text-slate-100">
      <Seo title="ChemChamp PRO সাবস্ক্রিপশন" />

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
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Left: Instructions + Coupon */}
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5 space-y-4">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              পেমেন্ট করার নিয়ম
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">{pm.instructions}</p>

            <div className="space-y-2.5">
              <div className="p-3 rounded-xl bg-pink-500/10 border border-pink-500/30 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-black text-pink-500">
                    bKash • {pm.bkashType || "Personal"}
                  </p>
                  <p className="text-sm font-mono font-black text-white">{pm.bkashNumber}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyNumber(pm.bkashNumber, "bkash")}
                  className="px-2.5 py-1.5 rounded-lg bg-pink-500/15 hover:bg-pink-500/25 border border-pink-500/30 text-pink-500 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  {copiedNum === "bkash" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedNum === "bkash" ? "কপি হয়েছে" : "কপি"}
                </button>
              </div>

              <div className="p-3 rounded-xl bg-orange-500/10 border border-orange-500/30 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-black text-orange-500">
                    Nagad • {pm.nagadType || "Personal"}
                  </p>
                  <p className="text-sm font-mono font-black text-white">{pm.nagadNumber}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyNumber(pm.nagadNumber, "nagad")}
                  className="px-2.5 py-1.5 rounded-lg bg-orange-500/15 hover:bg-orange-500/25 border border-orange-500/30 text-orange-500 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  {copiedNum === "nagad" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedNum === "nagad" ? "কপি হয়েছে" : "কপি"}
                </button>
              </div>
            </div>
          </div>

          {/* Coupon Box */}
          <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5 space-y-3">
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
                className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono uppercase text-white focus:outline-none focus:border-purple-400"
              />
              <button
                type="button"
                disabled={couponLoading}
                onClick={handleApplyCoupon}
                className="px-3.5 py-2 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/40 text-purple-400 text-xs font-black transition cursor-pointer"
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
        </div>

        {/* Right: TrxID Submission Form */}
        <form
          onSubmit={handleSubmitPayment}
          className="lg:col-span-3 rounded-2xl bg-slate-900/80 border border-slate-800 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-black text-white">পেমেন্ট কনফার্ম করুন</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                প্ল্যান: <strong className="text-emerald-300">{selectedPlan?.name}</strong>
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-slate-400">মোট প্রদেয়</p>
              <p className="text-xl font-black text-amber-400 font-mono">৳{finalAmount}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {[
              { id: "bkash", label: "bKash (বিকাশ)" },
              { id: "nagad", label: "Nagad (নগদ)" },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setPaymentMethod(m.id)}
                className={`py-2.5 rounded-xl text-xs font-black border transition cursor-pointer ${
                  paymentMethod === m.id
                    ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-300"
                    : "bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                যে নম্বর থেকে টাকা পাঠিয়েছেন
              </label>
              <input
                type="tel"
                required
                placeholder="017XXXXXXXX"
                value={senderNumber}
                onChange={(e) => setSenderNumber(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Transaction ID (TrxID)
              </label>
              <input
                type="text"
                required
                placeholder="যেমন: 9K7A2BC3DE"
                value={trxId}
                onChange={(e) => setTrxId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono uppercase text-white focus:outline-none focus:border-emerald-400"
              />
            </div>
          </div>

          {submitFeedback && (
            <div
              className={`p-3 rounded-xl text-xs font-bold flex items-start gap-2 border ${
                submitFeedback.type === "ok"
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                  : "bg-rose-500/10 border-rose-500/30 text-rose-300"
              }`}
            >
              {submitFeedback.type === "ok" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{submitFeedback.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white preserve-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition disabled:opacity-60 cursor-pointer"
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
    </div>
  );
}
