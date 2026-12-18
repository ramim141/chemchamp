import React, { useMemo, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
import { parseBlocks, renderBlocks } from "./markdownEngine";

/**
 * ChemistryMarkdownViewer
 * পূর্ণাঙ্গ মার্কডাউন + KaTeX রেন্ডারার (হেডিং, টেবিল, লিস্ট, কলআউট, $..$ ও $$..$$ সমীকরণ)
 * এবং ইমেজে ক্লিক করলে ফুল-স্ক্রিন জুম লাইটবক্স সাপোর্ট।
 */
export default function ChemistryMarkdownViewer({ content = "", className = "" }) {
  const rendered = useMemo(() => renderBlocks(parseBlocks(content), "md"), [content]);
  const [lightboxImg, setLightboxImg] = useState(null); // { src, alt }
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    if (!lightboxImg) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (e) => {
      if (e.key === "Escape") setLightboxImg(null);
      else if (e.key === "+" || e.key === "=") setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))));
      else if (e.key === "-") setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))));
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [lightboxImg]);

  if (!content) return null;

  const handleContainerClick = (e) => {
    const img = e.target.closest("img");
    if (img && img.src) {
      setZoom(1);
      setLightboxImg({ src: img.src, alt: img.alt || "" });
    }
  };

  return (
    <>
      <div
        onClick={handleContainerClick}
        className={`cc-markdown text-[15px] sm:text-base leading-8 text-slate-300 break-words [&>*:first-child]:mt-0 ${className}`}
      >
        {rendered}
      </div>

      {/* Fullscreen Zoomable Image Lightbox */}
      {lightboxImg &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] bg-slate-950/92 backdrop-blur-md flex flex-col animate-in fade-in duration-150"
            onClick={() => setLightboxImg(null)}
          >
            {/* Top Lightbox Toolbar */}
            <div
              className="px-3 sm:px-5 py-3 border-b border-slate-800/80 bg-slate-900/90 flex items-center justify-between gap-2 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="text-xs sm:text-sm font-bold text-slate-200 truncate">
                {lightboxImg.alt || "ডায়াগ্রাম প্রিভিউ"}
              </span>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
                  className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 hover:text-white active:scale-90 cursor-pointer"
                  title="জুম আউট"
                  aria-label="জুম আউট"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono font-bold text-emerald-400 min-w-[46px] text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                  className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 hover:text-white active:scale-90 cursor-pointer"
                  title="জুম ইন"
                  aria-label="জুম ইন"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 hover:text-emerald-400 active:scale-90 cursor-pointer"
                  title="রিসেট জুম"
                  aria-label="রিসেট জুম"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxImg(null)}
                  className="ml-1 px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-400 hover:bg-rose-500/25 text-xs font-bold flex items-center gap-1 active:scale-95 cursor-pointer"
                  title="বন্ধ করুন (Esc)"
                  aria-label="বন্ধ করুন"
                >
                  <X className="w-4 h-4" />
                  <span className="hidden sm:inline">বন্ধ করুন</span>
                </button>
              </div>
            </div>

            {/* Scrollable & Zoomable Image Viewport */}
            <div className="flex-1 overflow-auto p-3 sm:p-6 flex items-center justify-center">
              <img
                src={lightboxImg.src}
                alt={lightboxImg.alt}
                onClick={(e) => {
                  e.stopPropagation();
                  setZoom((z) => (z === 1 ? 1.75 : 1));
                }}
                style={{
                  transform: `scale(${zoom})`,
                  transformOrigin: "center center",
                }}
                className="max-w-full max-h-[82dvh] rounded-2xl object-contain shadow-2xl transition-transform duration-200 cursor-zoom-in select-none"
              />
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
