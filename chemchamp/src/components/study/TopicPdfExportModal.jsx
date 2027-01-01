import React, { useState, useMemo, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X,
  FileDown,
  Printer,
  Check,
  Sparkles,
  BookMarked,
  Zap,
  Image as ImageIcon,
  Tag,
  Shield,
  Type,
  Palette,
  FileText,
  User,
  Loader2,
} from "lucide-react";
import ChemistryMarkdownViewer from "../common/ChemistryMarkdownViewer";
import KaTeXMath from "../common/KaTeXMath";
import { CHEMISTRY_3D_MODELS } from "../../data/chemistry3dModels";
import { soundService } from "../../services/soundService";
import { useSubscription } from "../../context/SubscriptionContext";

const INLINE_3D_SHORTCODE_RE = /\[\[3d:([a-zA-Z0-9_,\-\s]+)\]\]/g;

function replace3dShortcodesForPrint(md = "") {
  if (!md || !md.includes("[[3d:")) return md;
  return md.replace(INLINE_3D_SHORTCODE_RE, (_, rawIds) => {
    const names = rawIds
      .split(",")
      .map((id) => CHEMISTRY_3D_MODELS.find((m) => m.id === id.trim())?.title || id.trim())
      .filter(Boolean);
    return `\n\n> **🧊 ইন্টারেক্টিভ 3D অ্যানিমেশন (${names.join(", ")}):** এই অংশের ৩৬০° 3D সিমুলেশনটি ChemChamp অ্যাপে লাইভ দেখুন।\n\n`;
  });
}

