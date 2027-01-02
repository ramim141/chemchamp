import { useState, useEffect } from "react";
import { db } from "./firebase";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";

const SETTINGS_COLLECTION = "system_settings";
const SETTINGS_DOC = "site_settings";
const LOCAL_KEY = "chemchamp_site_settings_v2";
const TTL_MS = 15 * 60 * 1000;

export const DEFAULT_SITE_SETTINGS = {
  siteName: "ChemChamp",
  supportEmail: import.meta.env.VITE_SUPPORT_EMAIL || "support@chemchamp.com",
  supportWhatsapp: import.meta.env.VITE_SUPPORT_WHATSAPP || "",
  facebookGroupUrl: "",
  maintenanceMode: false,
  maintenanceMessage:
    "সিস্টেম আপগ্রেড ও রক্ষণাবেক্ষণের কাজ চলছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।",
  referralEnabled: true,
  referralBonusDays: 7,
  aiTutorEnabled: false,
  aiTutorComingSoonMessage:
    "AI কেমিস্ট্রি টিউটর আরও নির্ভুল ও দ্রুত করতে আপগ্রেডের কাজ চলছে। খুব শীঘ্রই ফ্রি ও PRO উভয় শিক্ষার্থীর জন্য এটি চালু হবে!",
  aiFreeDailyLimit: 2,
  aiProDailyLimit: 5,
};

function normalizeSiteSettings(raw = {}) {
  const bonus = Number(raw.referralBonusDays);
  const freeAi = Number(raw.aiFreeDailyLimit);
  const proAi = Number(raw.aiProDailyLimit);
  return {
    siteName: String(raw.siteName || DEFAULT_SITE_SETTINGS.siteName).trim(),
    supportEmail: String(raw.supportEmail || DEFAULT_SITE_SETTINGS.supportEmail).trim(),
    supportWhatsapp: String(raw.supportWhatsapp ?? DEFAULT_SITE_SETTINGS.supportWhatsapp).trim(),
    facebookGroupUrl: String(raw.facebookGroupUrl ?? "").trim(),
    maintenanceMode: Boolean(raw.maintenanceMode),
    maintenanceMessage:
      String(raw.maintenanceMessage || DEFAULT_SITE_SETTINGS.maintenanceMessage).trim(),
    referralEnabled:
      typeof raw.referralEnabled === "boolean"
        ? raw.referralEnabled
        : DEFAULT_SITE_SETTINGS.referralEnabled,
    referralBonusDays:
      Number.isFinite(bonus) && bonus >= 1 && bonus <= 90
        ? Math.floor(bonus)
        : DEFAULT_SITE_SETTINGS.referralBonusDays,
    aiTutorEnabled:
      typeof raw.aiTutorEnabled === "boolean"
        ? raw.aiTutorEnabled
        : DEFAULT_SITE_SETTINGS.aiTutorEnabled,
    aiTutorComingSoonMessage: String(
      raw.aiTutorComingSoonMessage || DEFAULT_SITE_SETTINGS.aiTutorComingSoonMessage
    ).trim(),
    aiFreeDailyLimit:
      Number.isFinite(freeAi) && freeAi >= 0 && freeAi <= 20
        ? Math.floor(freeAi)
        : DEFAULT_SITE_SETTINGS.aiFreeDailyLimit,
    aiProDailyLimit:
      Number.isFinite(proAi) && proAi >= 1 && proAi <= 50
        ? Math.floor(proAi)
        : DEFAULT_SITE_SETTINGS.aiProDailyLimit,
  };
}

let inFlightPromise = null;

export const siteSettingsService = {
  getLocalSettings() {
    try {
      const raw = localStorage.getItem(LOCAL_KEY);
      if (raw) return normalizeSiteSettings(JSON.parse(raw));
    } catch {
      // ignore storage errors
    }
    return DEFAULT_SITE_SETTINGS;
  },

  saveLocalSettings(settings) {
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(settings));
      localStorage.setItem(`${LOCAL_KEY}_ts`, String(Date.now()));
    } catch {
      // ignore storage errors
    }
  },

  async getSettings(forceRefresh = false) {
    if (!forceRefresh) {
      try {
        const ts = Number(localStorage.getItem(`${LOCAL_KEY}_ts`) || 0);
        if (ts && Date.now() - ts < TTL_MS) {
          return this.getLocalSettings();
        }
      } catch {
        // ignore
      }
      if (inFlightPromise) return inFlightPromise;
    }

    const req = (async () => {
      try {
        const snap = await getDoc(doc(db, SETTINGS_COLLECTION, SETTINGS_DOC));
        if (snap.exists()) {
          const normalized = normalizeSiteSettings(snap.data());
          this.saveLocalSettings(normalized);
          return normalized;
        }
        return this.getLocalSettings();
      } catch (err) {
        console.warn("Could not load site settings:", err);
        return this.getLocalSettings();
      } finally {
        inFlightPromise = null;
      }
    })();

    if (!forceRefresh) inFlightPromise = req;
    return req;
  },

  async saveSettings(nextSettings) {
    const normalized = normalizeSiteSettings(nextSettings);
    await setDoc(
      doc(db, SETTINGS_COLLECTION, SETTINGS_DOC),
      {
        ...normalized,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    this.saveLocalSettings(normalized);
    window.dispatchEvent(
      new CustomEvent("chemchamp-site-settings-updated", { detail: normalized })
    );
    return normalized;
  },
};

export function useSiteSettings() {
  const [settings, setSettings] = useState(() => siteSettingsService.getLocalSettings());

  useEffect(() => {
    let mounted = true;
    siteSettingsService.getSettings(false).then((data) => {
      if (mounted && data) setSettings(data);
    });
    const onUpdated = (e) => {
      if (mounted && e.detail) setSettings(e.detail);
    };
    window.addEventListener("chemchamp-site-settings-updated", onUpdated);
    return () => {
      mounted = false;
      window.removeEventListener("chemchamp-site-settings-updated", onUpdated);
    };
  }, []);

  return settings;
}
