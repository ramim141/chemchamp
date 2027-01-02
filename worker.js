// Cloudflare Worker entrypoint for ChemChamp (Static Assets + /api/ai-tutor)
// Handles /api/ai-tutor securely on Cloudflare's edge using env secrets
// (OPENROUTER_API_KEY primary, optional GEMINI_API_KEY & GROQ_API_KEY fallbacks).

const OPENROUTER_CHAT_URL = "https://openrouter.ai/api/v1/chat/completions";
const GEMINI_INTERACTIONS_URL = "https://generativelanguage.googleapis.com/v1/interactions";
const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";

const MAX_QUESTION_CHARS = 1500;
const PROVIDER_TIMEOUT_MS = 22000;

const burstMap = new Map();
const dailyQuotaMap = new Map();
const uploadBurstMap = new Map();
const signupIpBurstMap = new Map();
const signupIpDailyMap = new Map();
const BURST_WINDOW_MS = 60 * 1000;
const SIGNUP_BURST_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const SIGNUP_DAILY_WINDOW_MS = 24 * 60 * 60 * 1000; // 24 hours
const MAX_REQ_PER_MINUTE = 6;
const MAX_UPLOADS_PER_MINUTE = 5;
const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const DEFAULT_TURNSTILE_HOSTNAMES = [
  "chemchamp.com",
  "www.chemchamp.com",
  "chemchamp.ahmedramim538.workers.dev",
];
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const SYSTEM_INSTRUCTION = `তুমি ChemChamp-এর অভিজ্ঞ HSC ও এডমিশন (BUET, DMC, DU) কেমিস্ট্রি টিউটর।
তোমার কাজ হলো শিক্ষার্থীদের রসায়নের যেকোনো প্রশ্নের নির্ভুল, সংক্ষিপ্ত এবং সহজবোধ্য সমাধান দেওয়া।

নিয়মাবলি:
1. সহজ ও শুদ্ধ বাংলায় উত্তর দাও (প্রয়োজনীয় বৈজ্ঞানিক পরিভাষা ও সংকেত ইংরেজিতে রাখতে পারো)।
2. রাসায়নিক সমীকরণ, গাণিতিক সূত্র ও ধাপগুলো পরিষ্কারভাবে LaTeX ডিলিমিটার ($...$ বা $$...$$) দিয়ে লেখো।
3. প্রথমে ২-৩ লাইনে মূল কনসেপ্ট/সূত্র বলো, তারপর ধাপে ধাপে সমাধান দেখাও এবং শেষে ১ লাইনে "পরীক্ষার শর্টকাট / মনে রাখার টিপস" দাও।
4. যদি প্রশ্নটি রসায়নের বাইরের বা অপ্রাসঙ্গিক হয়, বিনয়ের সাথে জানাও যে তুমি শুধুমাত্র HSC ও এডমিশন রসায়নের প্রশ্নের উত্তর দাও।
5. উত্তর অযথা লম্বা করবে না — স্পষ্ট, নির্ভুল ও বোর্ড/এডমিশন স্ট্যান্ডার্ড রাখো।`;

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function checkBurstLimit(uid, map = burstMap, maxReq = MAX_REQ_PER_MINUTE) {
  const now = Date.now();
  const entry = map.get(uid);
  if (!entry || now - entry.windowStart > BURST_WINDOW_MS) {
    map.set(uid, { windowStart: now, count: 1 });
    return true;
  }
  if (entry.count >= maxReq) return false;
  entry.count += 1;
  return true;
}

function getTodayUtcKey() {
  return new Date().toISOString().split("T")[0];
}

