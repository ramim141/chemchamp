import { useState, useEffect } from "react";
import { TrendingUp } from "lucide-react";
import {
  getBohrTransitionInfo,
  getEmBandInfo,
  ORBITAL_ORIENTATION_INFO,
  getAufbauState,
  getKspState,
  getCommonIonState,
  getFlameTestState,
  getWetTestState,
  getDeBroglieState,
  getGlauberState,
  getNuclideState,
} from "./qualChemRenderers";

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
  graham: [{ id: "r_m", label: "r vs 1/√M" }],
  gay_lussac: [
    { id: "pt_k", label: "P vs T (K)" },
    { id: "p_over_t", label: "P/T vs T" },
  ],
  avogadro: [{ id: "vn", label: "V vs n (STP)" }],
  maxwell: [{ id: "mb", label: "f(v) vs বেগ (v)" }],
  andrews: [{ id: "pv_co2", label: "P vs V (CO₂)" }],
  atmosphere: [{ id: "alt_t", label: "উচ্চতা vs T" }],
  ozone: [{ id: "o3_cycle", label: "O₃ ক্ষয় চক্র" }],
  greenhouse: [{ id: "co2_t", label: "ΔT vs CO₂" }],
  acid_rain: [{ id: "ph_so2", label: "pH vs SO₂/NOₓ" }],
  smog: [{ id: "diurnal", label: "সময় vs O₃/NO₂" }],
  bronsted: [{ id: "rxn_p", label: "H⁺ স্থানান্তর" }],
  lewis: [{ id: "angle_b", label: "∠F-B-F পরিবর্তন" }],
  eutrophication: [{ id: "do_bod", label: "DO বনাম BOD" }],
  hardness: [{ id: "col_ppm", label: "খরতা বনাম গভীরতা" }],
  rutherford: [{ id: "theta_b", label: "বিচ্ছুরণ কোণ (θ) vs b" }],
  bohr_spectrum: [{ id: "en_n", label: "শক্তিস্তর (Eₙ) ও বর্ণালী" }],
  em_spectrum: [{ id: "e_lambda", label: "শক্তি (E) vs তরঙ্গদৈর্ঘ্য (λ)" }],
  orbital_orientation: [{ id: "ang_prob", label: "কৌণিক ঘনত্ব |ψ(θ)|²" }],
  aufbau_hund: [{ id: "n_plus_l", label: "আউফবাউ (n + l) ক্রম" }],
  ksp_precip: [{ id: "kip_ksp", label: "K_ip বনাম K_sp সীমা" }],
  common_ion: [{ id: "sol_ci", label: "দ্রাব্যতা (S) vs [Cl⁻]" }],
  flame_test: [{ id: "flame_spec", label: "শিখা নিঃসরণ বর্ণালী (λ)" }],
  ion_wet_test: [{ id: "ppt_yield", label: "অধঃক্ষেপ (%) vs বিকারক" }],
  debroglie: [{ id: "db_coh", label: "স্থির তরঙ্গ স্থিতিশীলতা vs n" }],
  glauber_curve: [{ id: "sol_temp", label: "দ্রাব্যতা (S) vs তাপমাত্রা (T)" }],
  nuclides: [{ id: "n_vs_z", label: "নিউট্রন (N) vs প্রোটন (Z)" }],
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

