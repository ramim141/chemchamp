import React, { createContext, useContext, useEffect, useState, useRef, useMemo } from "react";
import { auth, db, googleProvider } from "../services/firebase";
import {
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile as updateAuthProfile,
} from "firebase/auth";
import { doc, getDoc, getDocFromServer, setDoc, onSnapshot, serverTimestamp } from "firebase/firestore";
import { AppInitialSkeleton } from "../components/common/SkeletonLoader";
import { contentVersionService } from "../services/contentVersionService";

const AuthContext = createContext();
const CACHE_KEY = "chemchamp_cached_profile";
const PENDING_SYNC_KEY = "chemchamp_pending_profile_sync";
const PROTECTED_USER_FIELDS = [
  "uid",
  "createdAt",
  "role",
  "isPro",
  "isBanned",
  "banReason",
  "proExpiresAt",
  "proPlanId",
  "proPlanName",
  "proPaused",
  "customAiDailyLimit",
  "customMonthlyDoubtsLimit",
  "adminProNote",
  "proHistory",
];

const PHONE_AUTH_DOMAIN = "phone.chemchamp.com";

const BN_TO_EN_DIGITS = {
  "০": "0",
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "৫": "5",
  "৬": "6",
  "৭": "7",
  "৮": "8",
  "৯": "9",
};

export function normalizeBdPhone(raw = "") {
  const en = String(raw || "")
    .trim()
    .replace(/[০-৯]/g, (d) => BN_TO_EN_DIGITS[d] || d)
    .replace(/[\s\-().+]/g, "");

  if (en.startsWith("880") && en.length === 13) return en.slice(2);
  if (en.startsWith("88") && en.length === 13) return en.slice(2);
  if (en.length === 10 && en.startsWith("1")) return `0${en}`;
  return en;
}

export function isValidBdPhone(raw = "") {
  return /^01[3-9]\d{8}$/.test(normalizeBdPhone(raw));
}

export function phoneToSyntheticEmail(raw = "") {
  const normalized = normalizeBdPhone(raw);
  return `${normalized}@${PHONE_AUTH_DOMAIN}`;
}

export function isSyntheticPhoneEmail(email = "") {
  return String(email || "").trim().toLowerCase().endsWith(`@${PHONE_AUTH_DOMAIN}`);
}

export function formatAccountIdentifier(email = "", phone = "") {
  const cleanEmail = String(email || "").trim();
  if (isSyntheticPhoneEmail(cleanEmail)) {
    const extracted = cleanEmail.split("@")[0];
    return phone || extracted;
  }
  return cleanEmail || phone || "N/A";
}

function stripProtectedFields(obj = {}) {
  if (!obj || typeof obj !== "object") return {};
  const cleaned = { ...obj };
  for (const key of PROTECTED_USER_FIELDS) {
    delete cleaned[key];
  }
  return cleaned;
}

function getFriendlyGoogleError(error) {
  if (!error) return "লগইন সম্পন্ন করা সম্ভব হয়নি। পুনরায় চেষ্টা করুন।";
  if (error.code === "auth/unauthorized-domain") {
    return "এই ডোমেইনটি Firebase Console-এ অথরাইজড করা নেই।";
  }
  if (error.code?.includes("requests-from-referer")) {
    return "API Key HTTP Referrer রেস্ট্রিকশনের কারণে এই ডোমেইন ব্লক আছে।";
  }
  if (error.code === "auth/network-request-failed") {
    return "ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না। নেটওয়ার্ক চেক করে আবার চেষ্টা করুন।";
  }
  if (error.code === "auth/operation-not-allowed") {
    return "Firebase Console-এ Google লগইন চালু করা নেই।";
  }
  if (error.code === "auth/account-exists-with-different-credential") {
    return "এই ইমেইল দিয়ে আগেই অন্য পদ্ধতিতে (ইমেইল ও পাসওয়ার্ড) একাউন্ট খোলা হয়েছে। অনুগ্রহ করে নিচে ইমেইল ও পাসওয়ার্ড দিয়ে লগইন করুন।";
  }
  if (error.code === "auth/popup-blocked") {
    return "ব্রাউজার পপ-আপ ব্লক করেছে। পপ-আপ Allow করুন অথবা Chrome/Safari ব্রাউজার ব্যবহার করুন।";
  }
  if (error.code === "auth/web-storage-unsupported") {
    return "আপনার ব্রাউজারে Cookies/Storage বন্ধ আছে। ব্রাউজার সেটিংস থেকে Cookies চালু করুন।";
  }
  if (error.code) {
    return `লগইন ব্যর্থ হয়েছে (${error.code})।`;
  }
  return "লগইন সম্পন্ন করা সম্ভব হয়নি। পুনরায় চেষ্টা করুন।";
}