function parseFirestoreValue(val) {
  if (!val || typeof val !== "object") return undefined;
  if ("booleanValue" in val) return Boolean(val.booleanValue);
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("stringValue" in val) return String(val.stringValue);
  if ("timestampValue" in val) {
    const ms = Date.parse(val.timestampValue);
    return Number.isNaN(ms) ? null : ms;
  }
  if ("nullValue" in val) return null;
  if ("mapValue" in val) {
    const fields = val.mapValue?.fields || {};
    const out = {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = parseFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

async function fetchUserAccessFromFirestore(uid, idToken, projectId) {
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      projectId
    )}/databases/(default)/documents/users/${encodeURIComponent(uid)}`;
    const resp = await fetchWithTimeout(
      url,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
      },
      6000
    );
    if (!resp.ok) return null;
    const docData = await resp.json();
    const fields = docData?.fields || {};
    const parsed = {};
    for (const [k, v] of Object.entries(fields)) {
      parsed[k] = parseFirestoreValue(v);
    }
    return parsed;
  } catch {
    return null;
  }
}

function evaluateServerAiEntitlement(userDoc, env) {
  const freeLimit = Math.max(1, Number(env.AI_FREE_DAILY_LIMIT || 2) || 2);
  const proLimit = Math.max(1, Number(env.AI_PRO_DAILY_LIMIT || 5) || 5);
  const trialDays = Math.max(0, Number(env.FREE_TRIAL_DAYS || 3) || 3);

  if (!userDoc) {
    return { banned: false, isUnlimited: false, dailyLimit: freeLimit, firestoreUsedToday: 0 };
  }

  const role = String(userDoc.role || "student").toLowerCase();
  if (userDoc.isBanned === true) {
    return { banned: true, isUnlimited: false, dailyLimit: 0, firestoreUsedToday: 0 };
  }
  if (role === "admin" || role === "super_admin") {
    return { banned: false, isUnlimited: true, dailyLimit: 999, firestoreUsedToday: 0 };
  }

  const now = Date.now();
  const hasProFlag = userDoc.isPro === true || userDoc.isPro === "true";
  const proPaused = Boolean(userDoc.proPaused);
  const expiresMs = typeof userDoc.proExpiresAt === "number" ? userDoc.proExpiresAt : null;
  const isPaidPro = hasProFlag && !proPaused && (!expiresMs || expiresMs > now);

  const createdAtMs = typeof userDoc.createdAt === "number" ? userDoc.createdAt : null;
  const isTrial =
    !isPaidPro &&
    !hasProFlag &&
    trialDays > 0 &&
    Boolean(createdAtMs) &&
    createdAtMs + trialDays * 24 * 60 * 60 * 1000 > now;

  const customLimit =
    Number.isFinite(Number(userDoc.customAiDailyLimit)) && Number(userDoc.customAiDailyLimit) > 0
      ? Math.floor(Number(userDoc.customAiDailyLimit))
      : null;

  const dailyLimit = customLimit || (isPaidPro || isTrial ? proLimit : freeLimit);
  const todayKey = getTodayUtcKey();
  const firestoreUsedToday = Number(userDoc?.usage?.dailyAiDoubts?.[todayKey] || 0) || 0;

  return { banned: false, isUnlimited: false, dailyLimit, firestoreUsedToday };
}

async function fetchWithTimeout(url, options, timeoutMs = PROVIDER_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

const FIREBASE_JWKS_URL =
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
const DEFAULT_FIREBASE_PROJECT_ID = "chemchamp-8a217";
let jwksCache = { keys: null, expiresAt: 0 };

function base64UrlToUint8Array(base64Url) {
  const normalized = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeJwtJsonPart(part) {
  const bytes = base64UrlToUint8Array(part);
  return JSON.parse(new TextDecoder().decode(bytes));
}

async function getFirebaseJwks() {
  const now = Date.now();
  if (jwksCache.keys && now < jwksCache.expiresAt) {
    return jwksCache.keys;
  }
  const resp = await fetchWithTimeout(FIREBASE_JWKS_URL, { method: "GET" }, 10000);
  if (!resp.ok) {
    throw new Error(`JWKS fetch failed: HTTP ${resp.status}`);
  }
  const data = await resp.json();
  if (!Array.isArray(data?.keys) || data.keys.length === 0) {
    throw new Error("JWKS payload missing keys");
  }
  const cacheControl = resp.headers.get("cache-control") || "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Math.max(60, Math.min(Number(maxAgeMatch[1]), 86400)) : 3600;
  jwksCache = { keys: data.keys, expiresAt: now + maxAgeSec * 1000 };
  return data.keys;
}

async function verifyFirebaseJwt(idToken, projectId) {
  const parts = String(idToken || "").split(".");
  if (parts.length !== 3) return { verified: false, invalid: true, uid: null };

  const [headerB64, payloadB64, sigB64] = parts;
  let header;
  let payload;
  try {
    header = decodeJwtJsonPart(headerB64);
    payload = decodeJwtJsonPart(payloadB64);
  } catch {
    return { verified: false, invalid: true, uid: null };
  }

  if (header?.alg !== "RS256" || typeof header?.kid !== "string" || !header.kid) {
    return { verified: false, invalid: true, uid: null };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIss = `https://securetoken.google.com/${projectId}`;
  if (
    payload?.aud !== projectId ||
    payload?.iss !== expectedIss ||
    typeof payload?.sub !== "string" ||
    !payload.sub.trim() ||
    payload.sub.length > 128 ||
    typeof payload?.exp !== "number" ||
    payload.exp <= nowSec ||
    typeof payload?.iat !== "number" ||
    payload.iat > nowSec + 300
  ) {
    return { verified: false, invalid: true, uid: null };
  }

  const keys = await getFirebaseJwks();
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) {
    // Key rotation: invalidate cache once and retry
    jwksCache = { keys: null, expiresAt: 0 };
    const refreshedKeys = await getFirebaseJwks();
    const refreshedJwk = refreshedKeys.find((k) => k.kid === header.kid);
    if (!refreshedJwk) return { verified: false, invalid: true, uid: null };
    const cryptoKey = await crypto.subtle.importKey(
      "jwk",
      refreshedJwk,
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"]
    );
    const ok = await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      cryptoKey,
      base64UrlToUint8Array(sigB64),
      new TextEncoder().encode(`${headerB64}.${payloadB64}`)
    );
    if (!ok) return { verified: false, invalid: true, uid: null };
    return { verified: true, uid: payload.sub, email: payload.email || "" };
  }

  const cryptoKey = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"]
  );
  const ok = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    base64UrlToUint8Array(sigB64),
    new TextEncoder().encode(`${headerB64}.${payloadB64}`)
  );
  if (!ok) return { verified: false, invalid: true, uid: null };
  return { verified: true, uid: payload.sub, email: payload.email || "" };
}

