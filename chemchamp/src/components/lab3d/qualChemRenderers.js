/**
 * Modular 3D Canvas Renderers for HSC Chemistry 1st Paper Chapter 2 (Qualitative Chemistry)
 * Atomic Models & Spectra: Rutherford α-Scattering, Bohr Model + H-Spectrum, and EM Wave Spectrum.
 */

export const QUAL_CHEM_SIM_TYPES = new Set([
  "rutherford",
  "bohr_spectrum",
  "em_spectrum",
  "orbital_orientation",
  "aufbau_hund",
  "ksp_precip",
  "common_ion",
  "flame_test",
  "ion_wet_test",
  "debroglie",
  "glauber_curve",
  "nuclides",
]);

export function getDeBroglieState(gVal) {
  const g = Math.max(0, Math.min(1, gVal));
  const nRaw = 2.0 + g * 4.0; // 2.0 .. 6.0
  const nearest = Math.round(nRaw);
  const diff = Math.abs(nRaw - nearest);
  const isAllowed = diff <= 0.14;
  const nDisplay = isAllowed ? nearest : Number(nRaw.toFixed(2));
  const coherence = Math.pow(Math.cos(Math.PI * diff), 4); // 1 at integer, 0 at half-integer
  return { nRaw, nearest, diff, isAllowed, nDisplay, coherence };
}

export function getGlauberState(variant, gVal) {
  const key = ["glauber", "kno3", "nacl", "ce2so43"].includes(variant) ? variant : "glauber";
  const T = Math.max(0, Math.min(80, gVal * 80)); // 0 .. 80 °C
  let sol = 0;
  let name = "";
  let thermalType = "";

  if (key === "glauber") {
    name = "গ্লোবার লবণ (Na₂SO₄·10H₂O)";
    if (T <= 32.4) {
      sol = 5 + (T / 32.4) * 44.8; // 5 -> 49.8 g/100g
      thermalType = "তাপহারী (আর্দ্র কেলাস ↑)";
    } else {
      sol = 49.8 - ((T - 32.4) / 47.6) * 6.5; // drops from 49.8 -> 43.3 g/100g
      thermalType = "তাপোৎপাদী (অনার্দ্র Na₂SO₄ ↓)";
    }
  } else if (key === "kno3") {
    name = "KNO₃";
    sol = 13.3 + Math.pow(T / 80, 1.45) * 145; // 13 -> 158 g/100g
    thermalType = "তীব্র তাপহারী (দ্রাব্যতা ↑↑)";
  } else if (key === "nacl") {
    name = "NaCl";
    sol = 35.7 + (T / 80) * 2.7; // 35.7 -> 38.4 g/100g
    thermalType = "প্রায় অপরিবর্তিত (ΔH ≈ 0)";
  } else {
    name = "Ce₂(SO₄)₃";
    sol = 20 - (T / 80) * 16.5; // 20 -> 3.5 g/100g
    thermalType = "তাপোৎপাদী (দ্রাব্যতা ↓)";
  }

  return {
    key,
    name,
    T,
    sol,
    thermalType,
    isAnhydrous: key === "glauber" && T > 32.4,
    isTransition: key === "glauber" && Math.abs(T - 32.4) <= 2.5,
  };
}

export const NUCLIDE_FAMILIES = {
  isotope: {
    familyName: "আইসোটোপ (সমান প্রোটন Z = 1)",
    rule: "Z সমান, A ও N ভিন্ন",
    members: [
      { sym: "¹₁H", name: "প্রোটিয়াম (¹H)", z: 1, n: 0, a: 1 },
      { sym: "²₁H", name: "ডিউটেরিয়াম (²H)", z: 1, n: 1, a: 2 },
      { sym: "³₁H", name: "ট্রিটিয়াম (³H)", z: 1, n: 2, a: 3 },
    ],
  },
  isobar: {
    familyName: "আইসোবার (সমান ভরসংখ্যা A = 14)",
    rule: "A সমান, Z ও N ভিন্ন",
    members: [
      { sym: "¹⁴₆C", name: "কার্বন-১৪ (¹⁴C)", z: 6, n: 8, a: 14 },
      { sym: "¹⁴₇N", name: "নাইট্রোজেন-১৪ (¹⁴N)", z: 7, n: 7, a: 14 },
    ],
  },
  isotone: {
    familyName: "আইসোটোন (সমান নিউট্রন N = 16)",
    rule: "N সমান, Z ও A ভিন্ন",
    members: [
      { sym: "³⁰₁₄Si", name: "সিলিকন-৩০ (³⁰Si)", z: 14, n: 16, a: 30 },
      { sym: "³¹₁₅P", name: "ফসফরাস-৩১ (³¹P)", z: 15, n: 16, a: 31 },
      { sym: "³²₁₆S", name: "সালফার-৩২ (³²S)", z: 16, n: 16, a: 32 },
    ],
  },
};

export function getNuclideState(variant, gVal) {
  const key = NUCLIDE_FAMILIES[variant] ? variant : "isotope";
  const fam = NUCLIDE_FAMILIES[key];
  const idx = Math.min(fam.members.length - 1, Math.floor(Math.max(0, Math.min(0.999, gVal)) * fam.members.length));
  const cur = fam.members[idx];
  return { key, ...fam, idx, cur };
}

export const FLAME_TEST_IONS = {
  na: {
    ion: "Na⁺",
    salt: "NaCl",
    nm: 589,
    nakedName: "সোনালি হলুদ",
    nakedColor: "#facc15",
    nakedCore: "#fef9c3",
    cobaltName: "বর্ণহীন (শোষিত)",
    cobaltColor: "#334155",
    cobaltVisible: false,
  },
  k: {
    ion: "K⁺",
    salt: "KCl",
    nm: 404,
    nakedName: "হালকা বেগুনি",
    nakedColor: "#a855f7",
    nakedCore: "#f3e8ff",
    cobaltName: "গোলাপি-লাল (স্পষ্ট!)",
    cobaltColor: "#ec4899",
    cobaltVisible: true,
  },
  ca: {
    ion: "Ca²⁺",
    salt: "CaCl₂",
    nm: 622,
    nakedName: "ইটের মতো লাল",
    nakedColor: "#ea580c",
    nakedCore: "#fed7aa",
    cobaltName: "হালকা সবুজ",
    cobaltColor: "#4ade80",
    cobaltVisible: true,
  },
  cu: {
    ion: "Cu²⁺",
    salt: "CuCl₂",
    nm: 510,
    nakedName: "নীলাভ সবুজ",
    nakedColor: "#14b8a6",
    nakedCore: "#ccfbf1",
    cobaltName: "নীলাভ সবুজ",
    cobaltColor: "#2dd4bf",
    cobaltVisible: true,
  },
  ba: {
    ion: "Ba²⁺",
    salt: "BaCl₂",
    nm: 524,
    nakedName: "আপেল সবুজ",
    nakedColor: "#84cc16",
    nakedCore: "#ecfccb",
    cobaltName: "নীলাভ সবুজ",
    cobaltColor: "#34d399",
    cobaltVisible: true,
  },
  li: {
    ion: "Li⁺",
    salt: "LiCl",
    nm: 671,
    nakedName: "উজ্জ্বল লাল (Crimson)",
    nakedColor: "#e11d48",
    nakedCore: "#ffe4e6",
    cobaltName: "বেগুনি-লাল",
    cobaltColor: "#c026d3",
    cobaltVisible: true,
  },
  sr: {
    ion: "Sr²⁺",
    salt: "SrCl₂",
    nm: 606,
    nakedName: "টকটকে লাল (Scarlet)",
    nakedColor: "#ef4444",
    nakedCore: "#fee2e2",
    cobaltName: "বেগুনি",
    cobaltColor: "#a855f7",
    cobaltVisible: true,
  },
  rb: {
    ion: "Rb⁺",
    salt: "RbCl",
    nm: 780,
    nakedName: "লালচে বেগুনি",
    nakedColor: "#9333ea",
    nakedCore: "#f3e8ff",
    cobaltName: "উজ্জ্বল বেগুনি",
    cobaltColor: "#c084fc",
    cobaltVisible: true,
  },
};

export function getFlameTestState(variant, gVal) {
  const key = FLAME_TEST_IONS[variant] ? variant : "na";
  const info = FLAME_TEST_IONS[key];
  const cobaltOn = gVal >= 0.45;
  return {
    key,
    ...info,
    cobaltOn,
    activeColorName: cobaltOn ? info.cobaltName : info.nakedName,
    activeHex: cobaltOn ? info.cobaltColor : info.nakedColor,
  };
}

export const WET_TEST_IONS = {
  cu2: {
    ion: "Cu²⁺",
    reagent: "NH₄OH",
    initLiq: "rgba(56, 189, 248, 0.28)",
    precipColor: "#7dd3fc",
    precipName: "হালকা নীল Cu(OH)₂↓",
    excessDissolves: true,
    excessLiq: "rgba(37, 99, 235, 0.78)",
    excessName: "গাঢ় নীল [Cu(NH₃)₄]²⁺ দ্রবণ!",
    formula: "Cu²⁺ + 4NH₃ → [Cu(NH₃)₄]²⁺",
  },
  fe2: {
    ion: "Fe²⁺",
    reagent: "NH₄OH",
    initLiq: "rgba(74, 222, 128, 0.24)",
    precipColor: "#4ade80",
    precipName: "সবুজ Fe(OH)₂↓ অধঃক্ষেপ",
    excessDissolves: false,
    excessLiq: "rgba(34, 197, 94, 0.34)",
    excessName: "সবুজ অধঃক্ষেপ (অদ্রবণীয়)",
    formula: "Fe²⁺ + 2OH⁻ → Fe(OH)₂↓",
  },
  fe3: {
    ion: "Fe³⁺",
    reagent: "K₄[Fe(CN)₆]",
    initLiq: "rgba(245, 158, 11, 0.28)",
    precipColor: "#1d4ed8",
    precipName: "প্রুশিয়ান ব্লু অধঃক্ষেপ↓",
    excessDissolves: false,
    excessLiq: "rgba(29, 78, 216, 0.55)",
    excessName: "গাঢ় প্রুশিয়ান নীল (অদ্রবণীয়)",
    formula: "4Fe³⁺ + 3[Fe(CN)₆]⁴⁻ → Fe₄[Fe(CN)₆]₃↓",
  },
  zn2: {
    ion: "Zn²⁺",
    reagent: "NaOH",
    initLiq: "rgba(226, 232, 240, 0.16)",
    precipColor: "#f8fafc",
    precipName: "সাদা জেলি Zn(OH)₂↓",
    excessDissolves: true,
    excessLiq: "rgba(226, 232, 240, 0.22)",
    excessName: "স্বচ্ছ Na₂ZnO₂ দ্রবণে দ্রবীভূত!",
    formula: "Zn(OH)₂ + 2NaOH → Na₂ZnO₂ + 2H₂O",
  },
  al3: {
    ion: "Al³⁺",
    reagent: "NH₄OH",
    initLiq: "rgba(226, 232, 240, 0.16)",
    precipColor: "#f1f5f9",
    precipName: "সাদা জেলি Al(OH)₃↓",
    excessDissolves: false,
    excessLiq: "rgba(226, 232, 240, 0.25)",
    excessName: "সাদা জেলি (অতিরিক্ত NH₄OH-এ অদ্রবণীয়)",
    formula: "Al³⁺ + 3OH⁻ → Al(OH)₃↓",
  },
  ca2: {
    ion: "Ca²⁺",
    reagent: "(NH₄)₂C₂O₄",
    initLiq: "rgba(226, 232, 240, 0.16)",
    precipColor: "#ffffff",
    precipName: "সাদা CaC₂O₄↓ অধঃক্ষেপ",
    excessDissolves: false,
    excessLiq: "rgba(241, 245, 249, 0.28)",
    excessName: "সাদা কেলাস (CH₃COOH-এ অদ্রবণীয়)",
    formula: "Ca²⁺ + C₂O₄²⁻ → CaC₂O₄↓",
  },
  nh4: {
    ion: "NH₄⁺",
    reagent: "নেসলার K₂[HgI₄]",
    initLiq: "rgba(226, 232, 240, 0.16)",
    precipColor: "#b45309",
    precipName: "বাদামী অধঃক্ষেপ↓ (নিশ্চিত!)",
    excessDissolves: false,
    excessLiq: "rgba(180, 83, 9, 0.42)",
    excessName: "গাঢ় বাদামী NH₂Hg₂OI↓ অধঃক্ষেপ",
    formula: "NH₄⁺ + 2[HgI₄]²⁻ + 4OH⁻ → NH₂Hg₂OI↓",
  },
  cl: {
    ion: "Cl⁻",
    reagent: "AgNO₃ (+NH₄OH)",
    initLiq: "rgba(226, 232, 240, 0.16)",
    precipColor: "#f8fafc",
    precipName: "দইয়ের মতো সাদা AgCl↓",
    excessDissolves: true,
    excessLiq: "rgba(226, 232, 240, 0.20)",
    excessName: "NH₄OH-এ দ্রবীভূত [Ag(NH₃)₂]⁺!",
    formula: "AgCl↓ + 2NH₃ → [Ag(NH₃)₂]⁺ + Cl⁻",
  },
  so4: {
    ion: "SO₄²⁻",
    reagent: "BaCl₂ (+HCl)",
    initLiq: "rgba(226, 232, 240, 0.16)",
    precipColor: "#ffffff",
    precipName: "ঘন সাদা BaSO₄↓ অধঃক্ষেপ",
    excessDissolves: false,
    excessLiq: "rgba(248, 250, 252, 0.30)",
    excessName: "গাঢ় HCl-এও সম্পূর্ণ অদ্রবণীয়!",
    formula: "Ba²⁺ + SO₄²⁻ → BaSO₄↓ (সাদা)",
  },
};

export function getWetTestState(variant, gVal) {
  const key = WET_TEST_IONS[variant] ? variant : "cu2";
  const info = WET_TEST_IONS[key];
  const g = Math.max(0, Math.min(1, gVal));

  // Precipitate yield curve: rises from g=0.12 to g=0.58; if excessDissolves, drops from g=0.62 to 1.0
  let precipAmt = 0;
  if (g > 0.12) {
    if (g <= 0.60) {
      precipAmt = Math.min(1, (g - 0.12) / 0.45);
    } else if (info.excessDissolves) {
      precipAmt = Math.max(0, 1 - (g - 0.60) / 0.35);
    } else {
      precipAmt = 1;
    }
  }

  const stage =
    g < 0.15
      ? "মূল দ্রবণ"
      : g <= 0.64
      ? info.precipName
      : info.excessName;

  return { key, ...info, g, precipAmt, stage, isExcess: g > 0.64 };
}

