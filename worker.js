// Cloudflare Worker entrypoint for ChemChamp (Static Assets + /api/ai-tutor)
// Handles /api/ai-tutor securely on Cloudflare's edge using env secrets
// (OPENROUTER_API_KEY primary, optional GEMINI_API_KEY & GROQ_API_KEY fallbacks).

const OPENROUTER_CHAT_URL = "https://openrouter.ai/api/v1/chat/completions";
const GEMINI_INTERACTIONS_URL = "https://generativelanguage.googleapis.com/v1/interactions";
const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";

const MAX_QUESTION_CHARS = 1500;
const PROVIDER_TIMEOUT_MS = 22000;

const burstMap = new Map();
const BURST_WINDOW_MS = 60 * 1000;
const MAX_REQ_PER_MINUTE = 6;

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

function checkBurstLimit(uid) {
  const now = Date.now();
  const entry = burstMap.get(uid);
  if (!entry || now - entry.windowStart > BURST_WINDOW_MS) {
    burstMap.set(uid, { windowStart: now, count: 1 });
    return true;
  }
  if (entry.count >= MAX_REQ_PER_MINUTE) return false;
  entry.count += 1;
  return true;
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/ai-tutor") {
      return handleAiTutor(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