async function verifyFirebaseToken(idToken, env) {
  const projectId = String(
    env.FIREBASE_PROJECT_ID || env.VITE_FIREBASE_PROJECT_ID || DEFAULT_FIREBASE_PROJECT_ID
  ).trim();

  if (projectId) {
    try {
      const jwtResult = await verifyFirebaseJwt(idToken, projectId);
      if (jwtResult.verified) return jwtResult;
    } catch (err) {
      console.error("Firebase JWT verification error:", err?.message || err);
    }
  }

  const firebaseApiKey = String(env.FIREBASE_API_KEY || env.VITE_FIREBASE_API_KEY || "").trim();
  if (!firebaseApiKey) {
    return projectId
      ? { verified: false, invalid: true, uid: null }
      : { verified: false, misconfigured: true, uid: null };
  }

  try {
    const referer = String(env.VITE_SITE_URL || "https://chemchamp.com").trim();
    const resp = await fetchWithTimeout(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Referer: referer,
        },
        body: JSON.stringify({ idToken }),
      },
      10000
    );
    if (!resp.ok) {
      const errText = await resp.text().catch(() => "");
      console.error(`Firebase accounts:lookup failed HTTP ${resp.status}:`, errText.slice(0, 300));
      return { verified: false, invalid: true, uid: null };
    }
    const data = await resp.json();
    const account = data?.users?.[0];
    if (!account?.localId) return { verified: false, invalid: true, uid: null };
    return { verified: true, uid: account.localId, email: account.email || "" };
  } catch (err) {
    console.error("Firebase accounts:lookup exception:", err?.message || err);
    return { verified: false, invalid: true, uid: null };
  }
}

