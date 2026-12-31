import React, { useState, useMemo } from "react";
import { createPortal } from "react-dom";
import { X, FolderPlus, Box, Search, Check } from "lucide-react";
import { useEscClose } from "../AdminUxContext";
import { CHEMISTRY_3D_MODELS, LAB3D_CATEGORIES } from "../../../data/chemistry3dModels";

export default function TopicModal(props) {
  if (!props.isOpen) return null;
  return <TopicModalContent key={props.data?.id || "new"} {...props} />;
}

function TopicModalContent({ isOpen, data, chapterTitle, defaultSequence, onClose, onSave }) {
  useEscClose(isOpen, onClose);

  const [title, setTitle] = useState(data?.title || "");
  const [sequenceOrder, setSequenceOrder] = useState(data?.sequenceOrder || defaultSequence || 1);
  const [lab3dModelIds, setLab3dModelIds] = useState(() =>
    Array.isArray(data?.lab3dModelIds) ? data.lab3dModelIds.filter(Boolean) : []
  );
  const [modelSearch, setModelSearch] = useState("");
  const [modelCategory, setModelCategory] = useState("all");

  const toggleModelId = (modelId) => {
    setLab3dModelIds((prev) =>
      prev.includes(modelId) ? prev.filter((id) => id !== modelId) : [...prev, modelId]
    );
  };

  const selectedModels = useMemo(
    () =>
      lab3dModelIds
        .map((id) => CHEMISTRY_3D_MODELS.find((m) => m.id === id))
        .filter(Boolean),
    [lab3dModelIds]
  );

  const filteredModels = useMemo(() => {
    const q = modelSearch.trim().toLowerCase();
    return CHEMISTRY_3D_MODELS.filter((m) => {
      if (modelCategory !== "all" && m.category !== modelCategory) return false;
      if (!q) return true;
      return (
        m.title?.toLowerCase().includes(q) ||
        m.formula?.toLowerCase().includes(q) ||
        m.paper?.toLowerCase().includes(q) ||
        m.id?.toLowerCase().includes(q) ||
        String(m.number || "").includes(q)
      );
    });
  }, [modelSearch, modelCategory]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      id: data?.id,
      title: title.trim(),
      sequenceOrder: Number(sequenceOrder) || 1,
      lab3dModelIds,
    });
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-5 pb-3 border-b border-slate-800/80 flex items-start justify-between gap-3 shrink-0">
          <div>
            <h3 className="text-sm font-bold text-white mb-0.5 flex items-center gap-1.5">
              <FolderPlus className="w-4 h-4 text-teal-400" />
              <span>{data ? "টপিক এডিট করুন" : "নতুন টপিক তৈরি"}</span>
            </h3>
            <p className="text-[11px] text-amber-400">অধ্যায়: {chapterTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-3">
              <label className="text-slate-400 block mb-1 font-medium">টপিকের শিরোনাম</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="যেমন: পরমাণুর কণিকা"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-teal-500"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1 font-medium">ক্রম (Sequence)</label>
              <input
                type="number"
                required
                value={sequenceOrder}
                onChange={(e) => setSequenceOrder(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          {/* 3D Animation Picker (50 Built-in 3D Lab Models) */}
          <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Box className="w-4 h-4 text-cyan-400" />
                <span className="font-bold text-slate-200">
                  টপিক সম্পর্কিত 3D অ্যানিমেশন যুক্ত করুন (ঐচ্ছিক)
                </span>
              </div>
              {selectedModels.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-[10px] font-bold text-cyan-300">
                  {selectedModels.length}টি সিলেক্টেড
                </span>
              )}
            </div>

            {/* Selected Models Chips */}
            {selectedModels.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedModels.map((m) => (
                  <span
                    key={m.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-bold text-emerald-300"
                  >
                    <span className="font-mono text-[10px] text-emerald-400">#{m.number}</span>
                    <span className="truncate max-w-[190px]">{m.title}</span>
                    <button
                      type="button"
                      onClick={() => toggleModelId(m.id)}
                      className="text-emerald-300 hover:text-rose-400 cursor-pointer"
                      title="সরান"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Search & Category Filter */}
            <div className="space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={modelSearch}
                  onChange={(e) => setModelSearch(e.target.value)}
                  placeholder="৫০টি 3D মডেলের মধ্যে খুঁজুন... (যেমন: বয়েল, রাদারফোর্ড, বোর, VSEPR)"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-8 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/60"
                />
              </div>

              <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none">
                {LAB3D_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setModelCategory(cat.id)}
                    className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold shrink-0 transition-colors cursor-pointer ${
                      modelCategory === cat.id
                        ? "bg-cyan-500 text-slate-950 font-black"
                        : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 1-Click Selectable Model Grid */}
            <div className="max-h-52 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {filteredModels.length === 0 ? (
                <div className="col-span-full py-6 text-center text-slate-500 text-[11px]">
                  কোনো 3D মডেল পাওয়া যায়নি।
                </div>
              ) : (
                filteredModels.map((m) => {
                  const isSelected = lab3dModelIds.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleModelId(m.id)}
                      className={`p-2 rounded-xl border text-left transition-all flex items-start justify-between gap-2 cursor-pointer active:scale-[0.99] ${
                        isSelected
                          ? "bg-emerald-500/15 border-emerald-500/50 text-white"
                          : "bg-slate-900/70 border-slate-800/80 text-slate-300 hover:border-slate-700 hover:bg-slate-900"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-mono font-bold text-cyan-400 shrink-0">
                            #{m.number}
                          </span>
                          <span className="text-[11px] font-bold truncate">{m.title}</span>
                        </div>
                        <div className="text-[10px] text-slate-500 truncate mt-0.5">
                          {m.formula} • {m.paper}
                        </div>
                      </div>
                      <span
                        className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 mt-0.5 border ${
                          isSelected
                            ? "bg-emerald-500 border-emerald-400 text-slate-950"
                            : "border-slate-700 bg-slate-950"
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold rounded-xl transition-all shadow-md active:scale-98 cursor-pointer"
          >
            টপিক সংরক্ষণ করুন 🚀
          </button>
        </form>
      </div>
    </div>,
    document.body
  );
}