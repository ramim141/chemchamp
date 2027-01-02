import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from "react";
import { collection, query, where, limit, onSnapshot } from "firebase/firestore";
import { db } from "../services/firebase";
import { useAuth } from "./AuthContext";
import {
  subscriptionConfigService,
  DEFAULT_SUBSCRIPTION_CONFIG,
} from "../services/subscriptionConfigService";
import {
  parseTimestampMillis,
  isUserActivePro,
  isUserProExpired,
  isUserProPaused,
  getUserProDaysLeft,
} from "../utils/subscriptionHelpers";

const SubscriptionContext = createContext(null);

function getTodayKey() {
  return new Date().toISOString().split("T")[0];
}

function getMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export const SubscriptionProvider = ({ children }) => {
  const { user, profile, isAdmin, syncUserProfile } = useAuth();
  const [config, setConfig] = useState(() => subscriptionConfigService.getLocalConfig());
  const [configLoading, setConfigLoading] = useState(false);
  const [approvedPaymentPro, setApprovedPaymentPro] = useState(null);
  const [myPaymentRequests, setMyPaymentRequests] = useState([]);

  // Single shared live listener for user's paymentRequests (eliminates duplicate listener in Pricing.jsx)
  useEffect(() => {
    if (!user?.uid) {
      setApprovedPaymentPro(null);
      setMyPaymentRequests([]);
      return;
    }
    const userEmail = (user.email || profile?.email || "").trim().toLowerCase();
    const q = query(collection(db, "paymentRequests"), where("uid", "==", user.uid), limit(10));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const now = Date.now();
        let best = null;
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort(
          (a, b) =>
            (b.createdAt?.toMillis?.() || b.createdAtMs || 0) -
            (a.createdAt?.toMillis?.() || a.createdAtMs || 0)
        );
        setMyPaymentRequests(list);

        list.forEach((r) => {
          if (r.status !== "approved") return;

          const targetUid = r.approvedTargetUid || r.targetUid || "";
          const targetEmail = String(r.approvedTargetEmail || r.email || "").trim().toLowerCase();
          const belongsToUser =
            (targetUid && targetUid === user.uid) ||
            (userEmail && targetEmail && targetEmail === userEmail) ||
            (!targetUid && !targetEmail && r.uid === user.uid);
          if (!belongsToUser) return;

          let expiresMs = parseTimestampMillis(r.proExpiresAt);
          if (!expiresMs) {
            const baseMs =
              parseTimestampMillis(r.approvedAt) ||
              parseTimestampMillis(r.createdAt) ||
              Number(r.createdAtMs) ||
              0;
            const days = Math.max(1, Number(r.durationDays) || 30);
            if (baseMs) expiresMs = baseMs + days * 24 * 60 * 60 * 1000;
          }
          if (expiresMs && expiresMs > now) {
            if (!best || expiresMs > best.proExpiresAt) {
              best = {
                isPro: true,
                proExpiresAt: expiresMs,
                proPlanName: r.planName || "ChemChamp PRO",
                proPlanId: r.planId || "monthly",
              };
            }
          }
        });
        setApprovedPaymentPro(best);
      },
      () => {
        // Ignore permission/offline errors — primary source is profile
      }
    );
    return () => unsubscribe();
  }, [user?.uid, user?.email, profile?.email]);

  // Admin-only toggle to preview the exact non-PRO (Free Student) experience live
  const [previewFreeMode, setPreviewFreeMode] = useState(() => {
    try {
      return localStorage.getItem("chemchamp_admin_preview_free") === "true";
    } catch {
      return false;
    }
  });

  const togglePreviewFreeMode = useCallback(() => {
    setPreviewFreeMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("chemchamp_admin_preview_free", String(next));
      } catch {}
      return next;
    });
  }, []);

  // Global Upgrade Modal State
  const [upgradeModal, setUpgradeModal] = useState({
    open: false,
    featureName: "",
    reason: "",
  });

  // Track daily/monthly usage locally & sync doubts/AI quota with Firestore profile
  const uid = user?.uid || "guest";
  const todayKey = getTodayKey();
  const monthKey = getMonthKey();
  const dailyMcqKey = `chemchamp_usage_mcq_${uid}_${todayKey}`;
  const monthlyDoubtKey = `chemchamp_usage_doubt_${uid}_${monthKey}`;
  const dailyAiKey = `chemchamp_usage_ai_${uid}_${todayKey}`;

  const [dailyMcqUsed, setDailyMcqUsed] = useState(() => {
    try {
      return Number(localStorage.getItem(dailyMcqKey) || 0);
    } catch {
      return 0;
    }
  });

  const [monthlyDoubtsUsed, setMonthlyDoubtsUsed] = useState(() => {
    try {
      return Number(localStorage.getItem(monthlyDoubtKey) || 0);
    } catch {
      return 0;
    }
  });

  const [dailyAiUsed, setDailyAiUsed] = useState(() => {
    try {
      return Number(localStorage.getItem(dailyAiKey) || 0);
    } catch {
      return 0;
    }
  });

  // Reload usage when user or Firestore profile changes (prevents Incognito/cache-clear bypass)
  const profileMonthlyDoubts = Number(profile?.usage?.monthlyDoubts?.[monthKey] || 0);
  const profileDailyAi = Number(profile?.usage?.dailyAiDoubts?.[todayKey] || 0);
  useEffect(() => {
    try {
      setDailyMcqUsed(Number(localStorage.getItem(dailyMcqKey) || 0));
      const localDoubts = Number(localStorage.getItem(monthlyDoubtKey) || 0);
      const syncedDoubts = Math.max(localDoubts, profileMonthlyDoubts);
      setMonthlyDoubtsUsed(syncedDoubts);
      if (syncedDoubts > localDoubts) {
        localStorage.setItem(monthlyDoubtKey, String(syncedDoubts));
      }

      const localAi = Number(localStorage.getItem(dailyAiKey) || 0);
      const syncedAi = Math.max(localAi, profileDailyAi);
      setDailyAiUsed(syncedAi);
      if (syncedAi > localAi) {
        localStorage.setItem(dailyAiKey, String(syncedAi));
      }
    } catch {
      setDailyMcqUsed(0);
      setMonthlyDoubtsUsed(profileMonthlyDoubts);
      setDailyAiUsed(profileDailyAi);
    }
  }, [dailyMcqKey, monthlyDoubtKey, dailyAiKey, profileMonthlyDoubts, profileDailyAi]);

  const refreshConfig = useCallback(async (force = false) => {
    setConfigLoading(true);
    try {
      const next = await subscriptionConfigService.getConfig(force);
      setConfig(next);
    } finally {
      setConfigLoading(false);
    }
  }, []);

  // Use TTL-cached getConfig instead of permanent onSnapshot listener to preserve Spark quota
  useEffect(() => {
    refreshConfig(false);
    const onUpdated = (e) => {
      if (e.detail) setConfig(e.detail);
    };
    window.addEventListener("chemchamp-subscription-config-updated", onUpdated);
    return () => {
      window.removeEventListener("chemchamp-subscription-config-updated", onUpdated);
    };
  }, [refreshConfig]);

  const incrementDailyMcq = useCallback(
    (delta = 1) => {
      setDailyMcqUsed((prev) => {
        const next = prev + delta;
        try {
          localStorage.setItem(dailyMcqKey, String(next));
        } catch {}
        return next;
      });
    },
    [dailyMcqKey]
  );

  const incrementMonthlyDoubt = useCallback(
    (delta = 1) => {
      setMonthlyDoubtsUsed((prev) => {
        const next = Math.max(prev, profileMonthlyDoubts) + delta;
        try {
          localStorage.setItem(monthlyDoubtKey, String(next));
        } catch {}
        if (user?.uid && typeof syncUserProfile === "function") {
          syncUserProfile(
            {
              usage: {
                ...(profile?.usage || {}),
                monthlyDoubts: {
                  ...(profile?.usage?.monthlyDoubts || {}),
                  [monthKey]: next,
                },
              },
            },
            true
          );
        }
        return next;
      });
    },
    [monthlyDoubtKey, monthKey, profileMonthlyDoubts, profile?.usage, user?.uid, syncUserProfile]
  );

  const incrementDailyAi = useCallback(
    (delta = 1) => {
      setDailyAiUsed((prev) => {
        const next = Math.max(prev, profileDailyAi) + delta;
        try {
          localStorage.setItem(dailyAiKey, String(next));
        } catch {}
        if (user?.uid && typeof syncUserProfile === "function") {
          syncUserProfile(
            {
              usage: {
                ...(profile?.usage || {}),
                dailyAiDoubts: {
                  ...(profile?.usage?.dailyAiDoubts || {}),
                  [todayKey]: next,
                },
              },
            },
            true
          );
        }
        return next;
      });
    },
    [dailyAiKey, todayKey, profileDailyAi, profile?.usage, user?.uid, syncUserProfile]
  );

  const openUpgradeModal = useCallback((opts = {}) => {
    setUpgradeModal({
      open: true,
      featureName: opts.featureName || "ChemChamp PRO",
      reason: opts.reason || "",
    });
  }, []);

  const closeUpgradeModal = useCallback(() => {
    setUpgradeModal((prev) => ({ ...prev, open: false }));
  }, []);

  const computed = useMemo(() => {
    const now = Date.now();
    const profilePaused = isUserProPaused(profile);
    const profileActivePro = isUserActivePro(profile, now);
    const paymentFallbackActivePro = !profilePaused && isUserActivePro(approvedPaymentPro, now);
    const effectiveProSource = profileActivePro
      ? profile
      : paymentFallbackActivePro
      ? approvedPaymentPro
      : profile;
    const hasUnexpiredPaidPro = profileActivePro || paymentFallbackActivePro;
    const proExpired = !hasUnexpiredPaidPro && !profilePaused && isUserProExpired(profile, now);

    // Free trial calculation from user's account createdAt
    const createdAtMs = parseTimestampMillis(profile?.createdAt);
    const trialDays = Number(config?.freeTrialDays) || 0;
    let isTrial = false;
    let trialDaysLeft = 0;

    if (!hasUnexpiredPaidPro && !proExpired && !isAdmin && trialDays > 0 && createdAtMs) {
      const trialEndMs = createdAtMs + trialDays * 24 * 60 * 60 * 1000;
      if (trialEndMs > now) {
        isTrial = true;
        trialDaysLeft = Math.max(1, Math.ceil((trialEndMs - now) / (24 * 60 * 60 * 1000)));
      }
    }

    const isAdminSimulatingFree = Boolean(isAdmin && previewFreeMode);
    const paywallEnabled = config?.paywallEnabled !== false;
    const effectivePaidPro = isAdminSimulatingFree ? false : hasUnexpiredPaidPro;
    const effectiveTrial = isAdminSimulatingFree ? false : isTrial;
    const effectiveExpired = isAdminSimulatingFree ? false : proExpired;
    // Full PRO access if admin (not simulating free), paywall disabled globally, paid PRO active, or free trial active
    const hasProAccess = Boolean(
      (isAdmin && !isAdminSimulatingFree) || !paywallEnabled || effectivePaidPro || effectiveTrial
    );
    // Strict Paid PRO access (excludes Free Trial) for permanent exports like PDF note downloads
    const canDownloadPdf = Boolean(
      (isAdmin && !isAdminSimulatingFree) || !paywallEnabled || effectivePaidPro
    );

    let daysLeft = null;
    if (effectivePaidPro) {
      daysLeft = getUserProDaysLeft(effectiveProSource, now);
    } else if (effectiveTrial) {
      daysLeft = trialDaysLeft;
    }

    const freeLimits = config?.freeLimits || DEFAULT_SUBSCRIPTION_CONFIG.freeLimits;
    const freeFeatures = config?.freeFeatures || DEFAULT_SUBSCRIPTION_CONFIG.freeFeatures;

    const canUseFeature = (featureKey) => {
      if (hasProAccess) return true;
      return Boolean(freeFeatures[featureKey]);
    };

    const customAiDailyLimit =
      Number.isFinite(Number(profile?.customAiDailyLimit)) && Number(profile?.customAiDailyLimit) > 0
        ? Math.floor(Number(profile.customAiDailyLimit))
        : null;
    const customMonthlyDoubtsLimit =
      Number.isFinite(Number(profile?.customMonthlyDoubtsLimit)) &&
      Number(profile?.customMonthlyDoubtsLimit) > 0
        ? Math.floor(Number(profile.customMonthlyDoubtsLimit))
        : null;

    return {
      config,
      configLoading,
      refreshConfig,
      paywallEnabled,
      isPaidPro: effectivePaidPro,
      isProPaused: isAdminSimulatingFree ? false : profilePaused,
      isProExpired: effectiveExpired,
      isTrial: effectiveTrial,
      isPro: hasProAccess,
      canDownloadPdf,
      isPreviewFreeMode: isAdminSimulatingFree,
      togglePreviewFreeMode,
      daysLeft,
      customAiDailyLimit,
      customMonthlyDoubtsLimit,
      proHistory: Array.isArray(profile?.proHistory) ? profile.proHistory : [],
      proPlanName: isAdminSimulatingFree
        ? "ফ্রি প্ল্যান (প্রিভিউ)"
        : effectiveProSource?.proPlanName ||
          (effectivePaidPro ? "ChemChamp PRO" : effectiveTrial ? "ফ্রি ট্রায়াল" : "ফ্রি প্ল্যান"),
      freeLimits,
      freeFeatures,
      canUseFeature,
      dailyMcqUsed,
      monthlyDoubtsUsed,
      dailyAiUsed,
      myPaymentRequests,
      incrementDailyMcq,
      incrementMonthlyDoubt,
      incrementDailyAi,
      upgradeModal,
      openUpgradeModal,
      closeUpgradeModal,
    };
  }, [
    config,
    configLoading,
    refreshConfig,
    profile,
    approvedPaymentPro,
    isAdmin,
    previewFreeMode,
    togglePreviewFreeMode,
    dailyMcqUsed,
    monthlyDoubtsUsed,
    dailyAiUsed,
    myPaymentRequests,
    incrementDailyMcq,
    incrementMonthlyDoubt,
    incrementDailyAi,
    upgradeModal,
    openUpgradeModal,
    closeUpgradeModal,
  ]);

  return (
    <SubscriptionContext.Provider value={computed}>
      {children}
    </SubscriptionContext.Provider>
  );
};

export const useSubscription = () => {
  const ctx = useContext(SubscriptionContext);
  if (!ctx) {
    return {
      config: DEFAULT_SUBSCRIPTION_CONFIG,
      configLoading: false,
      refreshConfig: async () => {},
      paywallEnabled: false,
      isPaidPro: false,
      isTrial: false,
      isPro: true,
      canDownloadPdf: false,
      daysLeft: null,
      proPlanName: "ফ্রি প্ল্যান",
      freeLimits: DEFAULT_SUBSCRIPTION_CONFIG.freeLimits,
      freeFeatures: DEFAULT_SUBSCRIPTION_CONFIG.freeFeatures,
      canUseFeature: () => true,
      dailyMcqUsed: 0,
      monthlyDoubtsUsed: 0,
      dailyAiUsed: 0,
      myPaymentRequests: [],
      incrementDailyMcq: () => {},
      incrementMonthlyDoubt: () => {},
      incrementDailyAi: () => {},
      upgradeModal: { open: false, featureName: "", reason: "" },
      openUpgradeModal: () => {},
      closeUpgradeModal: () => {},
    };
  }
  return ctx;
};