export const KSP_SALT_INFO = {
  agcl: {
    name: "AgCl",
    typeLabel: "AB ধরন",
    formula: "K_sp = S²",
    cat: "Ag⁺",
    an: "Cl⁻",
    catColor: "#94a3b8",
    catHi: "#f1f5f9",
    anColor: "#22c55e",
    anHi: "#bbf7d0",
    precipColor: "#f8fafc",
    ratioAn: 1,
  },
  caf2: {
    name: "CaF₂",
    typeLabel: "AB₂ ধরন",
    formula: "K_sp = 4S³",
    cat: "Ca²⁺",
    an: "F⁻",
    catColor: "#f97316",
    catHi: "#fed7aa",
    anColor: "#84cc16",
    anHi: "#d9f99d",
    precipColor: "#f1f5f9",
    ratioAn: 2,
  },
  aloh3: {
    name: "Al(OH)₃",
    typeLabel: "AB₃ ধরন",
    formula: "K_sp = 27S⁴",
    cat: "Al³⁺",
    an: "OH⁻",
    catColor: "#38bdf8",
    catHi: "#bae6fd",
    anColor: "#f43f5e",
    anHi: "#fecdd3",
    precipColor: "#e2e8f0",
    ratioAn: 3,
  },
};

export function getKspState(variant, gVal) {
  const key = KSP_SALT_INFO[variant] ? variant : "agcl";
  const salt = KSP_SALT_INFO[key];
  const g = Math.max(0, Math.min(1, gVal));
  // Ratio Kip / Ksp sweeps from 0.15 to 2.50 (saturation at 1.0 around g = 0.36)
  const ratio = 0.15 + g * 2.35;
  const isPrecip = ratio > 1.05;
  const isSat = ratio >= 0.92 && ratio <= 1.05;
  const stateLabel = isPrecip ? "অধঃক্ষেপ↓ (K_ip > K_sp)" : isSat ? "সম্পৃক্ত (K_ip = K_sp)" : "অসম্পৃক্ত (K_ip < K_sp)";
  const precipAmount = isPrecip ? Math.min(1, (ratio - 1.05) / 1.45) : 0;
  return { key, ...salt, ratio, isPrecip, isSat, stateLabel, precipAmount };
}

export function getCommonIonState(gVal) {
  const g = Math.max(0, Math.min(1, gVal));
  const addedCl = g * 2.0; // 0.00 to 2.00 M added HCl
  const s0 = 1.0; // normalized pure-water solubility
  // Common ion depression: S(S + c) = Ksp = s0^2  =>  S = (-c + sqrt(c^2 + 4*s0^2)) / 2
  const relSol = (-addedCl + Math.sqrt(addedCl * addedCl + 4 * s0 * s0)) / 2;
  const precipPct = Math.round((1 - relSol) * 100);
  return { addedCl, relSol, precipPct };
}

export const AUFBAU_ELEMENTS = {
  cr: {
    symbol: "Cr (24)",
    coreLabel: "[Ar] = 1s² 2s² 2p⁶ 3s² 3p⁶ (18 e⁻)",
    configFull: "[Ar] 3d⁵ 4s¹ (অর্ধপূর্ণ স্থিতিশীলতা)",
    configShort: "3d⁵ 4s¹",
    totalShown: 6,
    isException: true,
    subshells: [
      { id: "4s", label: "4s (n+l=4)", nPlusL: 4, boxes: 1, y: -0.45 },
      { id: "3d", label: "3d (n+l=5)", nPlusL: 5, boxes: 5, y: 0.48 },
    ],
    // Steps 1..5 normal Aufbau, Step 6 triggers 4s→3d promotion!
    steps: [
      { sub: "4s", box: 0, spin: 1 },
      { sub: "4s", box: 0, spin: -1 },
      { sub: "3d", box: 0, spin: 1 },
      { sub: "3d", box: 1, spin: 1 },
      { sub: "3d", box: 2, spin: 1 },
      { sub: "3d", box: 3, spin: 1, promoteFrom4sToBox: 4, promoteSpin: 1 },
    ],
    caption: "4s² 3d⁴ এর বদলে 4s থেকে ১টি ইলেকট্রন 3d-তে গিয়ে অর্ধপূর্ণ 3d⁵ 4s¹ স্থিতিশীল গঠন তৈরি করে (অযুগ্ম e⁻ = ৬টি)।",
  },
  cu: {
    symbol: "Cu (29)",
    coreLabel: "[Ar] = 1s² 2s² 2p⁶ 3s² 3p⁶ (18 e⁻)",
    configFull: "[Ar] 3d¹⁰ 4s¹ (পূর্ণ স্থিতিশীলতা)",
    configShort: "3d¹⁰ 4s¹",
    totalShown: 11,
    isException: true,
    subshells: [
      { id: "4s", label: "4s (n+l=4)", nPlusL: 4, boxes: 1, y: -0.45 },
      { id: "3d", label: "3d (n+l=5)", nPlusL: 5, boxes: 5, y: 0.48 },
    ],
    steps: [
      { sub: "4s", box: 0, spin: 1 },
      { sub: "4s", box: 0, spin: -1 },
      { sub: "3d", box: 0, spin: 1 },
      { sub: "3d", box: 1, spin: 1 },
      { sub: "3d", box: 2, spin: 1 },
      { sub: "3d", box: 3, spin: 1 },
      { sub: "3d", box: 4, spin: 1 },
      { sub: "3d", box: 0, spin: -1 },
      { sub: "3d", box: 1, spin: -1 },
      { sub: "3d", box: 2, spin: -1 },
      { sub: "3d", box: 3, spin: -1, promoteFrom4sToBox: 4, promoteSpin: -1 },
    ],
    caption: "4s² 3d⁹ এর বদলে 4s থেকে ১টি ইলেকট্রন 3d-তে গিয়ে পূর্ণ 3d¹⁰ 4s¹ স্থিতিশীল গঠন তৈরি করে (অযুগ্ম e⁻ = ১টি)।",
  },
  fe: {
    symbol: "Fe (26)",
    coreLabel: "[Ar] = 1s² 2s² 2p⁶ 3s² 3p⁶ (18 e⁻)",
    configFull: "[Ar] 3d⁶ 4s² (হুন্ড + পাউলি)",
    configShort: "3d⁶ 4s²",
    totalShown: 8,
    isException: false,
    subshells: [
      { id: "4s", label: "4s (n+l=4)", nPlusL: 4, boxes: 1, y: -0.45 },
      { id: "3d", label: "3d (n+l=5)", nPlusL: 5, boxes: 5, y: 0.48 },
    ],
    steps: [
      { sub: "4s", box: 0, spin: 1 },
      { sub: "4s", box: 0, spin: -1 },
      { sub: "3d", box: 0, spin: 1 },
      { sub: "3d", box: 1, spin: 1 },
      { sub: "3d", box: 2, spin: 1 },
      { sub: "3d", box: 3, spin: 1 },
      { sub: "3d", box: 4, spin: 1 },
      { sub: "3d", box: 0, spin: -1 },
    ],
    caption: "প্রথমে 4s² পূর্ণ হয়ে 3d-এর ৫টি বক্সে হুন্ডের নীতিতে ১টি করে ↑ ঢোকে, এরপর ৬ষ্ঠ ইলেকট্রনটি বিপরীত স্পিনে (↓) জোড় বাঁধে।",
  },
  n: {
    symbol: "N (7)",
    coreLabel: "মোট ৭টি ইলেকট্রন",
    configFull: "1s² 2s² 2p³ (অর্ধপূর্ণ p)",
    configShort: "2p³",
    totalShown: 7,
    isException: false,
    subshells: [
      { id: "1s", label: "1s (n+l=1)", nPlusL: 1, boxes: 1, y: -0.85 },
      { id: "2s", label: "2s (n+l=2)", nPlusL: 2, boxes: 1, y: -0.10 },
      { id: "2p", label: "2p (n+l=3)", nPlusL: 3, boxes: 3, y: 0.65 },
    ],
    steps: [
      { sub: "1s", box: 0, spin: 1 },
      { sub: "1s", box: 0, spin: -1 },
      { sub: "2s", box: 0, spin: 1 },
      { sub: "2s", box: 0, spin: -1 },
      { sub: "2p", box: 0, spin: 1 },
      { sub: "2p", box: 1, spin: 1 },
      { sub: "2p", box: 2, spin: 1 },
    ],
    caption: "হুন্ডের নীতি অনুযায়ী নাইট্রোজেনের 2pₓ, 2pᵧ, 2p_z তিনটি অরবিটালেই ১টি করে সমস্পিন (↑) ইলেকট্রন থাকে।",
  },
  o: {
    symbol: "O (8)",
    coreLabel: "মোট ৮টি ইলেকট্রন",
    configFull: "1s² 2s² 2p⁴ (পাউলির নীতি)",
    configShort: "2p⁴",
    totalShown: 8,
    isException: false,
    subshells: [
      { id: "1s", label: "1s (n+l=1)", nPlusL: 1, boxes: 1, y: -0.85 },
      { id: "2s", label: "2s (n+l=2)", nPlusL: 2, boxes: 1, y: -0.10 },
      { id: "2p", label: "2p (n+l=3)", nPlusL: 3, boxes: 3, y: 0.65 },
    ],
    steps: [
      { sub: "1s", box: 0, spin: 1 },
      { sub: "1s", box: 0, spin: -1 },
      { sub: "2s", box: 0, spin: 1 },
      { sub: "2s", box: 0, spin: -1 },
      { sub: "2p", box: 0, spin: 1 },
      { sub: "2p", box: 1, spin: 1 },
      { sub: "2p", box: 2, spin: 1 },
      { sub: "2p", box: 0, spin: -1 },
    ],
    caption: "অক্সিজেনের ৮ম ইলেকট্রনটি 2pₓ অরবিটালে পাউলির বর্জন নীতি মেনে বিপরীত স্পিনে (↓, s = −½) প্রবেশ করে।",
  },
};

export function getAufbauState(variant, gVal) {
  const key = AUFBAU_ELEMENTS[variant] ? variant : "cr";
  const el = AUFBAU_ELEMENTS[key];
  const filledCount = Math.max(1, Math.min(el.totalShown, Math.ceil(Math.max(0.01, gVal) * el.totalShown)));

  // Build occupancy map: boxMap[subId][boxIdx] = [spins]
  const boxMap = {};
  el.subshells.forEach((s) => {
    boxMap[s.id] = Array.from({ length: s.boxes }, () => []);
  });

  let lastStep = el.steps[0];
  let isExceptionActive = false;
  for (let i = 0; i < filledCount; i++) {
    const st = el.steps[i];
    lastStep = st;
    boxMap[st.sub][st.box].push(st.spin);
    if (st.promoteFrom4sToBox !== undefined) {
      // Remove spin -1 from 4s and promote it to 3d!
      boxMap["4s"][0] = [1];
      boxMap["3d"][st.promoteFrom4sToBox].push(st.promoteSpin);
      isExceptionActive = true;
    }
  }

  let unpaired = 0;
  Object.values(boxMap).forEach((boxes) => {
    boxes.forEach((spins) => {
      if (spins.length === 1) unpaired += 1;
    });
  });

  const lastSubObj = el.subshells.find((s) => s.id === lastStep.sub) || el.subshells[0];

  return {
    key,
    ...el,
    filledCount,
    boxMap,
    unpaired,
    isExceptionActive,
    lastOrbital: lastStep.sub,
    lastBox: lastStep.box,
    lastSpin: lastStep.spin > 0 ? "↑ (+½)" : "↓ (−½)",
    lastNPlusL: lastSubObj.nPlusL,
  };
}

export const ORBITAL_ORIENTATION_INFO = {
  dxy: {
    name: "3d_xy অরবিটাল",
    quantum: "l = 2, m = ±2",
    location: "XY তলে (অক্ষের মাঝে 45°)",
    nodes: "২টি (XZ ও YZ তল)",
    set: "t₂g সেট",
    caption: "৪টি লোব X ও Y অক্ষের ঠিক মাঝখানে (45°) অবস্থিত; XZ ও YZ তলে ইলেকট্রন ঘনত্ব শূন্য (নোডাল তল)।",
  },
  dyz: {
    name: "3d_yz অরবিটাল",
    quantum: "l = 2, m = ±1",
    location: "YZ তলে (অক্ষের মাঝে 45°)",
    nodes: "২টি (XY ও XZ তল)",
    set: "t₂g সেট",
    caption: "৪টি লোব Y ও Z অক্ষের মাঝখানে (45°) অবস্থিত; XY ও XZ তল হলো এর নোডাল তল।",
  },
  dzx: {
    name: "3d_zx অরবিটাল",
    quantum: "l = 2, m = ±1",
    location: "ZX তলে (অক্ষের মাঝে 45°)",
    nodes: "২টি (XY ও YZ তল)",
    set: "t₂g সেট",
    caption: "৪টি লোব Z ও X অক্ষের মাঝখানে (45°) অবস্থিত; XY ও YZ তল হলো এর নোডাল তল।",
  },
  dx2y2: {
    name: "3d_x²−y² অরবিটাল",
    quantum: "l = 2, m = ±2",
    location: "সরাসরি X ও Y অক্ষ বরাবর",
    nodes: "২টি (45° তির্যক তল)",
    set: "e_g সেট",
    caption: "৪টি লোব সরাসরি X ও Y অক্ষের ওপর বসে থাকে; অক্ষদ্বয়ের মাঝের 45° তল দুটি এর নোডাল তল।",
  },
  dz2: {
    name: "3d_z² অরবিটাল",
    quantum: "l = 2, m = 0",
    location: "Z অক্ষ + XY ডোনাট বলয়",
    nodes: "২টি কোণক (54.7°)",
    set: "e_g সেট",
    caption: "২টি প্রধান লোব Z অক্ষ বরাবর এবং মাঝখানে XY তলে একটি ঋণাত্মক ডোনাট (Torus) বলয় থাকে।",
  },
  p_all: {
    name: "2pₓ, 2pᵧ, 2p_z (একসাথে)",
    quantum: "l = 1, m = −1, 0, +1",
    location: "X, Y, Z অক্ষ (পরস্পর 90°)",
    nodes: "প্রতিটিতে ১টি নোডাল তল",
    set: "৩টি সমশক্তির p",
    caption: "তিনটি p-অরবিটাল পরস্পর লম্বভাবে (90° কোণে) X, Y ও Z অক্ষ বরাবর ত্রিমাত্রিক স্থানে বিন্যস্ত থাকে।",
  },
};

