import { auth } from "./firebase";

const AI_ENDPOINT = "/api/ai-tutor";

export async function askAiChemistryTutor({ paper, chapter, topic, question }) {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error("AI টিউটর ব্যবহার করতে আগে লগইন করুন।");
  }

  const idToken = await currentUser.getIdToken();

  let response;
  try {
    response = await fetch(AI_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        paper: String(paper || "").trim(),
        chapter: String(chapter || "").trim(),
        topic: String(topic || "").trim(),
        question: String(question || "").trim(),
      }),
    });
  } catch {
    throw new Error("AI সার্ভারে সংযোগ করা যাচ্ছে না। ইন্টারনেট চেক করে আবার চেষ্টা করুন।");
  }

  // Handle Vite dev server (which doesn't serve Vercel /api functions unless run via `vercel dev`)
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    throw new Error(
      "AI এন্ডপয়েন্ট লোকাল Vite সার্ভারে চালু নেই। Vercel-এ ডিপ্লয় করে GEMINI_API_KEY সেট করলে এটি সরাসরি কাজ করবে।"
    );
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || "AI থেকে উত্তর আনতে সমস্যা হয়েছে। একটু পর আবার চেষ্টা করুন।");
  }

  if (!data?.answer) {
    throw new Error("AI থেকে কোনো উত্তর পাওয়া যায়নি। প্রশ্নটি আরেকটু স্পষ্ট করে লিখুন।");
  }

  return data;
}
