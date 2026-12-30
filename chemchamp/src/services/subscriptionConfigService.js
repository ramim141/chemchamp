import { db } from "./firebase";
import { doc, getDoc, setDoc, onSnapshot, serverTimestamp } from "firebase/firestore";

const SETTINGS_COLLECTION = "system_settings";
const SETTINGS_DOC = "subscription_config";
const LOCAL_STORAGE_KEY = "chemchamp_subscription_config_v1";

export const DEFAULT_SUBSCRIPTION_CONFIG = {
  paywallEnabled: true,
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
  paymentMethods: {
    bkashNumber: "01700-000000",
    bkashType: "Personal (Send Money)",
    nagadNumber: "01700-000000",
    nagadType: "Personal (Send Money)",
    rocketNumber: "",
    rocketType: "Personal (Send Money)",
    upayNumber: "",
    upayType: "Personal (Send Money)",
    requireScreenshot: false,
    supportWhatsapp: "01700-000000",
    instructions:
      "নিচের বিকাশ/নগদ নম্বরে নির্ধারিত টাকা Send Money করে আপনার Transaction ID (TrxID) এবং প্রেরক নম্বর সাবমিট করুন। সাধারণত ১০–৩০ মিনিটের মধ্যে অ্যাডমিন ভেরিফাই করে আপনার PRO অ্যাক্সেস চালু করে দেবেন।",
  },
  flashSale: {
    enabled: false,
    label: "সীমিত সময়ের স্পেশাল অফার! সব PRO প্ল্যানে বিশেষ ছাড়",
    endsAt: "",
  },
  plans: [
    {
      id: "monthly",
      name: "মাসিক PRO প্যাক",
      badge: "শুরুর জন্য সেরা",
      price: 129,
      originalPrice: 199,
      durationDays: 30,
      durationLabel: "৩০ দিন",
      popular: false,
      enabled: true,
      highlights: [
        "১ম ও ২য় পত্রের সব অধ্যায় ও নোট আনলক",
        "আনলিমিটেড প্রশ্ন ব্যাংক ও স্মার্ট ফিল্টার",
        "সব OMR মডেল টেস্ট, বস ফাইট ও ১v১ ডুয়েল",
        "সম্পূর্ণ ৩ডি ল্যাব ও ফর্মুলা ভল্ট",
        "আনলিমিটেড স্যারের ডাউট সাপোর্ট",
      ],
    },
    {
      id: "hsc_6m",
      name: "HSC ৬ মাস PRO পাস",
      badge: "সবচেয়ে জনপ্রিয়",
      price: 499,
      originalPrice: 799,
      durationDays: 180,
      durationLabel: "৬ মাস",
      popular: true,
      enabled: true,
      highlights: [
        "মাসে মাত্র ৳৮৩ — সব PRO ফিচার আনলিমিটেড",
        "বোর্ড ও এডমিশন স্পেশাল প্রশ্ন ব্যাংক",
        "আনলিমিটেড OMR মক টেস্ট ও কাস্টম এক্সাম",
        "মিস্টেক বক্স অটো-রিভিশন ও হিটম্যাপ",
        "প্রায়োরিটি ডাউট সলিউশন সাপোর্ট",
      ],
    },
    {
      id: "yearly",
      name: "১ বছর অল-ইন-ওয়ান পাস",
      badge: "সর্বোচ্চ সাশ্রয়",
      price: 799,
      originalPrice: 1499,
      durationDays: 365,
      durationLabel: "১ বছর",
      popular: false,
      enabled: true,
      highlights: [
        "HSC + মেডিকেল/ইঞ্জিনিয়ারিং এডমিশন ফুল কাভারেজ",
        "মাসে মাত্র ৳৬৭ — পুরো বছরের নিশ্চিন্ত প্রস্তুতি",
        "সব নতুন 3D মডেল ও ফিউচার আপডেট ফ্রি",
        "আনলিমিটেড ডাউট সাপোর্ট ও অ্যানালিটিক্স",
      ],
    },
  ],
};

function sanitizeNonNegInt(val, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.floor(n);
}

