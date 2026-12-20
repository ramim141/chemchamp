import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  BarChart3,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Sparkles,
  BookOpen,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { mistakeService } from "../../services/mistakeService";
import KaTeXMath from "../common/KaTeXMath";

const INITIAL_VISIBLE = 6;

export default function WeaknessHeatmapCard() {
  const { user } = useAuth();
  const [filter, setFilter] = useState("all"); // all | weak | medium | strong
  const [mistakes, setMistakes] = useState([]);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const loadMistakes = async () => {
      try {
        const list = await mistakeService.fetchMistakes(user?.uid);
        setMistakes(list || []);
      } catch (err) {
        console.warn("Could not load mistakes for heatmap:", err);
        setMistakes([]);
      }
    };
    loadMistakes();
  }, [user?.uid]);

  // Group mistakes dynamically by chapter & topic, sorted weakest first
  const dynamicTopics = useMemo(() => {
    if (!mistakes || mistakes.length === 0) return [];

    const groups = new Map();
    mistakes.forEach((m) => {
      const chName = m.chapter || "জৈব রসায়ন";
      const topName = m.topic || m.title || "গুরুত্বপূর্ণ কনসেপ্ট";
      const key = `${chName}_${topName}`;

      if (!groups.has(key)) {
        groups.set(key, {
          id: `dyn_${key}`,
          paper: m.paper || 1,
          chapter: chName,
          topic: topName,
          mistakeCount: 0,
        });
      }
      groups.get(key).mistakeCount += 1;
    });

    return Array.from(groups.values())
      .map((item) => {
        let status = "strong";
        let score = 90;
        if (item.mistakeCount >= 2) {
          status = "weak";
          score = Math.max(30, 60 - item.mistakeCount * 10);
        } else if (item.mistakeCount === 1) {
          status = "medium";
          score = 70;
        }
        return {
          ...item,
          status,
          score,
          solvedCount: item.mistakeCount + 5,
        };
      })
      .sort((a, b) => b.mistakeCount - a.mistakeCount);
  }, [mistakes]);

  const filtered = useMemo(
    () =>
      dynamicTopics.filter((item) =>
        filter === "all" ? true : item.status === filter
      ),
    [dynamicTopics, filter]
  );

  const visibleItems = expanded ? filtered : filtered.slice(0, INITIAL_VISIBLE);
  const hasMore = filtered.length > INITIAL_VISIBLE;

  const counts = {
    all: dynamicTopics.length,
    weak: dynamicTopics.filter((t) => t.status === "weak").length,
    medium: dynamicTopics.filter((t) => t.status === "medium").length,
    strong: dynamicTopics.filter((t) => t.status === "strong").length,
  };

  const getStatusMeta = (status) => {
    if (status === "strong") {
      return {
        label: "সবল",
        accent: "bg-emerald-500",
        text: "text-emerald-400",
        bar: "bg-emerald-500",
        dot: "bg-emerald-500",
      };
    }
    if (status === "medium") {
      return {
        label: "মাঝারি",
        accent: "bg-amber-400",
        text: "text-amber-400",
        bar: "bg-amber-400",
        dot: "bg-amber-400",
      };
    }
    return {
      label: "দুর্বল",
      accent: "bg-rose-500",
      text: "text-rose-400",
      bar: "bg-rose-500",
      dot: "bg-rose-500",
    };
  };

  const filterChips = [
    { id: "all", label: "সব", count: counts.all, dot: null, active: "bg-slate-800 text-slate-50" },
    { id: "weak", label: "দুর্বল", count: counts.weak, dot: "bg-rose-500", active: "bg-rose-500 text-white" },
    { id: "medium", label: "মাঝারি", count: counts.medium, dot: "bg-amber-400", active: "bg-amber-500 text-slate-950" },
    { id: "strong", label: "সবল", count: counts.strong, dot: "bg-emerald-500", active: "bg-emerald-500 text-slate-950" },
  ];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-[24px] overflow-hidden shadow-sm">
      {/* Clean Header */}
      <div className="px-4 sm:px-5 pt-4 sm:pt-5 pb-3.5 space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/12 text-rose-400 flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-[15px] font-black text-slate-50 tracking-tight">
                  ব্যক্তিগত উইকনেস হিটম্যাপ
                </h3>
                {mistakes.length > 0 && (
                  <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-rose-500/12 text-rose-400 shrink-0">
                    {mistakes.length}টি ভুল
                  </span>
                )}
              </div>
              <p className="text-[11.5px] text-slate-400 mt-0.5 truncate">
                মক টেস্ট ও কুইজের ভুল অনুযায়ী লাইভ বিশ্লেষণ
              </p>
            </div>
          </div>
        </div>

        {/* Single-Line Scrollable Filter Chips (Zero 2-Line Wrapping) */}
        {dynamicTopics.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
            {filterChips.map((chip) => {
              const isActive = filter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => {
                    setFilter(chip.id);
                    setExpanded(false);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer active:scale-95 ${
                    isActive
                      ? `${chip.active} font-black shadow-sm`
                      : "bg-slate-950/75 text-slate-400 hover:text-slate-100"
                  }`}
                >
                  {chip.dot && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isActive ? "bg-current opacity-80" : chip.dot
                      }`}
                    />
                  )}
                  <span>{chip.label}</span>
                  <span className="opacity-75 text-[11px]">{chip.count}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Empty State OR Sleek Hairline-Divided Rows (Zero Box-in-Box Clutter) */}
      {dynamicTopics.length === 0 ? (
        <div className="px-5 pb-6 pt-2 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/12 text-emerald-400 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="max-w-md mx-auto">
            <h4 className="text-sm font-extrabold text-slate-50 mb-1">
              এখনো কোনো দুর্বল টপিক রেকর্ড হয়নি 🎉
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              কুইজ ও মক টেস্ট দিলে যে টপিকগুলোতে ভুল হবে, সেগুলো স্বয়ংক্রিয়ভাবে এখানে দুর্বল ও মাঝারি হিসেবে তালিকাভুক্ত হবে।
            </p>
          </div>
          <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
            <Link
              to="/exams"
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition-all flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>MCQ প্র্যাকটিস শুরু করুন</span>
            </Link>
            <Link
              to="/study"
              className="px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 text-xs font-bold transition-all flex items-center gap-1.5"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>টপিক পড়ুন</span>
            </Link>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="px-5 py-8 border-t border-slate-800 text-center">
          <p className="text-xs font-semibold text-slate-400">
            এই ক্যাটাগরিতে কোনো টপিক নেই।
          </p>
        </div>
      ) : (
        <>
          <div className="border-t border-slate-800 divide-y divide-slate-800/80">
            {visibleItems.map((item) => {
              const meta = getStatusMeta(item.status);
              return (
                <Link
                  key={item.id}
                  to={item.status === "weak" ? "/exams?tab=mistakes" : "/study"}
                  className="group relative flex items-center gap-3.5 px-4 sm:px-5 py-3.5 hover:bg-slate-950/60 transition-colors"
                >
                  {/* Subtle Left Status Accent Bar */}
                  <span
                    className={`w-1 self-stretch rounded-full shrink-0 ${meta.accent}`}
                  />

                  {/* Main Topic Content */}
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-400 truncate">
                        {item.chapter}
                        <span className="mx-1.5 opacity-50">•</span>
                        <span className="text-rose-400 font-bold">
                          {item.mistakeCount}টি ভুল
                        </span>
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-[10.5px] font-bold shrink-0 ${meta.text}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                        <span>{meta.label}</span>
                      </span>
                    </div>

                    <h4 className="text-[13px] font-bold text-slate-100 group-hover:text-emerald-400 transition-colors leading-relaxed break-words">
                      <KaTeXMath text={item.topic} />
                    </h4>

                    {/* Ultra-clean inline mastery meter */}
                    <div className="flex items-center gap-2.5">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-950 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${meta.bar}`}
                          style={{ width: `${item.score}%` }}
                        />
                      </div>
                      <span className="text-[10.5px] font-bold text-slate-400 shrink-0 tabular-nums">
                        দখল {item.score}%
                      </span>
                    </div>
                  </div>

                  {/* Clean Minimal Action Chevron */}
                  <div className="flex items-center gap-1 text-[11px] font-bold text-slate-400 group-hover:text-emerald-400 shrink-0 transition-colors">
                    <span className="hidden sm:inline">
                      {item.status === "weak" ? "রিভিশন" : "পড়ুন"}
                    </span>
                    <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Expand / Collapse Footer when list > 6 items */}
          {hasMore && (
            <div className="border-t border-slate-800 bg-slate-950/40">
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="w-full py-2.5 px-4 text-xs font-bold text-emerald-400 hover:text-emerald-300 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                {expanded ? (
                  <>
                    <span>কম দেখুন</span>
                    <ChevronUp className="w-3.5 h-3.5" />
                  </>
                ) : (
                  <>
                    <span>আরও {filtered.length - INITIAL_VISIBLE}টি টপিক দেখুন</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
