import { Sun, Moon, Monitor } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import { soundService } from "../../services/soundService";

/**
 * Reusable ThemeToggle component supporting:
 * - variant="icon": Compact circular/rounded button (for navbars & headers)
 * - variant="pill": Icon + label button (for dropdowns, drawers, sidebars)
 * - variant="segmented": 3-way Light / Dark / System selector (for Profile settings)
 */
export default function ThemeToggle({ variant = "icon", className = "", showLabel = false }) {
  const { theme, isDark, setTheme, toggleTheme } = useTheme();

  const handleToggle = () => {
    soundService.playClick();
    toggleTheme();
  };

  const handleSelect = (mode) => {
    soundService.playClick();
    setTheme(mode);
  };

  if (variant === "segmented") {
    const options = [
      { id: "light", label: "লাইট", icon: Sun },
      { id: "dark", label: "ডার্ক", icon: Moon },
      { id: "system", label: "সিস্টেম", icon: Monitor },
    ];

    return (
      <div
        className={`inline-flex items-center gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800 ${className}`}
        role="radiogroup"
        aria-label="থিম নির্বাচন"
      >
        {options.map((opt) => {
          const Icon = opt.icon;
          const active = theme === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => handleSelect(opt.id)}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95 ${
                active
                  ? "bg-emerald-500 text-slate-950 shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={handleToggle}
        className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800/80 transition-all active:scale-[0.98] ${className}`}
        aria-label={isDark ? "লাইট মোড চালু করুন" : "ডার্ক মোড চালু করুন"}
      >
        <span className="flex items-center gap-2.5">
          {isDark ? (
            <Sun className="w-4 h-4 text-amber-400 shrink-0" />
          ) : (
            <Moon className="w-4 h-4 text-indigo-400 shrink-0" />
          )}
          <span>{isDark ? "লাইট মোড" : "ডার্ক মোড"}</span>
        </span>
        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
          {theme === "system" ? "Auto" : isDark ? "Dark" : "Light"}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      title={isDark ? "লাইট মোড চালু করুন" : "ডার্ক মোড চালু করুন"}
      aria-label={isDark ? "লাইট মোড চালু করুন" : "ডার্ক মোড চালু করুন"}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full border transition-all active:scale-90 shrink-0 ${
        isDark
          ? "bg-slate-900/80 border-slate-800 text-amber-400 hover:border-amber-500/40 hover:bg-slate-800/80"
          : "bg-slate-900 border-slate-800 text-indigo-400 hover:border-indigo-500/40 hover:bg-slate-800/60"
      } ${showLabel ? "px-3 py-1.5 text-xs font-bold" : "w-8 h-8"} ${className}`}
    >
      {isDark ? (
        <Sun className="w-4 h-4 shrink-0" />
      ) : (
        <Moon className="w-4 h-4 shrink-0" />
      )}
      {showLabel && <span>{isDark ? "লাইট" : "ডার্ক"}</span>}
    </button>
  );
}
