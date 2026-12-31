/* global process */
// Vercel Serverless Function: /api/ai-tutor
// Secure server-side proxy for ChemChamp AI Chemistry Tutor.
// Supports automatic free-tier failover: Gemini -> Groq -> OpenRouter.
// Keeps all AI API keys strictly on the server and verifies Firebase ID tokens.

const GEMINI_INTERACTIONS_URL = "https://generativelanguage.googleapis.com/v1/interactions";
const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";
const OPENROUTER_CHAT_URL = "https://openrouter.ai/api/v1/chat/completions";

const DEFAULT_OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || "openrouter/free";
const FALLBACK_OPENROUTER_MODEL = "meta-llama/llama-3.3-70b-instruct:free";
const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-helium";
const DEFAULT_GROQ_MODEL = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

const MAX_QUESTION_CHARS = 1500;
const PROVIDER_TIMEOUT_MS = 22000;

// Best-effort in-memory per-instance burst limiter (protects against rapid scripted abuse)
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

function checkBurstLimit(uid) {
  const now = Date.now();
  const entry = burstMap.get(uid);
  if (!entry || now - entry.windowStart > BURST_WINDOW_MS) {
    burstMap.set(uid, { windowStart: now, count: 1 });
    return true;
  }
  if (entry.count >= MAX_REQ_PER_MINUTE) {
    return false;
  }
  entry.count += 1;
  return true;
}

async function verifyFirebaseToken(idToken) {
  const firebaseApiKey = process.env.FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY;
  if (!firebaseApiKey) {
    return { verified: false, misconfigured: true, uid: null };
  }
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return { verified: false, invalid: true, uid: null };
    const data = await resp.json();
    const account = data?.users?.[0];
    if (!account?.localId) return { verified: false, invalid: true, uid: null };
    return { verified: true, uid: account.localId, email: account.email || "" };
  } catch {
    return { verified: false, invalid: true, uid: null };
  }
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

async function callGemini(promptText, apiKey) {
  const resp = await fetchWithTimeout(GEMINI_INTERACTIONS_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      model: DEFAULT_GEMINI_MODEL,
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
  return { answer, provider: "gemini", model: DEFAULT_GEMINI_MODEL };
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

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const geminiApiKey = process.env.GEMINI_API_KEY?.trim();
  const groqApiKey = process.env.GROQ_API_KEY?.trim();
  const openRouterApiKey = process.env.OPENROUTER_API_KEY?.trim();

  if (!geminiApiKey && !groqApiKey && !openRouterApiKey) {
    return res.status(503).json({
      code: "AI_NOT_CONFIGURED",
      error:
        "AI টিউটর এখনো চালু করা হয়নি। Vercel-এ GEMINI_API_KEY (বা GROQ_API_KEY / OPENROUTER_API_KEY) যোগ করলেই এটি চালু হবে।",
    });
  }

  // Require Firebase Auth Bearer Token
  const authHeader = req.headers.authorization || "";
  const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!idToken) {
    return res.status(401).json({
      code: "UNAUTHORIZED",
      error: "AI টিউটর ব্যবহার করতে আগে লগইন করুন।",
    });
  }

  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");

  const authCheck = await verifyFirebaseToken(idToken);
  if (authCheck.misconfigured) {
    return res.status(503).json({
      code: "AUTH_NOT_CONFIGURED",
      error: "সার্ভার অথেনটিকেশন কনফিগার করা নেই।",
    });
  }
  if (!authCheck.verified || !authCheck.uid) {
    return res.status(401).json({
      code: "INVALID_TOKEN",
      error: "আপনার সেশন মেয়াদোত্তীর্ণ হয়েছে। অনুগ্রহ করে পুনরায় লগইন করুন।",
    });
  }

  if (!checkBurstLimit(authCheck.uid)) {
    return res.status(429).json({
      code: "RATE_LIMITED",
      error: "খুব দ্রুত অনেকগুলো প্রশ্ন করা হচ্ছে। অনুগ্রহ করে ১ মিনিট পর আবার চেষ্টা করুন।",
    });
  }

  let body;
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  } catch {
    return res.status(400).json({ code: "INVALID_JSON", error: "অবৈধ রিকোয়েস্ট ফরম্যাট।" });
  }
  if (!body || typeof body !== "object") {
    return res.status(400).json({ code: "INVALID_JSON", error: "অবৈধ রিকোয়েস্ট ফরম্যাট।" });
  }
  const paper = String(body.paper || "").trim().slice(0, 80);
  const chapter = String(body.chapter || "").trim().slice(0, 160);
  const topic = String(body.topic || "").trim().slice(0, 160);
  const question = String(body.question || "").trim();

  if (!question) {
    return res.status(400).json({
      code: "EMPTY_INPUT",
      error: "দয়া করে প্রশ্নের বিবরণ লিখুন।",
    });
  }

  if (question.length > MAX_QUESTION_CHARS) {
    return res.status(400).json({
      code: "QUESTION_TOO_LONG",
      error: `প্রশ্নটি সর্বোচ্চ ${MAX_QUESTION_CHARS} অক্ষরের মধ্যে লিখুন।`,
    });
  }

  const promptText = [
    paper ? `পত্র: ${paper}` : "",
    chapter ? `অধ্যায়: ${chapter}` : "",
    topic ? `টপিক: ${topic}` : "",
    `শিক্ষার্থীর প্রশ্ন:\n${question}`,
  ]
    .filter(Boolean)
    .join("\n");

  // Ordered failover chain: Primary (OpenRouter) -> OpenRouter Fallback -> Gemini -> Groq
  const providers = [];
  if (openRouterApiKey) {
    providers.push(() =>
      callOpenAiCompatible({
        url: OPENROUTER_CHAT_URL,
        apiKey: openRouterApiKey,
        model: DEFAULT_OPENROUTER_MODEL,
        providerName: "openrouter",
        promptText,
        extraHeaders: {
          "HTTP-Referer": process.env.VITE_SITE_URL || "https://chemchamp.com",
          "X-Title": "ChemChamp AI Tutor",
        },
      })
    );
    if (DEFAULT_OPENROUTER_MODEL !== FALLBACK_OPENROUTER_MODEL) {
      providers.push(() =>
        callOpenAiCompatible({
          url: OPENROUTER_CHAT_URL,
          apiKey: openRouterApiKey,
          model: FALLBACK_OPENROUTER_MODEL,
          providerName: "openrouter-fallback",
          promptText,
          extraHeaders: {
            "HTTP-Referer": process.env.VITE_SITE_URL || "https://chemchamp.com",
            "X-Title": "ChemChamp AI Tutor",
          },
        })
      );
    }
  }
  if (geminiApiKey) {
    providers.push(() => callGemini(promptText, geminiApiKey));
  }
  if (groqApiKey) {
    providers.push(() =>
      callOpenAiCompatible({
        url: GROQ_CHAT_URL,
        apiKey: groqApiKey,
        model: DEFAULT_GROQ_MODEL,
        providerName: "groq",
        promptText,
      })
    );
  }

  const errors = [];
  for (const runProvider of providers) {
    try {
      const result = await runProvider();
      return res.status(200).json(result);
    } catch (err) {
      console.warn("AI provider failed, trying next fallback:", err?.message || err);
      errors.push(err?.message || "provider_error");
    }
  }

  console.error("All AI providers failed:", errors);
  return res.status(502).json({
    code: "ALL_PROVIDERS_FAILED",
    error: "AI সার্ভারে সাময়িক চাপ রয়েছে। অনুগ্রহ করে ১ মিনিট পর আবার চেষ্টা করুন।",
  });
}
