import { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import { flushSync } from "react-dom";

const THEME_STORAGE_KEY = "chemchamp_theme";

const ThemeContext = createContext({
  theme: "dark",
  resolvedTheme: "dark",
  isDark: true,
  isLight: false,
  setTheme: () => {},
  toggleTheme: () => {},
});

function getSystemTheme() {
  if (typeof window === "undefined" || !window.matchMedia) return "dark";
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

function getStoredTheme() {
  if (typeof window === "undefined") return "dark";
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "light" || saved === "dark" || saved === "system") {
      return saved;
    }
  } catch {
    // ignore storage access issues
  }
  return "dark";
}

function applyThemeToDOM(resolved) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  root.setAttribute("data-theme", resolved);
  root.classList.remove("light", "dark");
  root.classList.add(resolved);
  root.style.colorScheme = resolved;
  root.style.backgroundColor = resolved === "light" ? "#f8fafc" : "#020617";
  root.style.color = resolved === "light" ? "#0f172a" : "#f8fafc";

  if (document.body) {
    document.body.style.backgroundColor = resolved === "light" ? "#f8fafc" : "#020617";
    document.body.style.color = resolved === "light" ? "#0f172a" : "#f8fafc";
  }

  const metaThemeColor = document.querySelector('meta[name="theme-color"]');
  if (metaThemeColor) {
    metaThemeColor.setAttribute("content", resolved === "light" ? "#f8fafc" : "#020617");
  }
}

function switchThemeSmoothly(resolved, onCommit) {
  if (typeof document === "undefined") {
    onCommit();
    return;
  }

  const root = document.documentElement;
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const commitInstant = () => {
    root.classList.add("theme-switching");
    applyThemeToDOM(resolved);
    onCommit();
    // Force style flush so the new theme paints cleanly in a single frame
    void root.offsetHeight;
    requestAnimationFrame(() => {
      root.classList.remove("theme-switching");
    });
  };

  if (typeof document.startViewTransition === "function" && !prefersReducedMotion) {
    root.classList.add("theme-switching");
    const transition = document.startViewTransition(() => {
      applyThemeToDOM(resolved);
      flushSync(onCommit);
    });
    transition.finished.finally(() => {
      root.classList.remove("theme-switching");
    });
    return;
  }

  commitInstant();
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getStoredTheme);
  const [systemTheme, setSystemTheme] = useState(getSystemTheme);

  const resolvedTheme = theme === "system" ? systemTheme : theme;

  // Apply theme whenever resolvedTheme changes
  useEffect(() => {
    applyThemeToDOM(resolvedTheme);
  }, [resolvedTheme]);

  // Listen to OS theme changes when in "system" mode
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mediaQuery = window.matchMedia("(prefers-color-scheme: light)");
    const handleChange = (e) => {
      setSystemTheme(e.matches ? "light" : "dark");
    };

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    }
    mediaQuery.addListener(handleChange);
    return () => mediaQuery.removeListener(handleChange);
  }, []);

  // Sync across tabs via storage event
  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === THEME_STORAGE_KEY && (e.newValue === "light" || e.newValue === "dark" || e.newValue === "system")) {
        setThemeState(e.newValue);
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const setTheme = useCallback((nextMode) => {
    if (nextMode !== "light" && nextMode !== "dark" && nextMode !== "system") return;
    const nextResolved = nextMode === "system" ? getSystemTheme() : nextMode;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextMode);
    } catch {
      // ignore
    }
    switchThemeSmoothly(nextResolved, () => {
      setThemeState(nextMode);
    });
  }, []);

  const toggleTheme = useCallback(() => {
    const nextMode = resolvedTheme === "dark" ? "light" : "dark";
    setTheme(nextMode);
  }, [resolvedTheme, setTheme]);

  const contextValue = useMemo(
    () => ({
      theme,
      resolvedTheme,
      isDark: resolvedTheme === "dark",
      isLight: resolvedTheme === "light",
      setTheme,
      toggleTheme,
    }),
    [theme, resolvedTheme, setTheme, toggleTheme]
  );

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  return useContext(ThemeContext);
}