function extractGeminiAnswer(payload) {
  if (!payload || typeof payload !== "object") return "";
  if (typeof payload.output_text === "string" && payload.output_text.trim()) {
    return payload.output_text.trim();
  }
  if (Array.isArray(payload.outputs)) {
    const texts = payload.outputs
      .filter((item) => item?.type === "text" && typeof item.text === "string")
      .map((item) => item.text.trim())
      .filter(Boolean);
    if (texts.length > 0) return texts.join("\n\n");
  }
  if (Array.isArray(payload.steps)) {
    const parts = [];
    for (const step of payload.steps) {
      if (step?.type !== "model_output" || !Array.isArray(step.content)) continue;
      for (const item of step.content) {
        if (item?.type === "text" && typeof item.text === "string" && item.text.trim()) {
          parts.push(item.text.trim());
        }
      }
    }
    if (parts.length > 0) return parts.join("\n\n");
  }
  return "";
}

async function callOpenAiCompatible({ url, apiKey, model, providerName, promptText, extraHeaders = {} }) {
  const resp = await fetchWithTimeout(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      ...extraHeaders,
    },
    body: JSON.stringify({
      model,
      temperature: 0.35,
      max_tokens: 1200,
      messages: [
        { role: "system", content: SYSTEM_INSTRUCTION },
        { role: "user", content: promptText },
      ],
    }),
  });

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(`${providerName} HTTP ${resp.status}: ${data?.error?.message || "request failed"}`);
  }
  const answer = String(data?.choices?.[0]?.message?.content || "").trim();
  if (!answer) throw new Error(`${providerName} returned empty response`);
  return { answer, provider: providerName, model };
}

async function callGemini(promptText, apiKey, model) {
  const resp = await fetchWithTimeout(GEMINI_INTERACTIONS_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      model,
      system_instruction: SYSTEM_INSTRUCTION,
      input: [{ type: "text", text: promptText }],
      store: false,
      generation_config: {
        temperature: 0.35,
        max_output_tokens: 1200,
      },
    }),
  });

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(`Gemini HTTP ${resp.status}: ${data?.error?.message || "request failed"}`);
  }
  const answer = extractGeminiAnswer(data);
  if (!answer) throw new Error("Gemini returned empty response");
  return { answer, provider: "gemini", model };
}

