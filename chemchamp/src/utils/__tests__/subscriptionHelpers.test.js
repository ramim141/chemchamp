import test from "node:test";
import assert from "node:assert/strict";
import {
  isUserActivePro,
  isUserProExpired,
  getUserProDaysLeft,
  computeStackedExpiryDate,
  getUserProBadgeMeta,
} from "../subscriptionHelpers.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const NOW = 1_700_000_000_000;

test("subscriptionHelpers: Free user is neither active PRO nor expired", () => {
  const freeUser = { isPro: false };
  assert.equal(isUserActivePro(freeUser, NOW), false);
  assert.equal(isUserProExpired(freeUser, NOW), false);
  assert.equal(getUserProDaysLeft(freeUser, NOW), 0);
  assert.equal(getUserProBadgeMeta(freeUser, NOW).state, "free");
});

test("subscriptionHelpers: Active PRO with future expiry", () => {
  const proUser = { isPro: true, proExpiresAt: NOW + 10 * DAY_MS };
  assert.equal(isUserActivePro(proUser, NOW), true);
  assert.equal(isUserProExpired(proUser, NOW), false);
  assert.equal(getUserProDaysLeft(proUser, NOW), 10);
  assert.equal(getUserProBadgeMeta(proUser, NOW).state, "active");
});

test("subscriptionHelpers: Expired PRO is NOT treated as active PRO", () => {
  const expiredUser = { isPro: true, proExpiresAt: NOW - 1000 };
  assert.equal(isUserActivePro(expiredUser, NOW), false);
  assert.equal(isUserProExpired(expiredUser, NOW), true);
  assert.equal(getUserProDaysLeft(expiredUser, NOW), 0);
  assert.equal(getUserProBadgeMeta(expiredUser, NOW).state, "expired");
});

test("subscriptionHelpers: Lifetime PRO without expiry stays active", () => {
  const lifetimeUser = { isPro: true, proExpiresAt: null };
  assert.equal(isUserActivePro(lifetimeUser, NOW), true);
  assert.equal(isUserProExpired(lifetimeUser, NOW), false);
  assert.equal(getUserProDaysLeft(lifetimeUser, NOW), null);
});

test("subscriptionHelpers: computeStackedExpiryDate stacks remaining days on renewal", () => {
  const activeUser = { isPro: true, proExpiresAt: NOW + 10 * DAY_MS };
  const stacked = computeStackedExpiryDate(activeUser, 30, NOW);
  assert.equal(stacked.getTime(), NOW + 40 * DAY_MS);

  const expiredUser = { isPro: true, proExpiresAt: NOW - 5 * DAY_MS };
  const fresh = computeStackedExpiryDate(expiredUser, 30, NOW);
  assert.equal(fresh.getTime(), NOW + 30 * DAY_MS);
});
