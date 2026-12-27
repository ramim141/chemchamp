import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Box,
  Activity,
  FileCheck2,
  ArrowUpRight,
  Flame,
  Atom,
  Orbit,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from "lucide-react";

const DAILY_LOOP_STEPS = [
  {
    num: "০১",
    duration: "১০ মিনিট",
    title: "দাগানো বই ও ৩ডি ল্যাব",
    desc: "হাজারী-নাগ ও সঞ্জিত স্যারের দাগানো লাইন পড়ে ৩ডি ল্যাবে অরবিটাল, বর্ণালী বা বিক্রিয়া হাতে-কলমে ভিজ্যুয়ালাইজ করো।",
  },
  {
    num: "০২",
    duration: "৫ মিনিট",
    title: "অ্যান্টি-চিট OMR কুইজ",
    desc: "পড়া শেষে ১০টি বোর্ড ও ভর্তি পরীক্ষার স্ট্যান্ডার্ড MCQ দিয়ে টাইমারসহ নিজের প্রস্তুতি তাৎক্ষণিক যাচাই করো।",
  },
  {
    num: "০৩",
    duration: "৫ মিনিট",
    title: "অটো Mistake Box ও রিভিশন",
    desc: "ভুল প্রশ্নগুলো অটোমেটিক উইকনেস হিটম্যাপে যোগ হবে এবং Leitner সিস্টেমে ১, ৩, ৭ ও ২১ দিন পর রিভিশনে আসবে।",
  },
];

const SHOWCASE_MODULES = [
  {
    id: "lab3d",
    icon: Box,
    title: "ইন্টারেক্টিভ ৩ডি কেমিস্ট্রি ল্যাব",
    meta: "৫০টি ৩ডি মডেল • ১ম ও ২য় পত্র",
    desc: "রাদারফোর্ড, বোর বর্ণালী, অরবিটাল ওরিয়েন্টেশন, ফ্লেম টেস্ট এবং জৈব অণুর ৩ডি গঠন সরাসরি স্ক্রিনে ঘুরিয়ে দেখো।",
    link: "/lab-3d",
    linkLabel: "পূর্ণাঙ্গ ৩ডি ল্যাব খুলুন",
  },
  {
    id: "weakness",
    icon: Activity,
    title: "উইকনেস হিটম্যাপ ও Mistake Box",
    meta: "Leitner স্পেসড রিপিটেশন",
    desc: "মক টেস্টে যেসব টপিকে বারবার ভুল হচ্ছে, সেগুলো অটোমেটিক আলাদা হয়ে দুর্বলতা অনুযায়ী রিভিশন শিডিউল তৈরি করে।",
    link: "/chemistry",
    linkLabel: "অধ্যায়ভিত্তিক নোটস দেখুন",
  },
  {
    id: "omr",
    icon: FileCheck2,
    title: "রিয়েল OMR ও এডমিশন এক্সাম রুম",
    meta: "০.২৫ নেগেটিভ মার্কিং • টাইমার",
    desc: "মেডিকেল, বুয়েট ও ঢাবি পরীক্ষার আসল পরিবেশে OMR বাবল ফিলাপ করে প্রতিটি প্রশ্নের ব্যাখ্যাসহ স্কোরকার্ড পাও।",
    link: "/chemistry",
    linkLabel: "প্রশ্নব্যাংক এক্সপ্লোর করুন",
  },
];

const FLAME_IONS = [
  { id: "na", symbol: "Na⁺", name: "সোডিয়াম", color: "#fbbf24", glow: "rgba(251,191,36,0.45)", label: "সোনালি হলুদ (589 nm)" },
  { id: "k", symbol: "K⁺", name: "পটাশিয়াম", color: "#c084fc", glow: "rgba(192,132,252,0.45)", label: "হালকা বেগুনি (কোবাল্ট গ্লাসে গোলাপি)" },
  { id: "cu", symbol: "Cu²⁺", name: "কপার", color: "#34d399", glow: "rgba(52,211,153,0.45)", label: "নীলাভ সবুজ (Blue-Green)" },
  { id: "sr", symbol: "Sr²⁺", name: "স্ট্রনশিয়াম", color: "#fb7185", glow: "rgba(251,113,133,0.5)", label: "গাঢ় লাল / ক্রিমসন" },
];

