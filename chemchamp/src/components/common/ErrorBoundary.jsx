import React from "react";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import { reportError } from "../../services/errorReporting";

const CHUNK_RELOAD_KEY = "chemchamp_chunk_reload_at";

function isChunkLoadError(error) {
  const msg = String(error?.message || error || "");
  return (
    msg.includes("Failed to fetch dynamically imported module") ||
    msg.includes("Importing a module script failed") ||
    msg.includes("Loading chunk") ||
    msg.includes("Loading CSS chunk") ||
    msg.includes("error loading dynamically imported module")
  );
}

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      isChunkError: false,
    };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      error,
      isChunkError: isChunkLoadError(error),
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error("[ChemChamp ErrorBoundary]", error, errorInfo);
    reportError(error, {
      source: "ErrorBoundary",
      componentStack: errorInfo?.componentStack,
    });

    // নতুন ডিপ্লয়ের পর পুরোনো চাঙ্ক ফেইল করলে একবার অটো-রিলোড চেষ্টা
    if (isChunkLoadError(error)) {
      try {
        const lastReload = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
        if (Date.now() - lastReload > 30000) {
          sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
          window.location.reload();
        }
      } catch {
        // sessionStorage unavailable
      }
    }
  }

  handleReload = () => {
    try {
      sessionStorage.removeItem(CHUNK_RELOAD_KEY);
    } catch {
      // ignore
    }
    window.location.reload();
  };

  handleGoHome = () => {
    this.setState({ hasError: false, error: null, isChunkError: false });
    window.location.href = "/";
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const { isChunkError } = this.state;

    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900/95 border border-slate-800 rounded-2xl p-6 text-center shadow-2xl space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-7 h-7" />
          </div>

          <div className="space-y-2">
            <h1 className="text-lg font-extrabold text-white">
              {isChunkError
                ? "নতুন আপডেট পাওয়া গেছে!"
                : "দুঃখিত, একটি অপ্রত্যাশিত সমস্যা হয়েছে"}
            </h1>
            <p className="text-xs text-slate-400 leading-relaxed">
              {isChunkError
                ? "ChemChamp-এর নতুন ভার্সন প্রকাশিত হয়েছে। নিরবচ্ছিন্নভাবে ব্যবহার চালিয়ে যেতে পেজটি একবার রিলোড করুন।"
                : "পেজটি লোড করতে গিয়ে সাময়িক ত্রুটি দেখা দিয়েছে। আপনার ডেটা নিরাপদ আছে—নিচের বাটনে ক্লিক করে পুনরায় চেষ্টা করুন।"}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              onClick={this.handleReload}
              className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              <RefreshCw className="w-4 h-4" />
              <span>পেজ রিলোড করুন</span>
            </button>
            <button
              type="button"
              onClick={this.handleGoHome}
              className="flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-xs flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              <Home className="w-4 h-4" />
              <span>হোম পেজে যান</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