async function handleAiTutor(request, env) {
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const openRouterApiKey = String(env.OPENROUTER_API_KEY || "").trim();
  const geminiApiKey = String(env.GEMINI_API_KEY || "").trim();
  const groqApiKey = String(env.GROQ_API_KEY || "").trim();

  if (!openRouterApiKey && !geminiApiKey && !groqApiKey) {
    return jsonResponse(
      {
        code: "AI_NOT_CONFIGURED",
        error:
          "AI টিউটর এখনো চালু করা হয়নি। Cloudflare Variables & Secrets-এ OPENROUTER_API_KEY যোগ করে ডিপ্লয় করুন।",
      },
      503
    );
  }

  const authHeader = request.headers.get("Authorization") || "";
  const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!idToken) {
    return jsonResponse(
      { code: "UNAUTHORIZED", error: "AI টিউটর ব্যবহার করতে আগে লগইন করুন।" },
      401
    );
  }

  const authCheck = await verifyFirebaseToken(idToken, env);
  if (authCheck.misconfigured) {
    return jsonResponse(
      { code: "AUTH_NOT_CONFIGURED", error: "সার্ভার অথেনটিকেশন কনফিগার করা নেই।" },
      503
    );
  }
  if (!authCheck.verified || !authCheck.uid) {
    return jsonResponse(
      { code: "INVALID_TOKEN", error: "আপনার সেশন মেয়াদোত্তীর্ণ হয়েছে। অনুগ্রহ করে পুনরায় লগইন করুন।" },
      401
    );
  }

  if (!checkBurstLimit(authCheck.uid)) {
    return jsonResponse(
      {
        code: "RATE_LIMITED",
        error: "খুব দ্রুত অনেকগুলো প্রশ্ন করা হচ্ছে। অনুগ্রহ করে ১ মিনিট পর আবার চেষ্টা করুন।",
      },
      429
    );
  }

  // Server-side entitlement, ban check & daily AI quota enforcement (prevents terminal/curl abuse)
  const projectId = String(
    env.FIREBASE_PROJECT_ID || env.VITE_FIREBASE_PROJECT_ID || DEFAULT_FIREBASE_PROJECT_ID
  ).trim();
  const userDoc = await fetchUserAccessFromFirestore(authCheck.uid, idToken, projectId);
  const entitlement = evaluateServerAiEntitlement(userDoc, env);

  if (entitlement.banned) {
    return jsonResponse(
      {
        code: "ACCOUNT_BANNED",
        error: "আপনার অ্যাকাউন্টটি সাময়িকভাবে স্থগিত করা হয়েছে।",
      },
      403
    );
  }

  const todayKey = getTodayUtcKey();
  const quotaKey = `${authCheck.uid}:${todayKey}`;
  const edgeUsed = dailyQuotaMap.get(quotaKey) || 0;
  const effectiveUsed = Math.max(edgeUsed, entitlement.firestoreUsedToday);

  if (!entitlement.isUnlimited && effectiveUsed >= entitlement.dailyLimit) {
    return jsonResponse(
      {
        code: "DAILY_QUOTA_EXCEEDED",
        error: `আজকের ${entitlement.dailyLimit}টি AI প্রশ্নের কোটা শেষ হয়েছে। PRO আনলক করুন অথবা আগামীকাল চেষ্টা করুন।`,
      },
      429
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ code: "INVALID_JSON", error: "অবৈধ রিকোয়েস্ট ফরম্যাট।" }, 400);
  }
  if (!body || typeof body !== "object") {
    return jsonResponse({ code: "INVALID_JSON", error: "অবৈধ রিকোয়েস্ট ফরম্যাট।" }, 400);
  }
  const paper = String(body.paper || "").trim().slice(0, 80);
  const chapter = String(body.chapter || "").trim().slice(0, 160);
  const topic = String(body.topic || "").trim().slice(0, 160);
  const question = String(body.question || "").trim();

  if (!question) {
    return jsonResponse(
      { code: "EMPTY_INPUT", error: "দয়া করে প্রশ্নের বিবরণ লিখুন।" },
      400
    );
  }

  if (question.length > MAX_QUESTION_CHARS) {
    return jsonResponse(
      {
        code: "QUESTION_TOO_LONG",
        error: `প্রশ্নটি সর্বোচ্চ ${MAX_QUESTION_CHARS} অক্ষরের মধ্যে লিখুন।`,
      },
      400
    );
  }

  const promptText = [
    paper ? `পত্র: ${paper}` : "",
    chapter ? `অধ্যায়: ${chapter}` : "",
    topic ? `টপিক: ${topic}` : "",
    `শিক্ষার্থীর প্রশ্ন:\n${question}`,
  ]
    .filter(Boolean)
    .join("\n");

  const defaultOpenRouterModel = String(env.OPENROUTER_MODEL || "openrouter/free").trim();
  const fallbackOpenRouterModel = "meta-llama/llama-3.3-70b-instruct:free";
  const defaultGeminiModel = String(env.GEMINI_MODEL || "gemini-helium").trim();
  const defaultGroqModel = String(env.GROQ_MODEL || "llama-3.3-70b-versatile").trim();
  const referer = String(env.VITE_SITE_URL || "https://chemchamp.com").trim();

  const providers = [];
  if (openRouterApiKey) {
    providers.push(() =>
      callOpenAiCompatible({
        url: OPENROUTER_CHAT_URL,
        apiKey: openRouterApiKey,
        model: defaultOpenRouterModel,
        providerName: "openrouter",
        promptText,
        extraHeaders: {
          "HTTP-Referer": referer,
          "X-Title": "ChemChamp AI Tutor",
        },
      })
    );
    if (defaultOpenRouterModel !== fallbackOpenRouterModel) {
      providers.push(() =>
        callOpenAiCompatible({
          url: OPENROUTER_CHAT_URL,
          apiKey: openRouterApiKey,
          model: fallbackOpenRouterModel,
          providerName: "openrouter-fallback",
          promptText,
          extraHeaders: {
            "HTTP-Referer": referer,
            "X-Title": "ChemChamp AI Tutor",
          },
        })
      );
    }
  }
  if (geminiApiKey) {
    providers.push(() => callGemini(promptText, geminiApiKey, defaultGeminiModel));
  }
  if (groqApiKey) {
    providers.push(() =>
      callOpenAiCompatible({
        url: GROQ_CHAT_URL,
        apiKey: groqApiKey,
        model: defaultGroqModel,
        providerName: "groq",
        promptText,
      })
    );
  }

  const errors = [];
  for (const runProvider of providers) {
    try {
      const result = await runProvider();
      if (!entitlement.isUnlimited) {
        dailyQuotaMap.set(quotaKey, effectiveUsed + 1);
      }
      return jsonResponse(result, 200);
    } catch (err) {
      errors.push(err?.message || "provider_error");
    }
  }

  console.error("All AI providers failed:", errors);
  return jsonResponse(
    {
      code: "ALL_PROVIDERS_FAILED",
      error: "AI সার্ভারে সাময়িক চাপ রয়েছে। অনুগ্রহ করে ১ মিনিট পর আবার চেষ্টা করুন।",
    },
    502
  );
}

