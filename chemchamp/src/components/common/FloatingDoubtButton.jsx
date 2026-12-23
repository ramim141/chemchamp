import React, { useState, useRef } from "react";
import {
  HelpCircle,
  Camera,
  X,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  Flame,
  FileImage,
  Send,
  ChevronLeft,
} from "lucide-react";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../services/firebase";
import { useAuth } from "../../context/AuthContext";
import { useSubscription } from "../../context/SubscriptionContext";
import { uploadToImgBB } from "../../utils/imgbb";
import { soundService } from "../../services/soundService";
import { cacheService } from "../../services/cacheService";

const CHAPTER_OPTIONS = [
  "গুণগত রসায়ন (১ম পত্র)",
  "মৌলের পর্যায়বৃত্ত ধর্ম ও রাসায়নিক বন্ধন (১ম পত্র)",
  "রাসায়নিক পরিবর্তন ও বাফার (১ম পত্র)",
  "কর্মমুখী রসায়ন (১ম পত্র)",
  "পরিবেশ রসায়ন ও গ্যাস সূত্র (২য় পত্র)",
  "জৈব রসায়ন ও নামীয় বিক্রিয়া (২য় পত্র)",
  "পরিমাণগত রসায়ন ও টাইট্রেশন (২য় পত্র)",
  "তড়িৎ রসায়ন ও নের্নস্ট সূত্র (২য় পত্র)",
  "অর্থনৈতিক রসায়ন (২য় পত্র)",
  "অন্যান্য বা সাধারণ কনফিউশন",
];