export function normalizeSubscriptionConfig(raw = {}) {
  const fl = raw.freeLimits || {};
  const ff = raw.freeFeatures || {};
  const pm = raw.paymentMethods || {};

  return {
    paywallEnabled:
      typeof raw.paywallEnabled === "boolean"
        ? raw.paywallEnabled
        : DEFAULT_SUBSCRIPTION_CONFIG.paywallEnabled,
    freeTrialDays: sanitizeNonNegInt(
      raw.freeTrialDays,
      DEFAULT_SUBSCRIPTION_CONFIG.freeTrialDays
    ),
    freeLimits: {
      chaptersPerPaper: sanitizeNonNegInt(
        fl.chaptersPerPaper,
        DEFAULT_SUBSCRIPTION_CONFIG.freeLimits.chaptersPerPaper
      ),
      dailyMcqLimit: sanitizeNonNegInt(
        fl.dailyMcqLimit,
        DEFAULT_SUBSCRIPTION_CONFIG.freeLimits.dailyMcqLimit
      ),
      mockExamLimit: sanitizeNonNegInt(
        fl.mockExamLimit,
        DEFAULT_SUBSCRIPTION_CONFIG.freeLimits.mockExamLimit
      ),
      lab3dModelsLimit: sanitizeNonNegInt(
        fl.lab3dModelsLimit,
        DEFAULT_SUBSCRIPTION_CONFIG.freeLimits.lab3dModelsLimit
      ),
      vaultCardsLimit: sanitizeNonNegInt(
        fl.vaultCardsLimit,
        DEFAULT_SUBSCRIPTION_CONFIG.freeLimits.vaultCardsLimit
      ),
      monthlyDoubtsLimit: sanitizeNonNegInt(
        fl.monthlyDoubtsLimit,
        DEFAULT_SUBSCRIPTION_CONFIG.freeLimits.monthlyDoubtsLimit
      ),
    },
    freeFeatures: {
      bossFight: Boolean(ff.bossFight ?? DEFAULT_SUBSCRIPTION_CONFIG.freeFeatures.bossFight),
      liveDuel: Boolean(ff.liveDuel ?? DEFAULT_SUBSCRIPTION_CONFIG.freeFeatures.liveDuel),
      customExam: Boolean(ff.customExam ?? DEFAULT_SUBSCRIPTION_CONFIG.freeFeatures.customExam),
      smartFilters: Boolean(
        ff.smartFilters ?? DEFAULT_SUBSCRIPTION_CONFIG.freeFeatures.smartFilters
      ),
      weaknessHeatmap: Boolean(
        ff.weaknessHeatmap ?? DEFAULT_SUBSCRIPTION_CONFIG.freeFeatures.weaknessHeatmap
      ),
    },
    paymentMethods: {
      ...DEFAULT_SUBSCRIPTION_CONFIG.paymentMethods,
      ...pm,
      requireScreenshot: Boolean(pm.requireScreenshot),
    },
    flashSale: {
      ...DEFAULT_SUBSCRIPTION_CONFIG.flashSale,
      ...(raw.flashSale || {}),
      enabled: Boolean(raw.flashSale?.enabled),
    },
    plans:
      Array.isArray(raw.plans) && raw.plans.length > 0
        ? raw.plans.map((p, idx) => ({
            ...DEFAULT_SUBSCRIPTION_CONFIG.plans[idx % DEFAULT_SUBSCRIPTION_CONFIG.plans.length],
            ...p,
            price: sanitizeNonNegInt(p.price, 99),
            originalPrice: sanitizeNonNegInt(p.originalPrice, 199),
            durationDays: Math.max(1, sanitizeNonNegInt(p.durationDays, 30)),
            enabled: p.enabled !== false,
            highlights: Array.isArray(p.highlights) ? p.highlights : [],
          }))
        : DEFAULT_SUBSCRIPTION_CONFIG.plans,
  };
}

let inFlightConfigPromise = null;

export const subscriptionConfigService = {
  getLocalConfig() {
    try {
      const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (cached) {
        return normalizeSubscriptionConfig(JSON.parse(cached));
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_SUBSCRIPTION_CONFIG;
  },

  saveLocalConfig(config) {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(config));
    } catch {
      // ignore storage errors
    }
  },

  async getConfig(forceRefresh = false) {
    if (!forceRefresh) {
      try {
        const tsRaw = localStorage.getItem(`${LOCAL_STORAGE_KEY}_ts`);
        const ts = tsRaw ? Number(tsRaw) : 0;
        // 15-minute TTL reduces repeated Firestore reads across tabs/reloads while staying responsive
        if (ts && Date.now() - ts < 15 * 60 * 1000) {
          return this.getLocalConfig();
        }
      } catch {
        // ignore
      }
      if (inFlightConfigPromise) return inFlightConfigPromise;
    }

    const req = (async () => {
      try {
        const ref = doc(db, SETTINGS_COLLECTION, SETTINGS_DOC);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const normalized = normalizeSubscriptionConfig(snap.data());
          this.saveLocalConfig(normalized);
          try {
            localStorage.setItem(`${LOCAL_STORAGE_KEY}_ts`, String(Date.now()));
          } catch {}
          return normalized;
        }
        return DEFAULT_SUBSCRIPTION_CONFIG;
      } catch (err) {
        console.warn("Could not fetch subscription config:", err);
        return this.getLocalConfig();
      } finally {
        inFlightConfigPromise = null;
      }
    })();

    if (!forceRefresh) inFlightConfigPromise = req;
    return req;
  },

  async saveConfig(nextConfig) {
    const normalized = normalizeSubscriptionConfig(nextConfig);
    const ref = doc(db, SETTINGS_COLLECTION, SETTINGS_DOC);
    await setDoc(
      ref,
      {
        ...normalized,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    this.saveLocalConfig(normalized);
    try {
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_ts`, String(Date.now()));
    } catch {}
    window.dispatchEvent(
      new CustomEvent("chemchamp-subscription-config-updated", { detail: normalized })
    );
    return normalized;
  },

  subscribeConfig(callback) {
    try {
      const ref = doc(db, SETTINGS_COLLECTION, SETTINGS_DOC);
      return onSnapshot(
        ref,
        (snap) => {
          if (snap.exists()) {
            const normalized = normalizeSubscriptionConfig(snap.data());
            this.saveLocalConfig(normalized);
            try {
              localStorage.setItem(`${LOCAL_STORAGE_KEY}_ts`, String(Date.now()));
            } catch {}
            callback(normalized);
          }
        },
        (err) => {
          console.warn("Subscription config snapshot error:", err);
        }
      );
    } catch {
      return () => {};
    }
  },
};
