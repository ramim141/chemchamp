import React, { useState, useRef } from "react";
import {
  HelpCircle,
  Camera,
  X,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Flame,
  Send,
  ChevronLeft,
  Lock,
} from "lucide-react";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../services/firebase";
import { useAuth } from "../../context/AuthContext";
import { useSubscription } from "../../context/SubscriptionContext";
import { useSiteSettings } from "../../services/siteSettingsService";
import { useFeatureFlags } from "../../services/featureFlagService";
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
  const siteSettings = useSiteSettings();
  const featureFlags = useFeatureFlags();
  const {
    isPro,
    freeLimits,
    monthlyDoubtsUsed,
    customMonthlyDoubtsLimit,
    incrementMonthlyDoubt,
    openUpgradeModal,
  } = useSubscription();

  const rawWhatsapp = String(siteSettings?.supportWhatsapp || "").replace(/\D/g, "");
  const whatsappDigits =
    rawWhatsapp.length === 11 && rawWhatsapp.startsWith("01")
      ? `88${rawWhatsapp}`
      : rawWhatsapp;
  const whatsappUrl = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
        `আসসালামু আলাইকুম, আমি ChemChamp থেকে সাপোর্ট চাচ্ছি।${
          user?.email ? ` (${user.email})` : ""
        }`
      )}`
    : "";
  const supportEmail = siteSettings?.supportEmail || "support@chemchamp.com";
  const [waNotice, setWaNotice] = useState(false);

  const handleWhatsappFallback = () => {
    soundService.playClick();
    setWaNotice(true);
    setTimeout(() => setWaNotice(false), 3500);
  };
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
  const [isWaHidden, setIsWaHidden] = useState(() => {
    try {
      return localStorage.getItem("chemchamp_wa_fab_hidden") === "true";
    } catch {
      return false;
    }
  });
  const lastScrollY = useRef(0);

  const toggleHideFab = (nextHidden) => {
    soundService.playClick();
    setIsHidden(nextHidden);
    if (!nextHidden) {
      setIsWaHidden(false);
      try {
        localStorage.setItem("chemchamp_wa_fab_hidden", "false");
      } catch {
        // ignore storage errors
      }
    }
    try {
      localStorage.setItem("chemchamp_doubt_fab_hidden", String(nextHidden));
    } catch {
      // ignore storage errors
    }
  };

  const hideWhatsappFab = (e) => {
    e.preventDefault();
    e.stopPropagation();
    soundService.playClick();
    setIsWaHidden(true);
    setWaNotice(false);
    try {
      localStorage.setItem("chemchamp_wa_fab_hidden", "true");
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

  const effectiveDoubtsLimit = customMonthlyDoubtsLimit || (freeLimits?.monthlyDoubtsLimit ?? 2);
  const isDoubtLocked =
    !isPro && monthlyDoubtsUsed >= effectiveDoubtsLimit;

  const handleOpen = React.useCallback(() => {
    soundService.playClick();
    if (isDoubtLocked) {
      openUpgradeModal({
        featureName: "আনলিমিটেড স্যারের ডাউট সাপোর্ট",
        reason: `ফ্রি প্ল্যানে মাসে সর্বোচ্চ ${freeLimits?.monthlyDoubtsLimit ?? 2}টি ডাউট পাঠানো যায়। আনলিমিটেড ডাউট সমাধান পেতে ChemChamp PRO আনলক করুন।`,
      });
      return;
    }
    setSubmittedSuccess(false);
    setErrorMessage("");
    setIsOpen(true);
  }, [isDoubtLocked, openUpgradeModal, freeLimits?.monthlyDoubtsLimit]);

  // Listen for global custom event to open modal from anywhere
  React.useEffect(() => {
    const handleCustomOpen = () => {
      handleOpen();
    };
    window.addEventListener("open-doubt-modal", handleCustomOpen);
    return () => window.removeEventListener("open-doubt-modal", handleCustomOpen);
  }, [handleOpen]);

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
    if (isDoubtLocked) {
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

      if (user?.uid) {
        cacheService.remove?.(`user_doubts_${user.uid}`).catch(() => {});
      }

      soundService.playCorrect();
      setSubmittedSuccess(true);
      setDoubtText("");
      handleClearFile();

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

  if (featureFlags?.doubtBoxEnabled === false) return null;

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
          } md:bottom-7 right-4 sm:right-6 z-40 flex flex-col items-end gap-2.5 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]`}
        >
          {/* Floating WhatsApp Support Button (Number managed from /admin/settings) */}
          {!isWaHidden && (
            <div className="relative flex flex-col items-end">
              {waNotice && !whatsappUrl && (
                <div className="mb-2 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-[11px] text-slate-200 shadow-lg max-w-[230px] text-right leading-relaxed">
                  WhatsApp নম্বর এখনো সেট করা হয়নি। অ্যাডমিন প্যানেল (<span className="font-mono text-emerald-400">/admin/settings</span>) থেকে নম্বর যোগ করুন অথবা{" "}
                  <a href={`mailto:${supportEmail}`} className="text-emerald-400 underline">
                    ইমেইল করুন
                  </a>
                  ।
                </div>
              )}

              <div className="relative flex items-center">
                {/* Close / Hide WhatsApp Button */}
                <button
                  type="button"
                  onClick={hideWhatsappFab}
                  title="WhatsApp বাটন বন্ধ করুন"
                  aria-label="WhatsApp বাটন বন্ধ করুন"
                  className="absolute -top-2 -left-2 z-10 w-5 h-5 rounded-full bg-slate-900 border border-slate-700 text-slate-300 hover:bg-rose-500 hover:text-white hover:border-rose-400 flex items-center justify-center shadow-md transition-all active:scale-90 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>

                {whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => soundService.playClick()}
                    title="WhatsApp সাপোর্ট"
                    aria-label="WhatsApp সাপোর্ট"
                    className="flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white preserve-white font-black text-xs shadow-md hover:shadow-lg hover:scale-105 active:scale-95 transition-all border border-white/20"
                  >
                    <svg
                      className="w-4 h-4 shrink-0 fill-current"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path d="M20.52 3.48A11.82 11.82 0 0 0 12.06 0C5.49 0 .14 5.34.14 11.92c0 2.1.55 4.15 1.6 5.96L0 24l6.29-1.65a11.88 11.88 0 0 0 5.77 1.47h.01c6.57 0 11.92-5.34 11.92-11.92 0-3.18-1.24-6.18-3.47-8.42ZM12.07 21.8h-.01a9.86 9.86 0 0 1-5.03-1.38l-.36-.21-3.73.98 1-3.64-.24-.37a9.86 9.86 0 0 1-1.52-5.26c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.13 1.03 7 2.9a9.83 9.83 0 0 1 2.89 7c0 5.45-4.44 9.87-9.9 9.87Zm5.43-7.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.87 1.22 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.69.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z" />
                    </svg>
                    <span className="hidden sm:inline tracking-tight">WhatsApp সাপোর্ট</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={handleWhatsappFallback}
                    title="WhatsApp সাপোর্ট"
                    aria-label="WhatsApp সাপোর্ট"
                    className="flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white preserve-white font-black text-xs shadow-md hover:shadow-lg hover:scale-105 active:scale-95 transition-all border border-white/20 cursor-pointer"
                  >
                    <svg
                      className="w-4 h-4 shrink-0 fill-current"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path d="M20.52 3.48A11.82 11.82 0 0 0 12.06 0C5.49 0 .14 5.34.14 11.92c0 2.1.55 4.15 1.6 5.96L0 24l6.29-1.65a11.88 11.88 0 0 0 5.77 1.47h.01c6.57 0 11.92-5.34 11.92-11.92 0-3.18-1.24-6.18-3.47-8.42ZM12.07 21.8h-.01a9.86 9.86 0 0 1-5.03-1.38l-.36-.21-3.73.98 1-3.64-.24-.37a9.86 9.86 0 0 1-1.52-5.26c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.13 1.03 7 2.9a9.83 9.83 0 0 1 2.89 7c0 5.45-4.44 9.87-9.9 9.87Zm5.43-7.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.87 1.22 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.69.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z" />
                    </svg>
                    <span className="hidden sm:inline tracking-tight">WhatsApp সাপোর্ট</span>
                  </button>
                )}
              </div>
            </div>
          )}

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
              title={isDoubtLocked ? "ডাউট লিমিট শেষ — PRO আনলক করুন" : "স্যারের কাছে ডাউট বক্স 🧪"}
              className={`flex items-center gap-2 px-3.5 py-2.5 sm:py-3 rounded-full font-black shadow-lg hover:scale-105 active:scale-95 transition-all border relative cursor-pointer ${
                isDoubtLocked
                  ? "bg-gradient-to-r from-amber-500 via-orange-500 to-amber-400 text-slate-950 shadow-amber-500/25 border-amber-300/50"
                  : "bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-400 text-slate-950 shadow-emerald-500/25 hover:shadow-emerald-500/40 border-emerald-300/40"
              }`}
            >
              {isDoubtLocked ? (
                <Lock className="w-4 h-4 sm:w-5 sm:h-5 text-slate-950 stroke-[2.5]" />
              ) : (
                <HelpCircle className="w-4 h-4 sm:w-5 sm:h-5 text-slate-950 stroke-[2.5]" />
              )}
              <span className="text-xs tracking-tight hidden sm:inline">
                {isDoubtLocked ? "ডাউট (PRO)" : "ডাউট জিজ্ঞাসা"}
              </span>
              <span className="text-[10px] bg-slate-950/20 px-1.5 py-0.5 rounded-full font-mono">
                {isDoubtLocked ? "লকড" : "১-ক্লিক"}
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

            {/* Clean Header */}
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
                <div className="px-4 sm:px-5 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:pb-4 border-t border-slate-800 bg-slate-900 space-y-2 shrink-0">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 transition-all shadow-sm active:scale-[0.98] disabled:opacity-50 cursor-pointer"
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

                  {whatsappUrl && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => soundService.playClick()}
                      className="w-full h-9 rounded-xl bg-[#25D366]/12 hover:bg-[#25D366]/20 border border-[#25D366]/30 text-[#25D366] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>জরুরি হেল্প? সরাসরি WhatsApp-এ মেসেজ দিন</span>
                    </a>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