export default function FloatingDoubtButton() {
  const { user, profile } = useAuth();
  const {
    isPro,
    freeLimits,
    monthlyDoubtsUsed,
    incrementMonthlyDoubt,
    openUpgradeModal,
  } = useSubscription();
  const [isOpen, setIsOpen] = useState(false);
  const [chapter, setChapter] = useState(CHAPTER_OPTIONS[0]);
  const [doubtText, setDoubtText] = useState("");
  const [urgency, setUrgency] = useState("normal"); // normal | urgent
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const fileInputRef = useRef(null);
  const [navVisible, setNavVisible] = useState(true);
  const [isHidden, setIsHidden] = useState(() => {
    try {
      return localStorage.getItem("chemchamp_doubt_fab_hidden") === "true";
    } catch {
      return false;
    }
  });
  const lastScrollY = useRef(0);

  const toggleHideFab = (nextHidden) => {
    soundService.playClick();
    setIsHidden(nextHidden);
    try {
      localStorage.setItem("chemchamp_doubt_fab_hidden", String(nextHidden));
    } catch {
      // ignore storage errors
    }
  };

  // Sync FAB position with smart scroll hide/show of bottom nav
  React.useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.scrollY;
          const diff = currentScrollY - lastScrollY.current;
          if (currentScrollY < 50) {
            setNavVisible(true);
          } else if (diff > 8 && currentScrollY > 70) {
            setNavVisible(false);
          } else if (diff < -8) {
            setNavVisible(true);
          }
          lastScrollY.current = currentScrollY;
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Listen for global custom event to open modal from anywhere
  React.useEffect(() => {
    const handleCustomOpen = () => {
      handleOpen();
    };
    window.addEventListener("open-doubt-modal", handleCustomOpen);
    return () => window.removeEventListener("open-doubt-modal", handleCustomOpen);
  }, []);

  const handleOpen = () => {
    soundService.playClick();
    setSubmittedSuccess(false);
    setErrorMessage("");
    setIsOpen(true);
  };

  const handleClose = () => {
    if (isSubmitting) return;
    setIsOpen(false);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage("ফাইলের সাইজ সর্বোচ্চ ৫MB হতে পারবে।");
      return;
    }

    setErrorMessage("");
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleClearFile = () => {
    setSelectedFile(null);
    setPreviewUrl("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const readFileAsDataUrl = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isPro && monthlyDoubtsUsed >= (freeLimits?.monthlyDoubtsLimit ?? 2)) {
      setIsOpen(false);
      openUpgradeModal({
        featureName: "আনলিমিটেড ডাউট সাপোর্ট",
        reason: `ফ্রি প্ল্যানে মাসে সর্বোচ্চ ${freeLimits?.monthlyDoubtsLimit ?? 2}টি ডাউট স্যারকে পাঠানো যায়। আনলিমিটেড ডাউট সাপোর্টের জন্য PRO আনলক করুন।`,
      });
      return;
    }

    if (!doubtText.trim() && !selectedFile) {
      setErrorMessage("দয়া করে প্রশ্নের বিবরণ লিখুন অথবা খাতার ছবি যুক্ত করুন।");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      let imageUrl = "";

      if (selectedFile) {
        try {
          imageUrl = await uploadToImgBB(selectedFile);
        } catch (imgbbErr) {
          console.warn("ImgBB upload failed, falling back to base64 preview:", imgbbErr);
          // Fallback to data URL if ImgBB API key is missing or fails
          imageUrl = await readFileAsDataUrl(selectedFile);
        }
      }

      const doubtPayload = {
        studentUid: user?.uid || "anonymous",
        studentName: user?.displayName || profile?.displayName || profile?.name || "কেমিস্ট্রি শিক্ষার্থী",
        studentEmail: user?.email || "",
        studentCollege: profile?.college || "ChemChamp শিক্ষার্থী",
        chapterName: chapter,
        queryText: doubtText.trim(),
        imageUrl: imageUrl || null,
        urgency: urgency,
        status: "pending",
        teacherReply: "",
        createdAt: serverTimestamp(),
      };

      await addDoc(collection(db, "doubtBox"), doubtPayload);
      incrementMonthlyDoubt(1);

      // Clear cached doubt list so Profile Doubt Box shows the new submission immediately
      if (user?.uid) {
        cacheService.remove?.(`user_doubts_${user.uid}`).catch(() => {});
      }

      soundService.playCorrect();
      setSubmittedSuccess(true);
      setDoubtText("");
      handleClearFile();

      // Auto close after 2.5 seconds
      setTimeout(() => {
        setIsOpen(false);
        setSubmittedSuccess(false);
      }, 2500);
    } catch (err) {
      console.error("Doubt submission error:", err);
      setErrorMessage("ডাউট জমা দিতে সমস্যা হয়েছে। আপনার ইন্টারনেট কানেকশন চেক করুন।");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* Floating Action Button (FAB) — Hideable & Docks cleanly to right edge */}
      {isHidden ? (
        <div
          className={`floating-doubt-container fixed ${
            navVisible ? "bottom-24" : "bottom-6"
          } md:bottom-8 right-0 z-40 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]`}
        >
          <button
            type="button"
            onClick={() => toggleHideFab(false)}
            title="ডাউট বাটন দেখান"
            aria-label="ডাউট বাটন দেখান"
            className="flex items-center justify-center w-6 h-11 rounded-l-xl bg-slate-900/85 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 border border-r-0 border-emerald-500/35 shadow-lg backdrop-blur-md transition-all active:scale-95 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div
          className={`floating-doubt-container fixed ${
            navVisible
              ? "bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))]"
              : "bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))]"
          } md:bottom-7 right-4 sm:right-6 z-40 group transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]`}
        >
          <div className="relative flex items-center">
            {/* Hide / Collapse Button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleHideFab(true);
              }}
              title="বাটনটি লুকান"
              aria-label="ডাউট বাটন লুকান"
              className="absolute -top-2 -left-2 z-10 w-5 h-5 rounded-full bg-slate-900 border border-slate-700 text-slate-300 hover:bg-rose-500 hover:text-white hover:border-rose-400 flex items-center justify-center shadow-md transition-all active:scale-90 cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>

            <button
              type="button"
              onClick={handleOpen}
              title="স্যারের কাছে ডাউট বক্স 🧪"
              className="flex items-center gap-2 px-3.5 py-2.5 sm:py-3 rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-400 text-slate-950 font-black shadow-xl shadow-emerald-500/30 hover:shadow-emerald-500/50 hover:scale-105 active:scale-95 transition-all border border-emerald-300/40 relative cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 sm:w-5 sm:h-5 text-slate-950 stroke-[2.5]" />
              <span className="text-xs tracking-tight hidden sm:inline">ডাউট জিজ্ঞাসা</span>
              <span className="text-[10px] bg-slate-950/20 px-1.5 py-0.5 rounded-full font-mono">
                ১-ক্লিক
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Popup Form Modal (Native Bottom Sheet on Mobile, Centered Modal on Desktop) */}
      {isOpen && (
        <div
          className="fixed inset-0 z-[100] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200"
          onClick={handleClose}
        >
          <div
            className="bg-slate-900 border-t sm:border border-slate-800 rounded-t-[28px] sm:rounded-[24px] w-full max-w-md shadow-2xl relative overflow-hidden flex flex-col max-h-[90dvh] animate-sheet-up sm:animate-none"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile Drag Handle */}
            <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
              <div className="w-10 h-1 rounded-full bg-slate-700/70" />
            </div>

            {/* Clean Non-Cramped Header */}
            <div className="px-4 sm:px-5 pt-2.5 sm:pt-4 pb-3.5 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                  <Camera className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm sm:text-base font-black text-slate-50 truncate">
                      স্যারের ডাউট বক্স
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 whitespace-nowrap shrink-0">
                      ২৪ ঘণ্টা সাপোর্ট
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">
                    খাতার ম্যাথ বা বিক্রিয়ার ছবি তুলে সরাসরি পাঠান
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClose}
                disabled={isSubmitting}
                aria-label="বন্ধ করুন"
                className="w-8 h-8 rounded-full bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-100 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Success State */}
            {submittedSuccess ? (
              <div className="p-8 text-center space-y-3 animate-in zoom-in-95">
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h4 className="text-base font-black text-slate-50">
                  ডাউট সফলভাবে জমা হয়েছে! 🎉
                </h4>
                <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                  স্যার প্রশ্নটি রিভিউ করে প্রোফাইলের ডাউট বক্সে লিখিত বা ভয়েস সমাধান পাঠিয়ে দেবেন।
                </p>
              </div>
            ) : (
              /* Scrollable Form Body + Sticky Submit Footer */
              <form onSubmit={handleSubmit} className="flex flex-col min-h-0 flex-1">
                <div className="p-4 sm:p-5 space-y-4 text-xs overflow-y-auto flex-1">
                  {errorMessage && (
                    <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 font-semibold flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  {/* Chapter Selection */}
                  <div>
                    <label className="text-xs font-bold text-slate-300 block mb-1.5">
                      অধ্যায় নির্বাচন করুন <span className="text-rose-400">*</span>
                    </label>
                    <select
                      value={chapter}
                      onChange={(e) => setChapter(e.target.value)}
                      className="w-full h-11 bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 text-sm text-slate-100 focus:outline-none transition-colors"
                    >
                      {CHAPTER_OPTIONS.map((ch, idx) => (
                        <option key={idx} value={ch}>
                          {ch}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Question Description */}
                  <div>
                    <label className="text-xs font-bold text-slate-300 block mb-1.5">
                      প্রশ্নের বিবরণ ও কনফিউশন <span className="text-rose-400">*</span>
                    </label>
                    <textarea
                      rows={3}
                      value={doubtText}
                      onChange={(e) => setDoubtText(e.target.value)}
                      placeholder="যেমন: এই বিক্রিয়ার মেকানিজম বা বাফার দ্রবণের অঙ্কে কোন সূত্রে মান বসালে উত্তর মিলবে?"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl p-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none transition-colors resize-none leading-relaxed"
                    />
                  </div>

                  {/* Photo Upload */}
                  <div>
                    <label className="text-xs font-bold text-slate-300 block mb-1.5">
                      খাতার ছবি বা স্ক্রিনশট{" "}
                      <span className="text-slate-400 font-normal">(ঐচ্ছিক)</span>
                    </label>

                    <input
                      type="file"
                      ref={fileInputRef}
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />

                    {previewUrl ? (
                      <div className="relative rounded-2xl overflow-hidden border border-emerald-500/40 bg-slate-950 p-2">
                        <img
                          src={previewUrl}
                          alt="Preview"
                          className="max-h-40 w-full object-contain rounded-xl bg-black/20"
                        />
                        <button
                          type="button"
                          onClick={handleClearFile}
                          aria-label="ছবি মুছুন"
                          className="absolute top-3 right-3 w-7 h-7 rounded-full bg-rose-500 text-white hover:bg-rose-600 flex items-center justify-center shadow-md cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                        <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1.5 px-1">
                          <span className="truncate max-w-[65%]">{selectedFile?.name}</span>
                          <span className="text-emerald-400 font-bold shrink-0">সংযুক্ত ✓</span>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full border-2 border-dashed border-slate-800 hover:border-emerald-500/50 bg-slate-950/60 hover:bg-slate-950 rounded-2xl p-4 text-center cursor-pointer transition-all group"
                      >
                        <div className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 group-hover:text-emerald-400 flex items-center justify-center mx-auto mb-2 transition-colors">
                          <Upload className="w-4 h-4" />
                        </div>
                        <p className="text-xs font-bold text-slate-200 group-hover:text-emerald-400 transition-colors">
                          খাতার ছবি তুলুন বা গ্যালারি থেকে দিন
                        </p>
                        <p className="text-[10.5px] text-slate-400 mt-0.5">
                          PNG, JPG, WebP (সর্বোচ্চ ৫ MB)
                        </p>
                      </button>
                    )}
                  </div>

                  {/* Clean Segmented Priority Control */}
                  <div>
                    <label className="text-xs font-bold text-slate-300 block mb-1.5">
                      প্রায়োরিটি
                    </label>
                    <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          soundService.playClick();
                          setUrgency("normal");
                        }}
                        className={`h-9 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          urgency === "normal"
                            ? "bg-emerald-500 text-slate-950 font-black shadow-sm"
                            : "text-slate-400 hover:text-slate-100"
                        }`}
                      >
                        সাধারণ
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundService.playClick();
                          setUrgency("urgent");
                        }}
                        className={`h-9 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          urgency === "urgent"
                            ? "bg-rose-500 text-white font-black shadow-sm"
                            : "text-slate-400 hover:text-slate-100"
                        }`}
                      >
                        <Flame className={`w-3.5 h-3.5 ${urgency === "urgent" ? "fill-white" : "text-rose-400"}`} />
                        <span>জরুরি (পরীক্ষা)</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Sticky Submit Footer with Mobile Safe Area */}
                <div className="px-4 sm:px-5 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:pb-4 border-t border-slate-800 bg-slate-900 shrink-0">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 transition-all shadow-md shadow-emerald-500/15 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>আপলোড ও জমা হচ্ছে...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>ডাউট পাঠান</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
