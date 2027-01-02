import { auth } from "./firebase";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export const uploadToImgBB = async (imageFile) => {
  if (!imageFile || !ALLOWED_IMAGE_TYPES.has(imageFile.type)) {
    throw new Error("শুধুমাত্র JPG, PNG, WebP বা GIF ছবি আপলোড করা যাবে।");
  }
  if (imageFile.size > MAX_IMAGE_BYTES) {
    throw new Error("ছবির সাইজ সর্বোচ্চ ৫ মেগাবাইট (5 MB) হতে পারবে।");
  }

  // 1. Primary secure path: Authenticated Cloudflare Worker proxy (/api/upload-image)
  // Keeps IMGBB_API_KEY strictly on the server with per-user rate limiting
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const idToken = await currentUser.getIdToken();
      const proxyForm = new FormData();
      proxyForm.append("image", imageFile);

      const proxyResp = await fetch("/api/upload-image", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
        body: proxyForm,
      });

      const contentType = proxyResp.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const proxyData = await proxyResp.json().catch(() => ({}));
        if (proxyResp.ok && proxyData?.url) {
          return proxyData.url;
        }
        // Only fall back to client key if server proxy explicitly reports not configured
        if (proxyData?.code !== "UPLOAD_NOT_CONFIGURED") {
          throw new Error(proxyData?.error || "Image upload failed");
        }
      }
    } catch (proxyErr) {
      // If proxy rejected due to auth/rate limit/validation, surface immediately
      if (
        proxyErr?.message &&
        !proxyErr.message.includes("Failed to fetch") &&
        !proxyErr.message.includes("NetworkError")
      ) {
        throw proxyErr;
      }
    }
  }

  // 2. Fallback for local Vite dev (only if VITE_IMGBB_API_KEY is explicitly configured)
  const apiKey = String(import.meta.env.VITE_IMGBB_API_KEY || "").trim();
  if (!apiKey || apiKey === "your_imgbb_api_key_here") {
    throw new Error("সার্ভার ইমেজ আপলোড কনফিগার করা নেই। Cloudflare-এ IMGBB_API_KEY সেট করুন।");
  }

  const formData = new FormData();
  formData.append("image", imageFile);

  const response = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    body: formData,
  });

  const data = await response.json();
  if (!data?.success || !data?.data?.url) {
    throw new Error(data?.error?.message || "Image upload failed");
  }
  return data.data.url;
};