async function handleUploadImage(request, env) {
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const imgbbApiKey = String(env.IMGBB_API_KEY || "").trim();
  if (!imgbbApiKey) {
    return jsonResponse(
      { code: "UPLOAD_NOT_CONFIGURED", error: "সার্ভার ইমেজ আপলোড কনফিগার করা নেই।" },
      503
    );
  }

  const authHeader = request.headers.get("Authorization") || "";
  const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!idToken) {
    return jsonResponse({ code: "UNAUTHORIZED", error: "ছবি আপলোড করতে আগে লগইন করুন।" }, 401);
  }

  const authCheck = await verifyFirebaseToken(idToken, env);
  if (!authCheck.verified || !authCheck.uid) {
    return jsonResponse({ code: "INVALID_TOKEN", error: "সেশন মেয়াদোত্তীর্ণ হয়েছে।" }, 401);
  }

  if (!checkBurstLimit(authCheck.uid, uploadBurstMap, MAX_UPLOADS_PER_MINUTE)) {
    return jsonResponse(
      { code: "RATE_LIMITED", error: "খুব দ্রুত ছবি আপলোড করা হচ্ছে। ১ মিনিট পর চেষ্টা করুন।" },
      429
    );
  }

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return jsonResponse({ code: "INVALID_FORM", error: "অবৈধ ফাইল ফরম্যাট।" }, 400);
  }

  const file = formData.get("image");
  if (!file || typeof file === "string") {
    return jsonResponse({ code: "MISSING_FILE", error: "কোনো ছবি পাওয়া যায়নি।" }, 400);
  }
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return jsonResponse(
      { code: "INVALID_TYPE", error: "শুধুমাত্র JPG, PNG, WebP বা GIF ছবি আপলোড করা যাবে।" },
      400
    );
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return jsonResponse(
      { code: "FILE_TOO_LARGE", error: "ছবির সাইজ সর্বোচ্চ ৫ মেগাবাইট (5 MB) হতে পারবে।" },
      400
    );
  }

  const upstream = new FormData();
  upstream.append("image", file, file.name || "upload.png");

  try {
    const resp = await fetchWithTimeout(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(imgbbApiKey)}`,
      { method: "POST", body: upstream },
      18000
    );
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data?.success || !data?.data?.url) {
      return jsonResponse(
        { code: "UPSTREAM_FAILED", error: data?.error?.message || "ছবি আপলোড ব্যর্থ হয়েছে।" },
        502
      );
    }
    return jsonResponse({ url: data.data.url }, 200);
  } catch {
    return jsonResponse({ code: "UPLOAD_ERROR", error: "ছবি আপলোড সার্ভারে সংযোগ করা যাচ্ছে না।" }, 502);
  }
}

async function readEdgeCounter(cacheKey) {
  try {
    if (typeof caches === "undefined" || !caches.default) return 0;
    const req = new Request(`https://ratelimit.internal/${encodeURIComponent(cacheKey)}`);
    const cached = await caches.default.match(req);
    if (!cached) return 0;
    const val = Number(await cached.text());
    return Number.isFinite(val) ? val : 0;
  } catch {
    return 0;
  }
}

