import React, { useState } from "react";
import { Copy, Check, Search, Sparkles } from "lucide-react";
import KaTeXMath from "../common/KaTeXMath";

export default function FormulaCard({ formulas = [], hideSearch = false }) {
  const [copiedId, setCopiedId] = useState(null);
  const [search, setSearch] = useState("");

  if (!formulas || formulas.length === 0) {
    return (
      <div className="py-14 text-center rounded-2xl bg-slate-900/45 border border-white/[0.06] p-6 space-y-2">
        <Sparkles className="w-8 h-8 text-emerald-500/70 mx-auto animate-pulse" />
        <h4 className="text-sm font-bold text-white">কোনো সূত্র পাওয়া যায়নি</h4>
        <p className="text-xs text-slate-400">
          অন্য কীওয়ার্ড বা ফিল্টার দিয়ে আবার চেষ্টা করুন।
        </p>
      </div>
    );
  }

  const filtered = hideSearch
    ? formulas
    : formulas.filter((item) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        const inTitle = String(item.title || "").toLowerCase().includes(q);
        const inHack = String(item.hack || "").toLowerCase().includes(q);
        const inCat = String(item.categoryLabel || "").toLowerCase().includes(q);
        return inTitle || inHack || inCat;
      });

  const handleCopy = (formula, id) => {
    navigator.clipboard.writeText(formula).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    });
  };

  return (
    <div className="space-y-3.5">
      {!hideSearch && (
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-slate-500 absolute top-1/2 -translate-y-1/2 left-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ফর্মুলা বা কীওয়ার্ড খুঁজুন..."
            className="w-full h-10 bg-slate-900/75 rounded-xl pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/60"
          />
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {filtered.map((item, idx) => {
          const fid = item.id || `f_${idx}`;
          const isCopied = copiedId === fid;

          return (
            <article
              key={fid}
              className="p-4 rounded-2xl bg-slate-900/55 border border-white/[0.07] transition-colors flex flex-col justify-between gap-3"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-emerald-400 truncate">
                    {item.categoryLabel || "রসায়ন সূত্র"}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(item.formula, fid)}
                    className="px-2 py-1 rounded-lg bg-slate-950/70 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors flex items-center gap-1 text-[10.5px] font-bold shrink-0 active:scale-95 cursor-pointer"
                    title="ফর্মুলা টেক্সট কপি করুন"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400">কপি হয়েছে</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>কপি</span>
                      </>
                    )}
                  </button>
                </div>

                <h4 className="text-[14px] font-bold text-white leading-snug">
                  {item.title}
                </h4>

                <div className="bg-slate-950/65 py-3.5 px-3 rounded-xl text-center overflow-x-auto scrollbar-none">
                  <KaTeXMath math={item.formula} block className="text-emerald-400 text-sm font-bold" />
                </div>
              </div>

              {item.hack && (
                <div className="pl-3 py-2 pr-2 rounded-r-xl bg-emerald-500/[0.06] border-l-2 border-emerald-400/70 text-xs text-slate-200 leading-relaxed space-y-1">
                  <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span>এডমিশন শর্টকাট হ্যাক</span>
                  </div>
                  <div className="overflow-x-auto scrollbar-none">
                    <KaTeXMath math={item.hack} />
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