export default function GasLawGraphPanel({ gasLawType = "boyle", gasParam = 0.35, activeVariant = null }) {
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
  } else if (gasLawType === "amagat") {
    // Amagat's Curve: Z = PV / nRT vs P (0..600 atm)
    const P = 10 + g * 590;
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

    const normZ = (zVal) => (zVal - 0.3) / 1.4;
    extraPaths.push({
      d: `M ${sx(0)} ${sy(normZ(1))} L ${sx(1)} ${sy(normZ(1))}`,
      stroke: "#94a3b8",
      dashed: true,
    });
    const h2Pts = Array.from({ length: 30 }, (_, i) => {
      const pVal = (i / 29) * 600;
      return `${i === 0 ? "M" : "L"} ${sx(pVal / 600).toFixed(1)} ${sy(normZ(zH2(pVal))).toFixed(1)}`;
    }).join(" ");
    extraPaths.push({ d: h2Pts, stroke: "#38bdf8", dashed: false });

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
  } else if (gasLawType === "graham") {
    const dNH3 = g * 59.5;
    const dHCl = g * 40.5;
    xLabel = "1/√M (ব্যাপন ক্ষমতা)";
    yLabel = "ব্যাপন হার (r)";
    caption = "NH₃ (M=17) এর ব্যাপন হার HCl (M=36.5) এর 1.47 গুণ";
    metrics = [
      { label: "NH₃ দূরত্ব", val: `${dNH3.toFixed(1)} cm`, color: "text-cyan-400" },
      { label: "HCl দূরত্ব", val: `${dHCl.toFixed(1)} cm`, color: "text-amber-400" },
      { label: "অনুপাত r₁/r₂", val: "1.47 : 1", color: "text-emerald-400" },
    ];
    mainPath = `M ${sx(0)} ${sy(0)} L ${sx(0.95)} ${sy(0.95)}`;
    dots = [
      { cx: sx(0.55), cy: sy(0.55), color: "#f59e0b", tag: "HCl" },
      { cx: sx(0.81), cy: sy(0.81), color: "#06b6d4", tag: "NH₃" },
    ];
  } else if (gasLawType === "gay_lussac") {
    const T = 200 + g * 400; // 200..600 K
    const P = T / 200; // 1.0..3.0 atm
    metrics = [
      { label: "তাপমাত্রা (T)", val: `${Math.round(T)} K`, color: "text-amber-400" },
      { label: "চাপ (P)", val: `${P.toFixed(2)} atm`, color: "text-rose-400" },
      { label: "আয়তন (V)", val: "স্থির (Isochore)", color: "text-cyan-400" },
    ];
    if (mode === "p_over_t") {
      xLabel = "T (কেলভিন)";
      yLabel = "P/T (ধ্রুবক)";
      caption = "স্থির আয়তনে P/T = ধ্রুবক (সমান্তরাল সরলরেখা)";
      mainPath = `M ${sx(0.08)} ${sy(0.58)} L ${sx(0.95)} ${sy(0.58)}`;
      dots = [{ cx: sx(0.08 + g * 0.87), cy: sy(0.58), color: "#f59e0b", tag: "P/T=k" }];
    } else {
      xLabel = "T (কেলভিন)";
      yLabel = "P (atm)";
      caption = "মূলবিন্দুগামী সরলরেখা (সম-আয়তন রেখা / Isochore)";
      mainPath = `M ${sx(0)} ${sy(0)} L ${sx(0.95)} ${sy(0.95)}`;
      const nx = (T / 630) * 0.95;
      dots = [{ cx: sx(nx), cy: sy(nx), color: "#f43f5e", tag: `${P.toFixed(1)} atm` }];
    }
  } else if (gasLawType === "avogadro") {
    const n = 0.5 + g * 2.5; // 0.5..3.0 mol
    const V = n * 22.4;
    xLabel = "মোল সংখ্যা (n)";
    yLabel = "আয়তন V (L)";
    caption = "STP-তে প্রতি 1 মোল গ্যাসের আয়তন 22.4 লিটার (V ∝ n)";
    metrics = [
      { label: "মোল (n)", val: `${n.toFixed(2)} mol`, color: "text-emerald-400" },
      { label: "আয়তন (V)", val: `${V.toFixed(1)} L`, color: "text-cyan-400" },
      { label: "V / n (STP)", val: "22.4 L/mol", color: "text-amber-400" },
    ];
    mainPath = `M ${sx(0)} ${sy(0)} L ${sx(0.95)} ${sy(0.95)}`;
    const nx = (n / 3.15) * 0.95;
    dots = [{ cx: sx(nx), cy: sy(nx), color: "#10b981", tag: `${V.toFixed(0)}L` }];
  } else if (gasLawType === "maxwell") {
    const T = 150 + g * 750; // 150..900 K
    const cMp = Math.sqrt((2 * 8.314 * T) / 0.028); // N2 reference
    const cAvg = cMp * 1.128;
    const cRms = cMp * 1.224;
    xLabel = "আণবিক বেগ (v, m/s)";
    yLabel = "অণুর ভগ্নাংশ f(v)";
    caption = "তাপমাত্রা বাড়লে শীর্ষ ডানে সরে ও বক্ররেখা চ্যাপ্টা হয়";
    metrics = [
      { label: "C_mp", val: `${Math.round(cMp)} m/s`, color: "text-cyan-400" },
      { label: "C_avg", val: `${Math.round(cAvg)} m/s`, color: "text-emerald-400" },
      { label: "C_rms", val: `${Math.round(cRms)} m/s`, color: "text-amber-400" },
    ];
    const mb = (v, temp) => {
      const a = 0.028 / (2 * 8.314 * temp);
      return Math.pow(a, 1.5) * v * v * Math.exp(-a * v * v);
    };
    const maxPeak = mb(Math.sqrt((2 * 8.314 * 150) / 0.028), 150);
    mainPath = Array.from({ length: 42 }, (_, i) => {
      const v = (i / 41) * 1400;
      const yNorm = Math.min(0.96, (mb(v, T) / maxPeak) * 0.92);
      return `${i === 0 ? "M" : "L"} ${sx(v / 1400).toFixed(1)} ${sy(yNorm).toFixed(1)}`;
    }).join(" ");
    dots = [
      { cx: sx(Math.min(0.96, cMp / 1400)), cy: sy(Math.min(0.95, (mb(cMp, T) / maxPeak) * 0.92)), color: "#06b6d4", tag: "C_mp" },
      { cx: sx(Math.min(0.96, cRms / 1400)), cy: sy(Math.min(0.95, (mb(cRms, T) / maxPeak) * 0.92)), color: "#f59e0b", tag: "C_rms" },
    ];
  } else if (gasLawType === "andrews") {
    const V = 1.0 - g * 0.85; // 1.0 down to 0.15
    const P = g < 0.42 ? 25 + g * 80 : g < 0.82 ? 58.6 : 58.6 + (g - 0.82) * 260;
    const state = g < 0.42 ? "গ্যাস" : g < 0.82 ? "গ্যাস+তরল" : "তরল CO₂";
    xLabel = "আয়তন V (L)";
    yLabel = "চাপ P (atm)";
    caption = "T = 21.5°C < T_c (31.1°C): অনুভূমিক অংশে তরলীকরণ ঘটে";
    metrics = [
      { label: "দশা", val: state, color: g > 0.42 ? "text-cyan-400" : "text-slate-300" },
      { label: "চাপ (P)", val: `${P.toFixed(1)} atm`, color: "text-emerald-400" },
      { label: "সন্ধি তাপ (T_c)", val: "31.1°C", color: "text-amber-400" },
    ];
    // Liquid-vapor dome (dashed)
    extraPaths.push({
      d: `M ${sx(0.18)} ${sy(0.15)} Q ${sx(0.45)} ${sy(0.98)} ${sx(0.75)} ${sy(0.15)}`,
      stroke: "#38bdf8",
      dashed: true,
    });
    // 21.5°C isotherm with horizontal condensation plateau
    mainPath = `M ${sx(0.95)} ${sy(0.18)} Q ${sx(0.78)} ${sy(0.28)} ${sx(0.64)} ${sy(0.52)} L ${sx(0.26)} ${sy(0.52)} L ${sx(0.14)} ${sy(0.94)}`;
    const nx = 0.95 - g * 0.81;
    const ny = g < 0.42 ? 0.18 + (g / 0.42) * 0.34 : g < 0.82 ? 0.52 : 0.52 + ((g - 0.82) / 0.18) * 0.42;
    dots = [{ cx: sx(nx), cy: sy(ny), color: "#38bdf8", tag: state }];
  } else if (gasLawType === "atmosphere") {
    const alt = g * 120; // 0..120 km
    const tempAt = (h) => {
      if (h <= 15) return 15 - (h / 15) * 71; // +15 -> -56
      if (h <= 50) return -56 + ((h - 15) / 35) * 54; // -56 -> -2
      if (h <= 85) return -2 - ((h - 50) / 35) * 90; // -2 -> -92
      return -92 + ((h - 85) / 35) * 180; // -92 -> +88
    };
    const curT = tempAt(alt);
    const layer = alt <= 15 ? "ট্রপোস্ফিয়ার" : alt <= 50 ? "স্ট্র্যাটোস্ফিয়ার" : alt <= 85 ? "মেসোস্ফিয়ার" : "থার্মোস্ফিয়ার";
    xLabel = "তাপমাত্রা (−100°C → +100°C)";
    yLabel = "উচ্চতা (km)";
    caption = "স্ট্র্যাটোস্ফিয়ারে O₃ UV শোষণ করায় তাপমাত্রা বাড়ে";
    metrics = [
      { label: "উচ্চতা", val: `${Math.round(alt)} km`, color: "text-cyan-400" },
      { label: "তাপমাত্রা", val: `${Math.round(curT)}°C`, color: curT < 0 ? "text-sky-400" : "text-amber-400" },
      { label: "স্তর", val: layer, color: "text-emerald-400" },
    ];
    const tx = (t) => (t + 100) / 200;
    mainPath = [
      `M ${sx(tx(15))} ${sy(0)}`,
      `L ${sx(tx(-56))} ${sy(15 / 120)}`,
      `L ${sx(tx(-2))} ${sy(50 / 120)}`,
      `L ${sx(tx(-92))} ${sy(85 / 120)}`,
      `L ${sx(tx(88))} ${sy(1)}`,
    ].join(" ");
    dots = [{ cx: sx(tx(curT)), cy: sy(alt / 120), color: "#fbbf24", tag: `${Math.round(alt)}km` }];
  } else if (gasLawType === "ozone") {
    const o3Pct = Math.max(12, 100 * Math.exp(-g * 2.1));
    const stageTxt = g < 0.35 ? "ধাপ ১: UV বিভাজন" : g < 0.72 ? "ধাপ ২: O₃ ধ্বংস" : "ধাপ ৩: Cl• পুনরুৎপন্ন";
    xLabel = "ক্যাটালিটিক চক্র (Cl•)";
    yLabel = "ওজোন ঘনমাত্রা (%)";
    caption = "Cl• ক্ষয় হয় না — প্রভাবক হিসেবে লক্ষ লক্ষ O₃ ভাঙে";
    metrics = [
      { label: "ধাপ", val: stageTxt, color: "text-purple-400" },
      { label: "অবশিষ্ট O₃", val: `${Math.round(o3Pct)}%`, color: o3Pct < 50 ? "text-rose-400" : "text-emerald-400" },
      { label: "উৎপন্ন O₂", val: `${Math.round(100 - o3Pct)}%`, color: "text-cyan-400" },
    ];
    mainPath = Array.from({ length: 32 }, (_, i) => {
      const t = i / 31;
      const y = Math.exp(-t * 2.1);
      return `${i === 0 ? "M" : "L"} ${sx(t).toFixed(1)} ${sy(y).toFixed(1)}`;
    }).join(" ");
    dots = [{ cx: sx(g), cy: sy(Math.exp(-g * 2.1)), color: "#f43f5e", tag: `${Math.round(o3Pct)}%` }];
  } else if (gasLawType === "greenhouse") {
    const ppm = 280 + g * 320; // 280..600 ppm
    const dT = g * 3.4; // 0..+3.4°C
    xLabel = "বায়ুমণ্ডলীয় CO₂ (ppm)";
    yLabel = "উষ্ণতা বৃদ্ধি ΔT (°C)";
    caption = "CO₂ বাড়লে অবলোহিত (IR) তাপ শোষণ বেড়ে বৈশ্বিক উষ্ণতা বাড়ে";
    metrics = [
      { label: "CO₂ মাত্রা", val: `${Math.round(ppm)} ppm`, color: "text-amber-400" },
      { label: "তাপমাত্রা ΔT", val: `+${dT.toFixed(1)}°C`, color: dT > 1.5 ? "text-rose-400" : "text-emerald-400" },
      { label: "IR আটকে পড়া", val: `${Math.round(35 + g * 55)}%`, color: "text-orange-400" },
    ];
    mainPath = Array.from({ length: 30 }, (_, i) => {
      const t = i / 29;
      const y = 0.08 + Math.pow(t, 0.85) * 0.86;
      return `${i === 0 ? "M" : "L"} ${sx(t).toFixed(1)} ${sy(y).toFixed(1)}`;
    }).join(" ");
    dots = [{ cx: sx(g), cy: sy(0.08 + Math.pow(g, 0.85) * 0.86), color: "#f87171", tag: `+${dT.toFixed(1)}°C` }];
  } else if (gasLawType === "acid_rain") {
    const ph = 5.6 - g * 2.2; // 5.6..3.4
    xLabel = "SO₂ / NOₓ নির্গমন";
    yLabel = "বৃষ্টির pH";
    caption = "বৃষ্টির পানির pH < 5.6 হলে তাকে অ্যাসিড বৃষ্টি বলে";
    metrics = [
      { label: "বৃষ্টির pH", val: ph.toFixed(2), color: ph < 5.0 ? "text-rose-400" : "text-cyan-400" },
      { label: "স্বাভাবিক সীমা", val: "pH 5.6", color: "text-slate-300" },
      { label: "প্রধান অ্যাসিড", val: "H₂SO₄", color: "text-amber-400" },
    ];
    const normPh = (val) => (val - 3.0) / 3.5;
    extraPaths.push({
      d: `M ${sx(0)} ${sy(normPh(5.6))} L ${sx(1)} ${sy(normPh(5.6))}`,
      stroke: "#38bdf8",
      dashed: true,
    });
    mainPath = Array.from({ length: 30 }, (_, i) => {
      const t = i / 29;
      const v = 5.6 - Math.pow(t, 0.9) * 2.2;
      return `${i === 0 ? "M" : "L"} ${sx(t).toFixed(1)} ${sy(normPh(v)).toFixed(1)}`;
    }).join(" ");
    dots = [{ cx: sx(g), cy: sy(normPh(5.6 - Math.pow(g, 0.9) * 2.2)), color: ph < 5.0 ? "#f43f5e" : "#38bdf8", tag: `pH ${ph.toFixed(1)}` }];
  } else if (gasLawType === "smog") {
    const hour = 6 + g * 12; // 6..18
    const o3Conc = (h) => 0.1 + 0.82 * Math.exp(-Math.pow((h - 13.5) / 2.6, 2));
    const noConc = (h) => 0.1 + 0.78 * Math.exp(-Math.pow((h - 8.2) / 1.8, 2));
    xLabel = "সময় (সকাল ৬টা → সন্ধ্যা ৬টা)";
    yLabel = "ঘনমাত্রা (ppb)";
    caption = "সকালে NO সর্বাধিক, দুপুরে UV প্রভাবে O₃ ও PAN শিখরে ওঠে";
    metrics = [
      { label: "সময়", val: `${Math.floor(hour)}:00`, color: "text-amber-400" },
      { label: "NO মাত্রা", val: `${Math.round(noConc(hour) * 100)} ppb`, color: "text-cyan-400" },
      { label: "O₃ + PAN", val: `${Math.round(o3Conc(hour) * 140)} ppb`, color: "text-rose-400" },
    ];
    extraPaths.push({
      d: Array.from({ length: 30 }, (_, i) => {
        const h = 6 + (i / 29) * 12;
        return `${i === 0 ? "M" : "L"} ${sx(i / 29).toFixed(1)} ${sy(noConc(h)).toFixed(1)}`;
      }).join(" "),
      stroke: "#38bdf8",
      dashed: true,
    });
    mainPath = Array.from({ length: 30 }, (_, i) => {
      const h = 6 + (i / 29) * 12;
      return `${i === 0 ? "M" : "L"} ${sx(i / 29).toFixed(1)} ${sy(o3Conc(h)).toFixed(1)}`;
    }).join(" ");
    dots = [{ cx: sx(g), cy: sy(o3Conc(hour)), color: "#f43f5e", tag: `${Math.floor(hour)}:00` }];
  } else if (gasLawType === "bronsted") {
    const pct = Math.round(g * 100);
    xLabel = "বিক্রিয়ার অগ্রগতি (H⁺ স্থানান্তর)";
    yLabel = "বিভব শক্তি (E)";
    caption = "H₂O প্রোটন (H⁺) দান করে OH⁻ এবং NH₃ গ্রহণ করে NH₄⁺ হয়";
    metrics = [
      { label: "অম্ল (দাতা)", val: "H₂O", color: "text-cyan-400" },
      { label: "ক্ষারক (গ্রহীতা)", val: "NH₃", color: "text-emerald-400" },
      { label: "অগ্রগতি", val: `${pct}%`, color: "text-amber-400" },
    ];
    const energy = (t) => 0.25 + 0.58 * Math.sin(t * Math.PI) + 0.08 * t;
    mainPath = Array.from({ length: 32 }, (_, i) => {
      const t = i / 31;
      return `${i === 0 ? "M" : "L"} ${sx(t).toFixed(1)} ${sy(energy(t)).toFixed(1)}`;
    }).join(" ");
    dots = [{ cx: sx(g), cy: sy(energy(g)), color: "#f59e0b", tag: `${pct}%` }];
  } else if (gasLawType === "lewis") {
    const angle = 120 - g * 10.5; // 120° -> 109.5°
    xLabel = "সন্নিবেশ বন্ধন গঠন (N → B)";
    yLabel = "∠F-B-F কোণ (°)";
    caption = "BF₃-এর বোরন sp² (120°) থেকে sp³ (109.5°) চতুস্তলকীয় হয়";
    metrics = [
      { label: "∠F-B-F কোণ", val: `${angle.toFixed(1)}°`, color: "text-amber-400" },
      { label: "B সংকরায়ণ", val: g > 0.55 ? "sp³" : "sp²", color: "text-emerald-400" },
      { label: "N সংকরায়ণ", val: "sp³ (স্থির)", color: "text-cyan-400" },
    ];
    const normAng = (a) => (a - 105) / 20;
    mainPath = Array.from({ length: 30 }, (_, i) => {
      const t = i / 29;
      const a = 120 - t * 10.5;
      return `${i === 0 ? "M" : "L"} ${sx(t).toFixed(1)} ${sy(normAng(a)).toFixed(1)}`;
    }).join(" ");
    dots = [{ cx: sx(g), cy: sy(normAng(angle)), color: "#fbbf24", tag: `${angle.toFixed(1)}°` }];
  } else if (gasLawType === "eutrophication") {
    const doVal = Math.max(0.8, 8.8 - g * 7.6);
    const bodVal = 1.5 + g * 18.5;
    xLabel = "জৈব বর্জ্য ও সার লোড";
    yLabel = "DO (mg/L)";
    caption = "DO < 4 mg/L হলে জলজ প্রাণী ও মাছের অক্সিজেন সংকট হয়";
    metrics = [
      { label: "DO মাত্রা", val: `${doVal.toFixed(1)} mg/L`, color: doVal < 4 ? "text-rose-400" : "text-cyan-400" },
      { label: "BOD মাত্রা", val: `${bodVal.toFixed(1)} ppm`, color: "text-amber-400" },
      { label: "অবস্থা", val: doVal < 4 ? "হাইপোক্সিক" : "সুস্থ", color: doVal < 4 ? "text-rose-400" : "text-emerald-400" },
    ];
    // 4 mg/L survival threshold
    extraPaths.push({
      d: `M ${sx(0)} ${sy(4 / 10)} L ${sx(1)} ${sy(4 / 10)}`,
      stroke: "#f43f5e",
      dashed: true,
    });
    mainPath = Array.from({ length: 30 }, (_, i) => {
      const t = i / 29;
      const d = Math.max(0.8, 8.8 - t * 7.6);
      return `${i === 0 ? "M" : "L"} ${sx(t).toFixed(1)} ${sy(d / 10).toFixed(1)}`;
    }).join(" ");
    dots = [{ cx: sx(g), cy: sy(doVal / 10), color: doVal < 4 ? "#f43f5e" : "#38bdf8", tag: `${doVal.toFixed(1)}` }];
  } else if (gasLawType === "rutherford") {
    const bNorm = Math.max(0.02, 1 - g * 0.98);
    const thetaDeg = (2 * Math.atan(0.14 / bNorm) * 180) / Math.PI;
    const bFm = (bNorm * 120).toFixed(1);
    const obs = thetaDeg > 130 ? "১৮০° ফিরে আসে!" : thetaDeg > 35 ? "কোণে বিচ্যুত" : "সোজা ভেদ করে";
    xLabel = "ইমপ্যাক্ট প্যারামিটার b (দূরত্ব)";
    yLabel = "বিচ্ছুরণ কোণ θ (°)";
    caption = "নিউক্লিয়াসের যত কাছে (b → 0), কুলম্ব বিকর্ষণে বিচ্ছুরণ কোণ (θ) তত বেশি";
    metrics = [
      { label: "দূরত্ব (b)", val: `${bFm} fm`, color: "text-cyan-400" },
      { label: "কোণ (θ)", val: `${Math.round(thetaDeg)}°`, color: thetaDeg > 130 ? "text-rose-400" : thetaDeg > 35 ? "text-amber-400" : "text-emerald-400" },
      { label: "ফলাফল", val: obs, color: thetaDeg > 130 ? "text-rose-400" : "text-emerald-400" },
    ];
    mainPath = Array.from({ length: 36 }, (_, i) => {
      const bVal = 0.02 + (i / 35) * 0.98;
      const deg = (2 * Math.atan(0.14 / bVal) * 180) / Math.PI;
      return `${i === 0 ? "M" : "L"} ${sx(bVal).toFixed(1)} ${sy(deg / 180).toFixed(1)}`;
    }).join(" ");
    dots = [
      {
        cx: sx(bNorm),
        cy: sy(thetaDeg / 180),
        color: thetaDeg > 130 ? "#f43f5e" : thetaDeg > 35 ? "#fbbf24" : "#10b981",
        tag: `${Math.round(thetaDeg)}°`,
      },
    ];
  } else if (gasLawType === "bohr_spectrum") {
    const info = getBohrTransitionInfo(activeVariant, g);
    xLabel = "কক্ষপথ সংখ্যা (n = 1 → 6)";
    yLabel = "শক্তি Eₙ = −13.6/n² (eV)";
    caption = `${info.seriesName} (${info.region}): n = ${info.n2} → n = ${info.n1} লাফে ${info.nm.toFixed(1)} nm ফোটন নির্গত`;
    metrics = [
      { label: "ট্রানজিশন", val: `n=${info.n2} → ${info.n1}`, color: "text-amber-400" },
      { label: "তরঙ্গদৈর্ঘ্য (λ)", val: `${info.nm.toFixed(1)} nm`, color: "text-cyan-400" },
      { label: "শক্তি (ΔE)", val: `${info.deltaE.toFixed(2)} eV`, color: "text-emerald-400" },
    ];
    // Energy curve E(n) = -13.6 / n^2 normalized from -14 eV (0) to 0 eV (1)
    const eNorm = (n) => (14 - 13.6 / (n * n)) / 14;
    const xN = (n) => (n - 1) / 6;
    mainPath = Array.from({ length: 36 }, (_, i) => {
      const nVal = 1 + (i / 35) * 6;
      return `${i === 0 ? "M" : "L"} ${sx(xN(nVal)).toFixed(1)} ${sy(eNorm(nVal)).toFixed(1)}`;
    }).join(" ");
    extraPaths = [
      {
        d: `M ${sx(xN(info.n2)).toFixed(1)} ${sy(eNorm(info.n2)).toFixed(1)} L ${sx(xN(info.n1)).toFixed(1)} ${sy(eNorm(info.n1)).toFixed(1)}`,
        color: info.color,
        dashed: false,
      },
    ];
    dots = [
      { cx: sx(xN(info.n2)), cy: sy(eNorm(info.n2)), color: "#f59e0b", tag: `n₂=${info.n2}` },
      { cx: sx(xN(info.n1)), cy: sy(eNorm(info.n1)), color: info.color, tag: `n₁=${info.n1}` },
    ];
  } else if (gasLawType === "em_spectrum") {
    const band = getEmBandInfo(g);
    xLabel = "কম্পাঙ্ক (ν ↑) / তরঙ্গদৈর্ঘ্য (λ ↓)";
    yLabel = "ফোটন শক্তি (E = hν)";
    caption = `ব্যবহার: ${band.app} • তরঙ্গদৈর্ঘ্য কমলে শক্তি (E = hc/λ) বাড়ে`;
    metrics = [
      { label: "অঞ্চল", val: band.name, color: "text-purple-400" },
      { label: "তরঙ্গদৈর্ঘ্য (λ)", val: band.lambdaText, color: "text-cyan-400" },
      { label: "ব্যবহার", val: band.app.split(" ও ")[0], color: "text-emerald-400" },
    ];
    mainPath = Array.from({ length: 30 }, (_, i) => {
      const t = i / 29;
      const y = 0.06 + Math.pow(t, 1.35) * 0.88;
      return `${i === 0 ? "M" : "L"} ${sx(t).toFixed(1)} ${sy(y).toFixed(1)}`;
    }).join(" ");
    dots = [
      {
        cx: sx(g),
        cy: sy(0.06 + Math.pow(g, 1.35) * 0.88),
        color: band.color,
        tag: band.lambdaText.slice(0, 8),
      },
    ];
  } else if (gasLawType === "orbital_orientation") {
    const orbKey = ORBITAL_ORIENTATION_INFO[activeVariant] ? activeVariant : "dxy";
    const info = ORBITAL_ORIENTATION_INFO[orbKey];
    xLabel = "কোণ θ (0° → 360°)";
    yLabel = "ইলেকট্রন ঘনত্ব |ψ(θ)|²";
    caption = info.caption;
    metrics = [
      { label: "কোয়ান্টাম মান", val: info.quantum, color: "text-cyan-400" },
      { label: "সেট / ধরন", val: info.set, color: "text-emerald-400" },
      { label: "নোডাল তল", val: info.nodes.split(" ")[0], color: "text-amber-400" },
    ];
    const evalProb = (deg) => {
      const rad = (deg * Math.PI) / 180;
      if (orbKey === "dxy" || orbKey === "dyz" || orbKey === "dzx") {
        return Math.pow(Math.sin(2 * rad), 2);
      }
      if (orbKey === "dx2y2") {
        return Math.pow(Math.cos(2 * rad), 2);
      }
      if (orbKey === "dz2") {
        const v = (3 * Math.cos(rad) * Math.cos(rad) - 1) / 2;
        return Math.min(1, v * v);
      }
      // p_all: cos²θ peaks along axes
      return Math.pow(Math.cos(rad), 2);
    };
    mainPath = Array.from({ length: 73 }, (_, i) => {
      const deg = (i / 72) * 360;
      const pVal = evalProb(deg);
      return `${i === 0 ? "M" : "L"} ${sx(deg / 360).toFixed(1)} ${sy(0.06 + pVal * 0.86).toFixed(1)}`;
    }).join(" ");
    const curDeg = g * 360;
    const curProb = evalProb(curDeg);
    dots = [
      {
        cx: sx(g),
        cy: sy(0.06 + curProb * 0.86),
        color: curProb < 0.08 ? "#fbbf24" : "#10b981",
        tag: curProb < 0.08 ? "নোড (0)" : `${Math.round(curDeg)}°`,
      },
    ];
  } else if (gasLawType === "aufbau_hund") {
    const st = getAufbauState(activeVariant, g);
    xLabel = "অরবিটাল ক্রম (1s → 2s → 2p → 3s → 3p → 4s → 3d)";
    yLabel = "শক্তি মান (n + l)";
    caption = st.caption;
    metrics = [
      { label: "সর্বশেষ অরবিটাল", val: `${st.lastOrbital} (n+l=${st.lastNPlusL})`, color: "text-cyan-400" },
      { label: "স্পিন (s)", val: st.lastSpin, color: st.lastSpin.includes("+") ? "text-emerald-400" : "text-rose-400" },
      { label: "অযুগ্ম ইলেকট্রন", val: `${st.unpaired}টি`, color: "text-amber-400" },
    ];
    // Aufbau (n+l) ladder: 1s(1), 2s(2), 2p(3), 3s(3), 3p(4), 4s(4), 3d(5)
    const ladder = [
      { id: "1s", v: 1.0 },
      { id: "2s", v: 2.0 },
      { id: "2p", v: 3.0 },
      { id: "3s", v: 3.25 },
      { id: "3p", v: 4.0 },
      { id: "4s", v: 4.25 },
      { id: "3d", v: 5.0 },
    ];
    mainPath = ladder
      .map((item, i) => `${i === 0 ? "M" : "L"} ${sx(i / (ladder.length - 1)).toFixed(1)} ${sy(item.v / 5.5).toFixed(1)}`)
      .join(" ");
    const activeIdx = Math.max(0, ladder.findIndex((item) => item.id === st.lastOrbital));
    const activeItem = ladder[activeIdx];
    dots = [
      {
        cx: sx(activeIdx / (ladder.length - 1)),
        cy: sy(activeItem.v / 5.5),
        color: st.isExceptionActive ? "#fbbf24" : "#10b981",
        tag: st.lastOrbital,
      },
    ];
  } else if (gasLawType === "ksp_precip") {
    const st = getKspState(activeVariant, g);
    xLabel = "আয়ন ঘনমাত্রা বৃদ্ধি →";
    yLabel = "আয়ন গুণফল (K_ip / K_sp)";
    caption = st.isPrecip
      ? `K_ip > K_sp হওয়ায় ${st.name}-এর সাদা অধঃক্ষেপ বিকারের তলায় জমছে`
      : st.isSat
      ? `K_ip = K_sp: ঠিক সম্পৃক্ত সাম্যাবস্থা (দ্রবীভবন = অধঃক্ষেপণ)`
      : `K_ip < K_sp: অসম্পৃক্ত দ্রবণ, তাই কোনো অধঃক্ষেপ পড়বে না`;
    metrics = [
      { label: "সূত্র", val: st.formula, color: "text-cyan-400" },
      { label: "K_ip / K_sp", val: `${st.ratio.toFixed(2)}×`, color: st.isPrecip ? "text-amber-400" : "text-emerald-400" },
      { label: "অধঃক্ষেপ", val: st.isPrecip ? `${Math.round(st.precipAmount * 100)}% ↓` : "০% (নেই)", color: st.isPrecip ? "text-rose-400" : "text-slate-300" },
    ];
    mainPath = Array.from({ length: 30 }, (_, i) => {
      const t = i / 29;
      const r = 0.15 + t * 2.35;
      return `${i === 0 ? "M" : "L"} ${sx(t).toFixed(1)} ${sy(r / 2.65).toFixed(1)}`;
    }).join(" ");
    // Horizontal saturation line at K_ip / K_sp = 1.0
    extraPaths = [
      {
        d: `M ${sx(0)} ${sy(1 / 2.65).toFixed(1)} L ${sx(1)} ${sy(1 / 2.65).toFixed(1)}`,
        color: "#f59e0b",
        dashed: true,
      },
    ];
    dots = [
      {
        cx: sx(g),
        cy: sy(st.ratio / 2.65),
        color: st.isPrecip ? "#f59e0b" : "#10b981",
        tag: `${st.ratio.toFixed(1)}×`,
      },
    ];
  } else if (gasLawType === "common_ion") {
    const st = getCommonIonState(g);
    xLabel = "যোগকৃত সম-আয়ন [Cl⁻] (M)";
    yLabel = "NaCl-এর আপেক্ষিক দ্রাব্যতা (S)";
    caption = "HCl গ্যাস যোগ করলে সম-আয়ন Cl⁻ বাড়ে এবং NaCl-এর দ্রাব্যতা কমে বিশুদ্ধ কেলাস নিচে পড়ে";
    metrics = [
      { label: "যোগকৃত [Cl⁻]", val: `+${st.addedCl.toFixed(2)} M`, color: "text-emerald-400" },
      { label: "দ্রাব্যতা (S)", val: `${Math.round(st.relSol * 100)}%`, color: "text-cyan-400" },
      { label: "বিশুদ্ধ NaCl↓", val: `${st.precipPct}%`, color: "text-amber-400" },
    ];
    mainPath = Array.from({ length: 32 }, (_, i) => {
      const t = i / 31;
      const c = t * 2.0;
      const s = (-c + Math.sqrt(c * c + 4)) / 2;
      return `${i === 0 ? "M" : "L"} ${sx(t).toFixed(1)} ${sy(s).toFixed(1)}`;
    }).join(" ");
    dots = [
      {
        cx: sx(g),
        cy: sy(st.relSol),
        color: st.precipPct > 15 ? "#f59e0b" : "#38bdf8",
        tag: `S=${Math.round(st.relSol * 100)}%`,
      },
    ];
  } else if (gasLawType === "flame_test") {
    const st = getFlameTestState(activeVariant, g);
    xLabel = "তরঙ্গদৈর্ঘ্য λ (400 nm → 780 nm)";
    yLabel = "নিঃসরণ তীব্রতা (I)";
    caption = st.cobaltOn
      ? `কোবাল্ট ব্লু গ্লাস ভেদ করে ${st.ion}-এর রঙ: ${st.cobaltName}`
      : `খালি চোখে ${st.ion} (${st.salt})-এর শিখা বর্ণ: ${st.nakedName} (${st.nm} nm)`;
    metrics = [
      { label: "আয়ন / লবণ", val: `${st.ion} (${st.salt})`, color: "text-cyan-400" },
      { label: "তরঙ্গদৈর্ঘ্য", val: `${st.nm} nm`, color: "text-amber-400" },
      { label: st.cobaltOn ? "কোবাল্ট গ্লাস" : "খালি চোখে", val: st.activeColorName.split(" ")[0], color: "text-emerald-400" },
    ];
    const peakNorm = Math.max(0.05, Math.min(0.95, (st.nm - 380) / 410));
    const peakHeight = st.cobaltOn && !st.cobaltVisible ? 0.14 : 0.90;
    mainPath = Array.from({ length: 48 }, (_, i) => {
      const t = i / 47;
      const dist = (t - peakNorm) / 0.055;
      const y = 0.04 + peakHeight * Math.exp(-dist * dist);
      return `${i === 0 ? "M" : "L"} ${sx(t).toFixed(1)} ${sy(y).toFixed(1)}`;
    }).join(" ");
    dots = [
      {
        cx: sx(peakNorm),
        cy: sy(0.04 + peakHeight),
        color: st.cobaltOn && !st.cobaltVisible ? "#64748b" : st.activeHex,
        tag: `${st.nm}nm`,
      },
    ];
  } else if (gasLawType === "ion_wet_test") {
    const st = getWetTestState(activeVariant, g);
    xLabel = `যোগকৃত ${st.reagent} (স্বল্প → অতিরিক্ত)`;
    yLabel = "অধঃক্ষেপের পরিমাণ (%)";
    caption = `${st.formula} • ${st.stage}`;
    metrics = [
      { label: "আয়ন", val: st.ion, color: "text-cyan-400" },
      { label: "বিকারক", val: st.reagent.split(" ")[0], color: "text-emerald-400" },
      { label: "অধঃক্ষেপ", val: `${Math.round(st.precipAmt * 100)}%`, color: st.isExcess && st.excessDissolves ? "text-amber-400" : "text-rose-400" },
    ];
    mainPath = Array.from({ length: 36 }, (_, i) => {
      const t = i / 35;
      const y = getWetTestState(activeVariant, t).precipAmt;
      return `${i === 0 ? "M" : "L"} ${sx(t).toFixed(1)} ${sy(0.05 + y * 0.88).toFixed(1)}`;
    }).join(" ");
    dots = [
      {
        cx: sx(g),
        cy: sy(0.05 + st.precipAmt * 0.88),
        color: st.isExcess && st.excessDissolves ? "#38bdf8" : "#10b981",
        tag: `${Math.round(st.precipAmt * 100)}%`,
      },
    ];
  } else if (gasLawType === "debroglie") {
    const st = getDeBroglieState(g);
    xLabel = "তরঙ্গ সংখ্যা n = 2πr / λ (2 → 6)";
    yLabel = "তরঙ্গ স্থিতিশীলতা";
    caption = st.isAllowed
      ? `n = ${st.nearest} পূর্ণসংখ্যা হওয়ায় গঠনমূলক স্থির তরঙ্গ তৈরি হয়েছে (mvr = ${st.nearest}h/2π)`
      : `n = ${st.nDisplay} ভগ্নাংশ হওয়ায় তরঙ্গের প্রান্ত মিলছে না (ধ্বংসাত্মক ব্যতিচার!)`;
    metrics = [
      { label: "তরঙ্গ সংখ্যা (n)", val: `${st.nDisplay}`, color: st.isAllowed ? "text-emerald-400" : "text-rose-400" },
      { label: "কৌণিক ভরবেগ", val: `${st.nDisplay}h/2π`, color: "text-cyan-400" },
      { label: "কক্ষপথ", val: st.isAllowed ? "অনুমোদিত ✓" : "অস্থিতিশীল ✕", color: st.isAllowed ? "text-emerald-400" : "text-rose-400" },
    ];
    mainPath = Array.from({ length: 65 }, (_, i) => {
      const t = i / 64;
      const c = getDeBroglieState(t).coherence;
      return `${i === 0 ? "M" : "L"} ${sx(t).toFixed(1)} ${sy(0.06 + c * 0.86).toFixed(1)}`;
    }).join(" ");
    dots = [
      {
        cx: sx(g),
        cy: sy(0.06 + st.coherence * 0.86),
        color: st.isAllowed ? "#10b981" : "#f43f5e",
        tag: `n=${st.nDisplay}`,
      },
    ];
  } else if (gasLawType === "glauber_curve") {
    const st = getGlauberState(activeVariant, g);
    const maxY = st.key === "kno3" ? 170 : st.key === "ce2so43" ? 24 : 58;
    xLabel = "তাপমাত্রা T (0°C → 80°C)";
    yLabel = "দ্রাব্যতা (g / 100g পানি)";
    caption =
      st.key === "glauber"
        ? "32.4°C সন্ধি তাপমাত্রার পর Na₂SO₄·10H₂O ১০ অণু পানি হারিয়ে অনার্দ্র Na₂SO₄ হয়ে দ্রাব্যতা কমে!"
        : `${st.name}: ${st.thermalType}`;
    metrics = [
      { label: "তাপমাত্রা (T)", val: `${st.T.toFixed(1)} °C`, color: "text-amber-400" },
      { label: "দ্রাব্যতা (S)", val: `${st.sol.toFixed(1)} g`, color: "text-cyan-400" },
      { label: "ধরন", val: st.isAnhydrous ? "অনার্দ্র ↓" : st.key === "ce2so43" ? "তাপোৎপাদী ↓" : "তাপহারী ↑", color: st.isAnhydrous ? "text-rose-400" : "text-emerald-400" },
    ];
    mainPath = Array.from({ length: 45 }, (_, i) => {
      const t = i / 44;
      const s = getGlauberState(activeVariant, t).sol;
      return `${i === 0 ? "M" : "L"} ${sx(t).toFixed(1)} ${sy(s / maxY).toFixed(1)}`;
    }).join(" ");
    if (st.key === "glauber") {
      const xTrans = 32.4 / 80;
      extraPaths = [
        {
          d: `M ${sx(xTrans).toFixed(1)} ${sy(0)} L ${sx(xTrans).toFixed(1)} ${sy(1)}`,
          color: "#f59e0b",
          dashed: true,
        },
      ];
    }
    dots = [
      {
        cx: sx(g),
        cy: sy(st.sol / maxY),
        color: st.isAnhydrous ? "#f59e0b" : "#10b981",
        tag: `${st.T.toFixed(0)}°C`,
      },
    ];
  } else if (gasLawType === "nuclides") {
    const st = getNuclideState(activeVariant, g);
    xLabel = "প্রোটন সংখ্যা (Z)";
    yLabel = "নিউট্রন সংখ্যা (N)";
    caption = `${st.familyName} • ${st.rule}`;
    metrics = [
      { label: "প্রোটন (Z)", val: `${st.cur.z}`, color: "text-rose-400" },
      { label: "নিউট্রন (N)", val: `${st.cur.n}`, color: "text-slate-300" },
      { label: "ভরসংখ্যা (A)", val: `${st.cur.a}`, color: "text-emerald-400" },
    ];
    const maxZ = Math.max(4, ...st.members.map((m) => m.z)) + 2;
    const maxN = Math.max(4, ...st.members.map((m) => m.n)) + 2;
    mainPath = st.members
      .map((m, i) => `${i === 0 ? "M" : "L"} ${sx(m.z / maxZ).toFixed(1)} ${sy(m.n / maxN).toFixed(1)}`)
      .join(" ");
    dots = [
      {
        cx: sx(st.cur.z / maxZ),
        cy: sy(st.cur.n / maxN),
        color: "#10b981",
        tag: st.cur.sym,
      },
    ];
  } else {
    // hardness (Permutit ion exchange)
    const hardPpm = Math.max(8, 320 * Math.exp(-g * 3.2));
    const naOut = Math.round(g * 140);
    xLabel = "পারমুটিট কলাম গভীরতা";
    yLabel = "খরতা (ppm CaCO₃)";
    caption = "Ca²⁺/Mg²⁺ জিওলাইটে আটকে যায় এবং Na⁺ মুক্ত হয়ে পানি মৃদু করে";
    metrics = [
      { label: "খরতা (CaCO₃)", val: `${Math.round(hardPpm)} ppm`, color: hardPpm > 100 ? "text-orange-400" : "text-emerald-400" },
      { label: "মুক্ত Na⁺", val: `${naOut} ppm`, color: "text-cyan-400" },
      { label: "পানির ধরন", val: hardPpm < 60 ? "মৃদু পানি" : "খর পানি", color: hardPpm < 60 ? "text-emerald-400" : "text-amber-400" },
    ];
    mainPath = Array.from({ length: 30 }, (_, i) => {
      const t = i / 29;
      const h = Math.max(8, 320 * Math.exp(-t * 3.2));
      return `${i === 0 ? "M" : "L"} ${sx(t).toFixed(1)} ${sy(h / 340).toFixed(1)}`;
    }).join(" ");
    dots = [{ cx: sx(g), cy: sy(hardPpm / 340), color: hardPpm < 60 ? "#10b981" : "#f97316", tag: `${Math.round(hardPpm)}ppm` }];
  }

  return (
    <div className="p-3 rounded-2xl bg-slate-900/50 space-y-2.5">
      {/* Header & Graph Mode Switcher */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1.5">
          <TrendingUp className="w-3.5 h-3.5" />
          লাইভ গ্রাফ সিমুলেটর
        </span>

        {modes.length > 1 && (
          <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-950/70">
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
            className="px-2 py-1.5 rounded-xl bg-slate-950/60 text-center"
          >
            <span className="text-[9.5px] text-slate-400 block truncate">{m.label}</span>
            <span className={`text-[11px] font-mono font-black tabular-nums ${m.color}`}>
              {m.val}
            </span>
          </div>
        ))}
      </div>

      {/* Interactive SVG Graph */}
      <div className="rounded-xl bg-slate-950/50 p-2">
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
                      fontFamily="Outfit, 'Noto Sans Bengali', sans-serif"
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

      {/* Bonus Visual Strip for Atomic & EM Spectra */}
      {gasLawType === "bohr_spectrum" && (() => {
        const info = getBohrTransitionInfo(activeVariant, g);
        return (
          <div className="rounded-xl bg-slate-950 p-2 space-y-1.5 border border-white/[0.06]">
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
              <span>রেখা-বর্ণালী ({info.seriesName})</span>
              <span style={{ color: info.color }}>{info.lineLabel}</span>
            </div>
            <div className="relative h-6 rounded-md bg-black overflow-hidden border border-slate-800 flex items-center">
              {info.transitions.map((tr, i) => {
                const isActive = tr.n2 === info.n2;
                const posPct = 16 + i * 22;
                return (
                  <div
                    key={tr.n2}
                    style={{
                      left: `${posPct}%`,
                      backgroundColor: tr.color,
                      boxShadow: isActive ? `0 0 10px 2px ${tr.color}` : "none",
                      opacity: isActive ? 1 : 0.32,
                      width: isActive ? "4px" : "2px",
                    }}
                    className="absolute top-0 bottom-0 transition-all duration-200"
                    title={`${tr.label}: ${tr.nm} nm`}
                  />
                );
              })}
            </div>
            <div className="flex justify-between text-[9px] font-mono text-slate-500 px-1">
              {info.transitions.map((tr) => (
                <span
                  key={tr.n2}
                  style={{ color: tr.n2 === info.n2 ? tr.color : undefined }}
                  className={tr.n2 === info.n2 ? "font-black" : ""}
                >
                  {Math.round(tr.nm)}nm
                </span>
              ))}
            </div>
          </div>
        );
      })()}

      {gasLawType === "em_spectrum" && (
        <div className="rounded-xl bg-slate-950/70 p-2 space-y-1 border border-white/[0.06]">
          <div
            className="relative h-3.5 rounded-full overflow-hidden"
            style={{
              background:
                "linear-gradient(90deg, #9a3412 0%, #f59e0b 20%, #ef4444 42%, #eab308 50%, #22c55e 56%, #3b82f6 62%, #8b5cf6 70%, #a855f7 80%, #06b6d4 90%, #e879f9 100%)",
            }}
          >
            <div
              style={{ left: `${Math.max(2, Math.min(98, g * 100))}%` }}
              className="absolute top-0 bottom-0 w-1.5 -translate-x-1/2 bg-white shadow-[0_0_8px_#fff] rounded-full"
            />
          </div>
          <div className="flex justify-between text-[8.5px] font-bold text-slate-400">
            <span>Radio</span>
            <span>IR</span>
            <span>Visible</span>
            <span>UV</span>
            <span>X</span>
            <span>γ</span>
          </div>
        </div>
      )}

      {/* Graph Explanation Caption */}
      <p className="text-[11px] text-slate-300 text-center font-medium leading-snug">
        {caption}
      </p>
    </div>
  );
}
