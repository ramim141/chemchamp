const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export const uploadToImgBB = async (imageFile) => {
  const apiKey = String(import.meta.env.VITE_IMGBB_API_KEY || "").trim();
  if (!apiKey || apiKey === "your_imgbb_api_key_here") {
    throw new Error("ImgBB API Key কনফিগার করা নেই।");
  }
  if (!imageFile || !ALLOWED_IMAGE_TYPES.has(imageFile.type)) {
    throw new Error("শুধুমাত্র JPG, PNG, WebP বা GIF ছবি আপলোড করা যাবে।");
  }
  if (imageFile.size > MAX_IMAGE_BYTES) {
    throw new Error("ছবির সাইজ সর্বোচ্চ ৫ মেগাবাইট (5 MB) হতে পারবে।");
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
