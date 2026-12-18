import { useState, useEffect } from "react";
import { TrendingUp } from "lucide-react";

const GRAPH_MODES = {
  boyle: [
    { id: "pv", label: "P vs V" },
    { id: "p_invV", label: "P vs 1/V" },
    { id: "pvp", label: "PV vs P" },
  ],
  charles: [
    { id: "vt_k", label: "V vs T (K)" },
    { id: "vt_c", label: "V vs t (°C)" },
    { id: "v_over_t", label: "V/T vs T" },
  ],
  dalton: [
    { id: "px", label: "Pᵢ vs Xᵢ" },
  ],
  amagat: [
    { id: "z_p", label: "Z vs P (অ্যামাগাট)" },
  ],
};

// SVG Chart Viewport Dimensions
const W = 280;
const H = 164;
const PAD_L = 36;
const PAD_R = 14;
const PAD_T = 14;
const PAD_B = 26;
const PW = W - PAD_L - PAD_R;
const PH = H - PAD_T - PAD_B;

const sx = (normX) => PAD_L + Math.max(0, Math.min(1, normX)) * PW;
const sy = (normY) => PAD_T + (1 - Math.max(0, Math.min(1, normY))) * PH;

export default function GasLawGraphPanel({ gasLawType = "boyle", gasParam = 0.35 }) {
  const modes = GRAPH_MODES[gasLawType] || GRAPH_MODES.boyle;
  const [mode, setMode] = useState(modes[0].id);

  useEffect(() => {
    const nextModes = GRAPH_MODES[gasLawType] || GRAPH_MODES.boyle;
    setMode(nextModes[0].id);
  }, [gasLawType]);

  const g = Math.max(0, Math.min(1, gasParam));

  // Compute live physics values & SVG path/dot
  let xLabel = "";
  let yLabel = "";
  let caption = "";
  let metrics = [];
  let mainPath = "";
  let extraPaths = [];
  let dots = [];

  if (gasLawType === "boyle") {
    const P = 1 + g * 4; // 1.0 .. 5.0 atm
    const V = 10 / P; // 10.0 .. 2.0 L
    const invV = 1 / V; // 0.1 .. 0.5 L^-1
    metrics = [
      { label: "চাপ (P)", val: `${P.toFixed(2)} atm`, color: "text-emerald-400" },
      { label: "আয়তন (V)", val: `${V.toFixed(2)} L`, color: "text-cyan-400" },
      { label: "ধ্রুবক (PV)", val: "10.0 L·atm", color: "text-amber-400" },
    ];

    if (mode === "pv") {
      xLabel = "V (লিটার)";
      yLabel = "P (atm)";
      caption = "আয়তাকার অধিবৃত্ত (সমতাপীয় রেখা / Isotherm)";
      const pts = Array.from({ length: 40 }, (_, i) => {
        const vVal = 2 + (i / 39) * 8; // 2..10
        const pVal = 10 / vVal; // 5..1
        return `${i === 0 ? "M" : "L"} ${sx((vVal - 1.5) / 9).toFixed(1)} ${sy(pVal / 5.5).toFixed(1)}`;
      });
      mainPath = pts.join(" ");
      dots = [{ cx: sx((V - 1.5) / 9), cy: sy(P / 5.5), color: "#10b981", tag: `(${V.toFixed(1)}, ${P.toFixed(1)})` }];
    } else if (mode === "p_invV") {
      xLabel = "1/V (L⁻¹)";
      yLabel = "P (atm)";
      caption = "মূলবিন্দুগামী সরলরেখা (ঢাল = k = nRT)";
      mainPath = `M ${sx(0)} ${sy(0)} L ${sx(0.95)} ${sy(0.95)}`;
      const nx = (invV / 0.52) * 0.95;
      dots = [{ cx: sx(nx), cy: sy(nx), color: "#38bdf8", tag: `1/V=${invV.toFixed(2)}` }];
    } else {
      xLabel = "P (atm)";
      yLabel = "PV (L·atm)";
      caption = "চাপ অক্ষের সমান্তরাল সরলরেখা (PV = ধ্রুবক)";
      mainPath = `M ${sx(0.05)} ${sy(0.6)} L ${sx(0.96)} ${sy(0.6)}`;
      const nx = 0.05 + ((P - 1) / 4) * 0.91;
      dots = [{ cx: sx(nx), cy: sy(0.6), color: "#f59e0b", tag: "PV = 10" }];
    }
  } else if (gasLawType === "charles") {
    const T = 173 + g * 400; // 173..573 K
    const tC = T - 273.15; // -100..+300 °C
    const V = 10 * (T / 300); // ~5.77..19.1 L
    metrics = [
      { label: "তাপমাত্রা (T)", val: `${Math.round(T)} K`, color: "text-amber-400" },
      { label: "সেলসিয়াস (t)", val: `${Math.round(tC)} °C`, color: "text-orange-400" },
      { label: "আয়তন (V)", val: `${V.toFixed(1)} L`, color: "text-emerald-400" },
    ];

    if (mode === "vt_k") {
      xLabel = "T (কেলভিন)";
      yLabel = "V (লিটার)";
      caption = "মূলবিন্দুগামী সরলরেখা (সমচাপীয় রেখা / Isobar)";
      mainPath = `M ${sx(0)} ${sy(0)} L ${sx(0.95)} ${sy(0.95)}`;
      const nx = (T / 600) * 0.95;
      dots = [{ cx: sx(nx), cy: sy(nx), color: "#f59e0b", tag: `${Math.round(T)}K` }];
    } else if (mode === "vt_c") {
      xLabel = "t (°C)  [−273°C → +300°C]";
      yLabel = "V (L)";
      caption = "−273.15°C (পরম শূন্য) বিন্দুতে V = 0 হয়";
      // X-axis spans -273.15 to +320 => 0°C is at normX = 273.15 / 593.15 = 0.46
      const zeroX = 273.15 / 593.15;
      // Dashed extrapolation from -273°C to -100°C
      const startRealX = (-100 + 273.15) / 593.15;
      const startRealY = (173 / 600) * 0.95;
      extraPaths.push({
        d: `M ${sx(0)} ${sy(0)} L ${sx(startRealX)} ${sy(startRealY)}`,
        stroke: "#94a3b8",
        dashed: true,
      });
      // Vertical 0°C axis line
      extraPaths.push({
        d: `M ${sx(zeroX)} ${sy(0)} L ${sx(zeroX)} ${sy(1)}`,
        stroke: "rgba(148,163,184,0.35)",
        dashed: true,
      });
      mainPath = `M ${sx(startRealX)} ${sy(startRealY)} L ${sx((300 + 273.15) / 593.15)} ${sy((573 / 600) * 0.95)}`;
      const nx = (tC + 273.15) / 593.15;
      const ny = (T / 600) * 0.95;
      dots = [{ cx: sx(nx), cy: sy(ny), color: "#f97316", tag: `${Math.round(tC)}°C` }];
    } else {
      xLabel = "T (কেলভিন)";
      yLabel = "V/T (ধ্রুবক)";
      caption = "V/T = ধ্রুবক (তাপমাত্রা অক্ষের সমান্তরাল রেখা)";
      mainPath = `M ${sx(0.08)} ${sy(0.58)} L ${sx(0.95)} ${sy(0.58)}`;
      const nx = 0.08 + g * 0.87;
      dots = [{ cx: sx(nx), cy: sy(0.58), color: "#10b981", tag: "V/T = k" }];
    }
  } else if (gasLawType === "dalton") {
    const pTotal = 4.0;
    const xA = 0.1 + g * 0.8;
    const xB = 1 - xA;
    const pA = xA * pTotal;
    const pB = xB * pTotal;
    xLabel = "মোল ভগ্নাংশ (Xᵢ)";
    yLabel = "আংশিক চাপ (Pᵢ)";
    caption = "P_total = P_A + P_B = 4.0 atm (স্থির)";
    metrics = [
      { label: "P_A (N₂)", val: `${pA.toFixed(2)} atm`, color: "text-cyan-400" },
      { label: "P_B (O₂)", val: `${pB.toFixed(2)} atm`, color: "text-rose-400" },
      { label: "মোট চাপ (P)", val: "4.00 atm", color: "text-emerald-400" },
    ];
    mainPath = `M ${sx(0)} ${sy(0)} L ${sx(0.95)} ${sy(0.95)}`;
    extraPaths.push({
      d: `M ${sx(0)} ${sy(0.95)} L ${sx(0.95)} ${sy(0.95)}`,
      stroke: "#10b981",
      dashed: true,
    });
    dots = [
      { cx: sx(xA * 0.95), cy: sy(xA * 0.95), color: "#06b6d4", tag: "P_A" },
      { cx: sx(xB * 0.95), cy: sy(xB * 0.95), color: "#f43f5e", tag: "P_B" },
    ];
  } else {
    // Amagat's Curve: Z = PV / nRT vs P (0..600 atm)
    const P = 10 + g * 590;
    // Realistic CO2-like compressibility curve: starts at 1, dips to ~0.55 around 160 atm, crosses 1 at ~340 atm, rises to ~1.55 at 600 atm
    const zCO2 = (p) => 1 - 0.0052 * p + 0.0000153 * p * p - 0.000000008 * p * p * p;
    const zH2 = (p) => 1 + 0.00072 * p;
    const curZ = zCO2(P);

    xLabel = "চাপ P (atm)";
    yLabel = "Z = PV/nRT";
    caption =
      curZ < 0.98
        ? "Z < 1: ভ্যান ডার ওয়ালস আকর্ষণ (a) প্রধান (ঋণাত্মক বিচ্যুতি)"
        : curZ > 1.02
        ? "Z > 1: অণুর নিজস্ব আয়তন (b) প্রধান (ধনাত্মক বিচ্যুতি)"
        : "Z ≈ 1: আদর্শ গ্যাসের মতো আচরণ";

    metrics = [
      { label: "চাপ (P)", val: `${Math.round(P)} atm`, color: "text-cyan-400" },
      { label: "CO₂ (Z মান)", val: curZ.toFixed(2), color: curZ < 1 ? "text-emerald-400" : "text-amber-400" },
      { label: "আদর্শ গ্যাস", val: "Z = 1.00", color: "text-slate-300" },
    ];

    // Map Z in [0.3, 1.7] to [0, 1]
    const normZ = (zVal) => (zVal - 0.3) / 1.4;
    // Ideal gas Z = 1 dashed reference
    extraPaths.push({
      d: `M ${sx(0)} ${sy(normZ(1))} L ${sx(1)} ${sy(normZ(1))}`,
      stroke: "#94a3b8",
      dashed: true,
    });
    // H2 curve (always > 1)
    const h2Pts = Array.from({ length: 30 }, (_, i) => {
      const pVal = (i / 29) * 600;
      return `${i === 0 ? "M" : "L"} ${sx(pVal / 600).toFixed(1)} ${sy(normZ(zH2(pVal))).toFixed(1)}`;
    }).join(" ");
    extraPaths.push({ d: h2Pts, stroke: "#38bdf8", dashed: false });

    // CO2 main curve
    mainPath = Array.from({ length: 40 }, (_, i) => {
      const pVal = (i / 39) * 600;
      return `${i === 0 ? "M" : "L"} ${sx(pVal / 600).toFixed(1)} ${sy(normZ(zCO2(pVal))).toFixed(1)}`;
    }).join(" ");

    dots = [
      {
        cx: sx(P / 600),
        cy: sy(normZ(curZ)),
        color: curZ < 1 ? "#10b981" : "#f59e0b",
        tag: `Z=${curZ.toFixed(2)}`,
      },
    ];
  }

  return (
    <div className="p-3 rounded-xl bg-slate-950/85 border border-slate-800/90 space-y-2.5">
      {/* Header & Graph Mode Switcher */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1.5">
          <TrendingUp className="w-3.5 h-3.5" />
          লাইভ গ্রাফ সিমুলেটর
        </span>

        {modes.length > 1 && (
          <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-900 border border-slate-800">
            {modes.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold transition-all cursor-pointer ${
                  mode === m.id
                    ? "bg-emerald-500 text-slate-950 font-black"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Live Numeric Readout Strip */}
      <div className="grid grid-cols-3 gap-1.5">
        {metrics.map((m) => (
          <div
            key={m.label}
            className="px-2 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800/80 text-center"
          >
            <span className="text-[9.5px] text-slate-400 block truncate">{m.label}</span>
            <span className={`text-[11px] font-mono font-black tabular-nums ${m.color}`}>
              {m.val}
            </span>
          </div>
        ))}
      </div>

      {/* Interactive SVG Graph */}
      <div className="rounded-xl bg-slate-900/80 border border-slate-800/80 p-2">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block select-none overflow-visible">
          <defs>
            <linearGradient id={`cc-graph-fill-${gasLawType}-${mode}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Subtle Grid Lines */}
          {[0.25, 0.5, 0.75].map((t) => (
            <g key={t}>
              <line
                x1={PAD_L}
                y1={sy(t)}
                x2={W - PAD_R}
                y2={sy(t)}
                stroke="currentColor"
                className="text-slate-800"
                strokeWidth="0.7"
                strokeDasharray="2 3"
              />
              <line
                x1={sx(t)}
                y1={PAD_T}
                x2={sx(t)}
                y2={H - PAD_B}
                stroke="currentColor"
                className="text-slate-800"
                strokeWidth="0.7"
                strokeDasharray="2 3"
              />
            </g>
          ))}

          {/* Axes */}
          <line
            x1={PAD_L}
            y1={PAD_T}
            x2={PAD_L}
            y2={H - PAD_B}
            stroke="currentColor"
            className="text-slate-500"
            strokeWidth="1.3"
          />
          <line
            x1={PAD_L}
            y1={H - PAD_B}
            x2={W - PAD_R}
            y2={H - PAD_B}
            stroke="currentColor"
            className="text-slate-500"
            strokeWidth="1.3"
          />

          {/* Soft Area Fill Under Main Curve */}
          {mainPath && (
            <path
              d={`${mainPath} L ${W - PAD_R} ${H - PAD_B} L ${PAD_L} ${H - PAD_B} Z`}
              fill={`url(#cc-graph-fill-${gasLawType}-${mode})`}
            />
          )}

          {/* Extra Reference Paths */}
          {extraPaths.map((ep, idx) => (
            <path
              key={idx}
              d={ep.d}
              fill="none"
              stroke={ep.stroke}
              strokeWidth="1.5"
              strokeDasharray={ep.dashed ? "4 3" : undefined}
              opacity="0.85"
            />
          ))}

          {/* Main Mathematical Curve */}
          <path
            d={mainPath}
            fill="none"
            stroke="#10b981"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Dashed Crosshair Projections + Live Moving Tracer Dot(s) */}
          {dots.map((d, idx) => {
            const labelX = Math.min(W - 42, Math.max(PAD_L + 28, d.cx));
            const labelY = d.cy < PAD_T + 26 ? d.cy + 17 : d.cy - 14;
            return (
              <g key={idx}>
                {/* Crosshairs to X and Y axes */}
                <line
                  x1={d.cx}
                  y1={d.cy}
                  x2={d.cx}
                  y2={H - PAD_B}
                  stroke={d.color}
                  strokeWidth="1"
                  strokeDasharray="3 3"
                  opacity="0.5"
                />
                <line
                  x1={PAD_L}
                  y1={d.cy}
                  x2={d.cx}
                  y2={d.cy}
                  stroke={d.color}
                  strokeWidth="1"
                  strokeDasharray="3 3"
                  opacity="0.5"
                />
                {/* Outer pulse glow + solid dot */}
                <circle cx={d.cx} cy={d.cy} r="8.5" fill={d.color} opacity="0.22" />
                <circle
                  cx={d.cx}
                  cy={d.cy}
                  r="4.2"
                  fill={d.color}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
                {d.tag && (
                  <g>
                    <rect
                      x={labelX - 24}
                      y={labelY - 8}
                      width="48"
                      height="15"
                      rx="5"
                      fill="#020617"
                      fillOpacity="0.88"
                      stroke={d.color}
                      strokeOpacity="0.6"
                      strokeWidth="0.9"
                    />
                    <text
                      x={labelX}
                      y={labelY + 2.5}
                      textAnchor="middle"
                      fill={d.color}
                      fontSize="8.5"
                      fontWeight="800"
                      fontFamily="Outfit, monospace"
                    >
                      {d.tag}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Axis Labels */}
          <text
            x={PAD_L + PW / 2}
            y={H - 6}
            textAnchor="middle"
            className="fill-slate-400"
            fontSize="9.5"
            fontWeight="700"
          >
            {xLabel}
          </text>
          <text
            x={12}
            y={PAD_T + PH / 2}
            textAnchor="middle"
            transform={`rotate(-90 12 ${PAD_T + PH / 2})`}
            className="fill-slate-400"
            fontSize="9.5"
            fontWeight="700"
          >
            {yLabel}
          </text>
        </svg>
      </div>

      {/* Graph Explanation Caption */}
      <p className="text-[11px] text-slate-300 text-center font-medium leading-snug">
        {caption}
      </p>
    </div>
  );
}
