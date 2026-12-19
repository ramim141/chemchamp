import React, { useState } from "react";
import { AlertTriangle, Search, Atom } from "lucide-react";
import KaTeXMath from "../common/KaTeXMath";

export default function MiniPeriodicTable({ elements = [], hideControls = false }) {
  const [selectedElement, setSelectedElement] = useState(
    elements.find((e) => e.isException) || elements[0]
  );
  const [search, setSearch] = useState("");
  const [onlyExceptions, setOnlyExceptions] = useState(false);

  if (!elements || elements.length === 0) {
    return (
      <div className="py-14 text-center rounded-2xl bg-slate-900/45 border border-white/[0.06] p-6 space-y-2">
        <Atom className="w-8 h-8 text-teal-500/70 mx-auto animate-pulse" />
        <h4 className="text-sm font-bold text-white">শীঘ্রই আসছে...</h4>
        <p className="text-xs text-slate-400">
          অ্যাডমিন স্টুডিও থেকে ব্যতিক্রমী মৌল যুক্ত করা হলে এখানে প্রদর্শিত হবে।
        </p>
      </div>
    );
  }

  const exceptionCount = elements.filter((e) => e.isException).length;

  const filtered = elements.filter((el) => {
    if (onlyExceptions && !el.isException) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const inSym = String(el.symbol || "").toLowerCase().includes(q);
    const inName = String(el.name || "").toLowerCase().includes(q);
    const inZ = String(el.z || "").includes(q);
    return inSym || inName || inZ;
  });

  return (
    <div className="space-y-4">
      {/* Single Clean Borderless Search + Exception Toggle Row */}
      {!hideControls && (
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute top-1/2 -translate-y-1/2 left-3 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="প্রতীক, নাম বা Z খুঁজুন..."
              className="w-full h-10 bg-slate-900/75 rounded-xl pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-teal-500/60"
            />
          </div>

          <button
            type="button"
            onClick={() => setOnlyExceptions(!onlyExceptions)}
            className={`h-10 px-3 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 active:scale-95 cursor-pointer ${
              onlyExceptions
                ? "bg-amber-500 text-slate-950 font-black shadow-sm"
                : "bg-slate-900/75 text-amber-300 hover:bg-slate-900"
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>ব্যতিক্রমী ({exceptionCount})</span>
          </button>
        </div>
      )}

      {/* Main Grid: Inspector on Top on Mobile (order-1), Side-by-Side on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        {/* Selected Element Spotlight (Visible immediately on mobile!) */}
        <div className="lg:col-span-1 lg:order-2">
          {selectedElement && (
            <div
              key={selectedElement.symbol}
              className="p-4 sm:p-5 rounded-2xl bg-slate-900/55 border border-white/[0.07] space-y-3.5 sticky top-20 animate-in fade-in"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-14 h-14 rounded-2xl bg-slate-950/75 flex items-center justify-center font-mono font-black text-3xl text-teal-400 shrink-0">
                    {selectedElement.symbol}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-black text-white truncate">
                      {selectedElement.name}
                    </h3>
                    <span className="text-xs text-slate-400 font-mono">
                      Z = {selectedElement.z} • পর্যায় {selectedElement.period} • গ্রুপ {selectedElement.group}
                    </span>
                  </div>
                </div>

                {selectedElement.isException && (
                  <span className="text-[10px] font-bold text-amber-400 bg-amber-500/15 px-2 py-0.5 rounded-full shrink-0">
                    ★ ব্যতিক্রমী
                  </span>
                )}
              </div>

              {/* ইলেকট্রন বিন্যাস */}
              <div className="bg-slate-950/65 p-3 rounded-xl text-center overflow-x-auto scrollbar-none">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block mb-1 font-mono font-bold">
                  ইলেকট্রন বিন্যাস
                </span>
                <KaTeXMath math={selectedElement.config} block className="text-emerald-400 font-bold text-sm" />
              </div>

              {/* ব্যতিক্রমী নোট */}
              {selectedElement.note && (
                <div className="pl-3 py-2 pr-2 rounded-r-xl bg-amber-500/[0.07] border-l-2 border-amber-400/70 text-xs text-slate-200 leading-relaxed space-y-0.5">
                  <strong className="text-amber-400 block text-[11px]">পরীক্ষার স্পেশাল নোট</strong>
                  <span>{selectedElement.note}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Elements Grid (Borderless Soft Tiles) */}
        <div className="lg:col-span-2 lg:order-1 space-y-2">
          <span className="text-[11px] text-slate-400 font-bold block px-0.5">
            মৌল তালিকা ({filtered.length}টি) — ট্যাপ করে দেখুন
          </span>

          <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2 max-h-[420px] overflow-y-auto scrollbar-none pr-0.5">
            {filtered.map((el) => {
              const isSelected = selectedElement?.symbol === el.symbol;
              return (
                <button
                  key={el.symbol}
                  type="button"
                  onClick={() => setSelectedElement(el)}
                  className={`p-2 rounded-xl text-center transition-all relative flex flex-col justify-between active:scale-95 cursor-pointer ${
                    isSelected
                      ? "bg-teal-500/20 ring-1 ring-teal-400 text-white"
                      : el.isException
                      ? "bg-amber-500/10 hover:bg-amber-500/15 text-amber-300"
                      : "bg-slate-900/65 hover:bg-slate-900 text-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between text-[9.5px] font-mono text-slate-500">
                    <span>{el.z}</span>
                    {el.isException && <span className="text-amber-400 font-bold">★</span>}
                  </div>
                  <span
                    className={`text-lg font-black block font-mono leading-tight my-0.5 ${
                      el.isException ? "text-amber-400" : "text-white"
                    }`}
                  >
                    {el.symbol}
                  </span>
                  <span className="text-[9.5px] text-slate-400 truncate block">{el.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