const WEAKNESS_ITEMS = [
  { topic: "হাইড্রোজেন পারমাণবিক বর্ণালী (বামার সিরিজ)", chapter: "গুণগত রসায়ন", mastery: 32, mistakes: 3, level: "weak", nextReview: "আজই" },
  { topic: "হ্যান্ডারসন-হ্যাসেলবালখ ও বাফার দ্রবণ", chapter: "রাসায়নিক পরিবর্তন", mastery: 64, mistakes: 2, level: "medium", nextReview: "৩ দিন পর" },
  { topic: "কোয়ান্টাম সংখ্যা ও অরবিটাল আকৃতি", chapter: "গুণগত রসায়ন", mastery: 92, mistakes: 0, level: "strong", nextReview: "২১ দিন পর" },
];

function MiniLab3DCanvas({ mode, flameIon }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let animId;
    let t = 0;

    const render = () => {
      t += 0.025;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
      }
      ctx.save();
      ctx.scale(dpr, dpr);
      const w = rect.width;
      const h = rect.height;
      const cx = w / 2;
      const cy = h / 2;

      // Crisp dark optical lab background
      ctx.fillStyle = "#0b1120";
      ctx.fillRect(0, 0, w, h);

      // Subtle lab coordinate grid
      ctx.strokeStyle = "rgba(148, 163, 184, 0.06)";
      ctx.lineWidth = 1;
      for (let x = 24; x < w; x += 28) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 24; y < h; y += 28) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      if (mode === "bohr") {
        // 3D tilted Bohr shells n=1, 2, 3
        const shells = [
          { r: 34, label: "n=1 (K)", color: "rgba(148,163,184,0.28)" },
          { r: 62, label: "n=2 (L)", color: "rgba(16,185,129,0.55)" },
          { r: 92, label: "n=3 (M)", color: "rgba(56,189,248,0.45)" },
        ];
        shells.forEach((sh) => {
          ctx.beginPath();
          ctx.ellipse(cx, cy, sh.r, sh.r * 0.56, -0.18, 0, Math.PI * 2);
          ctx.strokeStyle = sh.color;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        });

        // Nucleus
        const nucGrad = ctx.createRadialGradient(cx - 3, cy - 3, 2, cx, cy, 13);
        nucGrad.addColorStop(0, "#fca5a5");
        nucGrad.addColorStop(0.5, "#ef4444");
        nucGrad.addColorStop(1, "#7f1d1d");
        ctx.beginPath();
        ctx.arc(cx, cy, 12, 0, Math.PI * 2);
        ctx.fillStyle = nucGrad;
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 10px 'Outfit', 'Noto Sans Bengali', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("H⁺", cx, cy);

        // Orbiting electron on n=3 -> periodically flashes photon to n=2
        const ang = t * 1.4;
        const ex = cx + Math.cos(ang) * 92 * Math.cos(-0.18) - Math.sin(ang) * 92 * 0.56 * Math.sin(-0.18);
        const ey = cy + Math.cos(ang) * 92 * Math.sin(-0.18) + Math.sin(ang) * 92 * 0.56 * Math.cos(-0.18);
        ctx.beginPath();
        ctx.arc(ex, ey, 5, 0, Math.PI * 2);
        ctx.fillStyle = "#38bdf8";
        ctx.fill();

        // Emitted H-alpha photon wave (656 nm red)
        const waveStartX = cx + 62;
        ctx.beginPath();
        for (let i = 0; i < 55; i++) {
          const wx = waveStartX + i;
          const wy = cy - 18 + Math.sin((i - t * 28) * 0.35) * 6;
          if (i === 0) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.strokeStyle = "#f43f5e";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = "#fb7185";
        ctx.font = "600 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
        ctx.textAlign = "left";
        ctx.fillText("Hα • 656.3 nm", waveStartX + 4, cy - 32);

        ctx.fillStyle = "#94a3b8";
        ctx.font = "500 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("বোর মডেল: n = 3 → n = 2 (বামার সিরিজ)", cx, h - 16);
      } else if (mode === "orbital") {
        // 3dz2 orbital (two polar lobes + equatorial torus ring)
        const tilt = Math.sin(t * 0.7) * 0.25;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(tilt);

        // Axes
        ctx.strokeStyle = "rgba(148,163,184,0.22)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -90);
        ctx.lineTo(0, 90);
        ctx.moveTo(-90, 0);
        ctx.lineTo(90, 0);
        ctx.stroke();

        // Top & bottom lobes (+)
        [1, -1].forEach((dir) => {
          const lobeY = dir * 44;
          const g = ctx.createRadialGradient(-6, lobeY - dir * 8, 4, 0, lobeY, 42);
          g.addColorStop(0, "rgba(52, 211, 153, 0.9)");
          g.addColorStop(0.65, "rgba(16, 185, 129, 0.45)");
          g.addColorStop(1, "rgba(16, 185, 129, 0.05)");
          ctx.beginPath();
          ctx.ellipse(0, lobeY, 24, 42, 0, 0, Math.PI * 2);
          ctx.fillStyle = g;
          ctx.fill();
          ctx.strokeStyle = "rgba(52, 211, 153, 0.7)";
          ctx.lineWidth = 1.2;
          ctx.stroke();
        });

        // Equatorial torus ring (-)
        ctx.beginPath();
        ctx.ellipse(0, 0, 48, 16, 0, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(56, 189, 248, 0.28)";
        ctx.fill();
        ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.restore();

        ctx.fillStyle = "#94a3b8";
        ctx.font = "500 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("3dz² অরবিটাল • ২টি কনিক্যাল নোডাল তল", cx, h - 16);
      } else {
        // Flame test Bunsen burner
        const ion = FLAME_IONS.find((f) => f.id === flameIon) || FLAME_IONS[0];
        const flicker = Math.sin(t * 9) * 3.5;
        const baseY = h - 42;

        // Burner tube
        ctx.fillStyle = "#334155";
        ctx.fillRect(cx - 10, baseY, 20, 32);
        ctx.fillStyle = "#475569";
        ctx.fillRect(cx - 14, baseY - 4, 28, 6);

        // Outer flame glow
        const outerGrad = ctx.createRadialGradient(cx, baseY - 58, 6, cx, baseY - 55, 68);
        outerGrad.addColorStop(0, ion.color);
        outerGrad.addColorStop(0.5, ion.glow);
        outerGrad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.beginPath();
        ctx.ellipse(cx + flicker * 0.3, baseY - 58, 38, 64, 0, 0, Math.PI * 2);
        ctx.fillStyle = outerGrad;
        ctx.fill();

        // Flame teardrop
        ctx.beginPath();
        ctx.moveTo(cx - 16, baseY - 4);
        ctx.quadraticCurveTo(cx - 24, baseY - 55, cx + flicker, baseY - 115);
        ctx.quadraticCurveTo(cx + 24, baseY - 55, cx + 16, baseY - 4);
        ctx.closePath();
        ctx.fillStyle = ion.color;
        ctx.globalAlpha = 0.88;
        ctx.fill();
        ctx.globalAlpha = 1;

        // Inner blue cone
        ctx.beginPath();
        ctx.moveTo(cx - 8, baseY - 4);
        ctx.quadraticCurveTo(cx - 9, baseY - 28, cx, baseY - 48);
        ctx.quadraticCurveTo(cx + 9, baseY - 28, cx + 8, baseY - 4);
        ctx.closePath();
        ctx.fillStyle = "#38bdf8";
        ctx.fill();

        ctx.fillStyle = "#e2e8f0";
        ctx.font = "600 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${ion.symbol} (${ion.name}) — ${ion.label}`, cx, 22);
      }

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [mode, flameIon]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-[230px] sm:h-[250px] block rounded-lg border border-slate-800"
    />
  );
}