async function writeEdgeCounter(cacheKey, count, ttlSeconds) {
  try {
    if (typeof caches === "undefined" || !caches.default) return;
    const req = new Request(`https://ratelimit.internal/${encodeURIComponent(cacheKey)}`);
    const resp = new Response(String(count), {
      headers: { "Cache-Control": `public, max-age=${Math.max(60, ttlSeconds)}` },
    });
    await caches.default.put(req, resp);
  } catch {
    // Non-fatal if Cache API unavailable in local preview
  }
}

async function handleSignupGuard(request, env) {
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ code: "INVALID_JSON", error: "অবৈধ রিকোয়েস্ট ফরম্যাট।" }, 400);
  }
  if (!body || typeof body !== "object") {
    return jsonResponse({ code: "INVALID_JSON", error: "অবৈধ রিকোয়েস্ট ফরম্যাট।" }, 400);
  }

  // 1. Honeypot trap: automated bots that fill hidden fields are rejected immediately
  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return jsonResponse(
      { code: "BOT_DETECTED", error: "সন্দেহজনক বট অ্যাক্টিভিটি শনাক্ত হয়েছে।" },
      403
    );
  }

  // 2. Real client IP extraction via Cloudflare edge header
  const clientIp =
    request.headers.get("CF-Connecting-IP") ||
    request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
    "unknown";

  const maxPer10Min = Math.max(1, Number(env.SIGNUP_MAX_PER_IP_10M || 2) || 2);
  const maxPerDay = Math.max(1, Number(env.SIGNUP_MAX_PER_IP_PER_DAY || 3) || 3);
  const now = Date.now();
  const todayKey = getTodayUtcKey();

  // Check 10-minute burst limit (memory + edge cache)
  const burstKey = `signup-10m:${clientIp}:${Math.floor(now / SIGNUP_BURST_WINDOW_MS)}`;
  const memBurst = signupIpBurstMap.get(burstKey) || 0;
  const edgeBurst = await readEdgeCounter(burstKey);
  const currentBurst = Math.max(memBurst, edgeBurst);
  if (currentBurst >= maxPer10Min) {
    return jsonResponse(
      {
        code: "SIGNUP_BURST_LIMITED",
        error: "এই নেটওয়ার্ক থেকে খুব দ্রুত একাধিক অ্যাকাউন্ট তৈরির চেষ্টা হয়েছে। ১০ মিনিট পর আবার চেষ্টা করুন।",
      },
      429
    );
  }

  // Check 24-hour per-IP daily cap (memory + edge cache)
  const dailyKey = `signup-day:${clientIp}:${todayKey}`;
  const memDaily = signupIpDailyMap.get(dailyKey) || 0;
  const edgeDaily = await readEdgeCounter(dailyKey);
  const currentDaily = Math.max(memDaily, edgeDaily);
  if (currentDaily >= maxPerDay) {
    return jsonResponse(
      {
        code: "SIGNUP_DAILY_LIMITED",
        error: "এই নেটওয়ার্ক থেকে আজকে সর্বোচ্চ নতুন অ্যাকাউন্ট তৈরির সীমা পূর্ণ হয়েছে। আগামীকাল চেষ্টা করুন অথবা লগইন করুন।",
      },
      429
    );
  }

  // 3. Canonical Cloudflare Turnstile server-side Siteverify
  const turnstileSecret = String(env.TURNSTILE_SECRET_KEY || "").trim();
  if (turnstileSecret) {
    const token = typeof body.turnstileToken === "string" ? body.turnstileToken.trim() : "";
    if (!token || token.length > 2048) {
      return jsonResponse(
        {
          code: "TURNSTILE_REQUIRED",
          error: "নিরাপত্তা যাচাই (Turnstile) সম্পন্ন হয়নি। অনুগ্রহ করে পেজটি রিলোড করে আবার চেষ্টা করুন।",
        },
        403
      );
    }

    const reqHostname = new URL(request.url).hostname;
    const isLocalHost = reqHostname === "localhost" || reqHostname === "127.0.0.1";
    const configuredHosts = String(env.TURNSTILE_HOSTNAMES || "")
      .split(",")
      .map((h) => h.trim())
      .filter(Boolean);
    const allowedHostnames = new Set(
      configuredHosts.length > 0 ? configuredHosts : DEFAULT_TURNSTILE_HOSTNAMES
    );
    if (isLocalHost) {
      allowedHostnames.add("localhost");
      allowedHostnames.add("127.0.0.1");
    }

    let verifyResult;
    try {
      const formParams = new URLSearchParams({
        secret: turnstileSecret,
        response: token,
      });
      if (clientIp && clientIp !== "unknown") {
        formParams.set("remoteip", clientIp);
      }
      const verifyResp = await fetchWithTimeout(
        TURNSTILE_VERIFY_URL,
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: formParams,
        },
        10000
      );
      if (!verifyResp.ok) {
        throw new Error(`Turnstile HTTP ${verifyResp.status}`);
      }
      verifyResult = await verifyResp.json();
    } catch (err) {
      console.error("Turnstile siteverify error:", err?.message || err);
      return jsonResponse(
        {
          code: "TURNSTILE_VERIFY_ERROR",
          error: "বট সুরক্ষা যাচাই করা যায়নি। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।",
        },
        403
      );
    }

    const actionOk = !verifyResult.action || verifyResult.action === "signup";
    const hostOk = !verifyResult.hostname || allowedHostnames.has(verifyResult.hostname);
    if (!verifyResult?.success || !actionOk || !hostOk) {
      return jsonResponse(
        {
          code: "TURNSTILE_FAILED",
          error: "সিকিউরিটি চেক ব্যর্থ হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।",
        },
        403
      );
    }
  }

  // Record this validated signup attempt against the IP counters
  const nextBurst = currentBurst + 1;
  const nextDaily = currentDaily + 1;
  signupIpBurstMap.set(burstKey, nextBurst);
  signupIpDailyMap.set(dailyKey, nextDaily);
  await Promise.all([
    writeEdgeCounter(burstKey, nextBurst, Math.floor(SIGNUP_BURST_WINDOW_MS / 1000)),
    writeEdgeCounter(dailyKey, nextDaily, Math.floor(SIGNUP_DAILY_WINDOW_MS / 1000)),
  ]);

  return jsonResponse({ allowed: true }, 200);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/ai-tutor") {
      return handleAiTutor(request, env);
    }
    if (url.pathname === "/api/upload-image") {
      return handleUploadImage(request, env);
    }
    if (url.pathname === "/api/signup-guard") {
      return handleSignupGuard(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