export const getRpgRankInfo = (xp = 100) => {
  if (xp >= 1000) {
    return {
      level: 4,
      levelBn: "৪র্থ স্তর",
      title: "Nobel Laureate",
      nextTitle: "Max Rank 🏆",
      minXp: 1000,
      nextXp: 2000,
      color: "text-purple-400 border-purple-500/30 bg-purple-500/10",
      barColor: "from-purple-500 to-pink-500",
    };
  }
  if (xp >= 500) {
    return {
      level: 3,
      levelBn: "৩য় স্তর",
      title: "Reaction Master",
      nextTitle: "Nobel Laureate",
      minXp: 500,
      nextXp: 1000,
      color: "text-amber-400 border-amber-500/30 bg-amber-500/10",
      barColor: "from-amber-500 to-orange-400",
    };
  }
  if (xp >= 200) {
    return {
      level: 2,
      levelBn: "২য় স্তর",
      title: "Catalyst Trainee",
      nextTitle: "Reaction Master",
      minXp: 200,
      nextXp: 500,
      color: "text-teal-400 border-teal-500/30 bg-teal-500/10",
      barColor: "from-teal-500 to-emerald-400",
    };
  }
  return {
    level: 1,
    levelBn: "১ম স্তর",
    title: "Test Tube Novice",
    nextTitle: "Catalyst Trainee",
    minXp: 0,
    nextXp: 200,
    color: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
    barColor: "from-emerald-500 to-teal-400",
  };
};

