import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from "react";
import { useAuth } from "./AuthContext";
import {
  subscriptionConfigService,
  DEFAULT_SUBSCRIPTION_CONFIG,
} from "../services/subscriptionConfigService";
import {
  parseTimestampMillis,
  isUserActivePro,
  isUserProExpired,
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
  const { user, profile, isAdmin } = useAuth();
  const [config, setConfig] = useState(() => subscriptionConfigService.getLocalConfig());
  const [configLoading, setConfigLoading] = useState(false);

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

  // Track daily/monthly usage locally for instant feedback
  const uid = user?.uid || "guest";
  const dailyMcqKey = `chemchamp_usage_mcq_${uid}_${getTodayKey()}`;
  const monthlyDoubtKey = `chemchamp_usage_doubt_${uid}_${getMonthKey()}`;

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

  // Reload usage when user switches
  useEffect(() => {
    try {
      setDailyMcqUsed(Number(localStorage.getItem(dailyMcqKey) || 0));
      setMonthlyDoubtsUsed(Number(localStorage.getItem(monthlyDoubtKey) || 0));
    } catch {
      setDailyMcqUsed(0);
      setMonthlyDoubtsUsed(0);
    }
  }, [dailyMcqKey, monthlyDoubtKey]);

  const refreshConfig = useCallback(async (force = false) => {
    setConfigLoading(true);
    try {
      const next = await subscriptionConfigService.getConfig(force);
      setConfig(next);
    } finally {
      setConfigLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshConfig(false);
    const onUpdated = (e) => {
      if (e.detail) setConfig(e.detail);
    };
    window.addEventListener("chemchamp-subscription-config-updated", onUpdated);
    return () => window.removeEventListener("chemchamp-subscription-config-updated", onUpdated);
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
        const next = prev + delta;
        try {
          localStorage.setItem(monthlyDoubtKey, String(next));
        } catch {}
        return next;
      });
    },
    [monthlyDoubtKey]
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
    const hasUnexpiredPaidPro = isUserActivePro(profile, now);
    const proExpired = isUserProExpired(profile, now);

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

    let daysLeft = null;
    if (effectivePaidPro) {
      daysLeft = getUserProDaysLeft(profile, now);
    } else if (effectiveTrial) {
      daysLeft = trialDaysLeft;
    }

    const freeLimits = config?.freeLimits || DEFAULT_SUBSCRIPTION_CONFIG.freeLimits;
    const freeFeatures = config?.freeFeatures || DEFAULT_SUBSCRIPTION_CONFIG.freeFeatures;

    const canUseFeature = (featureKey) => {
      if (hasProAccess) return true;
      return Boolean(freeFeatures[featureKey]);
    };

    return {
      config,
      configLoading,
      refreshConfig,
      paywallEnabled,
      isPaidPro: effectivePaidPro,
      isProExpired: effectiveExpired,
      isTrial: effectiveTrial,
      isPro: hasProAccess,
      isPreviewFreeMode: isAdminSimulatingFree,
      togglePreviewFreeMode,
      daysLeft,
      proPlanName: isAdminSimulatingFree
        ? "ফ্রি প্ল্যান (প্রিভিউ)"
        : profile?.proPlanName ||
          (effectivePaidPro ? "ChemChamp PRO" : effectiveTrial ? "ফ্রি ট্রায়াল" : "ফ্রি প্ল্যান"),
      freeLimits,
      freeFeatures,
      canUseFeature,
      dailyMcqUsed,
      monthlyDoubtsUsed,
      incrementDailyMcq,
      incrementMonthlyDoubt,
      upgradeModal,
      openUpgradeModal,
      closeUpgradeModal,
    };
  }, [
    config,
    configLoading,
    refreshConfig,
    profile,
    isAdmin,
    previewFreeMode,
    togglePreviewFreeMode,
    dailyMcqUsed,
    monthlyDoubtsUsed,
    incrementDailyMcq,
    incrementMonthlyDoubt,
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
      daysLeft: null,
      proPlanName: "ফ্রি প্ল্যান",
      freeLimits: DEFAULT_SUBSCRIPTION_CONFIG.freeLimits,
      freeFeatures: DEFAULT_SUBSCRIPTION_CONFIG.freeFeatures,
      canUseFeature: () => true,
      dailyMcqUsed: 0,
      monthlyDoubtsUsed: 0,
      incrementDailyMcq: () => {},
      incrementMonthlyDoubt: () => {},
      upgradeModal: { open: false, featureName: "", reason: "" },
      openUpgradeModal: () => {},
      closeUpgradeModal: () => {},
    };
  }
  return ctx;
};
