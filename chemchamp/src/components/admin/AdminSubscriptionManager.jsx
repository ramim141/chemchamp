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
  writeBatch,
  runTransaction,
  arrayUnion,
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
  Download,
  Trash2,
  Pencil,
  PauseCircle,
  PlayCircle,
  MessageCircle,
  Wrench,
  RotateCcw,
  ExternalLink,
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
  const validTabs = ["limits", "pro_users", "requests", "plans", "coupons", "diagnostics"];
  const initialTab = validTabs.includes(searchParams.get("tab"))
    ? searchParams.get("tab")
    : "limits";
  const [activeTab, setActiveTab] = useState(initialTab); // limits | pro_users | requests | plans | coupons | diagnostics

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
  const [requestSearch, setRequestSearch] = useState("");
  const [requestMethodFilter, setRequestMethodFilter] = useState("all");
  const [processingId, setProcessingId] = useState("");
  const [editingReqId, setEditingReqId] = useState("");
  const [editReqDraft, setEditReqDraft] = useState({ email: "", durationDays: 30, amount: 0 });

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
  const [exactExpiryDate, setExactExpiryDate] = useState("");
  const [customAiOverride, setCustomAiOverride] = useState("");
  const [customDoubtsOverride, setCustomDoubtsOverride] = useState("");
  const [adminNoteInput, setAdminNoteInput] = useState("");

  // Bulk PRO Grant state
  const [showBulkGrant, setShowBulkGrant] = useState(false);
  const [bulkEmailsText, setBulkEmailsText] = useState("");
  const [bulkGrantDays, setBulkGrantDays] = useState(30);

  // Diagnostics state
  const [diagEmail, setDiagEmail] = useState("");
  const [diagLoading, setDiagLoading] = useState(false);
  const [diagResult, setDiagResult] = useState(null);
  const [diagFixing, setDiagFixing] = useState(false);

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

  const updateFlashSaleField = (field, value) => {
    setConfig((prev) => ({
      ...prev,
      flashSale: { ...(prev.flashSale || {}), [field]: value },
    }));
  };

  const handleAddPlan = () => {
    const newId = `plan_${Date.now().toString(36).slice(-4)}`;
    setConfig((prev) => ({
      ...prev,
      plans: [
        ...(prev.plans || []),
        {
          id: newId,
          name: "নতুন PRO প্ল্যান",
          badge: "স্পেশাল",
          price: 199,
          originalPrice: 299,
          durationDays: 60,
          durationLabel: "২ মাস",
          popular: false,
          enabled: true,
          highlights: [
            "১ম ও ২য় পত্রের সব অধ্যায় আনলক",
            "আনলিমিটেড প্রশ্ন ব্যাংক ও OMR মক টেস্ট",
          ],
        },
      ],
    }));
    toast.success("নতুন প্ল্যান যোগ হয়েছে—এডিট করে 'পরিবর্তন সেভ করুন' বাটনে ক্লিক করুন।");
  };

  const handleDeletePlan = (index) => {
    if ((config.plans || []).length <= 1) {
      toast.error("কমপক্ষে ১টি প্ল্যান রাখতে হবে।");
      return;
    }
    if (!window.confirm("এই প্ল্যানটি ডিলিট করতে চান?")) return;
    setConfig((prev) => ({
      ...prev,
      plans: prev.plans.filter((_, i) => i !== index),
    }));
  };

  // CSV Export helper
  const exportCsvFile = (filename, headers, rows) => {
    const escapeCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [headers.map(escapeCell).join(","), ...rows.map((r) => r.map(escapeCell).join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportRevenueCsv = () => {
    const approved = requests.filter((r) => r.status === "approved");
    exportCsvFile(
      `chemchamp-revenue-${new Date().toISOString().split("T")[0]}.csv`,
      ["Date", "Student", "Target Email", "Plan", "Days", "Amount (BDT)", "Method", "Sender", "TrxID", "Coupon"],
      approved.map((r) => [
        formatDateBn(r.approvedAt || r.createdAt || r.createdAtMs),
        r.studentName || "",
        r.approvedTargetEmail || r.email || "",
        r.planName || "",
        r.durationDays || "",
        r.amount || 0,
        r.method || "",
        r.senderNumber || "",
        r.trxId || "",
        r.couponCode || "",
      ])
    );
    toast.success(`${approved.length}টি অ্যাপ্রুভড পেমেন্ট CSV এক্সপোর্ট হয়েছে!`);
  };

  const handleBulkGrantSubmit = async (e) => {
    e.preventDefault();
    const rawEmails = bulkEmailsText
      .split(/[\n,;]+/)
      .map((s) => s.trim().toLowerCase())
      .filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));
    const uniqueEmails = Array.from(new Set(rawEmails));
    if (uniqueEmails.length === 0) {
      toast.error("সঠিক ইমেইল তালিকা দিন (প্রতি লাইনে বা কমা দিয়ে)।");
      return;
    }
    setGrantingUser(true);
    let successCount = 0;
    const missing = [];
    try {
      for (const em of uniqueEmails) {
        const matches = await findAllUsersByEmailInFirestore(em);
        if (matches.length === 0) {
          missing.push(em);
          continue;
        }
        const batch = writeBatch(db);
        const isLifetime = Number(bulkGrantDays) === -1;
        const primary = matches[0];
        const nextExpiry = !isLifetime ? computeStackedExpiryDate(primary, Number(bulkGrantDays)) : null;
        const label = isLifetime ? "Bulk Lifetime PRO" : `Bulk PRO (${bulkGrantDays} দিন)`;
        matches.forEach((m) => {
          batch.set(
            doc(db, "users", m.id),
            {
              isPro: true,
              proPaused: false,
              proExpiresAt: nextExpiry ? Timestamp.fromDate(nextExpiry) : null,
              proPlanName: label,
              proPlanId: isLifetime ? "lifetime" : `bulk_${bulkGrantDays}d`,
              proUpdatedAt: serverTimestamp(),
              proHistory: arrayUnion({
                action: "bulk_grant",
                planName: label,
                days: Number(bulkGrantDays),
                at: Date.now(),
              }),
            },
            { merge: true }
          );
        });
        await batch.commit();
        successCount += 1;
      }
      try {
        await logAdminAction(
          "BULK_PRO_GRANTED",
          `${successCount} users`,
          `Days: ${bulkGrantDays} | Missing: ${missing.length}`
        );
      } catch {}
      loadUsers(true);
      setBulkEmailsText("");
      toast.success(
        `${successCount} জনকে PRO দেওয়া হয়েছে!${missing.length ? ` (${missing.length}টি ইমেইল পাওয়া যায়নি: ${missing.slice(0, 3).join(", ")})` : ""}`
      );
    } catch (err) {
      toast.error("বাল্ক গ্র্যান্ট ব্যর্থ: " + err.message);
    } finally {
      setGrantingUser(false);
    }
  };

  // Save custom user overrides (exact expiry date, pause/resume, custom AI/Doubt limits, admin note)
  const handleSaveUserOverrides = async (userObj) => {
    setGrantingUser(true);
    try {
      const patch = {
        proUpdatedAt: serverTimestamp(),
        adminProNote: adminNoteInput.trim(),
        customAiDailyLimit: customAiOverride ? Math.max(0, Math.floor(Number(customAiOverride))) : null,
        customMonthlyDoubtsLimit: customDoubtsOverride ? Math.max(0, Math.floor(Number(customDoubtsOverride))) : null,
      };
      let nextExpiryMs = parseTimestampMillis(userObj.proExpiresAt);
      if (exactExpiryDate) {
        const dt = new Date(`${exactExpiryDate}T23:59:59`);
        if (!Number.isNaN(dt.getTime())) {
          patch.isPro = true;
          patch.proExpiresAt = Timestamp.fromDate(dt);
          patch.proPlanName = userObj.proPlanName || "Custom Expiry PRO";
          nextExpiryMs = dt.getTime();
        }
      }
      await setDoc(doc(db, "users", userObj.id), patch, { merge: true });
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userObj.id
            ? {
                ...u,
                ...patch,
                proExpiresAt: nextExpiryMs,
              }
            : u
        )
      );
      setManagingUser(null);
      toast.success("ইউজারের কাস্টম ওভাররাইড সেভ হয়েছে!");
    } catch (err) {
      toast.error("ওভাররাইড সেভ ব্যর্থ: " + err.message);
    } finally {
      setGrantingUser(false);
    }
  };

  const handleTogglePauseUserPro = async (userObj) => {
    setGrantingUser(true);
    try {
      const nextPaused = !userObj.proPaused;
      await setDoc(
        doc(db, "users", userObj.id),
        {
          proPaused: nextPaused,
          proUpdatedAt: serverTimestamp(),
          proHistory: arrayUnion({
            action: nextPaused ? "paused" : "resumed",
            at: Date.now(),
          }),
        },
        { merge: true }
      );
      setUsers((prev) =>
        prev.map((u) => (u.id === userObj.id ? { ...u, proPaused: nextPaused } : u))
      );
      setManagingUser((prev) => (prev ? { ...prev, proPaused: nextPaused } : null));
      toast.success(nextPaused ? "PRO সাময়িকভাবে পজ করা হয়েছে।" : "PRO আবার চালু (Resume) করা হয়েছে!");
    } catch (err) {
      toast.error("আপডেট ব্যর্থ: " + err.message);
    } finally {
      setGrantingUser(false);
    }
  };

  // Undo / Revoke an already approved payment request (optional refund mark)
  const handleRevokeApprovedRequest = async (req, markRefunded = false) => {
    if (
      !window.confirm(
        markRefunded
          ? `এই পেমেন্টটি Refunded মার্ক করে ইউজারের PRO বাতিল করতে চান?`
          : `এই অ্যাপ্রুভড পেমেন্টটি Undo করে ইউজারের PRO বাতিল করতে চান?`
      )
    ) {
      return;
    }
    setProcessingId(req.id);
    try {
      const batch = writeBatch(db);
      const targetEmail = String(req.approvedTargetEmail || req.email || "").trim().toLowerCase();
      const targetUids = new Set();
      if (req.approvedTargetUid) targetUids.add(req.approvedTargetUid);
      if (req.targetUid) targetUids.add(req.targetUid);
      if (targetEmail) {
        const matches = await findAllUsersByEmailInFirestore(targetEmail);
        matches.forEach((m) => targetUids.add(m.id));
      }
      targetUids.forEach((uid) => {
        batch.set(
          doc(db, "users", uid),
          {
            isPro: false,
            proPaused: false,
            proExpiresAt: null,
            proPlanName: "Free",
            proPlanId: "free",
            proUpdatedAt: serverTimestamp(),
            proHistory: arrayUnion({
              action: markRefunded ? "refunded" : "revoked",
              trxId: req.trxId || "",
              at: Date.now(),
            }),
          },
          { merge: true }
        );
      });
      batch.update(doc(db, "paymentRequests", req.id), {
        status: markRefunded ? "refunded" : "rejected",
        rejectionReason: markRefunded ? "Refunded by Admin" : "Revoked / Undone by Admin",
        revokedAt: serverTimestamp(),
      });
      if (req.trxId) {
        batch.set(
          doc(db, "usedTrxIds", String(req.trxId).trim().toUpperCase()),
          { status: "rejected", updatedAt: serverTimestamp() },
          { merge: true }
        );
      }
      await batch.commit();
      try {
        await logAdminAction(
          markRefunded ? "PAYMENT_REFUNDED" : "PAYMENT_REVOKED",
          req.trxId || req.id,
          `${targetEmail || req.uid} — PRO revoked`
        );
      } catch {}
      setRequests((prev) =>
        prev.map((r) =>
          r.id === req.id ? { ...r, status: markRefunded ? "refunded" : "rejected" } : r
        )
      );
      loadUsers(true);
      toast.success(markRefunded ? "রিফান্ড মার্ক ও PRO বাতিল হয়েছে।" : "অ্যাপ্রুভাল Undo ও PRO বাতিল হয়েছে।");
    } catch (err) {
      toast.error("বাতিল করতে সমস্যা: " + err.message);
    } finally {
      setProcessingId("");
    }
  };

  // Diagnostics: inspect any email across users + paymentRequests
  const handleRunDiagnostics = async (e) => {
    if (e) e.preventDefault();
    const target = diagEmail.trim().toLowerCase();
    if (!target) return;
    setDiagLoading(true);
    try {
      const matchedUsers = await findAllUsersByEmailInFirestore(target);
      const matchedReqs = requests.filter((r) => {
        const em = String(r.approvedTargetEmail || r.email || r.submittedByEmail || "").trim().toLowerCase();
        return em === target || matchedUsers.some((u) => u.id === r.uid || u.id === r.approvedTargetUid);
      });
      setDiagResult({ email: target, users: matchedUsers, requests: matchedReqs });
    } catch (err) {
      toast.error("ডায়াগনস্টিক ব্যর্থ: " + err.message);
    } finally {
      setDiagLoading(false);
    }
  };

  const handleDiagSyncPro = async (daysOverride = null) => {
    if (!diagResult || diagResult.users.length === 0) return;
    setDiagFixing(true);
    try {
      const now = Date.now();
      let bestExpiryMs = 0;
      let bestPlan = "ChemChamp PRO";
      diagResult.users.forEach((u) => {
        const ms = parseTimestampMillis(u.proExpiresAt);
        if (u.isPro && ms && ms > bestExpiryMs) {
          bestExpiryMs = ms;
          bestPlan = u.proPlanName || bestPlan;
        }
      });
      diagResult.requests
        .filter((r) => r.status === "approved")
        .forEach((r) => {
          const ms = parseTimestampMillis(r.proExpiresAt);
          if (ms && ms > bestExpiryMs) {
            bestExpiryMs = ms;
            bestPlan = r.planName || bestPlan;
          }
        });
      if (daysOverride) {
        bestExpiryMs = now + Number(daysOverride) * 24 * 60 * 60 * 1000;
      } else if (bestExpiryMs <= now) {
        bestExpiryMs = now + 30 * 24 * 60 * 60 * 1000;
      }

      const batch = writeBatch(db);
      diagResult.users.forEach((u) => {
        batch.set(
          doc(db, "users", u.id),
          {
            isPro: true,
            proPaused: false,
            email: diagResult.email,
            proPlanName: bestPlan,
            proExpiresAt: Timestamp.fromDate(new Date(bestExpiryMs)),
            proUpdatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      });
      await batch.commit();
      toast.success(`${diagResult.users.length}টি ইউজার ডকে PRO সফলভাবে সিঙ্ক ও ফিক্স হয়েছে!`);
      await handleRunDiagnostics();
      loadUsers(true);
    } catch (err) {
      toast.error("ফিক্স ব্যর্থ: " + err.message);
    } finally {
      setDiagFixing(false);
    }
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

  // Find ALL user docs matching an email (handles duplicate docs, mixed-case, and unloaded users list)
  const findAllUsersByEmailInFirestore = async (rawEmail) => {
    const trimmed = String(rawEmail || "").trim();
    const targetEmail = trimmed.toLowerCase();
    if (!targetEmail) return [];

    const byId = new Map();
    const addDocObj = (obj) => {
      if (obj?.id && !byId.has(obj.id)) byId.set(obj.id, obj);
    };

    // 1. Check already-loaded users in memory (case-insensitive)
    users.forEach((u) => {
      if (String(u.email || "").trim().toLowerCase() === targetEmail) addDocObj(u);
    });

    // 2. Query Firestore directly by exact lowercase email (without limit(1) so duplicates are caught)
    try {
      const lowerSnap = await getDocs(
        query(collection(db, "users"), where("email", "==", targetEmail))
      );
      lowerSnap.docs.forEach((d) => addDocObj({ id: d.id, ...d.data() }));
    } catch {}

    // 3. Fallback: exact trimmed email if mixed-case was passed
    if (trimmed !== targetEmail) {
      try {
        const rawSnap = await getDocs(
          query(collection(db, "users"), where("email", "==", trimmed))
        );
        rawSnap.docs.forEach((d) => addDocObj({ id: d.id, ...d.data() }));
      } catch {}
    }

    // 4. Case-insensitive scan fallback for legacy mixed-case emails (e.g. "Name@Gmail.com")
    if (byId.size === 0) {
      try {
        const allSnap = await getDocs(query(collection(db, "users"), limit(500)));
        const allList = allSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        if (!usersLoaded) {
          setUsers(allList);
          setUsersLoaded(true);
        }
        allList.forEach((u) => {
          if (String(u.email || "").trim().toLowerCase() === targetEmail) addDocObj(u);
        });
      } catch (scanErr) {
        console.warn("Case-insensitive user lookup warning:", scanErr);
      }
    }

    return Array.from(byId.values());
  };

  // Live Firestore lookup by email (returns primary match)
  const findUserByEmailInFirestore = async (rawEmail) => {
    const matches = await findAllUsersByEmailInFirestore(rawEmail);
    return matches[0] || null;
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
      // Atomic double-approval guard: verify live Firestore status is still 'pending' before granting PRO
      const reqRef = doc(db, "paymentRequests", req.id);
      const alreadyHandled = await runTransaction(db, async (tx) => {
        const liveSnap = await tx.get(reqRef);
        if (!liveSnap.exists()) return "missing";
        const liveStatus = liveSnap.data()?.status;
        if (liveStatus === "approved") return "approved";
        if (liveStatus === "processing") return "processing";
        tx.update(reqRef, { status: "processing" });
        return null;
      });
      if (alreadyHandled === "approved") {
        toast.error("এই পেমেন্ট রিকোয়েস্টটি ইতিমধ্যেই Approve করা হয়ে গেছে!");
        loadPaymentRequests(true);
        setProcessingId("");
        return;
      }
      if (alreadyHandled === "processing") {
        toast.error("এই রিকোয়েস্টটি অন্য ট্যাব থেকে প্রসেস হচ্ছে, একটু অপেক্ষা করুন।");
        setProcessingId("");
        return;
      }
      if (alreadyHandled === "missing") {
        toast.error("পেমেন্ট রিকোয়েস্টটি ডেটাবেজে পাওয়া যায়নি।");
        setProcessingId("");
        return;
      }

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
        await updateDoc(reqRef, { status: "pending" }).catch(() => {});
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
        proPaused: false,
        proPlanId: req.planId || "monthly",
        proPlanName: req.planName || "ChemChamp PRO",
        proExpiresAt: Timestamp.fromDate(expiresDate),
        proUpdatedAt: serverTimestamp(),
        proHistory: arrayUnion({
          action: "payment_approved",
          planName: req.planName || "ChemChamp PRO",
          days,
          amount: Number(req.amount) || 0,
          trxId: req.trxId || "",
          at: Date.now(),
        }),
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

      // Atomic writeBatch so user PRO, duplicate docs, paymentRequest, usedTrxIds & referrer update together
      const batch = writeBatch(db);
      batch.set(userRef, userProPayload, { merge: true });

      // Also sync PRO to any duplicate user docs sharing the exact same target email
      if (targetEmail) {
        try {
          const allMatches = await findAllUsersByEmailInFirestore(rawTargetEmail);
          allMatches
            .map((u) => u.id)
            .filter((uid) => uid && uid !== targetUid)
            .forEach((dupUid) => {
              batch.set(
                doc(db, "users", dupUid),
                {
                  isPro: true,
                  proPaused: false,
                  proPlanId: req.planId || "monthly",
                  proPlanName: req.planName || "ChemChamp PRO",
                  proExpiresAt: Timestamp.fromDate(expiresDate),
                  proUpdatedAt: serverTimestamp(),
                },
                { merge: true }
              );
            });
        } catch (dupErr) {
          console.warn("Duplicate email doc sync warning:", dupErr);
        }
      }

      // Grant +7 bonus PRO days to referring friend if valid referral code was used
      let referrerExpiresDate = null;
      if (referrerUser) {
        try {
          const refUserDoc = doc(db, "users", referrerUser.id);
          const refUserSnap = await getDoc(refUserDoc);
          const refExisting = refUserSnap.exists() ? refUserSnap.data() : {};
          referrerExpiresDate = computeStackedExpiryDate(refExisting, 7);
          batch.set(
            refUserDoc,
            {
              isPro: true,
              proPaused: false,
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

      batch.update(doc(db, "paymentRequests", req.id), {
        status: "approved",
        email: targetEmail || req.email || "",
        durationDays: days,
        amount: Number(req.amount) || 0,
        approvedTargetUid: targetUid,
        approvedTargetEmail: targetEmail || existingUser.email || "",
        referralRewardedUid: referrerUser?.id || null,
        approvedAt: serverTimestamp(),
        proExpiresAt: Timestamp.fromDate(expiresDate),
      });

      if (req.trxId) {
        batch.set(
          doc(db, "usedTrxIds", String(req.trxId).trim().toUpperCase()),
          {
            uid: targetUid,
            email: targetEmail || existingUser.email || "",
            requestId: req.id,
            status: "approved",
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      }

      await batch.commit();

      if (req.couponCode) {
        try {
          await updateDoc(doc(db, "coupons", req.couponCode), {
            usedCount: increment(1),
          });
        } catch {}
      }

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
      await updateDoc(doc(db, "paymentRequests", req.id), { status: "pending" }).catch(() => {});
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
    const q = requestSearch.trim().toLowerCase();
    return requests.filter((r) => {
      if (requestFilter !== "all" && r.status !== requestFilter) return false;
      if (requestMethodFilter !== "all" && String(r.method || "").toLowerCase() !== requestMethodFilter) {
        return false;
      }
      if (!q) return true;
      return (
        String(r.trxId || "").toLowerCase().includes(q) ||
        String(r.email || "").toLowerCase().includes(q) ||
        String(r.approvedTargetEmail || "").toLowerCase().includes(q) ||
        String(r.senderNumber || "").toLowerCase().includes(q) ||
        String(r.studentName || "").toLowerCase().includes(q)
      );
    });
  }, [requests, requestFilter, requestSearch, requestMethodFilter]);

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
    <div className="space-y-6 pb-10 animate-in fade-in duration-200">
      {/* ক্লিন ফ্রেমলেস হেডার */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-800/80">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-amber-400 font-bold flex items-center gap-1.5">
            <Crown className="w-3.5 h-3.5" />
            <span>Revenue & Access Control</span>
          </p>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight mt-0.5">
            সাবস্ক্রিপশন ও PRO হাব
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            ফ্রি টিয়ার লিমিট, PRO ইউজার, প্ল্যান প্রাইসিং এবং বিকাশ/নগদ পেমেন্ট অ্যাপ্রুভাল এক জায়গায়
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              loadConfig();
              loadPaymentRequests(true);
              if (activeTab === "pro_users" || usersLoaded) loadUsers(true);
            }}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${
                loadingConfig || loadingUsers || loadingRequests ? "animate-spin text-emerald-400" : ""
              }`}
            />
            রিফ্রেশ
          </button>
          <button
            type="button"
            onClick={handleSaveConfig}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1.5 transition disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? "সেভ হচ্ছে..." : "সেভ করুন"}
          </button>
        </div>
      </div>

      {/* Dummy Payment Number Launch Warning */}
      {(String(config?.paymentMethods?.bkashNumber || "").includes("01700-000000") ||
        String(config?.paymentMethods?.nagadNumber || "").includes("01700-000000")) && (
        <div className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/35 flex flex-wrap items-center justify-between gap-3 text-xs text-rose-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>
              <strong>সতর্কতা:</strong> bKash/Nagad নম্বরে এখনো ডামি নম্বর (<code className="font-mono">01700-000000</code>) সেট করা আছে!
            </span>
          </div>
          <button
            type="button"
            onClick={() => handleTabSelect("plans")}
            className="px-3 py-1 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-bold text-[11px] cursor-pointer"
          >
            নম্বর আপডেট করুন
          </button>
        </div>
      )}

      {/* ইউনিফাইড ৫-কলাম KPI বার (বক্স বক্স ভাব দূর করে ১টি ক্লিন স্ট্রিপ) */}
      <div className="rounded-2xl bg-slate-900/70 border border-slate-800/80 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y lg:divide-y-0 sm:divide-x divide-slate-800/80 overflow-hidden">
        <div className="p-4 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold">
            <span>Active PRO</span>
            <Crown className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <p className="text-2xl font-black text-white font-mono">{stats.activePro}</p>
          <p className="text-[11px] text-emerald-400">সক্রিয় সাবস্ক্রাইবার</p>
        </div>

        <div className="p-4 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold">
            <span>শীঘ্রই শেষ (≤৭দি)</span>
            <CalendarClock className="w-3.5 h-3.5 text-orange-400" />
          </div>
          <p className="text-2xl font-black text-white font-mono">{stats.expiringSoon}</p>
          <p className="text-[11px] text-orange-400">রিনিউ রিমাইন্ডার</p>
        </div>

        <div className="p-4 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold">
            <span>মেয়াদোত্তীর্ণ</span>
            <Ban className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <p className="text-2xl font-black text-white font-mono">{stats.expiredPro}</p>
          <p className="text-[11px] text-slate-500">অটো ফ্রি-তে নেমেছে</p>
        </div>

        <div className="p-4 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold">
            <span>পেন্ডিং পেমেন্ট</span>
            <Wallet className="w-3.5 h-3.5 text-cyan-400" />
          </div>
          <p className="text-2xl font-black text-white font-mono">{stats.pendingPayments}</p>
          <p className="text-[11px] text-cyan-400">অ্যাপ্রুভালের অপেক্ষায়</p>
        </div>

        <div className="col-span-2 sm:col-span-1 p-4 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold">
            <span>মোট আয়</span>
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-emerald-400 font-mono">
            ৳{stats.totalRevenue.toLocaleString("en-US")}
          </p>
          <p className="text-[11px] text-slate-500">ভেরিফায়েড রেভিনিউ</p>
        </div>
      </div>

      {/* ক্লিন আন্ডারলাইন নেভিগেশন ট্যাব বার (কোনো বক্স-বক্স বাটন নয়) */}
      <div className="border-b border-slate-800/80 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1 min-w-max">
          {[
            { id: "limits", label: "ফ্রি লিমিট", icon: Sliders },
            {
              id: "pro_users",
              label: "PRO ইউজার",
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
            { id: "plans", label: "প্ল্যান ও পেমেন্ট", icon: CreditCard },
            { id: "coupons", label: "কুপন কোড", icon: Ticket },
            { id: "diagnostics", label: "ডায়াগনস্টিকস", icon: Wrench },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabSelect(tab.id)}
                className={`relative px-3.5 py-2.5 text-xs font-bold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer border-b-2 -mb-px ${
                  active
                    ? "border-emerald-400 text-white"
                    : "border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? "text-emerald-400" : "text-slate-500"}`} />
                <span>{tab.label}</span>
                {tab.badge > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-black font-mono leading-none ${
                      tab.badgeTone === "emerald"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-amber-500/20 text-amber-300"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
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
            <button
              type="button"
              onClick={() => setShowBulkGrant((v) => !v)}
              className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-amber-300 shrink-0 cursor-pointer"
            >
              {showBulkGrant ? "বাল্ক বন্ধ" : "বাল্ক PRO"}
            </button>
          </form>

          {showBulkGrant && (
            <form
              onSubmit={handleBulkGrantSubmit}
              className="bg-slate-900 border border-amber-500/30 rounded-2xl p-4 sm:p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                  <Users className="w-4 h-4" />
                  বাল্ক PRO গ্র্যান্ট (একাধিক ইমেইল একসাথে)
                </h3>
                <select
                  value={bulkGrantDays}
                  onChange={(e) => setBulkGrantDays(Number(e.target.value))}
                  className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                >
                  <option value={7}>+৭ দিন</option>
                  <option value={30}>+৩০ দিন</option>
                  <option value={90}>+৯০ দিন</option>
                  <option value={180}>+১৮০ দিন</option>
                  <option value={365}>+৩৬৫ দিন</option>
                  <option value={-1}>★ Lifetime PRO</option>
                </select>
              </div>
              <textarea
                rows={3}
                value={bulkEmailsText}
                onChange={(e) => setBulkEmailsText(e.target.value)}
                placeholder="প্রতি লাইনে বা কমা দিয়ে ইমেইল লিখুন: student1@gmail.com, student2@gmail.com"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-white"
              />
              <button
                type="submit"
                disabled={grantingUser}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer disabled:opacity-60"
              >
                {grantingUser ? "প্রসেসিং..." : "সবাইকে PRO চালু করুন"}
              </button>
            </form>
          )}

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
                            const expMs = parseTimestampMillis(u.proExpiresAt);
                            setExactExpiryDate(
                              expMs ? new Date(expMs).toISOString().split("T")[0] : ""
                            );
                            setCustomAiOverride(u.customAiDailyLimit ? String(u.customAiDailyLimit) : "");
                            setCustomDoubtsOverride(
                              u.customMonthlyDoubtsLimit ? String(u.customMonthlyDoubtsLimit) : ""
                            );
                            setAdminNoteInput(u.adminProNote || "");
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
                { id: "refunded", label: "রিফান্ডেড" },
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

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={requestSearch}
                  onChange={(e) => setRequestSearch(e.target.value)}
                  placeholder="TrxID, ইমেইল বা নম্বর..."
                  className="pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-white w-44 sm:w-52"
                />
              </div>
              <select
                value={requestMethodFilter}
                onChange={(e) => setRequestMethodFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200"
              >
                <option value="all">সব মাধ্যম</option>
                <option value="bkash">bKash</option>
                <option value="nagad">Nagad</option>
                <option value="rocket">Rocket</option>
                <option value="upay">Upay</option>
                <option value="coupon">Coupon</option>
              </select>
              <button
                type="button"
                onClick={handleExportRevenueCsv}
                className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-xs font-bold text-emerald-300 flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                CSV
              </button>
              <button
                type="button"
                onClick={() => loadPaymentRequests(true)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingRequests ? "animate-spin" : ""}`} />
                রিফ্রেশ
              </button>
            </div>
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
                      {req.screenshotUrl && (
                        <a
                          href={req.screenshotUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-cyan-300 hover:underline font-bold"
                        >
                          <ExternalLink className="w-3 h-3" />
                          স্ক্রিনশট দেখুন
                        </a>
                      )}
                    </div>

                    {/* Inline Edit Before Approve */}
                    {editingReqId === req.id && (
                      <div className="mt-2 p-3 rounded-xl bg-slate-900 border border-emerald-500/35 grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                        <input
                          type="email"
                          value={editReqDraft.email}
                          onChange={(e) => setEditReqDraft((d) => ({ ...d, email: e.target.value }))}
                          placeholder="টার্গেট ইমেইল"
                          className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                        />
                        <input
                          type="number"
                          min={1}
                          value={editReqDraft.durationDays}
                          onChange={(e) =>
                            setEditReqDraft((d) => ({ ...d, durationDays: Number(e.target.value) || 30 }))
                          }
                          placeholder="দিন"
                          className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                        />
                        <input
                          type="number"
                          min={0}
                          value={editReqDraft.amount}
                          onChange={(e) =>
                            setEditReqDraft((d) => ({ ...d, amount: Number(e.target.value) || 0 }))
                          }
                          placeholder="টাকা"
                          className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {req.senderNumber && /^01\d{9}$/.test(String(req.senderNumber).replace(/\D/g, "")) && (
                      <a
                        href={`https://wa.me/88${String(req.senderNumber).replace(/\D/g, "")}?text=${encodeURIComponent(
                          req.status === "approved"
                            ? `আসসালামু আলাইকুম! আপনার ChemChamp PRO (${req.planName}) অ্যাপ্রুভ ও চালু হয়েছে (${req.approvedTargetEmail || req.email})। শুভ প্রস্তুতি!`
                            : `আসসালামু আলাইকুম, আপনার ChemChamp PRO পেমেন্ট (TrxID: ${req.trxId}) সম্পর্কে যোগাযোগ করছি।`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="WhatsApp মেসেজ পাঠান"
                        className="p-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 transition"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                    )}

                    {req.status === "pending" && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            if (editingReqId === req.id) {
                              setEditingReqId("");
                            } else {
                              setEditingReqId(req.id);
                              setEditReqDraft({
                                email: req.email || "",
                                durationDays: Number(req.durationDays) || 30,
                                amount: Number(req.amount) || 0,
                              });
                            }
                          }}
                          className="px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                          title="অ্যাপ্রুভের আগে ইমেইল/দিন এডিট করুন"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          {editingReqId === req.id ? "বাতিল" : "এডিট"}
                        </button>
                        <button
                          type="button"
                          disabled={processingId === req.id}
                          onClick={() => {
                            const reqToApprove =
                              editingReqId === req.id
                                ? {
                                    ...req,
                                    email: editReqDraft.email.trim().toLowerCase(),
                                    durationDays: editReqDraft.durationDays,
                                    amount: editReqDraft.amount,
                                  }
                                : req;
                            setEditingReqId("");
                            handleApproveRequest(reqToApprove);
                          }}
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
                      </>
                    )}

                    {req.status === "approved" && (
                      <>
                        <button
                          type="button"
                          disabled={processingId === req.id}
                          onClick={() => handleRevokeApprovedRequest(req, false)}
                          className="px-2.5 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Undo
                        </button>
                        <button
                          type="button"
                          disabled={processingId === req.id}
                          onClick={() => handleRevokeApprovedRequest(req, true)}
                          className="px-2.5 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-[11px] font-bold cursor-pointer"
                        >
                          Refund
                        </button>
                      </>
                    )}
                  </div>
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
            <h2 className="text-sm font-black text-white">পেমেন্ট মাধ্যম (bKash / Nagad / Rocket / Upay)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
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
                  রকেট নম্বর (Rocket — খালি রাখলে হাইড)
                </label>
                <input
                  type="text"
                  placeholder="017XXXXXXXX"
                  value={config.paymentMethods?.rocketNumber || ""}
                  onChange={(e) => updatePaymentField("rocketNumber", e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">
                  উপায় নম্বর (Upay — খালি রাখলে হাইড)
                </label>
                <input
                  type="text"
                  placeholder="017XXXXXXXX"
                  value={config.paymentMethods?.upayNumber || ""}
                  onChange={(e) => updatePaymentField("upayNumber", e.target.value)}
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
              <div className="flex items-end pb-1.5">
                <label className="flex items-center gap-2 text-xs font-bold text-cyan-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(config.paymentMethods?.requireScreenshot)}
                    onChange={(e) => updatePaymentField("requireScreenshot", e.target.checked)}
                    className="accent-cyan-500"
                  />
                  পেমেন্ট স্ক্রিনশট বাধ্যতামূলক করুন
                </label>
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

          {/* Flash Sale Banner Config */}
          <div className="bg-slate-900 border border-amber-500/25 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                ফ্ল্যাশ সেল / স্পেশাল অফার ব্যানার
              </h2>
              <label className="flex items-center gap-2 text-xs font-bold text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(config.flashSale?.enabled)}
                  onChange={(e) => updateFlashSaleField("enabled", e.target.checked)}
                  className="accent-amber-500"
                />
                চালু রাখুন
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="অফার টেক্সট..."
                value={config.flashSale?.label || ""}
                onChange={(e) => updateFlashSaleField("label", e.target.value)}
                className="sm:col-span-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
              <input
                type="date"
                value={config.flashSale?.endsAt || ""}
                onChange={(e) => updateFlashSaleField("endsAt", e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-white">PRO সাবস্ক্রিপশন প্ল্যানসমূহ</h2>
            <button
              type="button"
              onClick={handleAddPlan}
              className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              নতুন প্ল্যান যোগ করুন
            </button>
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
                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-1.5 text-xs font-bold text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={plan.enabled !== false}
                        onChange={(e) => updatePlanField(idx, "enabled", e.target.checked)}
                        className="accent-emerald-500"
                      />
                      সক্রিয়
                    </label>
                    <button
                      type="button"
                      onClick={() => handleDeletePlan(idx)}
                      className="p-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 cursor-pointer"
                      title="প্ল্যান ডিলিট"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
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

                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    ফিচার হাইলাইটস (প্রতি লাইনে একটি)
                  </label>
                  <textarea
                    rows={3}
                    value={(plan.highlights || []).join("\n")}
                    onChange={(e) =>
                      updatePlanField(
                        idx,
                        "highlights",
                        e.target.value.split("\n").map((s) => s.trim()).filter(Boolean)
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-[11px] text-slate-200"
                  />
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

      {/* TAB 6: PRO DIAGNOSTICS & 1-CLICK FIX */}
      {activeTab === "diagnostics" && (
        <div className="space-y-4">
          <form
            onSubmit={handleRunDiagnostics}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row gap-3 items-end"
          >
            <div className="flex-1 w-full">
              <label className="block text-xs font-black text-white mb-1.5 flex items-center gap-1.5">
                <Wrench className="w-4 h-4 text-cyan-400" />
                যেকোনো ইউজারের ইমেইল দিয়ে PRO স্ট্যাটাস ও ডুপ্লিকেট ডক চেক করুন
              </label>
              <input
                type="email"
                required
                placeholder="student@gmail.com"
                value={diagEmail}
                onChange={(e) => setDiagEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white"
              />
            </div>
            <button
              type="submit"
              disabled={diagLoading}
              className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs cursor-pointer disabled:opacity-60 shrink-0"
            >
              {diagLoading ? "চেক হচ্ছে..." : "ডায়াগনস্টিক চালান"}
            </button>
          </form>

          {diagResult && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <p className="font-black text-white font-mono">{diagResult.email}</p>
                  <p className="text-slate-400 mt-0.5">
                    Firestore ইউজার ডক: <strong className="text-white">{diagResult.users.length}টি</strong> • পেমেন্ট রিকোয়েস্ট:{" "}
                    <strong className="text-white">{diagResult.requests.length}টি</strong>
                  </p>
                </div>
                {diagResult.users.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={diagFixing}
                      onClick={() => handleDiagSyncPro(null)}
                      className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs cursor-pointer disabled:opacity-60"
                    >
                      ১-ক্লিক Sync & Fix PRO (সব ডকে)
                    </button>
                    <button
                      type="button"
                      disabled={diagFixing}
                      onClick={() => handleDiagSyncPro(30)}
                      className="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 font-bold text-xs cursor-pointer disabled:opacity-60"
                    >
                      +৩০ দিন ফোর্স PRO
                    </button>
                  </div>
                )}
              </div>

              {diagResult.users.length > 1 && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/35 text-amber-200 font-bold">
                  ⚠️ এই ইমেইলে {diagResult.users.length}টি আলাদা Firestore ইউজার ডক পাওয়া গেছে! "১-ক্লিক Sync & Fix PRO" চাপলে সব ডকেই PRO সিঙ্ক হয়ে যাবে।
                </div>
              )}

              <div className="space-y-2">
                <p className="font-black text-slate-300">ইউজার ডকুমেন্টস:</p>
                {diagResult.users.length === 0 ? (
                  <p className="text-rose-400">এই ইমেইলে কোনো users ডক পাওয়া যায়নি।</p>
                ) : (
                  diagResult.users.map((u) => {
                    const meta = getUserProBadgeMeta(u);
                    return (
                      <div
                        key={u.id}
                        className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2 font-mono"
                      >
                        <div className="space-y-0.5">
                          <div className="text-white font-bold">UID: {u.id}</div>
                          <div className="text-slate-400">
                            isPro: {String(Boolean(u.isPro))} | proPaused: {String(Boolean(u.proPaused))} | মেয়াদ:{" "}
                            {formatDateBn(u.proExpiresAt)}
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-slate-800 text-emerald-300 font-black">
                          {meta.label}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              {diagResult.requests.length > 0 && (
                <div className="space-y-2">
                  <p className="font-black text-slate-300">পেমেন্ট রিকোয়েস্টসমূহ:</p>
                  {diagResult.requests.map((r) => (
                    <div
                      key={r.id}
                      className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]"
                    >
                      <span>
                        TrxID: <strong className="text-cyan-400">{r.trxId}</strong> | {r.planName} | ৳{r.amount} |
                        TargetUID: {r.approvedTargetUid || r.targetUid || r.uid}
                      </span>
                      <span className="uppercase font-black text-amber-300">{r.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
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

            {/* Custom Overrides: Exact Expiry, AI/Doubt Quota, Admin Note */}
            <div className="space-y-2.5 pt-2 border-t border-slate-800 text-xs">
              <p className="text-[11px] font-black text-cyan-300">কাস্টম ওভাররাইড (VIP / Exception)</p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">নির্দিষ্ট মেয়াদের তারিখ</label>
                  <input
                    type="date"
                    value={exactExpiryDate}
                    onChange={(e) => setExactExpiryDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">কাস্টম AI লিমিট/দিন</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    placeholder="ডিফল্ট"
                    value={customAiOverride}
                    onChange={(e) => setCustomAiOverride(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">কাস্টম ডাউট লিমিট/মাস</label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    placeholder="ডিফল্ট"
                    value={customDoubtsOverride}
                    onChange={(e) => setCustomDoubtsOverride(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">অ্যাডমিন নোট</label>
                  <input
                    type="text"
                    placeholder="যেমন: স্কলারশিপ"
                    value={adminNoteInput}
                    onChange={(e) => setAdminNoteInput(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={grantingUser}
                onClick={() => handleSaveUserOverrides(managingUser)}
                className="w-full py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 font-black cursor-pointer"
              >
                কাস্টম ওভাররাইড সেভ করুন
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                disabled={grantingUser}
                onClick={() => handleSetUserPro(managingUser, -1)}
                className="py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-400 text-[11px] font-black cursor-pointer"
              >
                ★ Lifetime
              </button>
              <button
                type="button"
                disabled={grantingUser}
                onClick={() => handleTogglePauseUserPro(managingUser)}
                className="py-2 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/35 text-purple-300 text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer"
              >
                {managingUser.proPaused ? <PlayCircle className="w-3.5 h-3.5" /> : <PauseCircle className="w-3.5 h-3.5" />}
                {managingUser.proPaused ? "Resume" : "Pause"}
              </button>
              <button
                type="button"
                disabled={grantingUser}
                onClick={() => handleSetUserPro(managingUser, 0)}
                className="py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-400 text-[11px] font-black cursor-pointer"
              >
                × বাতিল
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