function getPrintStyles({ pageSize, fontSize, colorMode, includeImages, showWatermark }) {
  const baseFontPx = fontSize === "sm" ? "11.5px" : fontSize === "lg" ? "15px" : "13px";
  const lineHeight = fontSize === "sm" ? "1.55" : fontSize === "lg" ? "1.8" : "1.68";
  const isBw = colorMode === "bw";

  const accent = isBw ? "#111827" : "#059669";
  const accentSoftBg = isBw ? "#f3f4f6" : "#ecfdf5";
  const accentBorder = isBw ? "#9ca3af" : "#10b981";
  const amberBg = isBw ? "#f9fafb" : "#fffbeb";
  const amberBorder = isBw ? "#6b7280" : "#f59e0b";
  const headingColor = isBw ? "#000000" : "#0f172a";
  const bodyColor = isBw ? "#111827" : "#1e293b";

  return `
    @page {
      size: ${pageSize};
      margin: 14mm 14mm 16mm 14mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff !important;
      color: ${bodyColor} !important;
      font-family: 'Noto Sans Bengali', 'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      font-size: ${baseFontPx} !important;
      line-height: ${lineHeight} !important;
    }
    .pdf-root {
      position: relative;
      max-width: 100%;
      margin: 0 auto;
    }
    ${
      showWatermark
        ? `.pdf-watermark {
            position: fixed;
            top: 46%;
            left: 50%;
            transform: translate(-50%, -50%) rotate(-32deg);
            font-size: 42px;
            font-weight: 800;
            letter-spacing: 0.08em;
            color: rgba(15, 23, 42, 0.045);
            white-space: nowrap;
            pointer-events: none;
            z-index: 0;
          }`
        : `.pdf-watermark { display: none; }`
    }
    .pdf-content {
      position: relative;
      z-index: 1;
    }
    .pdf-header {
      border-bottom: 2px solid ${accent};
      padding-bottom: 12px;
      margin-bottom: 18px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 16px;
    }
    .pdf-brand {
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: ${accent};
      margin-bottom: 4px;
    }
    .pdf-title {
      font-size: 22px;
      font-weight: 800;
      color: ${headingColor};
      margin: 0;
      line-height: 1.25;
    }
    .pdf-subtitle {
      font-size: 12px;
      color: #475569;
      margin-top: 4px;
    }
    .pdf-meta {
      text-align: right;
      font-size: 11px;
      color: #475569;
      flex-shrink: 0;
    }
    .pdf-meta strong {
      color: ${headingColor};
      display: block;
      font-size: 12px;
    }
    .pdf-badges {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin: 8px 0 14px 0;
    }
    .pdf-badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 700;
      background: ${accentSoftBg};
      border: 1px solid ${accentBorder};
      color: ${accent};
    }
    .pdf-section {
      margin-bottom: 20px;
    }
    .pdf-subtopic-title {
      font-size: 16px;
      font-weight: 800;
      color: ${headingColor};
      border-left: 4px solid ${accent};
      padding: 4px 0 4px 10px;
      margin: 18px 0 10px 0;
      background: ${accentSoftBg};
      border-radius: 0 6px 6px 0;
      page-break-after: avoid;
      break-after: avoid;
    }
    .pdf-markdown, .pdf-markdown * {
      color: ${bodyColor} !important;
      background-color: transparent !important;
    }
    .pdf-markdown h1, .pdf-markdown h2, .pdf-markdown h3, .pdf-markdown h4 {
      color: ${headingColor} !important;
      font-weight: 800 !important;
      margin-top: 14px !important;
      margin-bottom: 6px !important;
      page-break-after: avoid !important;
      break-after: avoid !important;
    }
    .pdf-markdown h2 {
      font-size: 1.2em !important;
      border-bottom: 1px solid #e2e8f0 !important;
      padding-bottom: 4px !important;
    }
    .pdf-markdown h3 {
      font-size: 1.08em !important;
      color: ${accent} !important;
    }
    .pdf-markdown p {
      margin: 6px 0 !important;
    }
    .pdf-markdown ul, .pdf-markdown ol {
      margin: 6px 0 !important;
      padding-left: 20px !important;
    }
    .pdf-markdown li {
      margin: 3px 0 !important;
    }
    .pdf-markdown blockquote {
      border-left: 3px solid ${accentBorder} !important;
      background: ${accentSoftBg} !important;
      padding: 8px 12px !important;
      margin: 10px 0 !important;
      border-radius: 0 8px 8px 0 !important;
      break-inside: avoid !important;
    }
    .pdf-markdown table {
      width: 100% !important;
      border-collapse: collapse !important;
      margin: 10px 0 !important;
      font-size: 0.92em !important;
      break-inside: avoid !important;
    }
    .pdf-markdown th, .pdf-markdown td {
      border: 1px solid #cbd5e1 !important;
      padding: 6px 8px !important;
      text-align: left !important;
    }
    .pdf-markdown th {
      background: ${accentSoftBg} !important;
      font-weight: 800 !important;
      color: ${headingColor} !important;
    }
    .pdf-markdown img {
      ${
        includeImages
          ? `max-width: 100% !important; max-height: 360px !important; object-fit: contain !important; border-radius: 8px !important; margin: 10px auto !important; display: block !important; break-inside: avoid !important; ${
              isBw ? "filter: grayscale(100%) contrast(1.1) !important;" : ""
            }`
          : "display: none !important;"
      }
    }
    .pdf-markdown code {
      background: #f1f5f9 !important;
      padding: 1px 4px !important;
      border-radius: 4px !important;
      font-size: 0.9em !important;
    }
    .pdf-box {
      border: 1px solid ${amberBorder};
      background: ${amberBg};
      border-radius: 10px;
      padding: 12px 14px;
      margin-top: 16px;
      break-inside: avoid;
    }
    .pdf-box-title {
      font-size: 13px;
      font-weight: 800;
      color: ${headingColor};
      margin: 0 0 8px 0;
    }
    .pdf-highlight-item {
      border-left: 3px solid ${amberBorder};
      padding: 4px 0 4px 10px;
      margin-bottom: 8px;
      break-inside: avoid;
    }
    .pdf-highlight-meta {
      font-size: 10px;
      font-weight: 700;
      color: #475569;
      margin-bottom: 2px;
    }
    .pdf-footer {
      margin-top: 24px;
      padding-top: 10px;
      border-top: 1px dashed #cbd5e1;
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      color: #64748b;
    }
    .katex, .katex * {
      color: ${headingColor} !important;
    }
  `;
}

