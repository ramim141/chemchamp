/**
 * Single source of truth for PRO / Expired / Trial / Free subscription status
 * shared across Student UI, SubscriptionContext, Admin CRM, and Admin Analytics.
 */

export function parseTimestampMillis(val) {
  if (!val) return null;
  if (typeof val === "number") return Number.isFinite(val) ? val : null;
  if (val instanceof Date) {
    const t = val.getTime();
    return Number.isNaN(t) ? null : t;
  }
  if (typeof val?.toMillis === "function") return val.toMillis();
  if (typeof val?.seconds === "number") return val.seconds * 1000;
  if (typeof val?._seconds === "number") return val._seconds * 1000;
  if (typeof val === "string") {
    const parsed = Date.parse(val);
    return Number.isNaN(parsed) ? null : parsed;
  }
  return null;
}

function hasProFlag(userObj) {
  return userObj?.isPro === true || userObj?.isPro === "true";
}

/**
 * Returns true if the user's PRO is currently paused by admin.
 */
export function isUserProPaused(userObj) {
  return hasProFlag(userObj) && Boolean(userObj?.proPaused);
}

/**
 * Returns true ONLY if the user has isPro === true, is NOT paused, AND their proExpiresAt (if set) is in the future.
 */
export function isUserActivePro(userObj, now = Date.now()) {
  if (!hasProFlag(userObj)) return false;
  if (userObj?.proPaused) return false;
  const expiresMs = parseTimestampMillis(userObj.proExpiresAt);
  if (!expiresMs) return true; // Lifetime / manual PRO without expiry
  return expiresMs > now;
}

/**
 * Returns true if the user previously had isPro === true, but proExpiresAt is now in the past.
 */
export function isUserProExpired(userObj, now = Date.now()) {
  if (!hasProFlag(userObj)) return false;
  const expiresMs = parseTimestampMillis(userObj.proExpiresAt);
  if (!expiresMs) return false;
  return expiresMs <= now;
}

/**
 * Remaining whole days of PRO access (null if lifetime/no expiry, 0 if expired or free).
 */
export function getUserProDaysLeft(userObj, now = Date.now()) {
  if (!hasProFlag(userObj)) return 0;
  const expiresMs = parseTimestampMillis(userObj.proExpiresAt);
  if (!expiresMs) return null; // Lifetime
  if (expiresMs <= now) return 0;
  return Math.max(1, Math.ceil((expiresMs - now) / (24 * 60 * 60 * 1000)));
}

/**
 * Computes the next expiry Date when granting or extending PRO by `durationDays`.
 * If the user already has an active unexpired PRO, stacks/extends on top of it so no paid days are lost!
 */
export function computeStackedExpiryDate(existingUserObj, durationDays, now = Date.now()) {
  const days = Math.max(1, Math.floor(Number(durationDays) || 30));
  const existingExpiresMs = hasProFlag(existingUserObj)
    ? parseTimestampMillis(existingUserObj.proExpiresAt)
    : null;
  const baseMs =
    existingExpiresMs && existingExpiresMs > now ? existingExpiresMs : now;
  return new Date(baseMs + days * 24 * 60 * 60 * 1000);
}

/**
 * Structured badge/status summary for Admin CRM tables & Profile views.
 */
export function getUserProBadgeMeta(userObj, now = Date.now()) {
  if (isUserProPaused(userObj)) {
    return {
      state: "paused",
      label: "PRO পজড (বিরতি)",
      daysLeft: getUserProDaysLeft(userObj, now),
      planName: userObj.proPlanName || "Paused PRO",
    };
  }
  if (isUserActivePro(userObj, now)) {
    const daysLeft = getUserProDaysLeft(userObj, now);
    return {
      state: "active",
      label: daysLeft === null ? "PRO (Lifetime)" : `PRO (${daysLeft} দিন)`,
      daysLeft,
      planName: userObj.proPlanName || "ChemChamp PRO",
    };
  }
  if (isUserProExpired(userObj, now)) {
    return {
      state: "expired",
      label: "PRO মেয়াদোত্তীর্ণ",
      daysLeft: 0,
      planName: userObj.proPlanName || "Expired PRO",
    };
  }
  return {
    state: "free",
    label: "Free User",
    daysLeft: 0,
    planName: "Free",
  };
}