export const BOHR_SERIES_DATA = {
  balmer: {
    n1: 2,
    name: "বামার সিরিজ",
    region: "দৃশ্যমান (Visible)",
    transitions: [
      { n2: 3, nm: 656.3, color: "#ef4444", label: "Hα (লাল)" },
      { n2: 4, nm: 486.1, color: "#06b6d4", label: "Hβ (নীলাভ সবুজ)" },
      { n2: 5, nm: 434.0, color: "#3b82f6", label: "Hγ (নীল)" },
      { n2: 6, nm: 410.2, color: "#8b5cf6", label: "Hδ (বেগুনি)" },
    ],
  },
  lyman: {
    n1: 1,
    name: "লাইম্যান সিরিজ",
    region: "অতিবেগুনি (UV)",
    transitions: [
      { n2: 2, nm: 121.6, color: "#a855f7", label: "Lα (UV)" },
      { n2: 3, nm: 102.6, color: "#9333ea", label: "Lβ (UV)" },
      { n2: 4, nm: 97.3, color: "#7e22ce", label: "Lγ (UV)" },
      { n2: 5, nm: 95.0, color: "#6b21a8", label: "Lδ (UV)" },
    ],
  },
  paschen: {
    n1: 3,
    name: "প্যাশ্চেন সিরিজ",
    region: "অবলোহিত (IR)",
    transitions: [
      { n2: 4, nm: 1875.1, color: "#f43f5e", label: "Pα (IR)" },
      { n2: 5, nm: 1281.8, color: "#e11d48", label: "Pβ (IR)" },
      { n2: 6, nm: 1093.8, color: "#be123c", label: "Pγ (IR)" },
      { n2: 7, nm: 1004.9, color: "#9f1239", label: "Pδ (IR)" },
    ],
  },
};

export function getBohrTransitionInfo(variant, gVal) {
  const seriesKey = BOHR_SERIES_DATA[variant] ? variant : "balmer";
  const series = BOHR_SERIES_DATA[seriesKey];
  const idx = Math.min(series.transitions.length - 1, Math.floor(Math.max(0, Math.min(0.999, gVal)) * series.transitions.length));
  const tr = series.transitions[idx];
  const e1 = -13.6 / (series.n1 * series.n1);
  const e2 = -13.6 / (tr.n2 * tr.n2);
  const deltaE = e2 - e1;
  return {
    seriesKey,
    n1: series.n1,
    n2: tr.n2,
    nm: tr.nm,
    color: tr.color,
    lineLabel: tr.label,
    seriesName: series.name,
    region: series.region,
    deltaE,
    transitions: series.transitions,
  };
}

export function getEmBandInfo(gVal) {
  const g = Math.max(0, Math.min(1, gVal));
  if (g < 0.16) {
    return {
      id: "radio",
      name: "রেডিও তরঙ্গ (Radio)",
      lambdaText: "> 1 m",
      app: "MRI স্ক্যান ও বেতার",
      color: "#f97316",
      eGlow: "#fb923c",
    };
  }
  if (g < 0.30) {
    return {
      id: "microwave",
      name: "মাইক্রোওয়েভ",
      lambdaText: "1 mm – 1 m",
      app: "রাডার ও মাইক্রোওয়েভ ওভেন",
      color: "#f59e0b",
      eGlow: "#fbbf24",
    };
  }
  if (g < 0.46) {
    return {
      id: "ir",
      name: "অবলোহিত (IR)",
      lambdaText: "780 nm – 1 mm",
      app: "ফিজিওথেরাপি ও রিমোট",
      color: "#ef4444",
      eGlow: "#f87171",
    };
  }
  if (g < 0.66) {
    // Smooth visible rainbow from Red (700 nm) to Violet (400 nm)
    const t = (g - 0.46) / 0.20;
    const nm = Math.round(700 - t * 300);
    const hue = Math.round(t * 270); // 0=red -> 60=yellow -> 120=green -> 210=blue -> 270=violet
    const color = `hsl(${hue}, 92%, 56%)`;
    const colorName =
      nm > 620 ? "লাল" : nm > 590 ? "কমলা" : nm > 560 ? "হলুদ" : nm > 495 ? "সবুজ" : nm > 450 ? "নীল" : "বেগুনি";
    return {
      id: "visible",
      name: `দৃশ্যমান (${colorName})`,
      lambdaText: `${nm} nm`,
      app: "সালোকসংশ্লেষণ ও দৃষ্টি",
      color,
      eGlow: color,
    };
  }
  if (g < 0.80) {
    const t = (g - 0.66) / 0.14;
    const nm = Math.round(380 - t * 280);
    return {
      id: "uv",
      name: "অতিবেগুনি (UV)",
      lambdaText: `${nm} nm`,
      app: "জাল টাকা ও পাসপোর্ট চেক",
      color: "#a855f7",
      eGlow: "#c084fc",
    };
  }
  if (g < 0.91) {
    return {
      id: "xray",
      name: "এক্স-রে (X-Ray)",
      lambdaText: "0.01 – 10 nm",
      app: "হাড়ের এক্স-রে ও ক্রিস্টালোগ্রাফি",
      color: "#06b6d4",
      eGlow: "#22d3ee",
    };
  }
  return {
    id: "gamma",
    name: "গামা রশ্মি (γ-Ray)",
    lambdaText: "< 0.01 nm",
    app: "ক্যান্সার কোষ ধ্বংস (রেডিওথেরাপি)",
    color: "#e879f9",
    eGlow: "#f5d0fe",
  };
}

