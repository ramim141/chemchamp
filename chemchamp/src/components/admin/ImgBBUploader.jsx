import React, { useState, useEffect, useRef, useCallback } from "react";
import { Image, Upload, Check, Copy, Link2, Trash2, ClipboardPaste, Loader2, ExternalLink } from "lucide-react";
import { uploadToImgBB } from "../../services/imgbb";
import { useAdminToast } from "./AdminUxContext";

const HISTORY_KEY = "cc_admin_imgbb_history_v1";

function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function ImgBBUploader() {
  const toast = useAdminToast();
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadedUrl, setUploadedUrl] = useState("");
  const [copiedKey, setCopiedKey] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [history, setHistory] = useState(loadHistory);

  const saveToHistory = useCallback((url, name) => {
    setHistory((prev) => {
      const next = [
        { url, name: name || "diagram.png", at: Date.now() },
        ...prev.filter((item) => item.url !== url),
      ].slice(0, 12);
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  }, []);

  const uploadFile = useCallback(
    async (file) => {
      if (!file || !file.type?.startsWith("image/")) {
        toast.error("দয়া করে একটি বৈধ ইমেজ ফাইল সিলেক্ট বা পেস্ট করুন।");
        return;
      }
      setSelectedFile(file);
      const localUrl = URL.createObjectURL(file);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return localUrl;
      });

      setUploading(true);
      try {
        const url = await uploadToImgBB(file);
        setUploadedUrl(url);
        saveToHistory(url, file.name);
        toast.success("ImgBB-তে ছবি আপলোড সম্পন্ন! লিংক কপি করুন।");
      } catch {
        toast.error("ছবি আপলোড ব্যর্থ হয়েছে। VITE_IMGBB_API_KEY বা নেটওয়ার্ক চেক করুন।");
      } finally {
        setUploading(false);
      }
    },
    [saveToHistory, toast]
  );

  // Global Ctrl+V screenshot paste support
  useEffect(() => {
    const handlePaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type?.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            uploadFile(file);
            break;
          }
        }
      }
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [uploadFile]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const copyText = (text, key, label) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    toast.success(`${label} কপি হয়েছে!`);
    window.setTimeout(() => setCopiedKey(""), 1800);
  };

  const removeHistoryItem = (url) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.url !== url);
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) uploadFile(file);
  };

  return (
    <div className="space-y-4">
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <Image className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">ImgBB ডিরেক্ট ইমেজ হাব</h3>
              <p className="text-[11px] text-slate-400">
                ড্র্যাগ-অ্যান্ড-ড্রপ, ফাইল সিলেক্ট অথবা সরাসরি স্ক্রিনশট <kbd className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700 text-amber-300 font-mono text-[10px]">Ctrl+V</kbd> পেস্ট করলেই সাথে সাথে আপলোড হবে।
              </p>
            </div>
          </div>

          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full flex items-center gap-1">
            <ClipboardPaste className="w-3 h-3" />
            <span>Auto-Upload on Paste</span>
          </span>
        </div>

        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          onClick={() => !uploading && fileInputRef.current?.click()}
          className={`relative rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center transition-all cursor-pointer ${
            dragActive
              ? "border-emerald-400 bg-emerald-500/10"
              : "border-slate-700 hover:border-emerald-500/50 bg-slate-950/60"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) uploadFile(f);
              e.target.value = "";
            }}
            className="hidden"
          />

          {uploading ? (
            <div className="flex flex-col items-center gap-2 py-2">
              <Loader2 className="w-7 h-7 text-emerald-400 animate-spin" />
              <span className="text-xs font-bold text-emerald-300">ImgBB-তে আপলোড হচ্ছে...</span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <Upload className="w-5 h-5" />
              </div>
              <p className="text-xs font-bold text-white">
                ছবি ড্র্যাগ করে ছাড়ুন, ক্লিক করে সিলেক্ট করুন, অথবা <span className="text-amber-300">Ctrl+V</span> চাপুন
              </p>
              <span className="text-[11px] text-slate-500">
                PNG, JPG, WebP — সৃজনশীল উদ্দীপক ও রাসায়নিক গঠনচিত্রের জন্য
              </span>
            </div>
          )}
        </div>

        {/* Latest Upload Result */}
        {uploadedUrl && (
          <div className="p-3.5 bg-slate-950 border border-emerald-500/30 rounded-xl space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <img
                src={uploadedUrl}
                alt={selectedFile?.name || "Uploaded"}
                className="w-24 h-20 rounded-lg object-contain bg-slate-900 border border-slate-800 shrink-0"
              />
              <div className="flex-1 min-w-0 space-y-2">
                <span className="text-[11px] text-emerald-400 font-bold block">
                  ✓ সফলভাবে আপলোড সম্পন্ন!
                </span>
                <div className="bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-800 text-[11px] font-mono text-slate-300 truncate">
                  {uploadedUrl}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyText(uploadedUrl, "latest-url", "ডিরেক্ট URL")}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                  >
                    {copiedKey === "latest-url" ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
                    <span>{copiedKey === "latest-url" ? "কপি হয়েছে" : "Direct URL কপি (JSON)"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => copyText(`![উদ্দীপক চিত্র](${uploadedUrl})`, "latest-md", "Markdown ট্যাগ")}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-teal-300 font-bold text-xs flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                  >
                    {copiedKey === "latest-md" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === "latest-md" ? "কপি হয়েছে" : "Markdown কপি"}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Recent Upload History Gallery */}
      {history.length > 0 && (
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-white">
              সাম্প্রতিক আপলোড ({history.length}টি)
            </h4>
            <button
              type="button"
              onClick={() => {
                setHistory([]);
                try {
                  localStorage.removeItem(HISTORY_KEY);
                } catch {
                  // ignore
                }
              }}
              className="text-[11px] text-slate-500 hover:text-rose-400 font-semibold cursor-pointer"
            >
              হিস্ট্রি ক্লিয়ার
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {history.map((item) => (
              <div
                key={item.url}
                className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800 flex items-center gap-3 group"
              >
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="w-14 h-14 rounded-lg bg-slate-900 border border-slate-800 overflow-hidden shrink-0 flex items-center justify-center"
                >
                  <img
                    src={item.url}
                    alt={item.name}
                    loading="lazy"
                    className="w-full h-full object-contain"
                  />
                </a>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <p className="text-[11px] font-mono text-slate-300 truncate">{item.url}</p>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => copyText(item.url, `url-${item.url}`, "URL")}
                      className="px-2 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 hover:bg-emerald-500/20 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === `url-${item.url}` ? <Check className="w-3 h-3" /> : <Link2 className="w-3 h-3" />}
                      <span>URL</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => copyText(`![চিত্র](${item.url})`, `md-${item.url}`, "Markdown")}
                      className="px-2 py-1 rounded-md bg-slate-800 border border-slate-700 text-teal-300 hover:bg-slate-700 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === `md-${item.url}` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>MD</span>
                    </button>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1 rounded-md text-slate-500 hover:text-white"
                      title="নতুন ট্যাবে খুলুন"
                    >
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() => removeHistoryItem(item.url)}
                      className="p-1 rounded-md text-slate-500 hover:text-rose-400 ml-auto cursor-pointer"
                      title="বাদ দিন"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