export default function ProductShowcaseSection() {
  const [activeModule, setActiveModule] = useState("lab3d");
  const [labMode, setLabMode] = useState("bohr");
  const [flameIon, setFlameIon] = useState("na");
  const [weaknessFilter, setWeaknessFilter] = useState("all");

  const filteredWeakness =
    weaknessFilter === "all"
      ? WEAKNESS_ITEMS
      : WEAKNESS_ITEMS.filter((w) => w.level === weaknessFilter);

  const currentMod = SHOWCASE_MODULES.find((m) => m.id === activeModule) || SHOWCASE_MODULES[0];

  return (
    <section id="product-showcase" className="py-16 sm:py-24 px-4 sm:px-6 max-w-6xl mx-auto">
      {/* ================================================================
          PART A: 3-STEP DAILY STUDY LOOP (HOW IT WORKS)
      ================================================================ */}
      <div className="mb-16 sm:mb-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-400">
              কীভাবে পড়বে?
            </p>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-50 tracking-tight mt-2 leading-tight">
              প্রতিদিন মাত্র <span className="text-emerald-400">২০ মিনিটের</span> কার্যকরী রুটিন
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 max-w-md leading-relaxed">
            এলোমেলোভাবে না পড়ে প্রতিদিন এই ৩ ধাপ অনুসরণ করলে পরীক্ষার আগেই পুরো সিলেবাস ও ভুল প্রশ্নগুলো আয়ত্তে চলে আসবে।
          </p>
        </div>

        <div className="rounded-2xl bg-slate-900/70 border border-slate-800/50 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-800/50">
          {DAILY_LOOP_STEPS.map((step) => (
            <div
              key={step.num}
              className="group p-5 sm:p-6 hover:bg-slate-900 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="text-xs font-black font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-md">
                    ধাপ {step.num}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-500" />
                    {step.duration}
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-slate-50 group-hover:text-emerald-300 transition-colors mb-2">
                  {step.title}
                </h3>
                <p className="text-xs sm:text-[13.5px] text-slate-400 leading-relaxed">
                  {step.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ================================================================
          PART B: REAL INTERACTIVE PRODUCT SHOWCASE (SPLIT 2-COLUMN)
      ================================================================ */}
      <div>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-400">
              অ্যাপের ভেতরের অভিজ্ঞতা
            </p>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-50 tracking-tight mt-2 leading-tight">
              শুধু নোটস নয় — <span className="text-emerald-400">আসল প্রোডাক্ট দেখে নাও</span>
            </h2>
          </div>
          <Link
            to="/3d-lab"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-emerald-400 hover:text-emerald-300 transition-colors shrink-0"
          >
            <span>৫০টি ৩ডি মডেল এক্সপ্লোর করো</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left Column: 3 Interactive Module Switchers (Single Clean Container) */}
          <div className="lg:col-span-5 rounded-2xl bg-slate-900/70 border border-slate-800/50 shadow-sm divide-y divide-slate-800/50 overflow-hidden flex flex-col">
            {SHOWCASE_MODULES.map((mod) => {
              const Icon = mod.icon;
              const isActive = activeModule === mod.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setActiveModule(mod.id)}
                  className={`text-left p-5 transition-colors cursor-pointer flex-1 flex flex-col justify-center relative ${
                    isActive ? "bg-slate-950/55" : "hover:bg-slate-950/30"
                  }`}
                >
                  {isActive && (
                    <span className="absolute left-0 top-3.5 bottom-3.5 w-0.5 bg-emerald-500 rounded-r-full" />
                  )}
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        isActive
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-slate-950/80 text-slate-400"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3
                          className={`text-sm sm:text-[15px] font-extrabold ${
                            isActive ? "text-slate-50" : "text-slate-300"
                          }`}
                        >
                          {mod.title}
                        </h3>
                      </div>
                      <p className="text-[11px] font-semibold text-emerald-400 mt-0.5">
                        {mod.meta}
                      </p>
                      <p className="text-xs text-slate-400 leading-relaxed mt-1.5">
                        {mod.desc}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Column: Live Interactive Preview Frame */}
          <div className="lg:col-span-7 rounded-2xl bg-slate-900/70 border border-slate-800/50 shadow-sm overflow-hidden flex flex-col justify-between">
            <div className="px-3.5 sm:px-4 py-3 bg-slate-950/50 border-b border-slate-800/50 flex items-center justify-between gap-2.5">
              <span className="text-xs sm:text-[13px] font-extrabold text-slate-100 truncate min-w-0">
                {currentMod.title}
              </span>
              <Link
                to={currentMod.link}
                className="text-[11px] font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors"
              >
                <span className="sm:hidden">খুলুন</span>
                <span className="hidden sm:inline">{currentMod.linkLabel}</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
              </Link>
            </div>

            <div className="p-3.5 sm:p-5 flex-1 flex flex-col justify-center">
              <AnimatePresence mode="wait">
                {/* Preview 1: Live 3D Lab Canvas */}
                {activeModule === "lab3d" && (
                  <motion.div
                    key="lab3d"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="grid grid-cols-3 sm:inline-flex w-full sm:w-auto p-1 rounded-xl bg-slate-950/75 gap-1">
                        {[
                          { id: "bohr", label: "বোর মডেল", shortLabel: "বোর মডেল", icon: Atom },
                          { id: "orbital", label: "3dz² অরবিটাল", shortLabel: "3dz²", icon: Orbit },
                          { id: "flame", label: "শিখা পরীক্ষা", shortLabel: "শিখা পরীক্ষা", icon: Flame },
                        ].map((m) => {
                          const MIcon = m.icon;
                          const active = labMode === m.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => setLabMode(m.id)}
                              className={`px-2 sm:px-3 py-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                                active
                                  ? "bg-emerald-500 text-slate-950 font-black shadow-sm"
                                  : "text-slate-400 hover:text-slate-100"
                              }`}
                            >
                              <MIcon className="w-3.5 h-3.5 shrink-0" />
                              <span className="sm:hidden">{m.shortLabel}</span>
                              <span className="hidden sm:inline">{m.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      {labMode === "flame" && (
                        <div className="grid grid-cols-4 sm:flex w-full sm:w-auto items-center gap-1.5">
                          {FLAME_IONS.map((ion) => (
                            <button
                              key={ion.id}
                              type="button"
                              onClick={() => setFlameIon(ion.id)}
                              className={`py-1.5 px-2.5 rounded-lg text-xs font-mono font-bold border text-center transition-all cursor-pointer ${
                                flameIon === ion.id
                                  ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/60 shadow-sm"
                                  : "bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200"
                              }`}
                            >
                              {ion.symbol}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <MiniLab3DCanvas mode={labMode} flameIon={flameIon} />

                    <div className="pt-0.5 flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-400 truncate">
                        HSC ১ম পত্র অধ্যায় ২ • লাইভ ক্যানভাস প্রিভিউ
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold shrink-0 whitespace-nowrap">
                        মোট ৫০টি মডেল
                      </span>
                    </div>
                  </motion.div>
                )}

                {/* Preview 2: Weakness Heatmap & Leitner Box */}
                {activeModule === "weakness" && (
                  <motion.div
                    key="weakness"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-200">
                        টপিকভিত্তিক দখল ও রিভিশন শিডিউল
                      </span>
                      <div className="inline-flex p-0.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px]">
                        {[
                          { id: "all", label: "সব" },
                          { id: "weak", label: "দুর্বল" },
                          { id: "medium", label: "মাঝারি" },
                        ].map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setWeaknessFilter(f.id)}
                            className={`px-2.5 py-1 rounded-md font-bold transition-colors cursor-pointer ${
                              weaknessFilter === f.id
                                ? "bg-slate-800 text-slate-50"
                                : "text-slate-400 hover:text-slate-200"
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-lg border border-slate-800 divide-y divide-slate-800 bg-slate-950/60 overflow-hidden">
                      {filteredWeakness.map((item) => {
                        const barColor =
                          item.level === "weak"
                            ? "bg-rose-500"
                            : item.level === "medium"
                            ? "bg-amber-500"
                            : "bg-emerald-500";
                        const textColor =
                          item.level === "weak"
                            ? "text-rose-400"
                            : item.level === "medium"
                            ? "text-amber-400"
                            : "text-emerald-400";
                        return (
                          <div key={item.topic} className="p-3.5 space-y-2">
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="text-slate-400">
                                {item.chapter}
                                {item.mistakes > 0 && (
                                  <span className="text-rose-400 font-bold ml-2">
                                    • {item.mistakes}টি ভুল
                                  </span>
                                )}
                              </span>
                              <span className={`font-bold ${textColor}`}>
                                রিভিশন: {item.nextReview}
                              </span>
                            </div>
                            <p className="text-xs sm:text-[13px] font-bold text-slate-100">
                              {item.topic}
                            </p>
                            <div className="flex items-center gap-3">
                              <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${barColor}`}
                                  style={{ width: `${item.mastery}%` }}
                                />
                              </div>
                              <span className="text-[11px] font-mono font-bold text-slate-300 tabular-nums">
                                দখল {item.mastery}%
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}

                {/* Preview 3: Real OMR Exam Room */}
                {activeModule === "omr" && (
                  <motion.div
                    key="omr"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-3.5"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
                      <div>
                        <p className="text-[10.5px] font-bold text-slate-400">
                          মেডিকেল স্ট্যান্ডার্ড মক টেস্ট • ২৫ প্রশ্ন
                        </p>
                        <h4 className="text-sm font-black text-slate-50 mt-0.5">
                          ফলাফল ও অ্যাকুরেসি অ্যানালাইসিস
                        </h4>
                      </div>
                      <span className="text-xs font-mono font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-md">
                        ২১.৫ / ২৫
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-px bg-slate-800 rounded-lg border border-slate-800 overflow-hidden">
                      <div className="p-3 bg-slate-950">
                        <p className="text-[10.5px] text-slate-400">সঠিক উত্তর</p>
                        <p className="text-base font-black text-emerald-400 font-mono mt-0.5">২২টি</p>
                      </div>
                      <div className="p-3 bg-slate-950">
                        <p className="text-[10.5px] text-slate-400">ভুল (-0.25)</p>
                        <p className="text-base font-black text-rose-400 font-mono mt-0.5">২টি</p>
                      </div>
                      <div className="p-3 bg-slate-950">
                        <p className="text-[10.5px] text-slate-400">অ্যাকুরেসি</p>
                        <p className="text-base font-black text-slate-100 font-mono mt-0.5">৯১.৭%</p>
                      </div>
                    </div>

                    <div className="rounded-lg bg-slate-950 border border-slate-800 p-3.5 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span>২টি ভুল প্রশ্ন অটোমেটিক Mistake Box-এ সেভ হয়েছে</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>প্রতিটি প্রশ্নের নিচে হাজারী-নাগ বইয়ের রেফারেন্স ব্যাখ্যা যুক্ত আছে।</span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