function draw3DSphere(ctx, sx, sy, rad, baseColor, highlightColor, label = "", showLabels = true, textColor = "#fff") {
  const r = Math.max(2.5, rad);
  const grad = ctx.createRadialGradient(sx - r * 0.32, sy - r * 0.32, r * 0.12, sx, sy, r);
  grad.addColorStop(0, highlightColor);
  grad.addColorStop(0.55, baseColor);
  grad.addColorStop(1, "rgba(2,6,23,0.85)");
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  if (showLabels && label && r >= 8) {
    ctx.fillStyle = textColor;
    ctx.font = `800 ${Math.max(8, Math.round(r * 0.68))}px 'Outfit', 'Noto Sans Bengali', sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, sx, sy + 0.5);
  }
}

export function renderQualChemScene({
  gType,
  gVal,
  activeVariant,
  now,
  rx,
  ry,
  cx,
  cy,
  width = 640,
  height = 420,
  baseScale,
  isDark,
  showLabels,
  rotatePoint,
  projectPoint,
  renderQueue,
}) {
  const proj = (pt) => projectPoint(rotatePoint(pt, rx, ry), cx, cy, baseScale);
  const safeCaptionY = Math.min(height - 38, cy + baseScale * 1.62);

  // =========================================================================
  // 1. RUTHERFORD'S GOLD FOIL α-PARTICLE SCATTERING EXPERIMENT
  // =========================================================================
  if (gType === "rutherford") {
    const tSec = now * 0.001;
    // Impact parameter b: gVal=0 -> far (straight), gVal=1 -> head-on (180° bounce back)
    const bNorm = Math.max(0.02, 1 - gVal * 0.98);
    const thetaRad = 2 * Math.atan(0.14 / bNorm); // Rutherford Coulomb deflection

    // 1a. Curved ZnS Fluorescent Detector Screen (cylinder arc around foil)
    const screenR = 1.65;
    const screenH = 0.88;
    const segs = 28;
    const startAng = -Math.PI * 0.72;
    const endAng = Math.PI * 0.72;

    renderQueue.push({
      z: 0.4,
      draw: (ctx) => {
        const topPts = [];
        const botPts = [];
        for (let i = 0; i <= segs; i++) {
          const ang = startAng + (i / segs) * (endAng - startAng);
          const x = Math.cos(ang) * screenR;
          const z = Math.sin(ang) * screenR;
          topPts.push(proj([x, screenH, z]));
          botPts.push(proj([x, -screenH, z]));
        }
        ctx.save();
        ctx.beginPath();
        topPts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
        for (let i = botPts.length - 1; i >= 0; i--) {
          ctx.lineTo(botPts[i].sx, botPts[i].sy);
        }
        ctx.closePath();
        ctx.fillStyle = isDark ? "rgba(16, 185, 129, 0.08)" : "rgba(16, 185, 129, 0.11)";
        ctx.fill();
        ctx.strokeStyle = isDark ? "rgba(52, 211, 153, 0.45)" : "rgba(5, 150, 105, 0.5)";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        if (showLabels) {
          const lbl = proj([screenR * 0.82, screenH + 0.22, -0.35]);
          ctx.fillStyle = isDark ? "#34d399" : "#047857";
          ctx.font = "700 10px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("ZnS প্রতিপ্রভ পর্দা", lbl.sx, lbl.sy);
        }
        ctx.restore();
      },
    });

    // 1b. Lead Source Box (Pb + Radium) on left side
    const srcCenter = proj([-1.62, 0, 0]);
    renderQueue.push({
      z: srcCenter.z,
      draw: (ctx) => {
        const w = 30 * srcCenter.factor * (baseScale / 82);
        const h = 22 * srcCenter.factor * (baseScale / 82);
        ctx.save();
        ctx.fillStyle = isDark ? "#334155" : "#475569";
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(srcCenter.sx - w / 2, srcCenter.sy - h / 2, w, h, 5);
        ctx.fill();
        ctx.stroke();
        // Glowing alpha nozzle
        ctx.fillStyle = "#f43f5e";
        ctx.beginPath();
        ctx.arc(srcCenter.sx + w * 0.35, srcCenter.sy, 4.2 * srcCenter.factor, 0, Math.PI * 2);
        ctx.fill();
        if (showLabels) {
          ctx.fillStyle = "#e2e8f0";
          ctx.font = "800 9px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("α উৎস", srcCenter.sx - 2, srcCenter.sy + 3);
        }
        ctx.restore();
      },
    });

    // 1c. Thin 3D Gold Foil Sheet at x = 0
    const foilCorners = [
      [0, -0.82, -0.78],
      [0, 0.82, -0.78],
      [0, 0.82, 0.78],
      [0, -0.82, 0.78],
    ];
    const foilCenter = proj([0, 0, 0]);
    renderQueue.push({
      z: foilCenter.z + 0.05,
      draw: (ctx) => {
        const pts = foilCorners.map(proj);
        ctx.save();
        ctx.beginPath();
        pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
        ctx.closePath();
        ctx.fillStyle = "rgba(251, 191, 36, 0.16)";
        ctx.fill();
        ctx.strokeStyle = "rgba(245, 158, 11, 0.7)";
        ctx.lineWidth = 1.8;
        ctx.stroke();
        if (showLabels) {
          const topLbl = proj([0, 1.02, 0]);
          ctx.fillStyle = "#f59e0b";
          ctx.font = "700 10.5px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("স্বর্ণপাত (Au, 0.0004 mm)", topLbl.sx, topLbl.sy);
        }
        ctx.restore();
      },
    });

    // 1d. Gold Nuclei Lattice inside the foil (3x3 grid, center nucleus highlighted)
    const gridOffsets = [-0.50, 0, 0.50];
    for (const gy of gridOffsets) {
      for (const gz of gridOffsets) {
        const isCenter = gy === 0 && gz === 0;
        const p = proj([0, gy, gz]);
        renderQueue.push({
          z: p.z,
          draw: (ctx) => {
            const rad = (isCenter ? 13 : 7.5) * (baseScale / 82) * p.factor;
            // Subtle positive electric field halo on center nucleus
            if (isCenter) {
              const halo = ctx.createRadialGradient(p.sx, p.sy, rad * 0.5, p.sx, p.sy, rad * 2.3);
              halo.addColorStop(0, "rgba(251, 191, 36, 0.38)");
              halo.addColorStop(1, "rgba(251, 191, 36, 0)");
              ctx.beginPath();
              ctx.arc(p.sx, p.sy, rad * 2.3, 0, Math.PI * 2);
              ctx.fillStyle = halo;
              ctx.fill();
            }
            draw3DSphere(
              ctx,
              p.sx,
              p.sy,
              rad,
              isCenter ? "#f59e0b" : "#d97706",
              "#fef08a",
              isCenter ? "Au⁺⁷⁹" : "+",
              showLabels,
              "#0f172a"
            );
          },
        });
      }
    }

    // Helper to evaluate a deflected alpha trajectory from x = -1.52 to screen
    const evalAlphaPos = (u, yOffset, zOffset, deflectAngle) => {
      if (deflectAngle > 2.5) {
        if (u < 0.5) {
          const f = u / 0.5;
          return [-1.52 + f * 1.38, yOffset * (1 - f * 0.2), zOffset];
        }
        const f = (u - 0.5) / 0.5;
        const backAng = Math.PI - deflectAngle;
        return [
          -0.14 - f * 1.38 * Math.cos(backAng),
          yOffset * 0.8 + f * 1.25 * Math.sin(backAng) + f * 0.14,
          zOffset,
        ];
      }
      if (u < 0.48) {
        const f = u / 0.48;
        return [-1.52 + f * 1.46, yOffset, zOffset];
      }
      const f = (u - 0.48) / 0.52;
      const dist = f * 1.62;
      return [
        -0.06 + Math.cos(deflectAngle) * dist,
        yOffset + Math.sin(deflectAngle) * dist,
        zOffset,
      ];
    };

    // 1e. Background continuous α-particles (mostly straight, few deflected)
    const bgBeams = [
      { y: 0.30, z: 0.26, ang: 0.02, phase: 0.0 },
      { y: -0.32, z: -0.25, ang: -0.02, phase: 0.18 },
      { y: 0.27, z: -0.30, ang: 0.03, phase: 0.35 },
      { y: -0.26, z: 0.31, ang: -0.01, phase: 0.52 },
      { y: 0.62, z: 0.04, ang: 0.01, phase: 0.68 },
      { y: -0.60, z: -0.06, ang: -0.02, phase: 0.84 },
      { y: 0.16, z: 0.05, ang: 0.48, phase: 0.27 },
      { y: -0.15, z: -0.04, ang: -0.62, phase: 0.74 },
    ];

    bgBeams.forEach((bm) => {
      const u = (tSec * 0.52 + bm.phase) % 1;
      const pos = evalAlphaPos(u, bm.y, bm.z, bm.ang);
      const p = proj(pos);
      const prev = proj(evalAlphaPos(Math.max(0, u - 0.08), bm.y, bm.z, bm.ang));
      renderQueue.push({
        z: p.z,
        draw: (ctx) => {
          ctx.save();
          ctx.strokeStyle = "rgba(251, 113, 133, 0.55)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(prev.sx, prev.sy);
          ctx.lineTo(p.sx, p.sy);
          ctx.stroke();
          draw3DSphere(ctx, p.sx, p.sy, 4.0 * p.factor, "#f43f5e", "#fda4af", "", false);
          ctx.restore();
        },
      });
    });

    // 1f. Interactive Hero α-Beam (controlled by gasParam slider)
    const heroY = bNorm * 0.38;
    const heroU = (tSec * 0.48) % 1;
    const heroPts = [];
    for (let i = 0; i <= 28; i++) {
      heroPts.push(proj(evalAlphaPos(i / 28, heroY, 0, thetaRad)));
    }
    const heroCur = proj(evalAlphaPos(heroU, heroY, 0, thetaRad));
    const endPt = heroPts[heroPts.length - 1];
    const isBounce = thetaRad > 2.2;
    const beamColor = isBounce ? "#f43f5e" : thetaRad > 0.55 ? "#f59e0b" : "#10b981";

    renderQueue.push({
      z: -0.5,
      draw: (ctx) => {
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = beamColor;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        heroPts.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.sx, pt.sy) : ctx.lineTo(pt.sx, pt.sy)));
        ctx.stroke();
        ctx.setLineDash([]);

        if (heroU > 0.85) {
          const flash = (1 - (heroU - 0.85) / 0.15) * 0.9;
          ctx.beginPath();
          ctx.arc(endPt.sx, endPt.sy, 10, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(52, 211, 153, ${flash * 0.55})`;
          ctx.fill();
        }

        draw3DSphere(ctx, heroCur.sx, heroCur.sy, 8.0 * heroCur.factor, beamColor, "#ffffff", "α", showLabels, "#0f172a");

        if (showLabels) {
          const deg = Math.round((thetaRad * 180) / Math.PI);
          ctx.fillStyle = beamColor;
          ctx.font = "800 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(`বিচ্ছুরণ কোণ θ = ${deg}°`, cx, safeCaptionY);
        }
        ctx.restore();
      },
    });
    return;
  }

  // =========================================================================
  // 2. BOHR'S ATOMIC MODEL & HYDROGEN ATOMIC SPECTRUM
  // =========================================================================
  if (gType === "bohr_spectrum") {
    const tSec = now * 0.001;
    const info = getBohrTransitionInfo(activeVariant, gVal);
    const maxOrbit = Math.max(6, info.n2);
    // Compact viewport-safe radii: outermost orbit always fits comfortably inside canvas (r = 1.46)
    const orbitRadius = (n) => 0.34 + ((n - 1) / (maxOrbit - 1)) * 1.12;

    // 2a. Draw concentric 3D Bohr orbits in XZ plane (with subtle 3D depth rings)
    for (let n = 1; n <= maxOrbit; n++) {
      const r = orbitRadius(n);
      const isN1 = n === info.n1;
      const isN2 = n === info.n2;
      renderQueue.push({
        z: 0.25 + n * 0.01,
        draw: (ctx) => {
          const pts = [];
          for (let i = 0; i <= 56; i++) {
            const a = (i / 56) * Math.PI * 2;
            pts.push(proj([Math.cos(a) * r, 0, Math.sin(a) * r]));
          }
          ctx.save();
          ctx.beginPath();
          pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
          ctx.closePath();
          if (isN1) {
            ctx.strokeStyle = "#10b981";
            ctx.lineWidth = 2.4;
          } else if (isN2) {
            ctx.strokeStyle = "#f59e0b";
            ctx.lineWidth = 2.2;
          } else {
            ctx.strokeStyle = isDark ? "rgba(148, 163, 184, 0.28)" : "rgba(71, 85, 105, 0.28)";
            ctx.lineWidth = 1.2;
          }
          ctx.stroke();

          if (showLabels && (isN1 || isN2 || n <= 4)) {
            const shellNames = ["", "K", "L", "M", "N", "O", "P", "Q"];
            const lblPt = proj([r, 0.04, 0]);
            ctx.fillStyle = isN1 ? "#10b981" : isN2 ? "#f59e0b" : isDark ? "#94a3b8" : "#475569";
            ctx.font = `${isN1 || isN2 ? "800 9.5px" : "600 8px"} 'Outfit', 'Noto Sans Bengali', sans-serif`;
            ctx.textAlign = "left";
            ctx.fillText(`n=${n}${shellNames[n] ? `(${shellNames[n]})` : ""}`, lblPt.sx + 4, lblPt.sy);
          }
          ctx.restore();
        },
      });
    }

    // 2b. Glowing Proton Nucleus (H⁺)
    const nuc = proj([0, 0, 0]);
    renderQueue.push({
      z: nuc.z,
      draw: (ctx) => {
        const rad = 14 * (baseScale / 82) * nuc.factor;
        const glow = ctx.createRadialGradient(nuc.sx, nuc.sy, rad * 0.3, nuc.sx, nuc.sy, rad * 2.2);
        glow.addColorStop(0, "rgba(239, 68, 68, 0.55)");
        glow.addColorStop(1, "rgba(239, 68, 68, 0)");
        ctx.beginPath();
        ctx.arc(nuc.sx, nuc.sy, rad * 2.2, 0, Math.PI * 2);
        ctx.fillStyle = glow;
        ctx.fill();
        draw3DSphere(ctx, nuc.sx, nuc.sy, rad, "#ef4444", "#fca5a5", "H⁺", showLabels, "#ffffff");
      },
    });

    // 2c. Quantum Jump Cycle (2.8s loop)
    const cycle = (tSec / 2.8) % 1;
    const rN2 = orbitRadius(info.n2);
    const rN1 = orbitRadius(info.n1);
    let eR = rN2;
    let photonT = -1;

    if (cycle < 0.38) {
      eR = rN2;
    } else if (cycle < 0.56) {
      const p = (cycle - 0.38) / 0.18;
      const ease = 1 - Math.pow(1 - p, 3);
      eR = rN2 + (rN1 - rN2) * ease;
      photonT = p * 0.35;
    } else if (cycle < 0.90) {
      eR = rN1;
      photonT = 0.35 + ((cycle - 0.56) / 0.34) * 0.65;
    } else {
      const p = (cycle - 0.90) / 0.10;
      eR = rN1 + (rN2 - rN1) * p;
    }

    const eAng = tSec * 2.4;
    const ePos = [Math.cos(eAng) * eR, 0, Math.sin(eAng) * eR];
    const ep = proj(ePos);

    renderQueue.push({
      z: ep.z,
      draw: (ctx) => {
        const rad = 8.5 * (baseScale / 82) * ep.factor;
        const glow = ctx.createRadialGradient(ep.sx, ep.sy, 2, ep.sx, ep.sy, rad * 2.2);
        glow.addColorStop(0, "rgba(56, 189, 248, 0.65)");
        glow.addColorStop(1, "rgba(56, 189, 248, 0)");
        ctx.beginPath();
        ctx.arc(ep.sx, ep.sy, rad * 2.2, 0, Math.PI * 2);
        ctx.fillStyle = glow;
        ctx.fill();
        draw3DSphere(ctx, ep.sx, ep.sy, rad, "#0284c7", "#bae6fd", "e⁻", showLabels, "#ffffff");
      },
    });

    // 2d. Emitted 3D Helical/Wavy Photon Packet (hν) — wavy from EVERY camera angle!
    if (photonT >= 0 && photonT <= 1) {
      const pStart = rN1 + 0.10 + photonT * 0.85;
      const pLen = 0.58;
      const dirX = 0.78;
      const dirY = 0.45;
      const dirZ = 0.42;
      const alpha = photonT > 0.82 ? Math.max(0, 1 - (photonT - 0.82) / 0.18) : 1;

      renderQueue.push({
        z: -0.8,
        draw: (ctx) => {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = info.color;
          ctx.lineWidth = 3.0;
          ctx.shadowColor = info.color;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          const steps = 28;
          let headPt = null;
          for (let i = 0; i <= steps; i++) {
            const f = i / steps;
            const d = pStart + f * pLen;
            const ang = f * Math.PI * 6 - tSec * 14;
            const waveY = 0.08 * Math.sin(ang);
            const waveZ = 0.08 * Math.cos(ang);
            const wx = d * dirX - waveY * 0.45;
            const wy = d * dirY + waveY * 0.88;
            const wz = d * dirZ + waveZ;
            const pt = proj([wx, wy, wz]);
            if (i === 0) ctx.moveTo(pt.sx, pt.sy);
            else ctx.lineTo(pt.sx, pt.sy);
            if (i === steps) headPt = pt;
          }
          ctx.stroke();

          if (headPt && showLabels) {
            ctx.shadowBlur = 0;
            ctx.fillStyle = info.color;
            ctx.font = "800 10px 'Outfit', 'Noto Sans Bengali', sans-serif";
            ctx.textAlign = "left";
            ctx.fillText(`hν (${Math.round(info.nm)} nm)`, headPt.sx + 5, headPt.sy - 3);
          }
          ctx.restore();
        },
      });
    }

    // 2e. Floating transition readout safely inside bottom bounds
    if (showLabels) {
      renderQueue.push({
        z: -2,
        draw: (ctx) => {
          ctx.save();
          ctx.fillStyle = info.color;
          ctx.font = "800 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(
            `${info.seriesName}: n = ${info.n2} → n = ${info.n1}  •  λ = ${info.nm.toFixed(1)} nm (${info.lineLabel})`,
            cx,
            safeCaptionY
          );
          ctx.restore();
        },
      });
    }
    return;
  }

  // =========================================================================
  // 3. ELECTROMAGNETIC SPECTRUM & 3D TRANSVERSE WAVE (E ⊥ B ⊥ c)
  // =========================================================================
  if (gType === "em_spectrum") {
    const tSec = now * 0.001;
    const band = getEmBandInfo(gVal);
    // Higher gVal -> shorter wavelength (higher spatial frequency k)
    const kFreq = 1.65 + gVal * 5.2;
    const phase = tSec * (2.6 + gVal * 4.2);
    const amp = 0.70;
    const xMin = -1.68;
    const xMax = 1.68;

    // 3a. Central propagation axis (c = 3x10^8 m/s)
    renderQueue.push({
      z: 0.1,
      draw: (ctx) => {
        const p0 = proj([xMin - 0.12, 0, 0]);
        const p1 = proj([xMax + 0.18, 0, 0]);
        ctx.save();
        ctx.strokeStyle = isDark ? "rgba(148, 163, 184, 0.55)" : "rgba(71, 85, 105, 0.55)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(p0.sx, p0.sy);
        ctx.lineTo(p1.sx, p1.sy);
        ctx.stroke();

        // Arrowhead at +X
        const ang = Math.atan2(p1.sy - p0.sy, p1.sx - p0.sx);
        ctx.fillStyle = isDark ? "#cbd5e1" : "#334155";
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(p1.sx - Math.cos(ang - 0.45) * 8, p1.sy - Math.sin(ang - 0.45) * 8);
        ctx.lineTo(p1.sx - Math.cos(ang + 0.45) * 8, p1.sy - Math.sin(ang + 0.45) * 8);
        ctx.closePath();
        ctx.fill();

        if (showLabels) {
          ctx.fillStyle = isDark ? "#cbd5e1" : "#334155";
          ctx.font = "700 9.5px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "left";
          ctx.fillText("গতিপথ (c)", p1.sx + 4, p1.sy + 3);
        }
        ctx.restore();
      },
    });

    // 3b. Electric Field (E) vertical wave in XY plane + field vectors
    const sampleCount = 68;
    const eCurve = [];
    const bCurve = [];
    for (let i = 0; i <= sampleCount; i++) {
      const f = i / sampleCount;
      const x = xMin + f * (xMax - xMin);
      const val = Math.sin(x * kFreq - phase) * amp;
      eCurve.push({ x, val, pt: proj([x, val, 0]), base: proj([x, 0, 0]) });
      bCurve.push({ x, val, pt: proj([x, 0, val]), base: proj([x, 0, 0]) });
    }

    // Draw Magnetic Field B (horizontal XZ plane)
    renderQueue.push({
      z: 0.05,
      draw: (ctx) => {
        ctx.save();
        ctx.strokeStyle = isDark ? "rgba(56, 189, 248, 0.35)" : "rgba(2, 132, 199, 0.35)";
        ctx.lineWidth = 1.4;
        for (let i = 0; i <= sampleCount; i += 3) {
          ctx.beginPath();
          ctx.moveTo(bCurve[i].base.sx, bCurve[i].base.sy);
          ctx.lineTo(bCurve[i].pt.sx, bCurve[i].pt.sy);
          ctx.stroke();
        }
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        bCurve.forEach((s, i) => (i === 0 ? ctx.moveTo(s.pt.sx, s.pt.sy) : ctx.lineTo(s.pt.sx, s.pt.sy)));
        ctx.stroke();
        ctx.restore();
      },
    });

    // Draw Electric Field E (vertical XY plane, colored by active EM band)
    renderQueue.push({
      z: -0.05,
      draw: (ctx) => {
        ctx.save();
        ctx.strokeStyle = band.color;
        ctx.globalAlpha = 0.42;
        ctx.lineWidth = 1.5;
        for (let i = 0; i <= sampleCount; i += 3) {
          ctx.beginPath();
          ctx.moveTo(eCurve[i].base.sx, eCurve[i].base.sy);
          ctx.lineTo(eCurve[i].pt.sx, eCurve[i].pt.sy);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.strokeStyle = band.color;
        ctx.lineWidth = 3.0;
        ctx.shadowColor = band.eGlow;
        ctx.shadowBlur = 9;
        ctx.beginPath();
        eCurve.forEach((s, i) => (i === 0 ? ctx.moveTo(s.pt.sx, s.pt.sy) : ctx.lineTo(s.pt.sx, s.pt.sy)));
        ctx.stroke();
        ctx.shadowBlur = 0;

        if (showLabels) {
          const eLbl = proj([xMin + 0.35, amp + 0.28, 0]);
          const bLbl = proj([xMin + 0.35, 0, amp + 0.32]);
          ctx.fillStyle = band.color;
          ctx.font = "800 10px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("তড়িৎ ক্ষেত্র (E)", eLbl.sx, eLbl.sy);

          ctx.fillStyle = "#0284c7";
          ctx.fillText("চুম্বক ক্ষেত্র (B)", bLbl.sx, bLbl.sy);
        }
        ctx.restore();
      },
    });

    // 3c. UV Banknote Fluorescence / Application Visual Highlight
    if (showLabels) {
      renderQueue.push({
        z: -2,
        draw: (ctx) => {
          ctx.save();
          if (band.id === "uv") {
            const bx = cx;
            const by = Math.max(24, cy - baseScale * 1.35);
            ctx.fillStyle = "rgba(168, 85, 247, 0.22)";
            ctx.strokeStyle = "#c084fc";
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.roundRect(bx - 108, by - 13, 216, 24, 8);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = isDark ? "#e9d5ff" : "#6b21a8";
            ctx.font = "800 10px 'Outfit', 'Noto Sans Bengali', sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("✨ UV প্রতিপ্রভা: জাল টাকা ও পাসপোর্ট শনাক্তকরণ", bx, by + 3);
          }

          ctx.fillStyle = band.color;
          ctx.font = "800 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(
            `${band.name}  •  λ ≈ ${band.lambdaText}  •  ${band.app}`,
            cx,
            safeCaptionY
          );
          ctx.restore();
        },
      });
    }
    return;
  }

  // =========================================================================
  // 4. 3D ORBITAL ORIENTATIONS & NODAL PLANES (dxy, dyz, dzx, dx2-y2, dz2, p_all)
  // =========================================================================
  if (gType === "orbital_orientation") {
    const orb = ORBITAL_ORIENTATION_INFO[activeVariant] ? activeVariant : "dxy";
    const info = ORBITAL_ORIENTATION_INFO[orb];
    const nodeAlpha = Math.max(0, Math.min(1, gVal));

    // 4a. Crisp 3D Coordinate Axes (X, Y, Z) bounded inside ±1.52
    const axes = [
      { label: "+X", neg: "−X", p1: [-1.52, 0, 0], p2: [1.52, 0, 0], color: "#f43f5e" },
      { label: "+Y", neg: "−Y", p1: [0, -1.52, 0], p2: [0, 1.52, 0], color: "#10b981" },
      { label: "+Z", neg: "−Z", p1: [0, 0, -1.52], p2: [0, 0, 1.52], color: "#38bdf8" },
    ];

    axes.forEach((ax) => {
      const a = proj(ax.p1);
      const b = proj(ax.p2);
      renderQueue.push({
        z: (a.z + b.z) / 2 + 0.35,
        draw: (ctx) => {
          ctx.save();
          ctx.strokeStyle = ax.color;
          ctx.globalAlpha = 0.72;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(a.sx, a.sy);
          ctx.lineTo(b.sx, b.sy);
          ctx.stroke();

          // Arrowhead on positive end
          const ang = Math.atan2(b.sy - a.sy, b.sx - a.sx);
          ctx.fillStyle = ax.color;
          ctx.beginPath();
          ctx.moveTo(b.sx, b.sy);
          ctx.lineTo(b.sx - Math.cos(ang - 0.45) * 7, b.sy - Math.sin(ang - 0.45) * 7);
          ctx.lineTo(b.sx - Math.cos(ang + 0.45) * 7, b.sy - Math.sin(ang + 0.45) * 7);
          ctx.closePath();
          ctx.fill();

          if (showLabels) {
            ctx.globalAlpha = 1;
            ctx.font = "800 10.5px 'Outfit', 'Noto Sans Bengali', sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(ax.label, b.sx + Math.cos(ang) * 12, b.sy + Math.sin(ang) * 12);
          }
          ctx.restore();
        },
      });
    });

    // Helper: volumetric 3D teardrop orbital lobe tapering cleanly to the nucleus
    const addTeardropLobe = (
      dir,
      length,
      maxRad,
      baseColor,
      hiColor,
      phaseSign = ""
    ) => {
      const mag = Math.hypot(dir[0], dir[1], dir[2]) || 1;
      const ux = dir[0] / mag;
      const uy = dir[1] / mag;
      const uz = dir[2] / mag;
      const beads = 7;
      for (let i = 1; i <= beads; i++) {
        const f = i / beads; // 0.14 .. 1.0
        const dist = f * length;
        const radProfile = Math.sin(f * Math.PI * 0.84) * (0.38 + 0.62 * f);
        const r = maxRad * radProfile;
        const p = proj([ux * dist, uy * dist, uz * dist]);
        const isTip = i === beads - 1;
        renderQueue.push({
          z: p.z,
          draw: (ctx) => {
            const pxRad = r * baseScale * p.factor;
            draw3DSphere(
              ctx,
              p.sx,
              p.sy,
              pxRad,
              baseColor,
              hiColor,
              isTip ? phaseSign : "",
              showLabels && isTip,
              "#ffffff"
            );
          },
        });
      }
    };

    // Helper: translucent nodal plane quad (ψ² = 0)
    const addNodalQuad = (corners, tint = "rgba(251, 191, 36, 0.16)", border = "rgba(251, 191, 36, 0.65)") => {
      if (nodeAlpha < 0.04) return;
      const pts = corners.map(proj);
      const avgZ = pts.reduce((acc, p) => acc + p.z, 0) / pts.length;
      renderQueue.push({
        z: avgZ + 0.12,
        draw: (ctx) => {
          ctx.save();
          ctx.globalAlpha = nodeAlpha;
          ctx.beginPath();
          pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
          ctx.closePath();
          ctx.fillStyle = tint;
          ctx.fill();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = border;
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.restore();
        },
      });
    };

    const S = 1.25;
    const XY_PLANE = [[-S, -S, 0], [S, -S, 0], [S, S, 0], [-S, S, 0]];
    const XZ_PLANE = [[-S, 0, -S], [S, 0, -S], [S, 0, S], [-S, 0, S]];
    const YZ_PLANE = [[0, -S, -S], [0, S, -S], [0, S, S], [0, -S, S]];
    const DIAG_1 = [[-S * 0.88, -S * 0.88, -S], [S * 0.88, S * 0.88, -S], [S * 0.88, S * 0.88, S], [-S * 0.88, -S * 0.88, S]];
    const DIAG_2 = [[-S * 0.88, S * 0.88, -S], [S * 0.88, -S * 0.88, -S], [S * 0.88, -S * 0.88, S], [-S * 0.88, S * 0.88, S]];

    const POS_C = "#10b981";
    const POS_HI = "#a7f3d0";
    const NEG_C = "#f43f5e";
    const NEG_HI = "#fecdd3";

    if (orb === "dxy") {
      addTeardropLobe([1, 1, 0], 1.18, 0.34, POS_C, POS_HI, "+");
      addTeardropLobe([-1, -1, 0], 1.18, 0.34, POS_C, POS_HI, "+");
      addTeardropLobe([-1, 1, 0], 1.18, 0.34, NEG_C, NEG_HI, "−");
      addTeardropLobe([1, -1, 0], 1.18, 0.34, NEG_C, NEG_HI, "−");
      addNodalQuad(XZ_PLANE);
      addNodalQuad(YZ_PLANE);
    } else if (orb === "dyz") {
      addTeardropLobe([0, 1, 1], 1.18, 0.34, POS_C, POS_HI, "+");
      addTeardropLobe([0, -1, -1], 1.18, 0.34, POS_C, POS_HI, "+");
      addTeardropLobe([0, -1, 1], 1.18, 0.34, NEG_C, NEG_HI, "−");
      addTeardropLobe([0, 1, -1], 1.18, 0.34, NEG_C, NEG_HI, "−");
      addNodalQuad(XY_PLANE);
      addNodalQuad(XZ_PLANE);
    } else if (orb === "dzx") {
      addTeardropLobe([1, 0, 1], 1.18, 0.34, POS_C, POS_HI, "+");
      addTeardropLobe([-1, 0, -1], 1.18, 0.34, POS_C, POS_HI, "+");
      addTeardropLobe([-1, 0, 1], 1.18, 0.34, NEG_C, NEG_HI, "−");
      addTeardropLobe([1, 0, -1], 1.18, 0.34, NEG_C, NEG_HI, "−");
      addNodalQuad(XY_PLANE);
      addNodalQuad(YZ_PLANE);
    } else if (orb === "dx2y2") {
      addTeardropLobe([1, 0, 0], 1.22, 0.34, POS_C, POS_HI, "+");
      addTeardropLobe([-1, 0, 0], 1.22, 0.34, POS_C, POS_HI, "+");
      addTeardropLobe([0, 1, 0], 1.22, 0.34, NEG_C, NEG_HI, "−");
      addTeardropLobe([0, -1, 0], 1.22, 0.34, NEG_C, NEG_HI, "−");
      addNodalQuad(DIAG_1);
      addNodalQuad(DIAG_2);
    } else if (orb === "dz2") {
      // Main lobes along true Z-axis
      addTeardropLobe([0, 0, 1], 1.24, 0.35, POS_C, POS_HI, "+");
      addTeardropLobe([0, 0, -1], 1.24, 0.35, POS_C, POS_HI, "+");
      // 3D Volumetric Torus (donut) ring in XY equatorial plane
      const torusSegs = 28;
      const torusR = 0.66;
      for (let i = 0; i < torusSegs; i++) {
        const a = (i / torusSegs) * Math.PI * 2;
        const p = proj([Math.cos(a) * torusR, Math.sin(a) * torusR, 0]);
        renderQueue.push({
          z: p.z,
          draw: (ctx) => {
            draw3DSphere(ctx, p.sx, p.sy, 0.16 * baseScale * p.factor, NEG_C, NEG_HI, i === 0 ? "−" : "", showLabels && i === 0, "#ffffff");
          },
        });
      }
      // Conical nodal rings (at θ ≈ 54.7° from Z axis) when slider > 0
      if (nodeAlpha >= 0.04) {
        [0.62, -0.62].forEach((zOff) => {
          const coneR = Math.abs(zOff) * Math.tan((54.7 * Math.PI) / 180);
          renderQueue.push({
            z: 0.1,
            draw: (ctx) => {
              const pts = Array.from({ length: 32 }, (_, i) => {
                const a = (i / 32) * Math.PI * 2;
                return proj([Math.cos(a) * coneR, Math.sin(a) * coneR, zOff]);
              });
              ctx.save();
              ctx.globalAlpha = nodeAlpha;
              ctx.setLineDash([4, 3]);
              ctx.strokeStyle = "#fbbf24";
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.sx, pt.sy) : ctx.lineTo(pt.sx, pt.sy)));
              ctx.closePath();
              ctx.stroke();
              ctx.restore();
            },
          });
        });
      }
    } else {
      // p_all: all 3 mutually perpendicular p-orbitals (px, py, pz)
      addTeardropLobe([1, 0, 0], 1.15, 0.28, "#f43f5e", "#fda4af", "pₓ");
      addTeardropLobe([-1, 0, 0], 1.15, 0.28, "#e11d48", "#fecdd3", "");
      addTeardropLobe([0, 1, 0], 1.15, 0.28, "#10b981", "#a7f3d0", "pᵧ");
      addTeardropLobe([0, -1, 0], 1.15, 0.28, "#059669", "#6ee7b7", "");
      addTeardropLobe([0, 0, 1], 1.15, 0.28, "#38bdf8", "#bae6fd", "p_z");
      addTeardropLobe([0, 0, -1], 1.15, 0.28, "#0284c7", "#7dd3fc", "");
      addNodalQuad(XY_PLANE, "rgba(56, 189, 248, 0.12)", "rgba(56, 189, 248, 0.55)");
      addNodalQuad(XZ_PLANE, "rgba(16, 185, 129, 0.12)", "rgba(16, 185, 129, 0.55)");
      addNodalQuad(YZ_PLANE, "rgba(244, 63, 94, 0.12)", "rgba(244, 63, 94, 0.55)");
    }

    // Center Nucleus dot
    const origin = proj([0, 0, 0]);
    renderQueue.push({
      z: origin.z - 0.01,
      draw: (ctx) => {
        draw3DSphere(ctx, origin.sx, origin.sy, 6.5 * origin.factor, "#fbbf24", "#fef9c3", "", false);
      },
    });

    if (showLabels) {
      renderQueue.push({
        z: -2,
        draw: (ctx) => {
          ctx.save();
          ctx.fillStyle = isDark ? "#34d399" : "#047857";
          ctx.font = "800 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(`${info.name}  •  ${info.location}  •  ${info.set}`, cx, safeCaptionY);
          ctx.restore();
        },
      });
    }
    return;
  }

  // =========================================================================
  // 5. AUFBAU, HUND'S RULE & PAULI EXCLUSION (3D ORBITAL BOXES & SPINS)
  // =========================================================================
  if (gType === "aufbau_hund") {
    const tSec = now * 0.001;
    const st = getAufbauState(activeVariant, gVal);

    // 5a. Vertical 3D Energy Axis on the left (শক্তি বৃদ্ধি ↑)
    const eBot = proj([-1.48, -1.05, 0]);
    const eTop = proj([-1.48, 1.05, 0]);
    renderQueue.push({
      z: 0.4,
      draw: (ctx) => {
        ctx.save();
        ctx.strokeStyle = isDark ? "rgba(148, 163, 184, 0.55)" : "rgba(71, 85, 105, 0.55)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(eBot.sx, eBot.sy);
        ctx.lineTo(eTop.sx, eTop.sy);
        ctx.stroke();

        // Upward arrowhead
        ctx.fillStyle = "#10b981";
        ctx.beginPath();
        ctx.moveTo(eTop.sx, eTop.sy - 4);
        ctx.lineTo(eTop.sx - 5, eTop.sy + 6);
        ctx.lineTo(eTop.sx + 5, eTop.sy + 6);
        ctx.closePath();
        ctx.fill();

        if (showLabels) {
          ctx.fillStyle = isDark ? "#34d399" : "#047857";
          ctx.font = "800 9.5px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("শক্তি (n+l) ↑", eTop.sx, eTop.sy - 12);
        }
        ctx.restore();
      },
    });

    // Helper: draw a 3D glass orbital box + spin arrows inside
    const boxSize = 0.44;
    const boxGap = 0.52;
    const depth = 0.18;

    const draw3DOrbitalBox = (bx, by, spins, isLatest, isPromoted) => {
      const hs = boxSize / 2;
      const front = [
        [bx - hs, by - hs, depth],
        [bx + hs, by - hs, depth],
        [bx + hs, by + hs, depth],
        [bx - hs, by + hs, depth],
      ].map(proj);
      const back = [
        [bx - hs, by - hs, -depth],
        [bx + hs, by - hs, -depth],
        [bx + hs, by + hs, -depth],
        [bx - hs, by + hs, -depth],
      ].map(proj);
      const center = proj([bx, by, 0]);

      renderQueue.push({
        z: center.z,
        draw: (ctx) => {
          ctx.save();
          // Back face
          ctx.beginPath();
          back.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
          ctx.closePath();
          ctx.fillStyle = isPromoted
            ? "rgba(245, 158, 11, 0.16)"
            : isLatest
            ? "rgba(16, 185, 129, 0.16)"
            : isDark
            ? "rgba(30, 41, 59, 0.45)"
            : "rgba(226, 232, 240, 0.55)";
          ctx.fill();

          // Connecting 3D wireframe edges
          ctx.strokeStyle = isPromoted
            ? "rgba(251, 191, 36, 0.85)"
            : isLatest
            ? "rgba(52, 211, 153, 0.85)"
            : isDark
            ? "rgba(148, 163, 184, 0.45)"
            : "rgba(71, 85, 105, 0.45)";
          ctx.lineWidth = isPromoted || isLatest ? 1.8 : 1.2;
          for (let i = 0; i < 4; i++) {
            ctx.beginPath();
            ctx.moveTo(back[i].sx, back[i].sy);
            ctx.lineTo(front[i].sx, front[i].sy);
            ctx.stroke();
          }

          // Front face outline
          ctx.beginPath();
          front.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
          ctx.closePath();
          ctx.stroke();

          // Draw electrons with 3D spin arrows (↑ emerald, ↓ rose)
          spins.forEach((spin, sIdx) => {
            const xOff = spins.length === 2 ? (sIdx === 0 ? -0.09 : 0.09) : 0;
            const pulse = isLatest && sIdx === spins.length - 1 ? 1 + Math.sin(tSec * 7) * 0.12 : 1;
            const ep = proj([bx + xOff, by, 0]);
            const arrowH = 14 * ep.factor * (baseScale / 82) * pulse;
            const col = spin > 0 ? "#10b981" : "#f43f5e";
            const hi = spin > 0 ? "#a7f3d0" : "#fecdd3";

            // Vertical spin shaft
            ctx.strokeStyle = col;
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(ep.sx, ep.sy - arrowH);
            ctx.lineTo(ep.sx, ep.sy + arrowH);
            ctx.stroke();

            // Arrowhead (up or down)
            ctx.fillStyle = col;
            ctx.beginPath();
            if (spin > 0) {
              ctx.moveTo(ep.sx, ep.sy - arrowH - 3);
              ctx.lineTo(ep.sx - 4.5, ep.sy - arrowH + 5);
              ctx.lineTo(ep.sx + 4.5, ep.sy - arrowH + 5);
            } else {
              ctx.moveTo(ep.sx, ep.sy + arrowH + 3);
              ctx.lineTo(ep.sx - 4.5, ep.sy + arrowH - 5);
              ctx.lineTo(ep.sx + 4.5, ep.sy + arrowH - 5);
            }
            ctx.closePath();
            ctx.fill();

            // Glowing electron sphere at center of spin arrow
            draw3DSphere(ctx, ep.sx, ep.sy, 5.2 * ep.factor * pulse, col, hi, "", false);
          });
          ctx.restore();
        },
      });
    };

    // 5b. Render each subshell's 3D boxes
    let pos4s = null;
    let pos3dLast = null;

    st.subshells.forEach((sub) => {
      const totalW = (sub.boxes - 1) * boxGap;
      const startX = -totalW / 2 + 0.18;
      for (let b = 0; b < sub.boxes; b++) {
        const bx = startX + b * boxGap;
        const spins = st.boxMap[sub.id][b] || [];
        const isLatest = st.lastOrbital === sub.id && st.lastBox === b;
        const isPromoted = st.isExceptionActive && sub.id === "3d" && b === 4;
        if (sub.id === "4s" && b === 0) pos4s = [bx, sub.y, 0];
        if (sub.id === "3d" && b === 4) pos3dLast = [bx, sub.y, 0];
        draw3DOrbitalBox(bx, sub.y, spins, isLatest, isPromoted);
      }

      // Subshell label to the left of its boxes
      if (showLabels) {
        const lblP = proj([startX - 0.62, sub.y, 0]);
        renderQueue.push({
          z: lblP.z - 0.2,
          draw: (ctx) => {
            ctx.save();
            ctx.fillStyle = sub.id === st.lastOrbital ? "#fbbf24" : isDark ? "#cbd5e1" : "#334155";
            ctx.font = "800 10px 'Outfit', 'Noto Sans Bengali', sans-serif";
            ctx.textAlign = "right";
            ctx.textBaseline = "middle";
            ctx.fillText(sub.label, lblP.sx, lblP.sy);
            ctx.restore();
          },
        });
      }
    });

    // 5c. Golden curved promotion arrow (4s -> 3d) when Cr/Cu exception triggers!
    if (st.isExceptionActive && pos4s && pos3dLast) {
      const pFrom = proj([pos4s[0] + 0.25, pos4s[1] + 0.1, 0.2]);
      const pCtrl = proj([pos3dLast[0] + 0.25, (pos4s[1] + pos3dLast[1]) / 2 - 0.15, 0.35]);
      const pTo = proj([pos3dLast[0], pos3dLast[1] - 0.28, 0.2]);
      renderQueue.push({
        z: -1.2,
        draw: (ctx) => {
          ctx.save();
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = "#fbbf24";
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(pFrom.sx, pFrom.sy);
          ctx.quadraticCurveTo(pCtrl.sx, pCtrl.sy, pTo.sx, pTo.sy);
          ctx.stroke();
          ctx.setLineDash([]);

          // Arrowhead at 3d target
          ctx.fillStyle = "#fbbf24";
          ctx.beginPath();
          ctx.moveTo(pTo.sx, pTo.sy - 3);
          ctx.lineTo(pTo.sx - 5, pTo.sy + 6);
          ctx.lineTo(pTo.sx + 5, pTo.sy + 6);
          ctx.closePath();
          ctx.fill();

          if (showLabels) {
            ctx.fillStyle = "#fbbf24";
            ctx.font = "800 10px 'Outfit', 'Noto Sans Bengali', sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("★ 4s → 3d ব্যতিক্রম!", pCtrl.sx, pCtrl.sy + 14);
          }
          ctx.restore();
        },
      });
    }

    // 5d. Core & summary caption
    if (showLabels) {
      renderQueue.push({
        z: -2,
        draw: (ctx) => {
          ctx.save();
          ctx.fillStyle = isDark ? "#94a3b8" : "#475569";
          ctx.font = "700 9.5px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(st.coreLabel, cx, Math.max(22, cy - baseScale * 1.38));

          ctx.fillStyle = st.isExceptionActive ? "#f59e0b" : isDark ? "#34d399" : "#047857";
          ctx.font = "800 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.fillText(
            `${st.symbol}  •  ${st.configFull}  •  অযুগ্ম e⁻ = ${st.unpaired}টি`,
            cx,
            safeCaptionY
          );
          ctx.restore();
        },
      });
    }
    return;
  }

  // =========================================================================
  // 6 & 7. 3D BEAKER PRECIPITATION (K_sp vs K_ip & COMMON ION EFFECT)
  // =========================================================================
  if (gType === "ksp_precip" || gType === "common_ion") {
    const tSec = now * 0.001;
    const isCommon = gType === "common_ion";
    const kspSt = isCommon ? null : getKspState(activeVariant, gVal);
    const ciSt = isCommon ? getCommonIonState(gVal) : null;

    const cylR = 1.02;
    const yBot = -1.05;
    const yLiq = 0.62;
    const yTop = 0.98;
    const makeRing = (y, r, segs = 32) =>
      Array.from({ length: segs }, (_, i) => {
        const a = (i / segs) * Math.PI * 2;
        return proj([Math.cos(a) * r, y, Math.sin(a) * r]);
      });

    // 6a. Translucent 3D Beaker Shell & Liquid Body
    renderQueue.push({
      z: 0.45,
      draw: (ctx) => {
        const botRing = makeRing(yBot, cylR);
        const liqRing = makeRing(yLiq, cylR * 0.98);
        const topRing = makeRing(yTop, cylR);
        const getExt = (ring) => {
          let l = ring[0];
          let r = ring[0];
          for (let i = 1; i < ring.length; i++) {
            if (ring[i].sx < l.sx) l = ring[i];
            if (ring[i].sx > r.sx) r = ring[i];
          }
          return { l, r };
        };
        const bE = getExt(botRing);
        const lE = getExt(liqRing);
        const tE = getExt(topRing);

        ctx.save();
        // Liquid fill
        ctx.beginPath();
        ctx.moveTo(lE.l.sx, lE.l.sy);
        ctx.lineTo(bE.l.sx, bE.l.sy);
        ctx.lineTo(bE.r.sx, bE.r.sy);
        ctx.lineTo(lE.r.sx, lE.r.sy);
        ctx.closePath();
        ctx.fillStyle = isCommon
          ? "rgba(14, 165, 233, 0.14)"
          : "rgba(56, 189, 248, 0.13)";
        ctx.fill();

        // Meniscus top surface
        ctx.beginPath();
        liqRing.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
        ctx.closePath();
        ctx.fillStyle = "rgba(56, 189, 248, 0.18)";
        ctx.fill();
        ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Glass walls & rims
        ctx.strokeStyle = isDark ? "rgba(203, 213, 225, 0.45)" : "rgba(71, 85, 105, 0.45)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(tE.l.sx, tE.l.sy);
        ctx.lineTo(bE.l.sx, bE.l.sy);
        ctx.moveTo(tE.r.sx, tE.r.sy);
        ctx.lineTo(bE.r.sx, bE.r.sy);
        ctx.stroke();

        [topRing, botRing].forEach((ring) => {
          ctx.beginPath();
          ring.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
          ctx.closePath();
          ctx.stroke();
        });
        ctx.restore();
      },
    });

    // 6b. Common Ion HCl Gas Delivery Tube + Rising Bubbles
    if (isCommon) {
      const tubePts = [
        [1.45, 1.18, 0],
        [0.48, 1.18, 0],
        [0.42, 0.15, 0],
      ].map(proj);
      renderQueue.push({
        z: -0.25,
        draw: (ctx) => {
          ctx.save();
          ctx.strokeStyle = isDark ? "rgba(226, 232, 240, 0.72)" : "rgba(71, 85, 105, 0.72)";
          ctx.lineWidth = 5;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.beginPath();
          tubePts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
          ctx.stroke();

          if (showLabels) {
            ctx.fillStyle = "#22c55e";
            ctx.font = "800 10px 'Outfit', 'Noto Sans Bengali', sans-serif";
            ctx.textAlign = "left";
            ctx.fillText("HCl গ্যাস →", tubePts[0].sx - 28, tubePts[0].sy - 10);
          }
          ctx.restore();
        },
      });

      // Rising HCl gas bubbles proportional to addedCl
      const bubbleCount = Math.round(2 + gVal * 8);
      for (let i = 0; i < bubbleCount; i++) {
        const u = (tSec * 0.75 + i / bubbleCount) % 1;
        const bx = 0.42 + Math.sin(u * 8 + i) * 0.08;
        const by = 0.15 + u * (yLiq - 0.15);
        const bz = Math.cos(u * 6 + i) * 0.08;
        const bp = proj([bx, by, bz]);
        renderQueue.push({
          z: bp.z,
          draw: (ctx) => {
            draw3DSphere(ctx, bp.sx, bp.sy, 4.2 * bp.factor, "#22c55e", "#dcfce7", "", false);
          },
        });
      }
    }

    // 6c. Dissolved Mobile Ions inside the Liquid
    const precipLevel = isCommon ? ciSt.precipPct / 100 : kspSt.precipAmount;
    const catCount = isCommon ? Math.max(3, Math.round(10 - precipLevel * 6)) : Math.round(3 + gVal * 5);
    const anCount = isCommon
      ? Math.round(6 + gVal * 12) // Cl⁻ spikes strongly in Common Ion Effect!
      : Math.min(15, catCount * kspSt.ratioAn);

    for (let i = 0; i < catCount; i++) {
      const ang = tSec * (0.7 + (i % 3) * 0.22) + i * 2.1;
      const rad = 0.22 + ((i * 0.29) % 0.62);
      const y = yBot + 0.35 + ((Math.sin(tSec * 1.1 + i * 1.7) + 1) * 0.5) * (yLiq - yBot - 0.5);
      const p = proj([Math.cos(ang) * rad, y, Math.sin(ang) * rad]);
      renderQueue.push({
        z: p.z,
        draw: (ctx) => {
          draw3DSphere(
            ctx,
            p.sx,
            p.sy,
            8.5 * p.factor * (baseScale / 82),
            isCommon ? "#38bdf8" : kspSt.catColor,
            isCommon ? "#bae6fd" : kspSt.catHi,
            isCommon ? "Na⁺" : kspSt.cat,
            showLabels,
            "#0f172a"
          );
        },
      });
    }

    for (let i = 0; i < anCount; i++) {
      const ang = -tSec * (0.85 + (i % 4) * 0.18) + i * 1.65;
      const rad = 0.18 + ((i * 0.31) % 0.68);
      const y = yBot + 0.30 + ((Math.cos(tSec * 1.2 + i * 1.3) + 1) * 0.5) * (yLiq - yBot - 0.45);
      const p = proj([Math.cos(ang) * rad, y, Math.sin(ang) * rad]);
      renderQueue.push({
        z: p.z,
        draw: (ctx) => {
          draw3DSphere(
            ctx,
            p.sx,
            p.sy,
            7.8 * p.factor * (baseScale / 82),
            isCommon ? "#22c55e" : kspSt.anColor,
            isCommon ? "#bbf7d0" : kspSt.anHi,
            isCommon ? "Cl⁻" : kspSt.an,
            showLabels,
            "#0f172a"
          );
        },
      });
    }

    // 6d. 3D White Precipitate Crystal Pile at Bottom of Beaker
    const crystalCount = Math.round(precipLevel * 26);
    for (let i = 0; i < crystalCount; i++) {
      const layer = Math.floor(i / 10);
      const a = i * 2.39996;
      const r = Math.min(cylR * 0.74, (0.14 + (i % 10) * 0.075) * (1 - layer * 0.18));
      const cyPos = yBot + 0.08 + layer * 0.11;
      const cp = proj([Math.cos(a) * r, cyPos, Math.sin(a) * r]);
      renderQueue.push({
        z: cp.z,
        draw: (ctx) => {
          const sz = 7.5 * cp.factor * (baseScale / 82);
          ctx.save();
          ctx.fillStyle = isCommon ? "#f8fafc" : kspSt.precipColor;
          ctx.strokeStyle = "#94a3b8";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(cp.sx - sz / 2, cp.sy - sz / 2, sz, sz, 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        },
      });
    }

    if (showLabels) {
      renderQueue.push({
        z: -2,
        draw: (ctx) => {
          ctx.save();
          if (isCommon) {
            ctx.fillStyle = ciSt.precipPct > 15 ? "#f59e0b" : "#38bdf8";
            ctx.font = "800 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(
              `সম-আয়ন [Cl⁻] = +${ciSt.addedCl.toFixed(2)} M  •  বিশুদ্ধ NaCl অধঃক্ষেপ: ${ciSt.precipPct}%`,
              cx,
              safeCaptionY
            );
          } else {
            ctx.fillStyle = kspSt.isPrecip ? "#f59e0b" : kspSt.isSat ? "#38bdf8" : "#10b981";
            ctx.font = "800 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(
              `${kspSt.name} (${kspSt.formula})  •  ${kspSt.stateLabel}`,
              cx,
              safeCaptionY
            );
          }
          ctx.restore();
        },
      });
    }
    return;
  }

  // =========================================================================
  // 8. 3D FLAME TEST LAB (BUNSEN BURNER + PT WIRE + COBALT BLUE GLASS)
  // =========================================================================
  if (gType === "flame_test") {
    const tSec = now * 0.001;
    const st = getFlameTestState(activeVariant, gVal);
    const makeRing = (y, r, segs = 28) =>
      Array.from({ length: segs }, (_, i) => {
        const a = (i / segs) * Math.PI * 2;
        return proj([Math.cos(a) * r, y, Math.sin(a) * r]);
      });

    // 8a. 3D Bunsen Burner Base & Metallic Barrel
    renderQueue.push({
      z: 0.2,
      draw: (ctx) => {
        const baseRing = makeRing(-1.18, 0.56);
        const barrelBot = makeRing(-1.05, 0.16);
        const barrelTop = makeRing(-0.22, 0.16);

        ctx.save();
        // Base disc
        ctx.beginPath();
        baseRing.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
        ctx.closePath();
        ctx.fillStyle = "#334155";
        ctx.fill();
        ctx.strokeStyle = "#64748b";
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Barrel body
        const bL = barrelBot.reduce((a, b) => (b.sx < a.sx ? b : a));
        const bR = barrelBot.reduce((a, b) => (b.sx > a.sx ? b : a));
        const tL = barrelTop.reduce((a, b) => (b.sx < a.sx ? b : a));
        const tR = barrelTop.reduce((a, b) => (b.sx > a.sx ? b : a));
        ctx.beginPath();
        ctx.moveTo(tL.sx, tL.sy);
        ctx.lineTo(bL.sx, bL.sy);
        ctx.lineTo(bR.sx, bR.sy);
        ctx.lineTo(tR.sx, tR.sy);
        ctx.closePath();
        const bGrad = ctx.createLinearGradient(tL.sx, 0, tR.sx, 0);
        bGrad.addColorStop(0, "#475569");
        bGrad.addColorStop(0.45, "#94a3b8");
        bGrad.addColorStop(1, "#1e293b");
        ctx.fillStyle = bGrad;
        ctx.fill();
        ctx.strokeStyle = "#64748b";
        ctx.stroke();
        ctx.restore();
      },
    });

    // 8b. Animated Multi-Layer 3D Flame
    const flameCenter = proj([0, 0.35, 0]);
    renderQueue.push({
      z: flameCenter.z,
      draw: (ctx) => {
        const sway = Math.sin(tSec * 9.5) * 0.055 + Math.cos(tSec * 14.2) * 0.025;
        const tipY = 1.08 + Math.sin(tSec * 11) * 0.06;
        const baseL = proj([-0.15, -0.22, 0]);
        const baseR = proj([0.15, -0.22, 0]);
        const midL = proj([-0.34 + sway * 0.5, 0.25, 0]);
        const midR = proj([0.34 + sway * 0.5, 0.25, 0]);
        const tip = proj([sway, tipY, 0]);
        const innerTip = proj([sway * 0.4, 0.42, 0]);

        ctx.save();
        // Outer Ion-Colored Flame Envelope
        const outerAlpha = st.cobaltOn && !st.cobaltVisible ? 0.16 : 0.88;
        ctx.globalAlpha = outerAlpha;
        ctx.shadowColor = st.activeHex;
        ctx.shadowBlur = st.cobaltOn && !st.cobaltVisible ? 4 : 26;
        ctx.beginPath();
        ctx.moveTo(baseL.sx, baseL.sy);
        ctx.quadraticCurveTo(midL.sx, midL.sy, tip.sx, tip.sy);
        ctx.quadraticCurveTo(midR.sx, midR.sy, baseR.sx, baseR.sy);
        ctx.closePath();
        const fGrad = ctx.createLinearGradient(tip.sx, tip.sy, baseL.sx, baseL.sy);
        fGrad.addColorStop(0, st.activeHex);
        fGrad.addColorStop(0.65, st.cobaltOn ? st.cobaltColor : st.nakedCore);
        fGrad.addColorStop(1, "#38bdf8");
        ctx.fillStyle = fGrad;
        ctx.fill();
        ctx.shadowBlur = 0;

        // Inner Blue Bunsen Cone
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(baseL.sx * 0.7 + baseR.sx * 0.3, baseL.sy);
        ctx.quadraticCurveTo(flameCenter.sx - 8, flameCenter.sy + 14, innerTip.sx, innerTip.sy);
        ctx.quadraticCurveTo(flameCenter.sx + 8, flameCenter.sy + 14, baseR.sx * 0.7 + baseL.sx * 0.3, baseR.sy);
        ctx.closePath();
        ctx.fillStyle = "rgba(56, 189, 248, 0.85)";
        ctx.fill();
        ctx.restore();
      },
    });

    // 8c. Platinum Wire & Glowing Salt Bead dipped into flame
    const wireStart = proj([1.35, -0.05, 0.15]);
    const wireTip = proj([0.08, 0.38, 0]);
    renderQueue.push({
      z: -0.3,
      draw: (ctx) => {
        ctx.save();
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(wireStart.sx, wireStart.sy);
        ctx.lineTo(wireTip.sx, wireTip.sy);
        ctx.stroke();
        draw3DSphere(ctx, wireTip.sx, wireTip.sy, 6.5 * wireTip.factor, st.activeHex, "#ffffff", "", false);
        if (showLabels) {
          ctx.fillStyle = isDark ? "#cbd5e1" : "#334155";
          ctx.font = "700 9.5px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "right";
          ctx.fillText(`Pt তার + ${st.salt}`, wireStart.sx, wireStart.sy - 8);
        }
        ctx.restore();
      },
    });

    // 8d. Sliding 3D Cobalt Blue Glass Filter Plate (controlled by gVal)
    if (gVal > 0.05) {
      const slideX = -1.65 + gVal * 1.65; // slides from left into front of flame
      const glassCorners = [
        [slideX - 0.55, -0.25, -0.58],
        [slideX + 0.55, -0.25, -0.58],
        [slideX + 0.55, 1.05, -0.58],
        [slideX - 0.55, 1.05, -0.58],
      ].map(proj);
      renderQueue.push({
        z: -0.9,
        draw: (ctx) => {
          ctx.save();
          ctx.beginPath();
          glassCorners.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
          ctx.closePath();
          ctx.fillStyle = "rgba(37, 99, 235, 0.34)";
          ctx.fill();
          ctx.strokeStyle = "#60a5fa";
          ctx.lineWidth = 2;
          ctx.stroke();
          if (showLabels) {
            ctx.fillStyle = "#93c5fd";
            ctx.font = "800 9.5px 'Outfit', 'Noto Sans Bengali', sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("কোবাল্ট ব্লু গ্লাস", (glassCorners[2].sx + glassCorners[3].sx) / 2, glassCorners[2].sy - 6);
          }
          ctx.restore();
        },
      });
    }

    if (showLabels) {
      renderQueue.push({
        z: -2,
        draw: (ctx) => {
          ctx.save();
          ctx.fillStyle = st.cobaltOn && !st.cobaltVisible ? "#94a3b8" : st.activeHex;
          ctx.font = "800 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(
            `${st.ion} (${st.salt})  •  ${st.cobaltOn ? "কোবাল্ট গ্লাসে: " : "খালি চোখে: "}${st.activeColorName}`,
            cx,
            safeCaptionY
          );
          ctx.restore();
        },
      });
    }
    return;
  }

  // =========================================================================
  // 9. CATION & ANION WET TEST LAB (3D TEST TUBE + DROPPER + PRECIPITATE)
  // =========================================================================
  if (gType === "ion_wet_test") {
    const tSec = now * 0.001;
    const st = getWetTestState(activeVariant, gVal);
    const tubeR = 0.48;
    const yBot = -1.08;
    const yLiq = 0.18;
    const yTop = 0.72;
    const makeRing = (y, r, segs = 26) =>
      Array.from({ length: segs }, (_, i) => {
        const a = (i / segs) * Math.PI * 2;
        return proj([Math.cos(a) * r, y, Math.sin(a) * r]);
      });

    // 9a. 3D Dropper Pipette hovering above the test tube + Falling Reagent Droplets
    const dropTop = proj([0, 1.32, 0]);
    const dropTip = proj([0, 0.86, 0]);
    renderQueue.push({
      z: -0.35,
      draw: (ctx) => {
        ctx.save();
        // Dropper rubber bulb + glass tip
        ctx.strokeStyle = isDark ? "#cbd5e1" : "#475569";
        ctx.lineWidth = 4.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(dropTop.sx, dropTop.sy);
        ctx.lineTo(dropTip.sx, dropTip.sy);
        ctx.stroke();

        draw3DSphere(ctx, dropTop.sx, dropTop.sy, 8 * dropTop.factor, "#ef4444", "#fca5a5", "", false);

        if (showLabels) {
          ctx.fillStyle = isDark ? "#34d399" : "#047857";
          ctx.font = "800 10px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "left";
          ctx.fillText(`বিকারক: ${st.reagent}`, dropTop.sx + 14, dropTop.sy + 4);
        }

        // Falling reagent droplets when g > 0.05
        if (gVal > 0.05) {
          for (let i = 0; i < 2; i++) {
            const u = (tSec * 1.4 + i * 0.5) % 1;
            const dy = 0.84 - u * (0.84 - yLiq);
            const dp = proj([0, dy, 0]);
            draw3DSphere(ctx, dp.sx, dp.sy, 4.2 * dp.factor, "#38bdf8", "#ffffff", "", false);
          }
        }
        ctx.restore();
      },
    });

    // 9b. 3D Test Tube Glass Shell + Color-Changing Solution
    renderQueue.push({
      z: 0.4,
      draw: (ctx) => {
        const botRing = makeRing(yBot, tubeR * 0.92);
        const liqRing = makeRing(yLiq, tubeR * 0.96);
        const topRing = makeRing(yTop, tubeR);
        const getExt = (ring) => {
          let l = ring[0];
          let r = ring[0];
          for (let i = 1; i < ring.length; i++) {
            if (ring[i].sx < l.sx) l = ring[i];
            if (ring[i].sx > r.sx) r = ring[i];
          }
          return { l, r };
        };
        const bE = getExt(botRing);
        const lE = getExt(liqRing);
        const tE = getExt(topRing);

        ctx.save();
        // Solution body fill
        ctx.beginPath();
        ctx.moveTo(lE.l.sx, lE.l.sy);
        ctx.lineTo(bE.l.sx, bE.l.sy);
        ctx.quadraticCurveTo((bE.l.sx + bE.r.sx) / 2, bE.l.sy + 18, bE.r.sx, bE.r.sy);
        ctx.lineTo(lE.r.sx, lE.r.sy);
        ctx.closePath();
        ctx.fillStyle = st.isExcess ? st.excessLiq : st.initLiq;
        ctx.fill();

        // Liquid meniscus
        ctx.beginPath();
        liqRing.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
        ctx.closePath();
        ctx.fillStyle = st.isExcess ? st.excessLiq : st.initLiq;
        ctx.fill();
        ctx.strokeStyle = "rgba(148, 163, 184, 0.55)";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Glass tube walls + rounded bottom
        ctx.strokeStyle = isDark ? "rgba(226, 232, 240, 0.55)" : "rgba(51, 65, 85, 0.55)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tE.l.sx, tE.l.sy);
        ctx.lineTo(bE.l.sx, bE.l.sy);
        ctx.quadraticCurveTo((bE.l.sx + bE.r.sx) / 2, bE.l.sy + 18, bE.r.sx, bE.r.sy);
        ctx.lineTo(tE.r.sx, tE.r.sy);
        ctx.stroke();

        // Rim ellipse
        ctx.beginPath();
        topRing.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      },
    });

    // 9c. Settling & Accumulated 3D Precipitate Particles inside Test Tube
    const particleCount = Math.round(st.precipAmt * 28);
    for (let i = 0; i < particleCount; i++) {
      const isSettling = i >= particleCount - 5;
      const a = i * 2.39996 + (isSettling ? tSec * 1.2 : 0);
      const layer = Math.floor(i / 7);
      const r = isSettling ? 0.12 + (i % 3) * 0.08 : Math.min(tubeR * 0.68, 0.08 + (i % 7) * 0.05);
      const py = isSettling
        ? yLiq - ((tSec * 0.55 + i * 0.21) % 1) * (yLiq - yBot - 0.15)
        : yBot + 0.04 + layer * 0.11;
      const pp = proj([Math.cos(a) * r, py, Math.sin(a) * r]);
      renderQueue.push({
        z: pp.z,
        draw: (ctx) => {
          draw3DSphere(ctx, pp.sx, pp.sy, 6.2 * pp.factor * (baseScale / 82), st.precipColor, "#ffffff", "", false);
        },
      });
    }

    if (showLabels) {
      renderQueue.push({
        z: -2,
        draw: (ctx) => {
          ctx.save();
          ctx.fillStyle = isDark ? "#34d399" : "#047857";
          ctx.font = "800 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(`${st.ion} + ${st.reagent}  →  ${st.stage}`, cx, safeCaptionY);
          ctx.restore();
        },
      });
    }
    return;
  }

  // =========================================================================
  // 10. DE BROGLIE STANDING ELECTRON WAVE IN BOHR ORBIT (2πr = nλ)
  // =========================================================================
  if (gType === "debroglie") {
    const tSec = now * 0.001;
    const st = getDeBroglieState(gVal);
    const orbitR = 1.18;
    const waveCol = st.isAllowed ? "#10b981" : "#f43f5e";

    // Reference dashed Bohr orbit
    renderQueue.push({
      z: 0.25,
      draw: (ctx) => {
        const pts = Array.from({ length: 60 }, (_, i) => {
          const a = (i / 60) * Math.PI * 2;
          return proj([Math.cos(a) * orbitR, 0, Math.sin(a) * orbitR]);
        });
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = isDark ? "rgba(148, 163, 184, 0.38)" : "rgba(71, 85, 105, 0.38)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      },
    });

    // Glowing H⁺ Nucleus
    const nuc = proj([0, 0, 0]);
    renderQueue.push({
      z: nuc.z,
      draw: (ctx) => {
        draw3DSphere(ctx, nuc.sx, nuc.sy, 14 * nuc.factor * (baseScale / 82), "#ef4444", "#fca5a5", "H⁺", showLabels, "#ffffff");
      },
    });

    // 3D Oscillating Electron Standing Wave around the circular orbit
    const nWave = st.isAllowed ? st.nearest : st.nRaw;
    const osc = Math.cos(tSec * 4.5);
    const segs = 120;
    const wavePts = [];
    for (let i = 0; i <= segs; i++) {
      const theta = (i / segs) * Math.PI * 2;
      const amp = 0.22 * Math.sin(nWave * theta) * osc;
      const r = orbitR + amp * 0.85;
      const y = amp * 0.65;
      wavePts.push(proj([Math.cos(theta) * r, y, Math.sin(theta) * r]));
    }

    renderQueue.push({
      z: -0.2,
      draw: (ctx) => {
        ctx.save();
        ctx.strokeStyle = waveCol;
        ctx.lineWidth = 3.2;
        ctx.shadowColor = waveCol;
        ctx.shadowBlur = st.isAllowed ? 12 : 6;
        ctx.beginPath();
        wavePts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
        ctx.stroke();
        ctx.shadowBlur = 0;

        // If non-integer, highlight the phase mismatch gap at θ = 0 / 2π
        if (!st.isAllowed) {
          const pStart = wavePts[0];
          const pEnd = wavePts[wavePts.length - 1];
          ctx.strokeStyle = "#fbbf24";
          ctx.lineWidth = 2;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(pStart.sx, pStart.sy);
          ctx.lineTo(pEnd.sx, pEnd.sy);
          ctx.stroke();
          ctx.setLineDash([]);
          draw3DSphere(ctx, pEnd.sx, pEnd.sy, 5.5, "#fbbf24", "#ffffff", "", false);
        }

        if (showLabels) {
          ctx.fillStyle = waveCol;
          ctx.font = "800 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(
            st.isAllowed
              ? `✓ n = ${st.nearest} (পূর্ণসংখ্যা) • গঠনমূলক স্থির তরঙ্গ (স্থিতিশীল কক্ষপথ!)`
              : `✕ n = ${st.nDisplay} (ভগ্নাংশ) • ধ্বংসাত্মক ব্যতিচার (অননুমোদিত কক্ষপথ!)`,
            cx,
            safeCaptionY
          );
        }
        ctx.restore();
      },
    });
    return;
  }

  // =========================================================================
  // 11. GLAUBER'S SALT (32.4°C) & SOLUBILITY CURVES (HEATED 3D BEAKER)
  // =========================================================================
  if (gType === "glauber_curve") {
    const tSec = now * 0.001;
    const st = getGlauberState(activeVariant, gVal);
    const cylR = 0.96;
    const yBot = -0.92;
    const yLiq = 0.52;
    const yTop = 0.88;
    const makeRing = (y, r, segs = 28) =>
      Array.from({ length: segs }, (_, i) => {
        const a = (i / segs) * Math.PI * 2;
        return proj([Math.cos(a) * r, y, Math.sin(a) * r]);
      });

    // 11a. Thermal Hotplate underneath the beaker (cool blue -> glowing orange-red)
    const heatNorm = st.T / 80;
    renderQueue.push({
      z: 0.5,
      draw: (ctx) => {
        const plateRing = makeRing(yBot - 0.14, cylR * 1.15);
        ctx.save();
        ctx.beginPath();
        plateRing.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
        ctx.closePath();
        const rC = Math.round(30 + heatNorm * 215);
        const gC = Math.round(120 - heatNorm * 65);
        const bC = Math.round(220 - heatNorm * 190);
        ctx.fillStyle = `rgba(${rC}, ${gC}, ${bC}, 0.35)`;
        ctx.fill();
        ctx.strokeStyle = `rgb(${rC}, ${gC}, ${bC})`;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Beaker body
        const botRing = makeRing(yBot, cylR);
        const liqRing = makeRing(yLiq, cylR * 0.98);
        const topRing = makeRing(yTop, cylR);
        const ext = (ring) => ({
          l: ring.reduce((a, b) => (b.sx < a.sx ? b : a)),
          r: ring.reduce((a, b) => (b.sx > a.sx ? b : a)),
        });
        const bE = ext(botRing);
        const lE = ext(liqRing);
        const tE = ext(topRing);

        ctx.beginPath();
        ctx.moveTo(lE.l.sx, lE.l.sy);
        ctx.lineTo(bE.l.sx, bE.l.sy);
        ctx.lineTo(bE.r.sx, bE.r.sy);
        ctx.lineTo(lE.r.sx, lE.r.sy);
        ctx.closePath();
        ctx.fillStyle = `rgba(${Math.round(56 + heatNorm * 140)}, ${Math.round(189 - heatNorm * 90)}, ${Math.round(248 - heatNorm * 160)}, 0.14)`;
        ctx.fill();

        ctx.strokeStyle = isDark ? "rgba(203, 213, 225, 0.45)" : "rgba(71, 85, 105, 0.45)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(tE.l.sx, tE.l.sy);
        ctx.lineTo(bE.l.sx, bE.l.sy);
        ctx.moveTo(tE.r.sx, tE.r.sy);
        ctx.lineTo(bE.r.sx, bE.r.sy);
        ctx.stroke();

        [topRing, liqRing, botRing].forEach((ring) => {
          ctx.beginPath();
          ring.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
          ctx.closePath();
          ctx.stroke();
        });
        ctx.restore();
      },
    });

    // 11b. 3D Thermometer beside beaker
    const thBot = proj([1.35, -0.85, 0]);
    const thTop = proj([1.35, 0.85, 0]);
    const mercY = -0.75 + heatNorm * 1.48;
    const thMerc = proj([1.35, mercY, 0]);
    renderQueue.push({
      z: -0.3,
      draw: (ctx) => {
        ctx.save();
        ctx.strokeStyle = isDark ? "#cbd5e1" : "#475569";
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(thBot.sx, thBot.sy);
        ctx.lineTo(thTop.sx, thTop.sy);
        ctx.stroke();

        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(thBot.sx, thBot.sy);
        ctx.lineTo(thMerc.sx, thMerc.sy);
        ctx.stroke();
        draw3DSphere(ctx, thBot.sx, thBot.sy, 7.5 * thBot.factor, "#ef4444", "#fca5a5", "", false);

        if (showLabels) {
          ctx.fillStyle = "#f97316";
          ctx.font = "800 10px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(`${st.T.toFixed(1)}°C`, thTop.sx, thTop.sy - 12);
        }
        ctx.restore();
      },
    });

    // 11c. Dissolved Ions vs Undissolved Crystal Pile (inversely proportional to solubility!)
    const maxSol = st.key === "kno3" ? 160 : st.key === "ce2so43" ? 22 : 55;
    const solNorm = Math.max(0.08, Math.min(1, st.sol / maxSol));
    const dissolvedCount = Math.round(4 + solNorm * 14);
    const crystalCount = Math.round((1 - solNorm) * 22);

    for (let i = 0; i < dissolvedCount; i++) {
      const ang = tSec * (0.8 + heatNorm * 1.1) + i * 2.1;
      const r = 0.18 + ((i * 0.27) % 0.62);
      const y = yBot + 0.30 + ((Math.sin(tSec * (1.2 + heatNorm) + i * 1.4) + 1) * 0.5) * (yLiq - yBot - 0.45);
      const p = proj([Math.cos(ang) * r, y, Math.sin(ang) * r]);
      renderQueue.push({
        z: p.z,
        draw: (ctx) => {
          draw3DSphere(ctx, p.sx, p.sy, 6.2 * p.factor, st.isAnhydrous ? "#f59e0b" : "#38bdf8", "#ffffff", "", false);
        },
      });
    }

    for (let i = 0; i < crystalCount; i++) {
      const layer = Math.floor(i / 8);
      const a = i * 2.39996;
      const r = Math.min(cylR * 0.68, (0.14 + (i % 8) * 0.07) * (1 - layer * 0.2));
      const cp = proj([Math.cos(a) * r, yBot + 0.07 + layer * 0.1, Math.sin(a) * r]);
      renderQueue.push({
        z: cp.z,
        draw: (ctx) => {
          const sz = 7.2 * cp.factor;
          ctx.save();
          ctx.fillStyle = st.isAnhydrous ? "#fef3c7" : "#bae6fd";
          ctx.strokeStyle = st.isAnhydrous ? "#d97706" : "#0284c7";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(cp.sx - sz / 2, cp.sy - sz / 2, sz, sz, 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        },
      });
    }

    if (showLabels) {
      renderQueue.push({
        z: -2,
        draw: (ctx) => {
          ctx.save();
          if (st.isTransition) {
            const by = Math.max(24, cy - baseScale * 1.38);
            ctx.fillStyle = "rgba(245, 158, 11, 0.22)";
            ctx.strokeStyle = "#fbbf24";
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.roundRect(cx - 115, by - 13, 230, 24, 8);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = isDark ? "#fde68a" : "#92400e";
            ctx.font = "800 10px 'Outfit', 'Noto Sans Bengali', sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("★ 32.4°C সন্ধি তাপমাত্রা: 10H₂O মুক্ত হয়ে Na₂SO₄!", cx, by + 3);
          }
          ctx.fillStyle = st.isAnhydrous ? "#f59e0b" : isDark ? "#34d399" : "#047857";
          ctx.font = "800 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(
            `${st.name}  •  T = ${st.T.toFixed(1)}°C  •  দ্রাব্যতা = ${st.sol.toFixed(1)} g/100g`,
            cx,
            safeCaptionY
          );
          ctx.restore();
        },
      });
    }
    return;
  }

  // =========================================================================
  // 12. ISOTOPE, ISOBAR & ISOTONE — 3D PACKED NUCLEUS BUILDER
  // =========================================================================
  if (gType === "nuclides") {
    const tSec = now * 0.001;
    const st = getNuclideState(activeVariant, gVal);
    const { z: pCount, n: nCount, a: totalA, name, sym } = st.cur;

    // Subtle outer 3D electron orbit ring
    const shellR = 1.28;
    renderQueue.push({
      z: 0.35,
      draw: (ctx) => {
        const pts = Array.from({ length: 48 }, (_, i) => {
          const ang = (i / 48) * Math.PI * 2;
          return proj([Math.cos(ang) * shellR, Math.sin(ang) * 0.25, Math.sin(ang) * shellR]);
        });
        ctx.save();
        ctx.strokeStyle = isDark ? "rgba(56, 189, 248, 0.35)" : "rgba(2, 132, 199, 0.35)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy)));
        ctx.closePath();
        ctx.stroke();

        // Orbiting electron
        const ea = tSec * 2.2;
        const ep = proj([Math.cos(ea) * shellR, Math.sin(ea) * 0.25, Math.sin(ea) * shellR]);
        draw3DSphere(ctx, ep.sx, ep.sy, 6.5 * ep.factor, "#0284c7", "#bae6fd", "e⁻", showLabels, "#ffffff");
        ctx.restore();
      },
    });

    // Pack protons (red) & neutrons (slate-blue) tightly inside a 3D Fibonacci sphere cluster
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const nucRadius = totalA <= 3 ? 0.26 : totalA <= 14 ? 0.56 : 0.72;
    const spherePx = totalA <= 3 ? 17 : totalA <= 14 ? 13 : 10.5;

    for (let i = 0; i < totalA; i++) {
      const isProton = i % 2 === 0 ? i / 2 < pCount : (i - 1) / 2 >= nCount;
      let pos = [0, 0, 0];
      if (totalA === 1) {
        pos = [0, 0, 0];
      } else if (totalA === 2) {
        pos = [i === 0 ? -0.18 : 0.18, 0, 0];
      } else if (totalA === 3) {
        const a = (i * Math.PI * 2) / 3;
        pos = [Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0];
      } else {
        const y = 1 - (i / (totalA - 1)) * 2;
        const rSlice = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = goldenAngle * i;
        const shellScale = 0.55 + 0.45 * ((i % 3) / 2);
        pos = [
          Math.cos(theta) * rSlice * nucRadius * shellScale,
          y * nucRadius * shellScale,
          Math.sin(theta) * rSlice * nucRadius * shellScale,
        ];
      }
      const p = proj(pos);
      renderQueue.push({
        z: p.z,
        draw: (ctx) => {
          draw3DSphere(
            ctx,
            p.sx,
            p.sy,
            spherePx * p.factor * (baseScale / 82),
            isProton ? "#ef4444" : "#64748b",
            isProton ? "#fca5a5" : "#cbd5e1",
            totalA <= 3 ? (isProton ? "p⁺" : "n⁰") : "",
            showLabels && totalA <= 3,
            "#ffffff"
          );
        },
      });
    }

    if (showLabels) {
      renderQueue.push({
        z: -2,
        draw: (ctx) => {
          ctx.save();
          ctx.fillStyle = isDark ? "#cbd5e1" : "#334155";
          ctx.font = "700 10px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("🔴 প্রোটন (p⁺)    ⚪ নিউট্রন (n⁰)", cx, Math.max(22, cy - baseScale * 1.38));

          ctx.fillStyle = isDark ? "#34d399" : "#047857";
          ctx.font = "800 11px 'Outfit', 'Noto Sans Bengali', sans-serif";
          ctx.fillText(
            `${sym} (${name})  •  Z = ${pCount}, N = ${nCount}, A = ${totalA}`,
            cx,
            safeCaptionY
          );
          ctx.restore();
        },
      });
    }
  }
}
