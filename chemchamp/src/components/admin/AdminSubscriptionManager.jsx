import React, { useState, useEffect, useMemo, lazy, Suspense } from "react";
import { useSearchParams } from "react-router-dom";
import { db } from "../../services/firebase";
import {
  collection,
  getDocs,
  getDoc,
  doc,
  setDoc,
  updateDoc,
  increment,
  query,
  where,
  limit,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import {
  Crown,
  Sliders,
  CreditCard,
  CheckCircle2,
  XCircle,
  Plus,
  Minus,
  Save,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  BookOpen,
  FileQuestion,
  GraduationCap,
  Box,
  Flame,
  HelpCircle,
  Clock,
  Wallet,
  Lock,
  Unlock,
  AlertCircle,
  Users,
  Search,
  CalendarClock,
  TrendingUp,
  UserPlus,
  Ban,
  Ticket,
} from "lucide-react";

const AdminCouponManager = lazy(() => import("./AdminCouponManager"));
import {
  subscriptionConfigService,
  DEFAULT_SUBSCRIPTION_CONFIG,
} from "../../services/subscriptionConfigService";
import { useAdminToast } from "./AdminUxContext";
import { logAdminAction } from "../../services/adminAuditService";
import { SkeletonList } from "../common/SkeletonLoader";
import {
  isUserActivePro,
  isUserProExpired,
  getUserProDaysLeft,
  getUserProBadgeMeta,
  computeStackedExpiryDate,
  parseTimestampMillis,
} from "../../utils/subscriptionHelpers";

const LIMIT_ITEMS = [
  {
    key: "chaptersPerPaper",
    label: "প্রতি পত্রে ফ্রি অধ্যায় (StudyHub)",
    hint: "১ম ও ২য় পত্রের প্রথম কতটি অধ্যায় ফ্রি থাকবে (0 = সব লক)",
    icon: BookOpen,
    step: 1,
    max: 20,
    unit: "অধ্যায়",
  },
  {
    key: "dailyMcqLimit",
    label: "প্রশ্ন ব্যাংকে ফ্রি প্রশ্ন প্রিভিউ",
    hint: "ফ্রি ইউজাররা প্রশ্ন ব্যাংকে সর্বোচ্চ কতটি প্রশ্ন দেখতে পারবে",
    icon: FileQuestion,
    step: 5,
    max: 500,
    unit: "প্রশ্ন",
  },
  {
    key: "mockExamLimit",
    label: "ফ্রি মক / মডেল টেস্ট",
    hint: "মডেল টেস্ট তালিকার প্রথম কতটি টেস্ট ফ্রি থাকবে",
    icon: GraduationCap,
    step: 1,
    max: 50,
    unit: "টেস্ট",
  },
  {
    key: "lab3dModelsLimit",
    label: "৩ডি ল্যাবে ফ্রি মডেল",
    hint: "৩ডি কেমিস্ট্রি ল্যাবের প্রথম কতটি মডেল ফ্রি থাকবে",
    icon: Box,
    step: 1,
    max: 50,
    unit: "মডেল",
  },
  {
    key: "vaultCardsLimit",
    label: "ফর্মুলা ভল্টে ফ্রি কার্ড ও সূত্র",
    hint: "ফ্ল্যাশকার্ড ও ফর্মুলা লিস্টের প্রথম কতটি আইটেম ফ্রি থাকবে",
    icon: Flame,
    step: 2,
    max: 200,
    unit: "কার্ড",
  },
  {
    key: "monthlyDoubtsLimit",
    label: "মাসিক ফ্রি ডাউট প্রশ্ন",
    hint: "ফ্রি ইউজার মাসে কতটি ডাউট স্যারকে পাঠাতে পারবে",
    icon: HelpCircle,
    step: 1,
    max: 50,
    unit: "ডাউট/মাস",
  },
];

const FEATURE_TOGGLES = [
  {
    key: "bossFight",
    label: "চ্যাপ্টার বস ফাইট (Boss Fight)",
    desc: "ফ্রি ইউজাররা কি বস ফাইট অ্যারেনা খেলতে পারবে?",
  },
  {
    key: "liveDuel",
    label: "১v১ লাইভ ডুয়েল (Live Duel)",
    desc: "ফ্রি ইউজাররা কি বন্ধুদের সাথে ১v১ কুইজ ডুয়েল খেলতে পারবে?",
  },
  {
    key: "customExam",
    label: "কাস্টম এক্সাম বিল্ডার",
    desc: "ফ্রি ইউজাররা কি নিজের মতো অধ্যায় বেছে পরীক্ষা বানাতে পারবে?",
  },
  {
    key: "smartFilters",
    label: "প্রশ্ন ব্যাংক স্মার্ট ফিল্টার",
    desc: "বোর্ড, এডমিশন, গাণিতিক ও চিত্র প্রিসেট ফিল্টার ফ্রি থাকবে?",
  },
  {
    key: "weaknessHeatmap",
    label: "উইকনেস হিটম্যাপ অ্যানালিটিক্স",
    desc: "ড্যাশবোর্ডে অধ্যায়ভিত্তিক দুর্বলতা হিটম্যাপ ফ্রি দেখাবে?",
  },
];

const PRESETS = [
  {
    id: "strict",
    label: "স্ট্রিক্ট (বেশি কনভার্সন)",
    freeTrialDays: 2,
    freeLimits: {
      chaptersPerPaper: 1,
      dailyMcqLimit: 10,
      mockExamLimit: 1,
      lab3dModelsLimit: 2,
      vaultCardsLimit: 6,
      monthlyDoubtsLimit: 1,
    },
    freeFeatures: {
      bossFight: false,
      liveDuel: false,
      customExam: false,
      smartFilters: false,
      weaknessHeatmap: false,
    },
  },
  {
    id: "balanced",
    label: "ব্যালান্সড (রিকমেন্ডেড)",
    freeTrialDays: 3,
    freeLimits: {
      chaptersPerPaper: 2,
      dailyMcqLimit: 15,
      mockExamLimit: 1,
      lab3dModelsLimit: 3,
      vaultCardsLimit: 10,
      monthlyDoubtsLimit: 2,
    },
    freeFeatures: {
      bossFight: false,
      liveDuel: false,
      customExam: false,
      smartFilters: false,
      weaknessHeatmap: false,
    },
  },
  {
    id: "generous",
    label: "জেনারাস (গ্রোথ মোড)",
    freeTrialDays: 7,
    freeLimits: {
      chaptersPerPaper: 3,
      dailyMcqLimit: 30,
      mockExamLimit: 3,
      lab3dModelsLimit: 6,
      vaultCardsLimit: 20,
      monthlyDoubtsLimit: 5,
    },
    freeFeatures: {
      bossFight: true,
      liveDuel: true,
      customExam: false,
      smartFilters: true,
      weaknessHeatmap: true,
    },
  },
];

function formatDateBn(val) {
  const ms = parseTimestampMillis(val);
  if (!ms) return "—";
  try {
    return new Date(ms).toLocaleDateString("bn-BD", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return new Date(ms).toLocaleDateString();
  }
}

export default function AdminSubscriptionManager() {
  const toast = useAdminToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const validTabs = ["limits", "pro_users", "requests", "plans", "coupons"];
  const initialTab = validTabs.includes(searchParams.get("tab"))
    ? searchParams.get("tab")
    : "limits";
  const [activeTab, setActiveTab] = useState(initialTab); // limits | pro_users | requests | plans | coupons

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t && validTabs.includes(t) && t !== activeTab) {
      setActiveTab(t);
    }
  }, [searchParams]);

  const handleTabSelect = (tabId) => {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId }, { replace: true });
  };
  const [config, setConfig] = useState(() => subscriptionConfigService.getLocalConfig());
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [saving, setSaving] = useState(false);

  // Payment requests state
  const [requests, setRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [requestFilter, setRequestFilter] = useState("pending");
  const [processingId, setProcessingId] = useState("");

  // PRO User Management state
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userFilter, setUserFilter] = useState("active_pro"); // active_pro | expiring | expired | free
  const [userSearch, setUserSearch] = useState("");
  const [quickGrantEmail, setQuickGrantEmail] = useState("");
  const [quickGrantDays, setQuickGrantDays] = useState(30);
  const [grantingUser, setGrantingUser] = useState(false);
  const [managingUser, setManagingUser] = useState(null);
  const [customDaysInput, setCustomDaysInput] = useState(30);

  const loadConfig = async () => {
    setLoadingConfig(true);
    try {
      const data = await subscriptionConfigService.getConfig(true);
      setConfig(data);
    } catch {
      toast.error("সাবস্ক্রিপশন কনফিগ লোড করা যায়নি।");
    } finally {
      setLoadingConfig(false);
    }
  };

  const [usersLoaded, setUsersLoaded] = useState(false);
  const [requestsLoaded, setRequestsLoaded] = useState(false);

  const loadPaymentRequests = async (force = false) => {
    if (requestsLoaded && !force) return;
    setLoadingRequests(true);
    try {
      const snap = await getDocs(query(collection(db, "paymentRequests"), limit(150)));
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort(
        (a, b) =>
          (b.createdAt?.toMillis?.() || b.createdAtMs || 0) -
          (a.createdAt?.toMillis?.() || a.createdAtMs || 0)
      );
      setRequests(list);
      setRequestsLoaded(true);
    } catch (err) {
      console.warn("Payment requests fetch error:", err);
      toast.error("পেমেন্ট রিকোয়েস্ট লোড করতে সমস্যা হয়েছে।");
    } finally {
      setLoadingRequests(false);
    }
  };

  const loadUsers = async (force = false) => {
    if (usersLoaded && !force) return;
    setLoadingUsers(true);
    try {
      const snap = await getDocs(query(collection(db, "users"), limit(200)));
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort(
        (a, b) =>
          (parseTimestampMillis(b.proUpdatedAt) || parseTimestampMillis(b.createdAt) || 0) -
          (parseTimestampMillis(a.proUpdatedAt) || parseTimestampMillis(a.createdAt) || 0)
      );
      setUsers(list);
      setUsersLoaded(true);
    } catch (err) {
      console.warn("Users fetch error:", err);
      toast.error("শিক্ষার্থী তালিকা লোড করা যায়নি।");
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    loadConfig();
    loadPaymentRequests();
  }, []);

  // Lazy-load users only when opening PRO User Management tab (saves 200+ reads per admin visit)
  useEffect(() => {
    if (activeTab === "pro_users" && !usersLoaded) {
      loadUsers();
    }
  }, [activeTab, usersLoaded]);

  // --- Free Limits & Config Handlers ---
  const updateLimit = (key, nextVal) => {
    const clean = Math.max(0, Math.floor(Number(nextVal) || 0));
    setConfig((prev) => ({
      ...prev,
      freeLimits: { ...prev.freeLimits, [key]: clean },
    }));
  };

  const toggleFeature = (key) => {
    setConfig((prev) => ({
      ...prev,
      freeFeatures: { ...prev.freeFeatures, [key]: !prev.freeFeatures?.[key] },
    }));
  };

  const applyPreset = (preset) => {
    setConfig((prev) => ({
      ...prev,
      freeTrialDays: preset.freeTrialDays,
      freeLimits: { ...preset.freeLimits },
      freeFeatures: { ...preset.freeFeatures },
    }));
    toast.success(`"${preset.label}" প্রিসেট অ্যাপ্লাই হয়েছে—সেভ বাটনে ক্লিক করুন।`);
  };

  const updatePlanField = (index, field, value) => {
    setConfig((prev) => ({
      ...prev,
      plans: prev.plans.map((p, i) => (i === index ? { ...p, [field]: value } : p)),
    }));
  };

  const updatePaymentField = (field, value) => {
    setConfig((prev) => ({
      ...prev,
      paymentMethods: { ...prev.paymentMethods, [field]: value },
    }));
  };

  const handleSaveConfig = async () => {
    setSaving(true);
    try {
      const saved = await subscriptionConfigService.saveConfig(config);
      setConfig(saved);
      await logAdminAction(
        "SUBSCRIPTION_CONFIG_UPDATED",
        "subscription_config",
        `Paywall: ${saved.paywallEnabled ? "ON" : "OFF"}, Chapters: ${saved.freeLimits.chaptersPerPaper}, MCQ: ${saved.freeLimits.dailyMcqLimit}`
      );
      toast.success("সাবস্ক্রিপশন ও ফ্রি টিয়ার লিমিট সেভ হয়েছে!");
    } catch (err) {
      toast.error("সেভ ব্যর্থ: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  // --- PRO User Grant / Extend / Revoke ---
  const handleSetUserPro = async (userObj, durationDays) => {
    setGrantingUser(true);
    try {
      const isRevoke = durationDays === 0;
      const isLifetime = durationDays === -1;
      const nextExpiryDate =
        !isRevoke && !isLifetime ? computeStackedExpiryDate(userObj, durationDays) : null;

      const planLabel = isRevoke
        ? "Free"
        : isLifetime
        ? "Admin Lifetime PRO"
        : `Admin PRO (${durationDays} দিন)`;

      const payload = isRevoke
        ? {
            isPro: false,
            proExpiresAt: null,
            proPlanName: "Free",
            proPlanId: "free",
            proUpdatedAt: serverTimestamp(),
          }
        : {
            isPro: true,
            proExpiresAt: nextExpiryDate ? Timestamp.fromDate(nextExpiryDate) : null,
            proPlanName: planLabel,
            proPlanId: isLifetime ? "lifetime" : `admin_${durationDays}d`,
            proUpdatedAt: serverTimestamp(),
          };

      await updateDoc(doc(db, "users", userObj.id), payload);
      await logAdminAction(
        isRevoke ? "USER_PRO_REVOKED" : "USER_PRO_GRANTED",
        userObj.email || userObj.id,
        planLabel
      );

      const optimistic = isRevoke
        ? { isPro: false, proExpiresAt: null, proPlanName: "Free", proPlanId: "free" }
        : {
            isPro: true,
            proExpiresAt: nextExpiryDate ? nextExpiryDate.getTime() : null,
            proPlanName: planLabel,
            proPlanId: isLifetime ? "lifetime" : `admin_${durationDays}d`,
          };

      setUsers((prev) =>
        prev.map((u) => (u.id === userObj.id ? { ...u, ...optimistic } : u))
      );
      setManagingUser(null);
      toast.success(
        isRevoke
          ? `${userObj.name || userObj.email}-এর PRO বাতিল করা হয়েছে।`
          : `${userObj.name || userObj.email}-কে ${planLabel} দেওয়া হয়েছে!`
      );
    } catch (err) {
      toast.error("আপডেট ব্যর্থ: " + err.message);
    } finally {
      setGrantingUser(false);
    }
  };

  // Live Firestore lookup by email (handles lowercase, mixed-case, and unloaded users list)
  const findUserByEmailInFirestore = async (rawEmail) => {
    const trimmed = String(rawEmail || "").trim();
    const targetEmail = trimmed.toLowerCase();
    if (!targetEmail) return null;

    // 1. Check already-loaded users in memory first (case-insensitive, 0 extra reads)
    const cachedMatch = users.find(
      (u) => String(u.email || "").trim().toLowerCase() === targetEmail
    );
    if (cachedMatch) return cachedMatch;

    // 2. Query Firestore directly by exact lowercase email
    const lowerSnap = await getDocs(
      query(collection(db, "users"), where("email", "==", targetEmail), limit(1))
    );
    if (!lowerSnap.empty) {
      const d = lowerSnap.docs[0];
      return { id: d.id, ...d.data() };
    }

    // 3. Fallback: exact trimmed email if mixed-case was stored
    if (trimmed !== targetEmail) {
      const rawSnap = await getDocs(
        query(collection(db, "users"), where("email", "==", trimmed), limit(1))
      );
      if (!rawSnap.empty) {
        const d = rawSnap.docs[0];
        return { id: d.id, ...d.data() };
      }
    }

    // 4. Case-insensitive scan fallback for legacy mixed-case emails (e.g. "Name@Gmail.com")
    try {
      const allSnap = await getDocs(query(collection(db, "users"), limit(500)));
      const allList = allSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (!usersLoaded) {
        setUsers(allList);
        setUsersLoaded(true);
      }
      const ciMatch = allList.find(
        (u) => String(u.email || "").trim().toLowerCase() === targetEmail
      );
      if (ciMatch) return ciMatch;
    } catch (scanErr) {
      console.warn("Case-insensitive user lookup warning:", scanErr);
    }

    return null;
  };

  const handleQuickGrantByEmail = async (e) => {
    e.preventDefault();
    const targetEmail = quickGrantEmail.trim().toLowerCase();
    if (!targetEmail) return;
    setGrantingUser(true);
    try {
      const found = await findUserByEmailInFirestore(quickGrantEmail);
      if (!found) {
        toast.error(`"${targetEmail}" ইমেইলে কোনো শিক্ষার্থী পাওয়া যায়নি।`);
        return;
      }
      await handleSetUserPro(found, Number(quickGrantDays));
      setQuickGrantEmail("");
    } catch (err) {
      toast.error("ইমেইল খুঁজতে সমস্যা হয়েছে: " + err.message);
    } finally {
      setGrantingUser(false);
    }
  };

  // Detect plan price/duration tampering before admin approves
  const getRequestMismatchWarning = (req) => {
    const matchedPlan = (config?.plans || []).find((p) => p.id === req.planId);
    if (!matchedPlan) return null;
    const expectedPrice = Number(matchedPlan.price) || 0;
    const expectedDays = Number(matchedPlan.durationDays) || 30;
    const reqAmount = Number(req.amount) || 0;
    const reqDays = Number(req.durationDays) || 0;

    if (!req.couponCode) {
      if (reqAmount < expectedPrice) {
        return `টাকা কম (প্ল্যান ৳${expectedPrice}, জমা ৳${reqAmount})`;
      }
      if (reqDays > expectedDays) {
        return `মেয়াদ বেশি (প্ল্যান ${expectedDays} দিন, রিকোয়েস্ট ${reqDays} দিন)`;
      }
    } else if (reqDays > expectedDays + 90) {
      return `অস্বাভাবিক মেয়াদ (${reqDays} দিন) — যাচাই করুন`;
    }
    return null;
  };

  // --- Payment Approval Handlers ---
  const handleApproveRequest = async (req) => {
    const isDuplicateTrx =
      req.trxId && trxCountMap[String(req.trxId).trim().toUpperCase()] > 1;
    const mismatchWarn = getRequestMismatchWarning(req);

    if (isDuplicateTrx || mismatchWarn) {
      const reasons = [
        isDuplicateTrx ? "• এই TrxID আগেও অন্য রিকোয়েস্টে পাওয়া গেছে (ডুপ্লিকেট TrxID)" : null,
        mismatchWarn ? `• ${mismatchWarn}` : null,
      ]
        .filter(Boolean)
        .join("\n");
      const ok = window.confirm(
        `⚠️ সতর্কতা!\n${reasons}\n\nআপনি কি তবুও এই রিকোয়েস্টটি Approve করতে চান?`
      );
      if (!ok) return;
    }

    // Resolve target user cleanly by requested email (and safely support self-purchases with missing/legacy email field)
    const rawTargetEmail = String(req.email || req.submittedByEmail || "").trim();
    const targetEmail = rawTargetEmail.toLowerCase();
    const submittedEmail = String(req.submittedByEmail || "").trim().toLowerCase();
    const isSelfPurchase =
      !targetEmail || !submittedEmail || targetEmail === submittedEmail;

    if (!targetEmail && !req.uid && !req.targetUid) {
      toast.error("এই রিকোয়েস্টে কোনো টার্গেট ইমেইল বা ইউজার আইডি নেই, তাই Approve করা যাচ্ছে না।");
      return;
    }

    setProcessingId(req.id);
    try {
      let resolvedUser = null;

      // 1. Check pre-resolved targetUid if present and verify email matches (or missing email on self-purchase)
      if (req.targetUid) {
        const snap = await getDoc(doc(db, "users", req.targetUid));
        if (snap.exists()) {
          const docEmail = String(snap.data()?.email || "").trim().toLowerCase();
          if (!targetEmail || docEmail === targetEmail || (!docEmail && isSelfPurchase)) {
            resolvedUser = { id: snap.id, ...snap.data() };
          }
        }
      }

      // 2. Check submitter's own uid doc if email matches or it's a self-purchase with missing email field
      if (!resolvedUser && req.uid && req.uid !== req.targetUid) {
        const snap = await getDoc(doc(db, "users", req.uid));
        if (snap.exists()) {
          const docEmail = String(snap.data()?.email || "").trim().toLowerCase();
          if (!targetEmail || docEmail === targetEmail || (!docEmail && isSelfPurchase)) {
            resolvedUser = { id: snap.id, ...snap.data() };
          }
        }
      }

      // 3. Query Firestore directly by the requested email (includes case-insensitive fallback)
      if (!resolvedUser && targetEmail) {
        resolvedUser = await findUserByEmailInFirestore(rawTargetEmail);
      }

      // 4. If user bought for their own logged-in account (req.uid) but their Firestore user doc was never created yet
      if (!resolvedUser && req.uid && isSelfPurchase) {
        resolvedUser = {
          id: req.uid,
          uid: req.uid,
          name: req.studentName || "শিক্ষার্থী",
          email: targetEmail,
          role: "student",
          _needsDocCreate: true,
        };
      }

      // NEVER fall back to a different email/account!
      if (!resolvedUser) {
        toast.error(
          `"${targetEmail}" ইমেইলে কোনো রেজিস্টার্ড ChemChamp অ্যাকাউন্ট পাওয়া যায়নি। শিক্ষার্থীকে প্রথমে এই ইমেইল দিয়ে লগইন/সাইনআপ করতে বলুন, তারপর Approve করুন।`
        );
        return;
      }

      const targetUid = resolvedUser.id;
      const existingUser = resolvedUser;

      const refCode = String(req.referralCode || "").trim().toUpperCase();
      const refSuffix = refCode.startsWith("CHEM-") ? refCode.slice(5) : refCode;
      let userPoolForReferral = users;
      if (refSuffix && refSuffix.length >= 6 && userPoolForReferral.length === 0) {
        try {
          const refPoolSnap = await getDocs(query(collection(db, "users"), limit(500)));
          userPoolForReferral = refPoolSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
          setUsers(userPoolForReferral);
          setUsersLoaded(true);
        } catch {}
      }
      const referrerUser =
        refSuffix && refSuffix.length >= 6
          ? userPoolForReferral.find(
              (u) =>
                u.id !== targetUid &&
                u.id.slice(0, 6).toUpperCase() === refSuffix.slice(0, 6)
            )
          : null;
      const referralBonusDays = referrerUser ? 7 : 0;

      const days = Math.max(1, Number(req.durationDays) || 30) + referralBonusDays;
      const userRef = doc(db, "users", targetUid);
      const expiresDate = computeStackedExpiryDate(existingUser, days);

      const userProPayload = {
        isPro: true,
        proPlanId: req.planId || "monthly",
        proPlanName: req.planName || "ChemChamp PRO",
        proExpiresAt: Timestamp.fromDate(expiresDate),
        proUpdatedAt: serverTimestamp(),
      };
      if (targetEmail && String(existingUser.email || "").trim().toLowerCase() !== targetEmail) {
        userProPayload.email = targetEmail;
      }
      if (resolvedUser._needsDocCreate) {
        userProPayload.uid = targetUid;
        userProPayload.name = req.studentName || "শিক্ষার্থী";
        userProPayload.role = "student";
        userProPayload.onboardingCompleted = true;
        userProPayload.createdAt = serverTimestamp();
      }

      await setDoc(userRef, userProPayload, { merge: true });

      // Grant +7 bonus PRO days to referring friend if valid referral code was used
      let referrerExpiresDate = null;
      if (referrerUser) {
        try {
          const refUserDoc = doc(db, "users", referrerUser.id);
          const refUserSnap = await getDoc(refUserDoc);
          const refExisting = refUserSnap.exists() ? refUserSnap.data() : {};
          referrerExpiresDate = computeStackedExpiryDate(refExisting, 7);
          await setDoc(
            refUserDoc,
            {
              isPro: true,
              proPlanName: refExisting.proPlanName || "Referral Bonus PRO",
              proExpiresAt: Timestamp.fromDate(referrerExpiresDate),
              proUpdatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        } catch (refErr) {
          console.warn("Referral bonus grant warning:", refErr);
        }
      }

      if (req.couponCode) {
        try {
          await updateDoc(doc(db, "coupons", req.couponCode), {
            usedCount: increment(1),
          });
        } catch {}
      }

      await updateDoc(doc(db, "paymentRequests", req.id), {
        status: "approved",
        approvedTargetUid: targetUid,
        approvedTargetEmail: targetEmail || existingUser.email || "",
        referralRewardedUid: referrerUser?.id || null,
        approvedAt: serverTimestamp(),
        proExpiresAt: Timestamp.fromDate(expiresDate),
      });

      try {
        await logAdminAction(
          "PAYMENT_APPROVED",
          req.trxId || req.id,
          `${resolvedUser.name || req.studentName || targetEmail} (${targetEmail || targetUid}) — ${req.planName} (+${days} দিন)${
            referrerUser ? ` | রেফারেল বোনাস: ${referrerUser.email || referrerUser.id} (+৭ দিন)` : ""
          }`
        );
      } catch (auditErr) {
        console.warn("Audit log warning:", auditErr);
      }

      setRequests((prev) =>
        prev.map((r) =>
          r.id === req.id
            ? { ...r, status: "approved", approvedTargetUid: targetUid, approvedTargetEmail: targetEmail }
            : r
        )
      );
      setUsers((prev) =>
        prev.map((u) => {
          if (u.id === targetUid) {
            return {
              ...u,
              isPro: true,
              proPlanName: req.planName || "ChemChamp PRO",
              proExpiresAt: expiresDate.getTime(),
            };
          }
          if (referrerUser && referrerExpiresDate && u.id === referrerUser.id) {
            return {
              ...u,
              isPro: true,
              proExpiresAt: referrerExpiresDate.getTime(),
            };
          }
          return u;
        })
      );
      toast.success(
        `${targetEmail} অ্যাকাউন্টে PRO চালু হয়েছে (+${days} দিন)!${
          referrerUser ? ` রেফারারকেও +৭ দিন বোনাস দেওয়া হয়েছে।` : ""
        }`
      );
    } catch (err) {
      toast.error("অ্যাপ্রুভ করতে সমস্যা: " + err.message);
    } finally {
      setProcessingId("");
    }
  };

  const handleRejectRequest = async (req) => {
    const reason = window.prompt(
      "রিজেক্ট করার কারণ লিখুন (স্টুডেন্ট এটি দেখতে পাবে):",
      "TrxID ভেরিফাই করা যায়নি বা টাকার পরিমাণ মেলেনি।"
    );
    if (reason === null) return;

    setProcessingId(req.id);
    try {
      await updateDoc(doc(db, "paymentRequests", req.id), {
        status: "rejected",
        rejectionReason: reason.trim() || "পেমেন্ট ভেরিফাই করা যায়নি।",
        rejectedAt: serverTimestamp(),
      });
      await logAdminAction(
        "PAYMENT_REJECTED",
        req.trxId || req.id,
        `${req.studentName || req.email} — ${reason.trim()}`
      );
      setRequests((prev) =>
        prev.map((r) =>
          r.id === req.id
            ? { ...r, status: "rejected", rejectionReason: reason.trim() }
            : r
        )
      );
      toast.success("রিকোয়েস্ট রিজেক্ট করা হয়েছে।");
    } catch (err) {
      toast.error("রিজেক্ট ব্যর্থ: " + err.message);
    } finally {
      setProcessingId("");
    }
  };

  // --- Computed Stats & Filters ---
  const stats = useMemo(() => {
    let activePro = 0;
    let expiringSoon = 0;
    let expiredPro = 0;
    users.forEach((u) => {
      if (isUserActivePro(u)) {
        activePro += 1;
        const left = getUserProDaysLeft(u);
        if (left !== null && left <= 7) expiringSoon += 1;
      } else if (isUserProExpired(u)) {
        expiredPro += 1;
      }
    });
    const pendingPayments = requests.filter((r) => r.status === "pending").length;
    const totalRevenue = requests
      .filter((r) => r.status === "approved")
      .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
    return { activePro, expiringSoon, expiredPro, pendingPayments, totalRevenue };
  }, [users, requests]);

  const trxCountMap = useMemo(() => {
    const map = {};
    requests.forEach((r) => {
      const k = String(r.trxId || "").trim().toUpperCase();
      if (k) map[k] = (map[k] || 0) + 1;
    });
    return map;
  }, [requests]);

  const filteredRequests = useMemo(() => {
    if (requestFilter === "all") return requests;
    return requests.filter((r) => r.status === requestFilter);
  }, [requests, requestFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      const matchSearch =
        !q ||
        String(u.name || "").toLowerCase().includes(q) ||
        String(u.email || "").toLowerCase().includes(q) ||
        String(u.college || "").toLowerCase().includes(q) ||
        String(u.phone || "").toLowerCase().includes(q);
      if (!matchSearch) return false;

      if (userFilter === "active_pro") return isUserActivePro(u);
      if (userFilter === "expiring") {
        if (!isUserActivePro(u)) return false;
        const left = getUserProDaysLeft(u);
        return left !== null && left <= 7;
      }
      if (userFilter === "expired") return isUserProExpired(u);
      if (userFilter === "free") return !isUserActivePro(u) && !isUserProExpired(u);
      return true;
    });
  }, [users, userFilter, userSearch]);

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
            <Crown className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-white">
              সাবস্ক্রিপশন, ফ্রি লিমিট ও PRO ইউজার হাব
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              ফ্রি টিয়ার লিমিট নিয়ন্ত্রণ, PRO ইউজার ম্যানেজমেন্ট, প্ল্যান প্রাইসিং এবং বিকাশ/নগদ পেমেন্ট অ্যাপ্রুভাল।
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              loadConfig();
              loadPaymentRequests(true);
              if (activeTab === "pro_users" || usersLoaded) loadUsers(true);
            }}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${
                loadingConfig || loadingUsers || loadingRequests ? "animate-spin" : ""
              }`}
            />
            রিফ্রেশ
          </button>
          <button
            type="button"
            onClick={handleSaveConfig}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white preserve-white text-xs font-black flex items-center gap-1.5 shadow-sm transition disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? "সেভ হচ্ছে..." : "পরিবর্তন সেভ করুন"}
          </button>
        </div>
      </div>

      {/* Dummy Payment Number Launch Warning */}
      {(String(config?.paymentMethods?.bkashNumber || "").includes("01700-000000") ||
        String(config?.paymentMethods?.nagadNumber || "").includes("01700-000000")) && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/40 flex flex-wrap items-center justify-between gap-3 text-xs text-rose-200">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
            <span>
              <strong>সতর্কতা:</strong> bKash/Nagad নম্বরে এখনো ডামি নম্বর (<code className="font-mono">01700-000000</code>) সেট করা আছে! লঞ্চের আগে <strong>প্ল্যান ও পেমেন্ট</strong> ট্যাব থেকে তোমার আসল নম্বর সেভ করো।
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab("plans")}
            className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-black text-[11px] cursor-pointer"
          >
            এখনই নম্বর আপডেট করুন
          </button>
        </div>
      )}

      {/* Live Subscription KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400 font-bold">
            <span>Active PRO</span>
            <Crown className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-black text-white font-mono">{stats.activePro}</p>
          <p className="text-[11px] text-emerald-400 font-semibold">সক্রিয় সাবস্ক্রাইবার</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400 font-bold">
            <span>শীঘ্রই শেষ (≤৭দি)</span>
            <CalendarClock className="w-4 h-4 text-orange-400" />
          </div>
          <p className="text-2xl font-black text-white font-mono">{stats.expiringSoon}</p>
          <p className="text-[11px] text-orange-400 font-semibold">রিনিউ রিমাইন্ডার দরকার</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400 font-bold">
            <span>মেয়াদোত্তীর্ণ</span>
            <Ban className="w-4 h-4 text-rose-400" />
          </div>
          <p className="text-2xl font-black text-white font-mono">{stats.expiredPro}</p>
          <p className="text-[11px] text-rose-400 font-semibold">অটো ফ্রি-তে নেমেছে</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400 font-bold">
            <span>পেন্ডিং পেমেন্ট</span>
            <Wallet className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="text-2xl font-black text-white font-mono">{stats.pendingPayments}</p>
          <p className="text-[11px] text-cyan-400 font-semibold">অ্যাপ্রুভালের অপেক্ষায়</p>
        </div>

        <div className="col-span-2 lg:col-span-1 bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400 font-bold">
            <span>মোট আয় (অ্যাপ্রুভড)</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-emerald-400 font-mono">
            ৳{stats.totalRevenue.toLocaleString("en-US")}
          </p>
          <p className="text-[11px] text-slate-400 font-semibold">ভেরিফায়েড রেভিনিউ</p>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "limits", label: "ফ্রি টিয়ার লিমিটস", icon: Sliders },
          {
            id: "pro_users",
            label: "PRO ইউজার ম্যানেজমেন্ট",
            icon: Users,
            badge: stats.activePro,
            badgeTone: "emerald",
          },
          {
            id: "requests",
            label: "পেমেন্ট অ্যাপ্রুভাল",
            icon: Wallet,
            badge: stats.pendingPayments,
            badgeTone: "amber",
          },
          { id: "plans", label: "প্ল্যান ও বিকাশ/নগদ", icon: CreditCard },
          { id: "coupons", label: "কুপন ও PRO কোড", icon: Ticket },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabSelect(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 border transition cursor-pointer ${
                active
                  ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400"
                  : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.badge > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-black text-white preserve-white ${
                    tab.badgeTone === "emerald" ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: DYNAMIC FREE TIER LIMITS */}
      {activeTab === "limits" && (
        <div className="space-y-5">
          {/* Master Paywall Toggle + Trial Days */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {config.paywallEnabled ? (
                    <Lock className="w-4 h-4 text-amber-400" />
                  ) : (
                    <Unlock className="w-4 h-4 text-emerald-400" />
                  )}
                  <h3 className="text-sm font-black text-white">
                    সাবস্ক্রিপশন পে-ওয়াল (Master Switch)
                  </h3>
                </div>
                <p className="text-xs text-slate-400">
                  {config.paywallEnabled
                    ? "চালু আছে — ফ্রি ইউজাররা নিচের লিমিট অনুযায়ী অ্যাক্সেস পাবে।"
                    : "বন্ধ আছে — বর্তমানে সব স্টুডেন্ট ফ্রি-তেই সব PRO ফিচার পাবে।"}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setConfig((prev) => ({ ...prev, paywallEnabled: !prev.paywallEnabled }))
                }
                className={`relative w-14 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                  config.paywallEnabled ? "bg-emerald-500" : "bg-slate-700"
                }`}
              >
                <span
                  className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${
                    config.paywallEnabled ? "translate-x-7" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-cyan-400" />
                  <h3 className="text-sm font-black text-white">নতুন শিক্ষার্থীর ফ্রি ট্রায়াল</h3>
                </div>
                <p className="text-xs text-slate-400">
                  নতুন অ্যাকাউন্ট খুললে কত দিন অটো PRO ট্রায়াল পাবে (0 = বন্ধ)
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setConfig((p) => ({
                      ...p,
                      freeTrialDays: Math.max(0, (Number(p.freeTrialDays) || 0) - 1),
                    }))
                  }
                  className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-200 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={config.freeTrialDays}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      freeTrialDays: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                    }))
                  }
                  className="w-14 h-8 text-center rounded-lg bg-slate-950 border border-slate-700 text-sm font-black text-cyan-400 font-mono"
                />
                <button
                  type="button"
                  onClick={() =>
                    setConfig((p) => ({
                      ...p,
                      freeTrialDays: Math.min(60, (Number(p.freeTrialDays) || 0) + 1),
                    }))
                  }
                  className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-200 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-bold text-slate-400 ml-1">দিন</span>
              </div>
            </div>
          </div>

          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2 bg-slate-900 border border-slate-800 rounded-2xl p-3.5">
            <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              কুইক প্রিসেট:
            </span>
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-slate-200 transition cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Numeric Free Limits Grid */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div>
              <h2 className="text-sm font-black text-white">
                ফ্রি টিয়ার সংখ্যার লিমিট (Increase / Decrease)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                যেকোনো সময় ফ্রি লিমিট বাড়াতে বা কমাতে পারবেন—সেভ করার সাথে সাথে স্টুডেন্ট অ্যাপে আপডেট হবে।
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {LIMIT_ITEMS.map((item) => {
                const Icon = item.icon;
                const val = config.freeLimits?.[item.key] ?? 0;
                return (
                  <div
                    key={item.key}
                    className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-black text-white">{item.label}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                          {item.hint}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateLimit(item.key, Math.max(0, val - item.step))}
                        className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-200 cursor-pointer"
                        title={`-${item.step}`}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="number"
                        min={0}
                        max={item.max}
                        value={val}
                        onChange={(e) => updateLimit(item.key, e.target.value)}
                        className="w-16 h-8 text-center rounded-lg bg-slate-900 border border-slate-700 text-sm font-black text-emerald-400 font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => updateLimit(item.key, Math.min(item.max, val + item.step))}
                        className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-200 cursor-pointer"
                        title={`+${item.step}`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Free Feature Access Toggles */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div>
              <h2 className="text-sm font-black text-white">
                ফ্রি ইউজারদের ফিচার অ্যাক্সেস (ON / OFF)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                কোন প্রিমিয়াম ফিচার ফ্রি ইউজারদের জন্য খোলা বা লক থাকবে তা নিয়ন্ত্রণ করুন।
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {FEATURE_TOGGLES.map((feat) => {
                const enabled = Boolean(config.freeFeatures?.[feat.key]);
                return (
                  <div
                    key={feat.key}
                    className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-black text-white">{feat.label}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{feat.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleFeature(feat.key)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-black border shrink-0 transition cursor-pointer ${
                        enabled
                          ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400"
                          : "bg-amber-500/10 border-amber-500/35 text-amber-400"
                      }`}
                    >
                      {enabled ? "ফ্রি খোলা" : "PRO লকড"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRO USER MANAGEMENT */}
      {activeTab === "pro_users" && (
        <div className="space-y-4">
          {/* Quick Grant PRO by Email Bar */}
          <form
            onSubmit={handleQuickGrantByEmail}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-end gap-3"
          >
            <div className="flex-1 min-w-0">
              <label className="block text-xs font-black text-white mb-1.5 flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-emerald-400" />
                দ্রুত PRO অ্যাক্সেস দিন / মেয়াদ বাড়ান (ইমেইল দিয়ে)
              </label>
              <input
                type="email"
                required
                placeholder="student@gmail.com"
                value={quickGrantEmail}
                onChange={(e) => setQuickGrantEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
            </div>

            <div className="w-full md:w-44">
              <label className="block text-[11px] font-bold text-slate-400 mb-1.5">মেয়াদ</label>
              <select
                value={quickGrantDays}
                onChange={(e) => setQuickGrantDays(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
              >
                <option value={7}>+৭ দিন (ট্রায়াল/বোনাস)</option>
                <option value={30}>+৩০ দিন (১ মাস)</option>
                <option value={90}>+৯০ দিন (৩ মাস)</option>
                <option value={180}>+১৮০ দিন (৬ মাস)</option>
                <option value={365}>+৩৬৫ দিন (১ বছর)</option>
                <option value={-1}>★ Lifetime PRO</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={grantingUser}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white preserve-white text-xs font-black flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Crown className="w-4 h-4" />
              <span>PRO চালু করুন</span>
            </button>
          </form>

          {/* Filter & Search Bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "active_pro", label: `Active PRO (${stats.activePro})` },
                  { id: "expiring", label: `শীঘ্রই শেষ (${stats.expiringSoon})` },
                  { id: "expired", label: `মেয়াদোত্তীর্ণ (${stats.expiredPro})` },
                  { id: "free", label: "ফ্রি ইউজার" },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setUserFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                      userFilter === f.id
                        ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400"
                        : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full lg:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="নাম, ইমেইল বা ফোন খুঁজুন..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                />
              </div>
            </div>

            {loadingUsers ? (
              <SkeletonList count={4} />
            ) : filteredUsers.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <Users className="w-8 h-8 text-slate-500 mx-auto" />
                <p className="text-sm font-bold text-slate-400">
                  এই ফিল্টারে কোনো শিক্ষার্থী পাওয়া যায়নি।
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredUsers.slice(0, 60).map((u) => {
                  const meta = getUserProBadgeMeta(u);
                  return (
                    <div
                      key={u.id}
                      className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-black text-white truncate">
                            {u.name || "শিক্ষার্থী"}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                              meta.state === "active"
                                ? "bg-amber-500/15 border-amber-500/35 text-amber-400"
                                : meta.state === "expired"
                                ? "bg-rose-500/15 border-rose-500/35 text-rose-400"
                                : "bg-slate-800 border-slate-700 text-slate-400"
                            }`}
                          >
                            {meta.label}
                          </span>
                          {u.proPlanName && meta.state !== "free" && (
                            <span className="text-[11px] font-bold text-emerald-400">
                              • {u.proPlanName}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-400">
                          <span className="font-mono">{u.email}</span>
                          {u.phone && <span className="font-mono">{u.phone}</span>}
                          {u.proExpiresAt && (
                            <span>মেয়াদ: {formatDateBn(u.proExpiresAt)}</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setManagingUser(u);
                            setCustomDaysInput(30);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-400 text-xs font-black cursor-pointer"
                        >
                          {meta.state === "active" ? "মেয়াদ বাড়ান / ম্যানেজ" : "PRO দিন"}
                        </button>
                        {meta.state === "active" && (
                          <button
                            type="button"
                            onClick={() => handleSetUserPro(u, 0)}
                            className="px-2.5 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-xs font-bold cursor-pointer"
                          >
                            বাতিল
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: PAYMENT APPROVAL QUEUE */}
      {activeTab === "requests" && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "pending", label: `পেন্ডিং (${stats.pendingPayments})` },
                { id: "approved", label: "অ্যাপ্রুভড" },
                { id: "rejected", label: "রিজেক্টেড" },
                { id: "all", label: "সব" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setRequestFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                    requestFilter === f.id
                      ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => loadPaymentRequests(true)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingRequests ? "animate-spin" : ""}`} />
              তালিকা রিফ্রেশ
            </button>
          </div>

          {loadingRequests ? (
            <SkeletonList count={3} />
          ) : filteredRequests.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <ShieldCheck className="w-8 h-8 text-slate-500 mx-auto" />
              <p className="text-sm font-bold text-slate-400">
                এই ক্যাটাগরিতে কোনো পেমেন্ট রিকোয়েস্ট নেই।
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-4 rounded-xl bg-slate-950/75 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-black text-white">
                        {req.studentName || "শিক্ষার্থী"}
                      </span>
                      <span className="text-xs text-emerald-300 font-mono bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-md">
                        PRO ইমেইল: {req.approvedTargetEmail || req.email}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          req.status === "approved"
                            ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                            : req.status === "rejected"
                            ? "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                            : "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                        }`}
                      >
                        {req.status || "pending"}
                      </span>
                      {req.trxId && trxCountMap[String(req.trxId).trim().toUpperCase()] > 1 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500/15 text-rose-400 border border-rose-500/40 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          ডুপ্লিকেট TrxID!
                        </span>
                      )}
                      {getRequestMismatchWarning(req) && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/15 text-amber-300 border border-amber-500/40 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          {getRequestMismatchWarning(req)}
                        </span>
                      )}
                      {req.submittedByEmail &&
                        req.email &&
                        req.submittedByEmail.toLowerCase() !== req.email.toLowerCase() && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                            টার্গেট ইমেইল আলাদা (সাবমিট: {req.submittedByEmail})
                          </span>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                      <span>
                        প্ল্যান: <strong className="text-emerald-400">{req.planName}</strong> (
                        {req.durationDays} দিন)
                      </span>
                      <span>
                        টাকা: <strong className="text-amber-400">৳{req.amount}</strong>
                      </span>
                      <span>
                        মাধ্যম: <strong className="uppercase">{req.method}</strong>
                      </span>
                      <span>
                        নম্বর: <strong className="font-mono">{req.senderNumber}</strong>
                      </span>
                      <span>
                        TrxID: <strong className="font-mono text-cyan-400">{req.trxId}</strong>
                      </span>
                      {req.couponCode && (
                        <span className="text-purple-400">
                          কুপন: <strong>{req.couponCode}</strong>
                        </span>
                      )}
                      {req.referralCode && (
                        <span className="text-amber-300">
                          রেফারেল: <strong className="font-mono">{req.referralCode}</strong> (+৭ দিন বোনাস)
                        </span>
                      )}
                    </div>
                  </div>

                  {req.status === "pending" && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={processingId === req.id}
                        onClick={() => handleApproveRequest(req)}
                        className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white preserve-white text-xs font-black flex items-center gap-1.5 transition disabled:opacity-60 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Approve PRO
                      </button>
                      <button
                        type="button"
                        disabled={processingId === req.id}
                        onClick={() => handleRejectRequest(req)}
                        className="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-400 text-xs font-bold flex items-center gap-1.5 transition disabled:opacity-60 cursor-pointer"
                      >
                        <XCircle className="w-4 h-4" />
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: PLANS & PAYMENT INFO */}
      {activeTab === "plans" && (
        <div className="space-y-5">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-black text-white">বিকাশ ও নগদ পেমেন্ট সেটিংস</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">
                  বিকাশ নম্বর (bKash)
                </label>
                <input
                  type="text"
                  value={config.paymentMethods?.bkashNumber || ""}
                  onChange={(e) => updatePaymentField("bkashNumber", e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">
                  নগদ নম্বর (Nagad)
                </label>
                <input
                  type="text"
                  value={config.paymentMethods?.nagadNumber || ""}
                  onChange={(e) => updatePaymentField("nagadNumber", e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">
                  সাপোর্ট WhatsApp নম্বর
                </label>
                <input
                  type="text"
                  value={config.paymentMethods?.supportWhatsapp || ""}
                  onChange={(e) => updatePaymentField("supportWhatsapp", e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                শিক্ষার্থীদের জন্য পেমেন্ট নির্দেশনা
              </label>
              <textarea
                rows={2}
                value={config.paymentMethods?.instructions || ""}
                onChange={(e) => updatePaymentField("instructions", e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-200"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {(config.plans || DEFAULT_SUBSCRIPTION_CONFIG.plans).map((plan, idx) => (
              <div
                key={plan.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono uppercase text-slate-400">
                    Plan ID: {plan.id}
                  </span>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={plan.enabled !== false}
                      onChange={(e) => updatePlanField(idx, "enabled", e.target.checked)}
                      className="accent-emerald-500"
                    />
                    সক্রিয়
                  </label>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    প্ল্যানের নাম
                  </label>
                  <input
                    type="text"
                    value={plan.name}
                    onChange={(e) => updatePlanField(idx, "name", e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      দাম (৳ BDT)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={plan.price}
                      onChange={(e) => updatePlanField(idx, "price", Number(e.target.value) || 0)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono font-black text-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      আগের দাম (৳)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={plan.originalPrice}
                      onChange={(e) =>
                        updatePlanField(idx, "originalPrice", Number(e.target.value) || 0)
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-slate-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      মেয়াদ (দিন)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={plan.durationDays}
                      onChange={(e) =>
                        updatePlanField(idx, "durationDays", Number(e.target.value) || 30)
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      মেয়াদ লেবেল
                    </label>
                    <input
                      type="text"
                      value={plan.durationLabel}
                      onChange={(e) => updatePlanField(idx, "durationLabel", e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-bold text-amber-400 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(plan.popular)}
                    onChange={(e) => updatePlanField(idx, "popular", e.target.checked)}
                    className="accent-amber-500"
                  />
                  Popular / হাইলাইট ব্যাজ দেখান
                </label>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: COUPONS & PROMO CODES (Unified inside Subscription Hub) */}
      {activeTab === "coupons" && (
        <Suspense fallback={<SkeletonList count={4} />}>
          <AdminCouponManager />
        </Suspense>
      )}

      {/* PRO User Grant / Extend Modal */}
      {managingUser && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setManagingUser(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-800 p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-amber-400" />
                  PRO সাবস্ক্রিপশন ম্যানেজ
                </h3>
                <p className="text-xs text-slate-400 mt-0.5 truncate">
                  {managingUser.name || managingUser.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManagingUser(null)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              {[
                { label: "+৭ দিন", days: 7 },
                { label: "+৩০ দিন", days: 30 },
                { label: "+৬ মাস (১৮০দি)", days: 180 },
                { label: "+১ বছর (৩৬৫দি)", days: 365 },
              ].map((opt) => (
                <button
                  key={opt.days}
                  type="button"
                  disabled={grantingUser}
                  onClick={() => handleSetUserPro(managingUser, opt.days)}
                  className="py-2.5 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-400 cursor-pointer"
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Custom Days Input */}
            <div className="flex items-center gap-2 pt-1">
              <input
                type="number"
                min={1}
                max={3650}
                value={customDaysInput}
                onChange={(e) => setCustomDaysInput(Math.max(1, Number(e.target.value) || 1))}
                className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white"
                placeholder="কাস্টম দিন"
              />
              <button
                type="button"
                disabled={grantingUser}
                onClick={() => handleSetUserPro(managingUser, customDaysInput)}
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white preserve-white text-xs font-black cursor-pointer shrink-0"
              >
                +{customDaysInput} দিন দিন
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-800">
              <button
                type="button"
                disabled={grantingUser}
                onClick={() => handleSetUserPro(managingUser, -1)}
                className="py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-400 text-xs font-black cursor-pointer"
              >
                ★ Lifetime PRO
              </button>
              <button
                type="button"
                disabled={grantingUser}
                onClick={() => handleSetUserPro(managingUser, 0)}
                className="py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-400 text-xs font-black cursor-pointer"
              >
                × PRO বাতিল
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