export default function TopicPdfExportModal({
  isOpen,
  onClose,
  chapter = {},
  topic = null,
  subtopics = [],
  activeSubtopicIndex = 0,
  quickRevisionPoints = [],
  studentName = "",
  studentEmail = "",
}) {
  const { canDownloadPdf } = useSubscription();
  const [scope, setScope] = useState(subtopics.length > 1 ? "all" : "current"); // "all" | "current"
  const [includeHighlights, setIncludeHighlights] = useState(true);
  const [includeRevision, setIncludeRevision] = useState(true);
  const [includeExamBadges, setIncludeExamBadges] = useState(true);
  const [includeImages, setIncludeImages] = useState(true);
  const [showWatermark, setShowWatermark] = useState(true);
  const [fontSize, setFontSize] = useState("base"); // "sm" | "base" | "lg"
  const [colorMode, setColorMode] = useState("color"); // "color" | "bw"
  const [pageSize, setPageSize] = useState("A4"); // "A4" | "Letter"
  const [customName, setCustomName] = useState(studentName || "ChemChamp শিক্ষার্থী");
  const [exporting, setExporting] = useState(false);

  const printSourceRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  const sectionsToExport = useMemo(() => {
    if (!topic) return [];
    if (Array.isArray(subtopics) && subtopics.length > 0) {
      if (scope === "current") {
        const cur = subtopics[activeSubtopicIndex] || subtopics[0];
        return cur ? [cur] : [];
      }
      return subtopics;
    }
    return [topic];
  }, [topic, subtopics, scope, activeSubtopicIndex]);

  const allHighlights = useMemo(() => {
    const list = [];
    sectionsToExport.forEach((sec) => {
      if (Array.isArray(sec?.bookHighlights)) {
        sec.bookHighlights.forEach((h) => list.push(h));
      }
    });
    if (list.length === 0 && Array.isArray(topic?.bookHighlights)) {
      topic.bookHighlights.forEach((h) => list.push(h));
    }
    return list;
  }, [sectionsToExport, topic]);

  const todayFormatted = useMemo(() => {
    try {
      return new Date().toLocaleDateString("bn-BD", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    } catch {
      return new Date().toISOString().split("T")[0];
    }
  }, []);

  if (!isOpen || !topic || !canDownloadPdf) return null;

  const paperLabel =
    Number(chapter?.paper) === 1 || chapter?.paper === "১ম পত্র"
      ? "রসায়ন ১ম পত্র"
      : "রসায়ন ২য় পত্র";

  const handleGeneratePdf = () => {
    if (!canDownloadPdf || !printSourceRef.current) return;
    soundService.playClick();
    setExporting(true);

    try {
      const contentHtml = printSourceRef.current.innerHTML;
      const iframe = document.createElement("iframe");
      iframe.style.position = "fixed";
      iframe.style.right = "0";
      iframe.style.bottom = "0";
      iframe.style.width = "0";
      iframe.style.height = "0";
      iframe.style.border = "0";
      iframe.setAttribute("aria-hidden", "true");
      document.body.appendChild(iframe);

      const doc = iframe.contentWindow?.document;
      if (!doc) {
        document.body.removeChild(iframe);
        setExporting(false);
        return;
      }

      // Copy KaTeX & Google Fonts stylesheets from parent document
      const styleLinks = Array.from(
        document.querySelectorAll('link[rel="stylesheet"]')
      )
        .map((link) => `<link rel="stylesheet" href="${link.href}" />`)
        .join("\n");

      const safeTitle = `ChemChamp - ${topic.title || chapter.title || "Lecture Note"}`;
      const customCss = getPrintStyles({
        pageSize,
        fontSize,
        colorMode,
        includeImages,
        showWatermark,
      });

      doc.open();
      doc.write(`<!doctype html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <title>${safeTitle.replace(/[<>]/g, "")}</title>
  ${styleLinks}
  <style>${customCss}</style>
</head>
<body>
  <div class="pdf-root">
    ${
      showWatermark
        ? `<div class="pdf-watermark">ChemChamp PRO • ${(customName || "").replace(/[<>]/g, "")}</div>`
        : ""
    }
    <div class="pdf-content">
      ${contentHtml}
    </div>
  </div>
</body>
</html>`);
      doc.close();

      const prevDocTitle = document.title;
      document.title = safeTitle;

      const triggerPrint = () => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } finally {
          setTimeout(() => {
            document.title = prevDocTitle;
            if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
            setExporting(false);
          }, 800);
        }
      };

      // Wait briefly for fonts & images inside iframe to settle before print dialog
      setTimeout(() => {
        const imgs = Array.from(doc.querySelectorAll("img"));
        if (!includeImages || imgs.length === 0) {
          triggerPrint();
          return;
        }
        let settled = 0;
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          triggerPrint();
        };
        const safety = setTimeout(finish, 2500);
        imgs.forEach((img) => {
          if (img.complete) {
            settled += 1;
            if (settled >= imgs.length) {
              clearTimeout(safety);
              finish();
            }
          } else {
            img.onload = img.onerror = () => {
              settled += 1;
              if (settled >= imgs.length) {
                clearTimeout(safety);
                finish();
              }
            };
          }
        });
      }, 350);
    } catch (err) {
      console.error("PDF export error:", err);
      setExporting(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[110] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-800 bg-slate-950/70 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-400 shrink-0">
              <FileDown className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-black text-white truncate">
                  কাস্টমাইজড PDF ডাউনলোড
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-[10px] font-black text-amber-300 shrink-0">
                  PRO
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                {chapter?.title} ➔ {topic?.title}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body: Customization Controls + Live Paper Preview */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Customization Options */}
          <div className="lg:col-span-7 space-y-4 text-xs">
            {/* 1. Scope */}
            {subtopics.length > 1 && (
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-emerald-400" />
                  <span>কোন অংশটুকু PDF করবেন?</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: "all", label: `পুরো টপিক (${subtopics.length}টি সাব-টপিক)` },
                    { id: "current", label: "শুধু বর্তমান সাব-টপিক" },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setScope(opt.id)}
                      className={`py-2 px-3 rounded-xl border font-bold text-left transition-all cursor-pointer ${
                        scope === opt.id
                          ? "bg-emerald-500/15 border-emerald-500/45 text-emerald-300"
                          : "bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 2. Content Toggles */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>কন্টেন্ট কাস্টমাইজেশন</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  {
                    label: `বইয়ের দাগানো লাইন (${allHighlights.length})`,
                    icon: BookMarked,
                    val: includeHighlights,
                    set: setIncludeHighlights,
                  },
                  {
                    label: "৩০ সেকেন্ড রিভিশন শিট",
                    icon: Zap,
                    val: includeRevision,
                    set: setIncludeRevision,
                  },
                  {
                    label: "বোর্ড/এডমিশন এক্সাম ব্যাজ",
                    icon: Tag,
                    val: includeExamBadges,
                    set: setIncludeExamBadges,
                  },
                  {
                    label: "ডায়াগ্রাম ও ছবি রাখুন",
                    icon: ImageIcon,
                    val: includeImages,
                    set: setIncludeImages,
                  },
                  {
                    label: "হালকা PRO ওয়াটারমার্ক",
                    icon: Shield,
                    val: showWatermark,
                    set: setShowWatermark,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => item.set((v) => !v)}
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        item.val
                          ? "bg-slate-800/80 border-emerald-500/40 text-white"
                          : "bg-slate-950/60 border-slate-800 text-slate-500 hover:text-slate-300"
                      }`}
                    >
                      <span className="flex items-center gap-2 font-semibold truncate">
                        <Icon className={`w-3.5 h-3.5 shrink-0 ${item.val ? "text-emerald-400" : "text-slate-600"}`} />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span
                        className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 border ${
                          item.val
                            ? "bg-emerald-500 border-emerald-400 text-slate-950"
                            : "bg-slate-950 border-slate-700"
                        }`}
                      >
                        {item.val && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Layout: Font Size, Color Mode, Page Size */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                  <Type className="w-3.5 h-3.5 text-cyan-400" />
                  <span>ফন্ট সাইজ</span>
                </label>
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800">
                  {[
                    { id: "sm", label: "ছোট" },
                    { id: "base", label: "মাঝারি" },
                    { id: "lg", label: "বড়" },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFontSize(f.id)}
                      className={`py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                        fontSize === f.id
                          ? "bg-emerald-500 text-slate-950 font-black"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                  <Palette className="w-3.5 h-3.5 text-purple-400" />
                  <span>কালার মোড</span>
                </label>
                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800">
                  {[
                    { id: "color", label: "রঙিন" },
                    { id: "bw", label: "সাদা-কালো" },
                  ].map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setColorMode(c.id)}
                      className={`py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                        colorMode === c.id
                          ? "bg-emerald-500 text-slate-950 font-black"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                  <Printer className="w-3.5 h-3.5 text-amber-400" />
                  <span>পেজ সাইজ</span>
                </label>
                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800">
                  {["A4", "Letter"].map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setPageSize(sz)}
                      className={`py-1.5 rounded-lg font-bold font-mono transition-colors cursor-pointer ${
                        pageSize === sz
                          ? "bg-emerald-500 text-slate-950 font-black"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 4. Personalized Cover Name */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-teal-400" />
                <span>PDF হেডারে আপনার নাম</span>
              </label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="আপনার নাম লিখুন..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Right: Live A4 Paper Style Preview */}
          <div className="lg:col-span-5 flex flex-col">
            <span className="text-[11px] font-bold text-slate-400 mb-2">
              লাইভ পেজ প্রিভিউ ({pageSize} • {colorMode === "bw" ? "Ink-Saver" : "রঙিন"})
            </span>
            <div
              className={`flex-1 rounded-xl border border-slate-700 bg-white text-slate-900 p-4 shadow-inner overflow-hidden relative flex flex-col justify-between min-h-[260px] ${
                colorMode === "bw" ? "grayscale" : ""
              }`}
            >
              {showWatermark && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden">
                  <span className="-rotate-25 text-lg font-black text-slate-900/[0.06] whitespace-nowrap">
                    ChemChamp PRO • {customName}
                  </span>
                </div>
              )}

              <div className="relative z-10 space-y-2.5">
                <div
                  className={`pb-2 border-b-2 flex items-end justify-between gap-2 ${
                    colorMode === "bw" ? "border-slate-900" : "border-emerald-600"
                  }`}
                >
                  <div className="min-w-0">
                    <p
                      className={`text-[8px] font-black uppercase tracking-wider ${
                        colorMode === "bw" ? "text-slate-700" : "text-emerald-600"
                      }`}
                    >
                      ChemChamp PRO • {paperLabel}
                    </p>
                    <h4 className="text-xs font-black text-slate-900 leading-snug truncate">
                      {topic?.title}
                    </h4>
                  </div>
                  <div className="text-right text-[8px] text-slate-500 shrink-0">
                    <div className="font-bold text-slate-800">{customName || "শিক্ষার্থী"}</div>
                    <div>{todayFormatted}</div>
                  </div>
                </div>

                <div
                  className={`space-y-1.5 ${
                    fontSize === "sm" ? "text-[9px]" : fontSize === "lg" ? "text-[11px]" : "text-[10px]"
                  }`}
                >
                  {sectionsToExport.slice(0, 3).map((sec, idx) => (
                    <div key={sec.id || idx} className="space-y-1">
                      <div
                        className={`px-2 py-0.5 font-bold rounded-r border-l-2 truncate ${
                          colorMode === "bw"
                            ? "bg-slate-100 border-slate-800 text-slate-900"
                            : "bg-emerald-50 border-emerald-600 text-slate-900"
                        }`}
                      >
                        {sec.title}
                      </div>
                      <div className="h-1.5 bg-slate-200 rounded w-11/12" />
                      <div className="h-1.5 bg-slate-200 rounded w-4/5" />
                    </div>
                  ))}
                  {sectionsToExport.length > 3 && (
                    <p className="text-[9px] text-slate-500 font-semibold">
                      + আরও {sectionsToExport.length - 3}টি সাব-টপিক...
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-1 pt-1">
                  {includeImages && (
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[8px] font-bold text-slate-700">
                      🖼️ ডায়াগ্রাম
                    </span>
                  )}
                  {includeHighlights && allHighlights.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-100 text-[8px] font-bold text-amber-800">
                      📌 {allHighlights.length}টি দাগানো লাইন
                    </span>
                  )}
                  {includeRevision && quickRevisionPoints.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-[8px] font-bold text-emerald-800">
                      ⚡ রিভিশন শিট
                    </span>
                  )}
                </div>
              </div>

              <div className="relative z-10 pt-2 mt-3 border-t border-dashed border-slate-300 flex items-center justify-between text-[8px] text-slate-400">
                <span>chemchamp.com</span>
                <span>ভেক্টর বাংলা ও KaTeX PDF</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Action Bar */}
        <div className="px-5 py-3.5 border-t border-slate-800 bg-slate-950/70 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <p className="text-[11px] text-slate-400">
            💡 প্রিন্ট ডায়ালগে <strong>"Save as PDF"</strong> সিলেক্ট করে এক ক্লিকেই ঝকঝকে PDF সেভ করুন।
          </p>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={handleGeneratePdf}
              className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer disabled:opacity-60"
            >
              {exporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>PDF তৈরি হচ্ছে...</span>
                </>
              ) : (
                <>
                  <FileDown className="w-4 h-4" />
                  <span>PDF ডাউনলোড / সেভ করুন</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Hidden Full Rendered Document Source for Print-to-PDF */}
        <div ref={printSourceRef} className="hidden" aria-hidden="true">
          <div className="pdf-header">
            <div>
              <div className="pdf-brand">
                ChemChamp PRO • {paperLabel} • {chapter?.title || ""}
              </div>
              <h1 className="pdf-title">{topic?.title}</h1>
              {topic?.summary && <div className="pdf-subtitle">{topic.summary}</div>}
            </div>
            <div className="pdf-meta">
              <strong>{customName || studentName || "ChemChamp শিক্ষার্থী"}</strong>
              {studentEmail ? <div>{studentEmail}</div> : null}
              <div>তারিখ: {todayFormatted}</div>
            </div>
          </div>

          {includeExamBadges && Array.isArray(topic?.examTags) && topic.examTags.length > 0 && (
            <div className="pdf-badges">
              {topic.examTags.map((tag, i) => (
                <span key={i} className="pdf-badge">
                  ★ {tag}
                </span>
              ))}
            </div>
          )}

          {sectionsToExport.map((sec, idx) => (
            <div key={sec.id || idx} className="pdf-section">
              {sectionsToExport.length > 1 && (
                <h2 className="pdf-subtopic-title">
                  {idx + 1}. {sec.title}
                </h2>
              )}
              {includeExamBadges && Array.isArray(sec?.examTags) && sec.examTags.length > 0 && (
                <div className="pdf-badges">
                  {sec.examTags.map((tag, tIdx) => (
                    <span key={tIdx} className="pdf-badge">
                      ★ {tag}
                    </span>
                  ))}
                </div>
              )}
              <div className="pdf-markdown">
                <ChemistryMarkdownViewer
                  content={replace3dShortcodesForPrint(
                    sec?.notesMarkdown || sec?.summary || ""
                  )}
                />
              </div>
            </div>
          ))}

          {includeHighlights && allHighlights.length > 0 && (
            <div className="pdf-box">
              <h3 className="pdf-box-title">📌 বইয়ের গুরুত্বপূর্ণ দাগানো লাইন (Textbook Highlights)</h3>
              {allHighlights.map((item, idx) => (
                <div key={idx} className="pdf-highlight-item">
                  <div className="pdf-highlight-meta">
                    {item.bookName || "পাঠ্যবই"}
                    {item.pageNumber ? ` • ${item.pageNumber}` : ""}
                  </div>
                  <div>
                    <KaTeXMath math={item.text || ""} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {includeRevision && quickRevisionPoints.length > 0 && (
            <div className="pdf-box">
              <h3 className="pdf-box-title">⚡ পরীক্ষার আগে ৩০ সেকেন্ডে রিভিশন পয়েন্টস</h3>
              {quickRevisionPoints.map((pt, idx) => (
                <div key={idx} className="pdf-highlight-item">
                  {pt.tag && <div className="pdf-highlight-meta">{pt.tag}</div>}
                  <div>
                    {idx + 1}. <KaTeXMath math={pt.text || ""} />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pdf-footer">
            <span>ChemChamp • স্মার্ট HSC ও এডমিশন কেমিস্ট্রি প্ল্যাটফর্ম</span>
            <span>chemchamp.com • PRO পার্সোনাল স্টাডি কপি</span>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