export const AuthProvider = ({ children }) => {
  const [profile, setProfile] = useState(() => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });

  const [user, setUser] = useState(auth.currentUser || null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const clearAuthError = () => setAuthError("");

  const pendingUpdatesRef = useRef({});
  const flushTimerRef = useRef(null);
  const lastLeaderboardHashRef = useRef("");

  const syncPublicLeaderboardDoc = async (uid, sourceProfile) => {
    if (!uid || !sourceProfile) return;
    const payload = {
      uid,
      name: String(sourceProfile.name || sourceProfile.displayName || "কেমিস্ট্রি শিক্ষার্থী").slice(0, 80),
      college: String(sourceProfile.college || "").trim().slice(0, 100),
      photoURL: String(sourceProfile.photoURL || "").slice(0, 500),
      xp: Math.max(0, Math.min(1000000, Number(sourceProfile.gamification?.currentXP ?? 120) || 0)),
      streak: Math.max(0, Number(sourceProfile.streakCount || sourceProfile.gamification?.streakCount || 1) || 1),
      accuracy: Math.max(0, Math.min(100, Number(sourceProfile.stats?.accuracyRate ?? 85) || 85)),
      battlesWon: Math.max(0, Number(sourceProfile.stats?.battlesWon || 0) || 0),
      battlesPlayed: Math.max(0, Number(sourceProfile.stats?.battlesPlayed || 0) || 0),
    };
    const hash = JSON.stringify(payload);
    const storageKey = `chemchamp_lb_hash_${uid}`;
    try {
      if (hash === lastLeaderboardHashRef.current || localStorage.getItem(storageKey) === hash) {
        lastLeaderboardHashRef.current = hash;
        return;
      }
    } catch {}
    lastLeaderboardHashRef.current = hash;
    try {
      await setDoc(doc(db, "leaderboard", uid), { ...payload, updatedAt: serverTimestamp() }, { merge: true });
      try {
        localStorage.setItem(storageKey, hash);
      } catch {}
    } catch {
      // Non-critical public leaderboard sync
    }
  };

  const deepMerge = (target = {}, source = {}) => {
    const output = { ...target };
    for (const key of Object.keys(source)) {
      if (
        source[key] &&
        typeof source[key] === "object" &&
        !Array.isArray(source[key]) &&
        typeof target[key] === "object"
      ) {
        output[key] = deepMerge(target[key] || {}, source[key]);
      } else {
        output[key] = source[key];
      }
    }
    return output;
  };

  const flushPendingUpdates = async () => {
    const currentUid = auth.currentUser?.uid || user?.uid;
    if (!currentUid || !pendingUpdatesRef.current || Object.keys(pendingUpdatesRef.current).length === 0) {
      return;
    }
    const updates = stripProtectedFields({ ...pendingUpdatesRef.current });
    pendingUpdatesRef.current = {};
    if (flushTimerRef.current) {
      clearTimeout(flushTimerRef.current);
      flushTimerRef.current = null;
    }
    if (Object.keys(updates).length === 0) {
      localStorage.removeItem(PENDING_SYNC_KEY);
      return;
    }
    try {
      const userDocRef = doc(db, "users", currentUid);
      await setDoc(userDocRef, updates, { merge: true });
      localStorage.removeItem(PENDING_SYNC_KEY);
      if (
        updates.name !== undefined ||
        updates.college !== undefined ||
        updates.photoURL !== undefined ||
        updates.streakCount !== undefined ||
        updates.gamification !== undefined ||
        updates.stats !== undefined
      ) {
        syncPublicLeaderboardDoc(currentUid, deepMerge(profile || {}, updates));
      }
    } catch (err) {
      console.warn("Flush pending updates failed, restoring queue:", err);
      pendingUpdatesRef.current = deepMerge(updates, pendingUpdatesRef.current);
    }
  };

  const updateProfileState = (newProfile) => {
    setProfile(newProfile);
    try {
      if (newProfile) {
        localStorage.setItem(CACHE_KEY, JSON.stringify(newProfile));
      } else {
        localStorage.removeItem(CACHE_KEY);
      }
    } catch (e) {
      console.warn("Could not cache profile:", e);
    }
  };

  // অফলাইনে থাকা ডেটা অনলাইনে এলে ব্যাকগ্রাউন্ডে অটো-সিঙ্ক করা (Module 6: Background Auto-Sync)
  useEffect(() => {
    const syncPendingOfflineData = async () => {
      if (!navigator.onLine || !auth.currentUser) return;
      try {
        const pendingRaw = localStorage.getItem(PENDING_SYNC_KEY);
        if (!pendingRaw) return;
        const pendingData = JSON.parse(pendingRaw);
        if (pendingData && pendingData.uid === auth.currentUser.uid) {
          const safePayload = stripProtectedFields(pendingData.payload);
          if (Object.keys(safePayload).length > 0) {
            const userDocRef = doc(db, "users", auth.currentUser.uid);
            await setDoc(userDocRef, safePayload, { merge: true });
          }
          localStorage.removeItem(PENDING_SYNC_KEY);
        }
      } catch (err) {
        console.warn("Background auto-sync warning:", err);
      }
    };

    window.addEventListener("online", syncPendingOfflineData);
    syncPendingOfflineData();
    contentVersionService.checkAndSyncVersion();

    const handleFlushOnExit = () => {
      flushPendingUpdates();
    };
    window.addEventListener("pagehide", handleFlushOnExit);
    window.addEventListener("beforeunload", handleFlushOnExit);
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        handleFlushOnExit();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("online", syncPendingOfflineData);
      window.removeEventListener("pagehide", handleFlushOnExit);
      window.removeEventListener("beforeunload", handleFlushOnExit);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [user]);

  // ইউজার প্রোফাইল লোকাল ও ফায়ারস্টোরে অপ্টিমাইজড ডিবাউন্সড ব্যাচ রাইট (30s)
  const syncUserProfile = async (partialUpdate, immediate = false) => {
    const merged = {
      ...(profile || {}),
      ...partialUpdate,
      preferences: {
        ...(profile?.preferences || {}),
        ...(partialUpdate?.preferences || {}),
      },
      gamification: {
        ...(profile?.gamification || {}),
        ...(partialUpdate?.gamification || {}),
      },
      stats: {
        ...(profile?.stats || {}),
        ...(partialUpdate?.stats || {}),
      },
    };

    // RPG Level auto-update based on currentXP
    const xp = merged.gamification?.currentXP ?? 100;
    const rankInfo = getRpgRankInfo(xp);
    merged.gamification.level = rankInfo.level;
    merged.gamification.rankTitle = rankInfo.title;
    if (merged.gamification.streakCount !== undefined) {
      merged.streakCount = merged.gamification.streakCount;
    } else if (merged.streakCount !== undefined) {
      merged.gamification.streakCount = merged.streakCount;
    }

    // Update React state & localStorage cache instantly for 0ms UI feedback
    updateProfileState(merged);

    if (user?.uid) {
      // Accumulate into pending batch
      pendingUpdatesRef.current = deepMerge(pendingUpdatesRef.current, partialUpdate);

      // Save to localStorage immediately so zero data is lost even on crash
      try {
        localStorage.setItem(
          PENDING_SYNC_KEY,
          JSON.stringify({ uid: user.uid, payload: pendingUpdatesRef.current, timestamp: Date.now() })
        );
      } catch {}

      if (immediate) {
        await flushPendingUpdates();
      } else {
        // Debounce: flush every 30 seconds
        if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
        flushTimerRef.current = setTimeout(() => {
          flushPendingUpdates();
        }, 30000); // 30s batch window
      }
    }
    return merged;
  };

  useEffect(() => {
    let isMounted = true;
    let unsubscribeProfile = null;

    const safetyTimer = setTimeout(() => {
      if (isMounted) setLoading(false);
    }, 2500);

    getRedirectResult(auth).catch((err) => {
      console.warn("Redirect result check:", err);
      if (isMounted && err?.code) {
        setAuthError(getFriendlyGoogleError(err));
      }
    });

    const normalizeProfileDoc = (data, currentUser, todayStr) => {
      const authEmail = (currentUser?.email || "").trim().toLowerCase();
      return {
        ...data,
        uid: currentUser.uid,
        role: String(data.role || "student").trim().toLowerCase(),
        email: (data.email || authEmail || "").trim().toLowerCase(),
        streakCount: data.streakCount || data.gamification?.streakCount || 1,
        gamification: {
          currentXP: 120,
          level: 1,
          streakCount: data.streakCount || 1,
          lastActiveDate: todayStr,
          ...(data.gamification || {}),
        },
        stats: {
          totalSolvedMCQ: 0,
          accuracyRate: 88,
          totalStudyMinutes: 20,
          ...(data.stats || {}),
        },
        preferences: {
          target: "HSC_26",
          paper: "both",
          dailyGoalMinutes: 45,
          deadlineDays: 90,
          lowBandwidthMode: false,
          ...(data.preferences || {}),
        },
      };
    };

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!isMounted) return;

      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = null;
      }

      if (currentUser) {
        setUser(currentUser);
        setProfileLoading(true);
        setAuthError("");
        // Clear any stale cached profile belonging to a different user so AdminRoute never sees wrong role
        setProfile((prev) => (prev && prev.uid === currentUser.uid ? prev : null));
        const todayStr = new Date().toISOString().split("T")[0];
        const userDocRef = doc(db, "users", currentUser.uid);
        let initializedMissingDoc = false;

        const createInitialProfileIfMissing = async () => {
          if (!isMounted || initializedMissingDoc) return;
          initializedMissingDoc = true;

          // Double-check server before creating initial profile so an existing admin role is NEVER overwritten
          try {
            const verifySnap = await getDocFromServer(userDocRef);
            if (!isMounted) return;
            if (verifySnap.exists()) {
              updateProfileState(normalizeProfileDoc(verifySnap.data(), currentUser, todayStr));
              setProfileLoading(false);
              setLoading(false);
              return;
            }
          } catch (verifyErr) {
            console.warn("Server profile verification failed:", verifyErr);
            initializedMissingDoc = false;
            try {
              const cachedSnap = await getDoc(userDocRef);
              if (isMounted && cachedSnap.exists()) {
                updateProfileState(normalizeProfileDoc(cachedSnap.data(), currentUser, todayStr));
                setProfileLoading(false);
                setLoading(false);
                return;
              }
            } catch {}
            if (isMounted) {
              setAuthError("সার্ভারের সাথে সংযোগ করতে সমস্যা হচ্ছে। ইন্টারনেট চেক করে আবার চেষ্টা করুন।");
              setProfileLoading(false);
              setLoading(false);
            }
            return;
          }

          const initialProfile = {
            uid: currentUser.uid,
            name: currentUser.displayName || "কেমিস্ট্রি শিক্ষার্থী",
            email: (currentUser.email || "").trim().toLowerCase(),
            photoURL: currentUser.photoURL || "",
            role: "student",
            onboardingCompleted: false,
            streakCount: 1,
            gamification: {
              currentXP: 120,
              level: 1,
              streakCount: 1,
              lastActiveDate: todayStr,
            },
            stats: {
              totalSolvedMCQ: 0,
              accuracyRate: 88,
              totalStudyMinutes: 20,
            },
            preferences: {
              target: "HSC_26",
              paper: "both",
              dailyGoalMinutes: 45,
              deadlineDays: 90,
              lowBandwidthMode: false,
            },
            createdAt: serverTimestamp(),
            lastActiveDate: todayStr,
          };
          try {
            await setDoc(userDocRef, initialProfile);
            if (isMounted) updateProfileState(initialProfile);
          } catch (writeErr) {
            console.warn("Initial profile write error:", writeErr);
            if (isMounted) updateProfileState(initialProfile);
          } finally {
            if (isMounted) {
              setProfileLoading(false);
              setLoading(false);
            }
          }
        };

        // Real-time listener with includeMetadataChanges so cache-miss -> server-miss transitions always fire
        unsubscribeProfile = onSnapshot(
          userDocRef,
          { includeMetadataChanges: true },
          async (docSnap) => {
            if (!isMounted) return;
            if (docSnap.exists()) {
              const data = docSnap.data();
              const normalized = normalizeProfileDoc(data, currentUser, todayStr);
              updateProfileState(normalized);
              syncPublicLeaderboardDoc(currentUser.uid, normalized);

              // Backfill missing/non-lowercase email on user's own doc so email lookups always succeed
              const authEmail = (currentUser.email || "").trim().toLowerCase();
              if (authEmail && data.email !== authEmail) {
                setDoc(userDocRef, { email: authEmail }, { merge: true }).catch(() => {});
              }
              setProfileLoading(false);
              setLoading(false);
            } else {
              // NEVER create a student profile from a local cache miss — wait for server confirmation!
              if (docSnap.metadata?.fromCache) {
                return;
              }
              await createInitialProfileIfMissing();
            }
          },
          async (err) => {
            console.warn("Firestore profile snapshot error:", err);
            try {
              const snap = await getDocFromServer(userDocRef).catch(() => getDoc(userDocRef));
              if (isMounted && snap.exists()) {
                updateProfileState(normalizeProfileDoc(snap.data(), currentUser, todayStr));
                setProfileLoading(false);
                setLoading(false);
                return;
              }
            } catch {}
            const fallback = {
              uid: currentUser.uid,
              name: currentUser.displayName || "ব্যবহারকারী",
              email: (currentUser.email || "").trim().toLowerCase(),
              role: "student",
              onboardingCompleted: false,
              streakCount: 1,
              gamification: { currentXP: 120, level: 1, streakCount: 1 },
              stats: { totalSolvedMCQ: 0, accuracyRate: 88, totalStudyMinutes: 20 },
              preferences: {
                target: "HSC_26",
                paper: "both",
                dailyGoalMinutes: 45,
                deadlineDays: 90,
                lowBandwidthMode: false,
              },
            };
            if (isMounted) {
              updateProfileState(fallback);
              setProfileLoading(false);
              setLoading(false);
            }
          }
        );

        // Note: onSnapshot with { includeMetadataChanges: true } already delivers the
        // authoritative server snapshot (fromCache: false) without a duplicate getDocFromServer read.
      } else {
        setUser(null);
        setProfile(null);
        setProfileLoading(false);
        localStorage.removeItem(CACHE_KEY);
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
      clearTimeout(safetyTimer);
      if (unsubscribeProfile) unsubscribeProfile();
      unsubscribe();
    };
  }, []);

  const loginWithGoogle = async (preferRedirect = false) => {
    setAuthError("");
    try {
      if (preferRedirect) {
        await signInWithRedirect(auth, googleProvider);
        return { success: true };
      }

      const result = await signInWithPopup(auth, googleProvider);
      return { success: true, user: result.user };
    } catch (error) {
      console.warn("Popup blocked or COOP issue, falling back to Redirect:", error);

      if (error.code === "auth/popup-closed-by-user") {
        return { success: false, cancelled: true, message: "" };
      }

      if (
        error.code === "auth/popup-blocked" ||
        error.code === "auth/cancelled-popup-request" ||
        error.message?.includes("Cross-Origin-Opener-Policy")
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return { success: true };
        } catch (redirErr) {
          console.error("Redirect fallback error:", redirErr);
          return { success: false, error: redirErr, message: getFriendlyGoogleError(redirErr) };
        }
      }

      return { success: false, error, message: getFriendlyGoogleError(error) };
    }
  };

  const loginWithEmail = async (email, password) => {
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      return { success: true, user: result.user };
    } catch (error) {
      console.error("Email login error:", error);
      let message = "ইমেইল বা পাসওয়ার্ড ভুল হয়েছে।";
      if (error.code === "auth/user-not-found") message = "এই ইমেইলে কোনো একাউন্ট পাওয়া যায়নি।";
      else if (error.code === "auth/wrong-password") message = "ভুল পাসওয়ার্ড দিয়েছেন।";
      else if (error.code === "auth/invalid-credential") message = "ইমেইল বা পাসওয়ার্ড সঠিক নয়।";
      else if (error.code?.includes("requests-from-referer"))
        message = "API Key HTTP Referrer রেস্ট্রিকশনের কারণে এই ডোমেইন (localhost) ব্লক আছে। Google Cloud Console-এ http://localhost:5173/* যোগ করুন।";
      else if (error.code === "auth/operation-not-allowed")
        message = "Firebase Console-এ Email/Password লগইন চালু করা নেই।";
      else if (error.code === "auth/network-request-failed")
        message = "ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না। নেটওয়ার্ক চেক করে আবার চেষ্টা করুন।";
      else if (error.code === "auth/too-many-requests")
        message = "অতিরিক্ত চেষ্টার কারণে সাময়িকভাবে ব্লক করা হয়েছে। কিছুক্ষণ পর চেষ্টা করুন।";
      else if (error.code)
        message = `লগইন ব্যর্থ হয়েছে (${error.code})।`;
      return { success: false, message };
    }
  };

  const signupWithEmail = async (name, email, password) => {
    setAuthError("");
    try {
      const cleanName = name.trim();
      const result = await createUserWithEmailAndPassword(auth, email, password);
      await updateAuthProfile(result.user, { displayName: cleanName });
      if (cleanName) {
        setDoc(doc(db, "users", result.user.uid), { name: cleanName }, { merge: true }).catch(() => {});
      }
      return { success: true, user: result.user };
    } catch (error) {
      console.error("Email signup error:", error);
      let message = "রেজিস্ট্রেশন ব্যর্থ হয়েছে।";
      if (error.code === "auth/email-already-in-use")
        message = "এই ইমেইল দিয়ে ইতিপূর্বে একাউন্ট খোলা হয়েছে।";
      else if (error.code === "auth/weak-password") message = "পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।";
      else if (error.code?.includes("requests-from-referer"))
        message = "API Key HTTP Referrer রেস্ট্রিকশনের কারণে এই ডোমেইন (localhost) ব্লক আছে। Google Cloud Console-এ http://localhost:5173/* যোগ করুন।";
      else if (error.code === "auth/operation-not-allowed")
        message = "Firebase Console-এ Email/Password লগইন চালু করা নেই।";
      else if (error.code === "auth/network-request-failed")
        message = "ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না।";
      else if (error.code)
        message = `রেজিস্ট্রেশন ব্যর্থ হয়েছে (${error.code})।`;
      return { success: false, message };
    }
  };

  const loginWithPhone = async (phone, password) => {
    const normalized = normalizeBdPhone(phone);
    if (!isValidBdPhone(normalized)) {
      return {
        success: false,
        message: "সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর লিখুন (যেমন: 017XXXXXXXX)।",
      };
    }
    try {
      const result = await signInWithEmailAndPassword(
        auth,
        phoneToSyntheticEmail(normalized),
        password
      );
      return { success: true, user: result.user };
    } catch (error) {
      console.error("Phone login error:", error);
      let message = "মোবাইল নম্বর বা পাসওয়ার্ড ভুল হয়েছে।";
      if (error.code === "auth/user-not-found")
        message = "এই মোবাইল নম্বরে কোনো একাউন্ট পাওয়া যায়নি। নতুন একাউন্ট তৈরি করুন।";
      else if (error.code === "auth/wrong-password")
        message = "ভুল পাসওয়ার্ড দিয়েছেন।";
      else if (error.code === "auth/invalid-credential")
        message = "মোবাইল নম্বর বা পাসওয়ার্ড সঠিক নয়।";
      else if (error.code === "auth/operation-not-allowed")
        message = "Firebase Console-এ Email/Password লগইন চালু করা নেই।";
      else if (error.code === "auth/network-request-failed")
        message = "ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না। নেটওয়ার্ক চেক করে আবার চেষ্টা করুন।";
      else if (error.code === "auth/too-many-requests")
        message = "অতিরিক্ত চেষ্টার কারণে সাময়িকভাবে ব্লক করা হয়েছে। কিছুক্ষণ পর চেষ্টা করুন।";
      else if (error.code)
        message = `লগইন ব্যর্থ হয়েছে (${error.code})।`;
      return { success: false, message };
    }
  };

  const signupWithPhone = async (name, phone, password) => {
    setAuthError("");
    const cleanName = String(name || "").trim();
    const normalized = normalizeBdPhone(phone);
    if (!cleanName) {
      return { success: false, message: "দয়া করে আপনার নাম লিখুন।" };
    }
    if (!isValidBdPhone(normalized)) {
      return {
        success: false,
        message: "সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর লিখুন (যেমন: 017XXXXXXXX)।",
      };
    }
    if (!password || password.length < 6) {
      return { success: false, message: "পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।" };
    }
    try {
      const syntheticEmail = phoneToSyntheticEmail(normalized);
      const result = await createUserWithEmailAndPassword(auth, syntheticEmail, password);
      await updateAuthProfile(result.user, { displayName: cleanName });
      setDoc(
        doc(db, "users", result.user.uid),
        {
          name: cleanName,
          phone: normalized,
          authMethod: "phone",
        },
        { merge: true }
      ).catch(() => {});
      return { success: true, user: result.user };
    } catch (error) {
      console.error("Phone signup error:", error);
      let message = "রেজিস্ট্রেশন ব্যর্থ হয়েছে।";
      if (error.code === "auth/email-already-in-use")
        message = "এই মোবাইল নম্বর দিয়ে ইতিপূর্বে একাউন্ট খোলা হয়েছে। লগইন করুন।";
      else if (error.code === "auth/weak-password")
        message = "পাসওয়ার্ড অন্তত ৬ অক্ষরের হতে হবে।";
      else if (error.code === "auth/operation-not-allowed")
        message = "Firebase Console-এ Email/Password লগইন চালু করা নেই।";
      else if (error.code === "auth/network-request-failed")
        message = "ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না।";
      else if (error.code)
        message = `রেজিস্ট্রেশন ব্যর্থ হয়েছে (${error.code})।`;
      return { success: false, message };
    }
  };

  const resetPassword = async (email) => {
    const cleanEmail = email?.trim();
    if (!cleanEmail) {
      return { success: false, message: "অনুগ্রহ করে আপনার ইমেইল ঠিকানা লিখুন।" };
    }
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      return {
        success: true,
        message: "পাসওয়ার্ড রিসেট লিংক আপনার ইমেইলে পাঠানো হয়েছে। ইনবক্স (বা স্প্যাম ফোল্ডার) চেক করুন।",
      };
    } catch (error) {
      let message = "রিসেট লিংক পাঠানো সম্ভব হয়নি। পুনরায় চেষ্টা করুন।";
      if (error.code === "auth/user-not-found") message = "এই ইমেইলে কোনো একাউন্ট পাওয়া যায়নি।";
      if (error.code === "auth/invalid-email") message = "সঠিক ইমেইল ঠিকানা প্রদান করুন।";
      if (error.code === "auth/too-many-requests")
        message = "অতিরিক্ত চেষ্টার কারণে সাময়িকভাবে ব্লক করা হয়েছে। কিছুক্ষণ পর চেষ্টা করুন।";
      return { success: false, message };
    }
  };

  const logout = async () => {
    try {
      await flushPendingUpdates();
      await signOut(auth);
      setUser(null);
      setProfile(null);
      localStorage.removeItem(CACHE_KEY);
    } catch (err) {
      console.error("Logout Error:", err);
    }
  };

  const isAdmin = ["admin", "super_admin"].includes(profile?.role);

  const authValue = useMemo(
    () => ({
      user,
      profile,
      isAdmin,
      loading,
      profileLoading,
      authError,
      clearAuthError,
      setProfile: updateProfileState,
      syncUserProfile,
      loginWithGoogle,
      loginWithEmail,
      signupWithEmail,
      loginWithPhone,
      signupWithPhone,
      resetPassword,
      logout,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, profile, isAdmin, loading, profileLoading, authError]
  );

  return (
    <AuthContext.Provider value={authValue}>
      {loading ? (
        <AppInitialSkeleton />
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
