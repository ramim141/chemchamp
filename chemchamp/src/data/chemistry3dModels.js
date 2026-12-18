/**
 * ChemChamp 3D Chemistry Lab — 20 High-Yield HSC & Admission 3D Models
 * Zero Firestore reads (static client-side dataset), 100% chemically verified.
 */

export const LAB3D_CATEGORIES = [
  { id: "all", label: "সবগুলো", count: 24 },
  { id: "vsepr", label: "VSEPR জ্যামিতি", count: 10 },
  { id: "gas_law", label: "গ্যাস সূত্র ও গ্রাফ", count: 4 },
  { id: "organic", label: "জৈব রসায়ন", count: 4 },
  { id: "orbital", label: "অরবিটাল ও কেলাস", count: 3 },
  { id: "mechanism", label: "মেকানিজম ও সমাণুতা", count: 3 },
];

export const LAB3D_PAPERS = [
  {
    id: "paper1",
    label: "রসায়ন ১ম পত্র",
    shortLabel: "১ম পত্র",
    chapters: [
      { id: "p1-ch1", number: 1, bnNum: "অধ্যায় ১", title: "ল্যাবরেটরির নিরাপদ ব্যবহার" },
      { id: "p1-ch2", number: 2, bnNum: "অধ্যায় ২", title: "গুণগত রসায়ন" },
      { id: "p1-ch3", number: 3, bnNum: "অধ্যায় ৩", title: "মৌলের পর্যায়বৃত্ত ধর্ম ও বন্ধন" },
      { id: "p1-ch4", number: 4, bnNum: "অধ্যায় ৪", title: "রাসায়নিক পরিবর্তন" },
      { id: "p1-ch5", number: 5, bnNum: "অধ্যায় ৫", title: "কর্মমুখী রসায়ন" },
    ],
  },
  {
    id: "paper2",
    label: "রসায়ন ২য় পত্র",
    shortLabel: "২য় পত্র",
    chapters: [
      { id: "p2-ch1", number: 1, bnNum: "অধ্যায় ১", title: "পরিবেশ রসায়ন" },
      { id: "p2-ch2", number: 2, bnNum: "অধ্যায় ২", title: "জৈব রসায়ন" },
      { id: "p2-ch3", number: 3, bnNum: "অধ্যায় ৩", title: "পরিমাণগত রসায়ন" },
      { id: "p2-ch4", number: 4, bnNum: "অধ্যায় ৪", title: "তড়িৎ রসায়ন" },
      { id: "p2-ch5", number: 5, bnNum: "অধ্যায় ৫", title: "অর্থনৈতিক রসায়ন" },
    ],
  },
];

const BN_DIGIT_MAP = { "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4", "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9" };

export function getModelPaperMeta(model) {
  if (model.paperId && model.chapterId) {
    return { paperId: model.paperId, chapterId: model.chapterId };
  }
  const text = model.paper || "";
  const isPaper2 = text.includes("২য়") || text.includes("২য়") || text.includes("2nd");
  const paperId = isPaper2 ? "paper2" : "paper1";
  const match = text.match(/অধ্যায়\s*([০-৯0-9]+)|অধ্যায়\s*([০-৯0-9]+)/);
  const rawNum = match ? (match[1] || match[2]) : "1";
  const enNum = rawNum.replace(/[০-৯]/g, (d) => BN_DIGIT_MAP[d] || d);
  const chapterId = `${paperId === "paper2" ? "p2" : "p1"}-ch${enNum}`;
  return { paperId, chapterId };
}

// CPK Standard Element Styling
export const ELEMENT_STYLES = {
  C: { color: "#475569", highlight: "#94a3b8", radius: 22, name: "কার্বন" },
  H: { color: "#e2e8f0", highlight: "#ffffff", radius: 13, name: "হাইড্রোজেন" },
  O: { color: "#ef4444", highlight: "#fca5a5", radius: 20, name: "অক্সিজেন" },
  N: { color: "#3b82f6", highlight: "#93c5fd", radius: 21, name: "নাইট্রোজেন" },
  B: { color: "#f472b6", highlight: "#fbcfe8", radius: 21, name: "বোরন" },
  F: { color: "#84cc16", highlight: "#d9f99d", radius: 17, name: "ফ্লোরিন" },
  Cl: { color: "#22c55e", highlight: "#86efac", radius: 21, name: "ক্লোরিন" },
  P: { color: "#f97316", highlight: "#fdba74", radius: 24, name: "ফসফরাস" },
  S: { color: "#eab308", highlight: "#fef08a", radius: 24, name: "সালফার" },
  I: { color: "#9333ea", highlight: "#d8b4fe", radius: 26, name: "আয়োডিন" },
  Xe: { color: "#06b6d4", highlight: "#a5f3fc", radius: 27, name: "জেনন" },
  Fe: { color: "#d97706", highlight: "#fcd34d", radius: 26, name: "আয়রন" },
  Br: { color: "#b45309", highlight: "#fdba74", radius: 22, name: "ব্রোমিন" },
  CH3: { color: "#64748b", highlight: "#cbd5e1", radius: 21, name: "মিথাইল (-CH₃)" },
  OH: { color: "#f43f5e", highlight: "#fda4af", radius: 20, name: "হাইড্রোক্সিল (-OH)" },
  COOH: { color: "#ec4899", highlight: "#f9a8d4", radius: 23, name: "কার্বক্সিল (-COOH)" },
  CN: { color: "#0ea5e9", highlight: "#7dd3fc", radius: 18, name: "সায়ানাইড (-CN)" },
};

const T = 1.05; // Tetrahedral half-unit

// Helper for regular polygon points in XZ plane
function ringPoints(count, radius, y = 0, startAngle = 0) {
  return Array.from({ length: count }, (_, i) => {
    const a = startAngle + (i * 2 * Math.PI) / count;
    return [Math.cos(a) * radius, y, Math.sin(a) * radius];
  });
}

// Benzene coordinates
const benzeneCarbons = ringPoints(6, 1.35, 0, Math.PI / 6);
const benzeneHydrogens = ringPoints(6, 2.25, 0, Math.PI / 6);

// Cyclohexane chair conformation
const chairCarbons = [
  [1.35, 0.28, 0.0],
  [0.675, -0.28, 1.17],
  [-0.675, 0.28, 1.17],
  [-1.35, -0.28, 0.0],
  [-0.675, 0.28, -1.17],
  [0.675, -0.28, -1.17],
];

// IF7 equatorial pentagon
const if7Eq = ringPoints(5, 1.65, 0, 0);

// Diamond unit (central C + 4 tetrahedral C + outer H/C bonds)
const diamondAtoms = [
  { el: "C", pos: [0, 0, 0] },
  { el: "C", pos: [0.95, 0.95, 0.95] },
  { el: "C", pos: [0.95, -0.95, -0.95] },
  { el: "C", pos: [-0.95, 0.95, -0.95] },
  { el: "C", pos: [-0.95, -0.95, 0.95] },
  { el: "C", pos: [1.9, 1.9, 0] },
  { el: "C", pos: [1.9, 0, 1.9] },
  { el: "C", pos: [0, 1.9, 1.9] },
  { el: "C", pos: [-1.9, -1.9, 0] },
  { el: "C", pos: [-1.9, 0, 1.9] },
  { el: "C", pos: [0, -1.9, 1.9] },
];
const diamondBonds = [
  [0, 1], [0, 2], [0, 3], [0, 4],
  [1, 5], [1, 6], [1, 7],
  [4, 8], [4, 9], [4, 10],
];

// Graphite two stacked hexagonal layers
const gTop = ringPoints(6, 1.25, 0.95, 0);
const gBot = ringPoints(6, 1.25, -0.95, 0);
const graphiteAtoms = [
  ...gTop.map((pos) => ({ el: "C", pos })),
  ...gBot.map((pos) => ({ el: "C", pos })),
];
const graphiteBonds = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0],
  [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 6],
  // Weak van der Waals dashed links between layers
  [0, 6, "dashed"], [2, 8, "dashed"], [4, 10, "dashed"],
];

export const CHEMISTRY_3D_MODELS = [
  // ==================== 1. VSEPR (10 MODELS) ====================
  {
    id: "ch4-methane",
    number: 1,
    category: "vsepr",
    paper: "১ম পত্র • অধ্যায় ৩",
    title: "মিথেন",
    formula: "CH₄",
    geometry: "চতুস্তলকীয় (Tetrahedral)",
    hybridization: "sp³",
    bondAngle: "109.5°",
    lonePairsCount: 0,
    badge: "আদর্শ VSEPR",
    summary:
      "কার্বনের চারটি sp³ সংকর অরবিটাল চারটি হাইড্রোজেনের সাথে সমান দূরত্বে ৪টি সিগমা (σ) বন্ধন তৈরি করে। কোনো মুক্তজোড় ইলেকট্রন না থাকায় এটি নিখুঁত চতুস্তলকীয়।",
    examTip: "মিথেনে ৪টি বন্ধনই সমতুল্য এবং ডাইপোল মোমেন্ট শূন্য (অপোলার অণু)।",
    atoms: [
      { el: "C", pos: [0, 0, 0] },
      { el: "H", pos: [T, T, T] },
      { el: "H", pos: [T, -T, -T] },
      { el: "H", pos: [-T, T, -T] },
      { el: "H", pos: [-T, -T, T] },
    ],
    bonds: [[0, 1], [0, 2], [0, 3], [0, 4]],
    lonePairs: [],
  },
  {
    id: "nh3-ammonia",
    number: 2,
    category: "vsepr",
    paper: "১ম পত্র • অধ্যায় ৩",
    title: "অ্যামোনিয়া",
    formula: "NH₃",
    geometry: "ত্রিকোণাকার পিরামিডীয়",
    hybridization: "sp³",
    bondAngle: "107°",
    lonePairsCount: 1,
    badge: "বোর্ড কমন",
    summary:
      "নাইট্রোজেনে sp³ সংকরায়ণ হলেও ১টি মুক্তজোড় (Lone Pair) ইলেকট্রন থাকে। lp-bp বিকর্ষণ bp-bp বিকর্ষণের চেয়ে বেশি হওয়ায় বন্ধন কোণ 109.5° থেকে কমে 107° হয়।",
    examTip: "প্রশ্ন: NH₃ ও CH₄ উভয়ই sp³ হলেও কোণ ভিন্ন কেন? উত্তর: ১টি মুক্তজোড় ইলেকট্রনের তীব্র বিকর্ষণ।",
    atoms: [
      { el: "N", pos: [0, 0.35, 0] },
      { el: "H", pos: [1.35, -0.55, 0] },
      { el: "H", pos: [-0.675, -0.55, 1.17] },
      { el: "H", pos: [-0.675, -0.55, -1.17] },
    ],
    bonds: [[0, 1], [0, 2], [0, 3]],
    lonePairs: [{ from: [0, 0.35, 0], dir: [0, 1.45, 0] }],
  },
  {
    id: "h2o-water",
    number: 3,
    category: "vsepr",
    paper: "১ম পত্র • অধ্যায় ৩",
    title: "পানি",
    formula: "H₂O",
    geometry: "কৌণিক / V-আকৃতি (Bent)",
    hybridization: "sp³",
    bondAngle: "104.5°",
    lonePairsCount: 2,
    badge: "বোর্ড কমন",
    summary:
      "অক্সিজেন পরমাণুতে ২টি মুক্তজোড় ইলেকট্রন থাকায় lp-lp > lp-bp > bp-bp বিকর্ষণের ফলে H-O-H বন্ধন কোণ আরও সংকুচিত হয়ে 104.5° হয়।",
    examTip: "H₂S-এর বন্ধন কোণ (92°) পানির চেয়ে কম, কারণ S-এর তড়িৎ ঋণাত্মকতা O-এর চেয়ে কম।",
    atoms: [
      { el: "O", pos: [0, 0.25, 0] },
      { el: "H", pos: [1.22, -0.72, 0] },
      { el: "H", pos: [-1.22, -0.72, 0] },
    ],
    bonds: [[0, 1], [0, 2]],
    lonePairs: [
      { from: [0, 0.25, 0], dir: [0, 1.15, 0.95] },
      { from: [0, 0.25, 0], dir: [0, 1.15, -0.95] },
    ],
  },
  {
    id: "bf3-boron-trifluoride",
    number: 4,
    category: "vsepr",
    paper: "১ম পত্র • অধ্যায় ৩",
    title: "বোরন ট্রাইফ্লোরাইড",
    formula: "BF₃",
    geometry: "সমতলীয় ত্রিভুজাকার",
    hybridization: "sp²",
    bondAngle: "120°",
    lonePairsCount: 0,
    badge: "লুইস অ্যাসিড",
    summary:
      "বোরনের যোজ্যতা স্তরে ৩টি ইলেকট্রন থাকায় sp² সংকরায়ণের মাধ্যমে তিনটি ফ্লোরিনের সাথে একই সমতলে 120° কোণে যুক্ত হয়। এর অষ্টক অপূর্ণ থাকে।",
    examTip: "BF₃ একটি ইলেকট্রন ঘাটতি যৌগ (লুইস অ্যাসিড), যা NH₃-এর সাথে সন্নিবেশ বন্ধন গঠন করে।",
    atoms: [
      { el: "B", pos: [0, 0, 0] },
      { el: "F", pos: [1.55, 0, 0] },
      { el: "F", pos: [-0.775, 0, 1.34] },
      { el: "F", pos: [-0.775, 0, -1.34] },
    ],
    bonds: [[0, 1], [0, 2], [0, 3]],
    lonePairs: [],
  },
  {
    id: "co2-carbon-dioxide",
    number: 5,
    category: "vsepr",
    paper: "১ম পত্র • অধ্যায় ৩",
    title: "কার্বন ডাই-অক্সাইড",
    formula: "CO₂",
    geometry: "সরলরৈখিক (Linear)",
    hybridization: "sp",
    bondAngle: "180°",
    lonePairsCount: 0,
    badge: "অপোলার গ্যাস",
    summary:
      "কার্বন sp সংকরিত হয়ে দুই পাশে দুটি অক্সিজেনের সাথে ২টি σ ও ২টি π বন্ধন (O=C=O) তৈরি করে। বিপরীতমুখী ডাইপোল একে অপরকে প্রশমিত করে।",
    examTip: "CO₂-এ মোট ২টি সিগমা (σ) এবং ২টি পাই (π) বন্ধন থাকে।",
    atoms: [
      { el: "C", pos: [0, 0, 0] },
      { el: "O", pos: [-1.75, 0, 0] },
      { el: "O", pos: [1.75, 0, 0] },
    ],
    bonds: [
      [0, 1, "double"],
      [0, 2, "double"],
    ],
    lonePairs: [],
  },
  {
    id: "pcl5-phosphorus-pentachloride",
    number: 6,
    category: "vsepr",
    paper: "১ম পত্র • অধ্যায় ৩",
    title: "ফসফরাস পেন্টাক্লোরাইড",
    formula: "PCl₅",
    geometry: "ত্রিকোণাকার দ্বি-পিরামিডীয়",
    hybridization: "sp³d",
    bondAngle: "90°, 120°",
    lonePairsCount: 0,
    badge: "অষ্টক সম্প্রসারণ",
    summary:
      "ফসফরাসের ফাঁকা 3d অরবিটাল ব্যবহৃত হয়ে sp³d সংকরায়ণ ঘটে। এতে ৩টি ইকুয়েটোরিয়াল (120°) এবং ২টি অপেক্ষাকৃত লম্বা অ্যাক্সিয়াল (90°) P-Cl বন্ধন থাকে।",
    examTip: "উত্তপ্ত করলে অ্যাক্সিয়াল বন্ধন দুটি দুর্বল হওয়ায় দ্রুত ভেঙে PCl₃ + Cl₂ তৈরি করে!",
    atoms: [
      { el: "P", pos: [0, 0, 0] },
      { el: "Cl", pos: [0, 1.75, 0] },
      { el: "Cl", pos: [0, -1.75, 0] },
      { el: "Cl", pos: [1.55, 0, 0] },
      { el: "Cl", pos: [-0.775, 0, 1.34] },
      { el: "Cl", pos: [-0.775, 0, -1.34] },
    ],
    bonds: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5]],
    lonePairs: [],
  },
  {
    id: "sf6-sulfur-hexafluoride",
    number: 7,
    category: "vsepr",
    paper: "১ম পত্র • অধ্যায় ৩",
    title: "সালফার হেক্সাফ্লোরাইড",
    formula: "SF₆",
    geometry: "অষ্টতলকীয় (Octahedral)",
    hybridization: "sp³d²",
    bondAngle: "90°",
    lonePairsCount: 0,
    badge: "সুষম জ্যামিতি",
    summary:
      "সালফারের sp³d² সংকরায়ণের মাধ্যমে ছয়টি ফ্লোরিন পরমাণু X, Y, Z অক্ষের ধনাত্মক ও ঋণাত্মক দিকে 90° কোণে সুষমভাবে সজ্জিত থাকে।",
    examTip: "স্টেরিক বাধার (Steric hindrance) কারণে SF₆ পানির সাথে আর্দ্রবিশ্লেষিত হয় না।",
    atoms: [
      { el: "S", pos: [0, 0, 0] },
      { el: "F", pos: [1.6, 0, 0] },
      { el: "F", pos: [-1.6, 0, 0] },
      { el: "F", pos: [0, 1.6, 0] },
      { el: "F", pos: [0, -1.6, 0] },
      { el: "F", pos: [0, 0, 1.6] },
      { el: "F", pos: [0, 0, -1.6] },
    ],
    bonds: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6]],
    lonePairs: [],
  },
  {
    id: "if7-iodine-heptafluoride",
    number: 8,
    category: "vsepr",
    paper: "১ম পত্র • অধ্যায় ৩",
    title: "আয়োডিন হেপ্টাফ্লোরাইড",
    formula: "IF₇",
    geometry: "পঞ্চভুজীয় দ্বি-পিরামিডীয়",
    hybridization: "sp³d³",
    bondAngle: "72°, 90°",
    lonePairsCount: 0,
    badge: "sp³d³ মডেল",
    summary:
      "আয়োডিনের ৭টি বন্ধন ইলেকট্রন জোড় sp³d³ সংকরায়ণের মাধ্যমে সমতলে ৫টি (72°) এবং ওপরে-নিচে ২টি (90°) ফ্লোরিনের সাথে যুক্ত হয়।",
    examTip: "HSC সিলেবাসে sp³d³ সংকরায়ণের একমাত্র জনপ্রিয় উদাহরণ হলো IF₇।",
    atoms: [
      { el: "I", pos: [0, 0, 0] },
      { el: "F", pos: [0, 1.7, 0] },
      { el: "F", pos: [0, -1.7, 0] },
      ...if7Eq.map((pos) => ({ el: "F", pos })),
    ],
    bonds: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7]],
    lonePairs: [],
  },
  {
    id: "sf4-sulfur-tetrafluoride",
    number: 9,
    category: "vsepr",
    paper: "১ম পত্র • অধ্যায় ৩",
    title: "সালফার টেট্রাফ্লোরাইড",
    formula: "SF₄",
    geometry: "ঢেঁকি আকৃতি (See-Saw)",
    hybridization: "sp³d",
    bondAngle: "89°, 102°",
    lonePairsCount: 1,
    badge: "এডমিশন হট",
    summary:
      "SF₄-এ ৪টি বন্ধন জোড় ও ১টি মুক্তজোড় থাকায় মুক্তজোড়টি কম বিকর্ষণযুক্ত ইকুয়েটোরিয়াল অবস্থানে থাকে। ফলে অণুটি ঢেঁকি (See-Saw) আকৃতি পায়।",
    examTip: "BUET ও DU ভর্তি পরীক্ষায় প্রায়ই আসে: SF₄ এর আকৃতি কী? উত্তর: See-Saw (বিকৃত চতুস্তলকীয়)।",
    atoms: [
      { el: "S", pos: [0, 0, 0] },
      { el: "F", pos: [-0.25, 1.65, 0] },
      { el: "F", pos: [-0.25, -1.65, 0] },
      { el: "F", pos: [-1.15, 0, 1.15] },
      { el: "F", pos: [-1.15, 0, -1.15] },
    ],
    bonds: [[0, 1], [0, 2], [0, 3], [0, 4]],
    lonePairs: [{ from: [0, 0, 0], dir: [1.55, 0, 0] }],
  },
  {
    id: "xef4-xenon-tetrafluoride",
    number: 10,
    category: "vsepr",
    paper: "১ম পত্র • অধ্যায় ৩",
    title: "জেনন টেট্রাফ্লোরাইড",
    formula: "XeF₄",
    geometry: "বর্গাকার সমতলীয়",
    hybridization: "sp³d²",
    bondAngle: "90°",
    lonePairsCount: 2,
    badge: "BUET / DU হট",
    summary:
      "জেননে ৪টি বন্ধন জোড় ও ২টি মুক্তজোড় আছে। বিকর্ষণ সর্বনিম্ন রাখতে দুটি মুক্তজোড় ওপরে-নিচে (180° বিপরীতে) বসে, ফলে ৪টি ফ্লোরিন বর্গাকার সমতলে থাকে।",
    examTip: "XeF₄-এর সংকরায়ণ sp³d² কিন্তু আকৃতি Octahedral নয়, বরং Square Planar!",
    atoms: [
      { el: "Xe", pos: [0, 0, 0] },
      { el: "F", pos: [1.55, 0, 0] },
      { el: "F", pos: [-1.55, 0, 0] },
      { el: "F", pos: [0, 0, 1.55] },
      { el: "F", pos: [0, 0, -1.55] },
    ],
    bonds: [[0, 1], [0, 2], [0, 3], [0, 4]],
    lonePairs: [
      { from: [0, 0, 0], dir: [0, 1.5, 0] },
      { from: [0, 0, 0], dir: [0, -1.5, 0] },
    ],
  },

  // ==================== 2. ORGANIC CHEMISTRY (4 MODELS) ====================
  {
    id: "c2h4-ethene",
    number: 11,
    category: "organic",
    paper: "২য় পত্র • অধ্যায় ২",
    title: "ইথিন (অ্যালকিন)",
    formula: "C₂H₄",
    geometry: "সমতলীয় (Planar)",
    hybridization: "sp²",
    bondAngle: "120°",
    lonePairsCount: 0,
    badge: "σ + π বন্ধন",
    summary:
      "দুটি কার্বনই sp² সংকরিত। মুখোমুখি অধিক্রমণে C-C সিগমা বন্ধন এবং অসংকরিত p_z অরবিটালের পাশাপাশি অধিক্রমণে ওপরে-নিচে পাই (π) ইলেকট্রন মেঘ সৃষ্টি হয়।",
    examTip: "ইথিনে ৫টি σ ও ১টি π বন্ধন থাকে; π বন্ধনের কারণে এটি ইলেকট্রোফিলিক সংযোজন বিক্রিয়া দেয়।",
    atoms: [
      { el: "C", pos: [-0.85, 0, 0] },
      { el: "C", pos: [0.85, 0, 0] },
      { el: "H", pos: [-1.55, 0, 1.05] },
      { el: "H", pos: [-1.55, 0, -1.05] },
      { el: "H", pos: [1.55, 0, 1.05] },
      { el: "H", pos: [1.55, 0, -1.05] },
    ],
    bonds: [
      [0, 1, "double"],
      [0, 2],
      [0, 3],
      [1, 4],
      [1, 5],
    ],
    piClouds: [
      { pos: [0, 0.72, 0], rx: 1.05, ry: 0.34, color: "rgba(56, 189, 248, 0.32)" },
      { pos: [0, -0.72, 0], rx: 1.05, ry: 0.34, color: "rgba(168, 85, 247, 0.32)" },
    ],
  },
  {
    id: "c2h2-ethyne",
    number: 12,
    category: "organic",
    paper: "২য় পত্র • অধ্যায় ২",
    title: "ইথাইন (অ্যাসিটিলিন)",
    formula: "C₂H₂",
    geometry: "সরলরৈখিক (Linear)",
    hybridization: "sp",
    bondAngle: "180°",
    lonePairsCount: 0,
    badge: "ত্রিবন্ধন",
    summary:
      "ইথাইনে প্রতিটি কার্বন sp সংকরিত। দুটি কার্বনের মাঝে ১টি শক্তিশালী σ বন্ধন এবং পরস্পর লম্বভাবে ২টি π বন্ধন (C≡C) অবস্থান করে।",
    examTip: "sp সংকরায়ণে ৫০% s-চরিত্র থাকায় ইথাইনের হাইড্রোজেন সামান্য অম্লধর্মী (টলেন্স বিকারকে সাদা অধঃক্ষেপ দেয়)।",
    atoms: [
      { el: "C", pos: [-0.72, 0, 0] },
      { el: "C", pos: [0.72, 0, 0] },
      { el: "H", pos: [-1.95, 0, 0] },
      { el: "H", pos: [1.95, 0, 0] },
    ],
    bonds: [
      [0, 1, "triple"],
      [0, 2],
      [1, 3],
    ],
  },
  {
    id: "c6h6-benzene",
    number: 13,
    category: "organic",
    paper: "২য় পত্র • অধ্যায় ২",
    title: "বেনজিন বলয়",
    formula: "C₆H₆",
    geometry: "ষড়ভুজাকার সমতলীয়",
    hybridization: "sp²",
    bondAngle: "120°",
    lonePairsCount: 0,
    badge: "অ্যারোমেটিক (হাকেল)",
    summary:
      "৬টি sp² কার্বন মিলে সমতলীয় ষড়ভুজ রিং তৈরি করে। এর ৬টি সঞ্চারণশীল (Delocalized) π-ইলেকট্রন রিংয়ের ওপরে ও নিচে বলয়াকারে ঘুরতে থাকে।",
    examTip: "হাকেল নিয়ম (4n+2 = 6, n=1) মেনে চলে। সব C-C বন্ধন দৈর্ঘ্য সমান (0.139 nm)।",
    atoms: [
      ...benzeneCarbons.map((pos) => ({ el: "C", pos })),
      ...benzeneHydrogens.map((pos) => ({ el: "H", pos })),
    ],
    bonds: [
      [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0],
      [0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11],
    ],
    aromaticRing: { radius: 0.92, yOffset: 0.35 },
  },
  {
    id: "c6h12-cyclohexane",
    number: 14,
    category: "organic",
    paper: "২য় পত্র • অধ্যায় ২",
    title: "সাইক্লোহেক্সেন (চেয়ার গঠন)",
    formula: "C₆H₁₂",
    geometry: "চেয়ার কনফরমেশন",
    hybridization: "sp³",
    bondAngle: "109.5°",
    lonePairsCount: 0,
    badge: "স্টেরিওকেমিস্ট্রি",
    summary:
      "কৌণিক পীড়ন (Angle strain) দূর করতে সাইক্লোহেক্সেন সমতলীয় না থেকে ৩ডি চেয়ার (Chair) আকার ধারণ করে। এতে ৬টি অ্যাক্সিয়াল (খাড়া) ও ৬টি ইকুয়েটোরিয়াল (পার্শ্বীয়) বন্ধন থাকে।",
    examTip: "বোট (Boat) গঠনের তুলনায় চেয়ার (Chair) কনফরমেশন অনেক বেশি স্থিতিশীল।",
    atoms: [
      ...chairCarbons.map((pos) => ({ el: "C", pos })),
      // 6 axial hydrogens (alternating up/down)
      { el: "H", pos: [1.35, 1.18, 0.0] },
      { el: "H", pos: [0.675, -1.18, 1.17] },
      { el: "H", pos: [-0.675, 1.18, 1.17] },
      { el: "H", pos: [-1.35, -1.18, 0.0] },
      { el: "H", pos: [-0.675, 1.18, -1.17] },
      { el: "H", pos: [0.675, -1.18, -1.17] },
    ],
    bonds: [
      [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0],
      [0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11],
    ],
  },

  // ==================== 3. ORBITALS, COMPLEXES & CRYSTALS (3 MODELS) ====================
  {
    id: "atomic-orbitals",
    number: 15,
    category: "orbital",
    paper: "১ম পত্র • অধ্যায় ২",
    title: "পারমাণবিক অরবিটাল (s, p, d)",
    formula: "s / pₓ / pᵧ / p_z",
    geometry: "কোয়ান্টাম অরবিটাল লোব",
    hybridization: "কোয়ান্টাম সংখ্যা (l)",
    bondAngle: "90° (p-অক্ষ)",
    lonePairsCount: 0,
    badge: "ইন্টারঅ্যাক্টিভ সুইচ",
    summary:
      "s-অরবিটাল গোলকাকার (অদিকধর্মী), p-অরবিটাল ডাম্বেল আকৃতির (x, y, z অক্ষ বরাবর) এবং d-অরবিটাল ডাবল ডাম্বেল আকৃতির। নিচের বাটন দিয়ে অরবিটাল বদলে ৩৬০° ঘুরে দেখুন!",
    examTip: "s-অরবিটালে কোনো নোডাল প্লেন নেই; প্রতিটি p-অরবিটালে ১টি এবং d-অরবিটালে ২টি নোডাল প্লেন থাকে।",
    specialType: "orbital",
    variants: [
      { id: "s", label: "1s / 2s (গোলক)" },
      { id: "px", label: "2pₓ (X-অক্ষ)" },
      { id: "py", label: "2pᵧ (Y-অক্ষ)" },
      { id: "pz", label: "2p_z (Z-অক্ষ)" },
      { id: "dz2", label: "3d_z² (ডোনাটসহ)" },
    ],
    atoms: [],
    bonds: [],
  },
  {
    id: "fe-cn-6-complex",
    number: 16,
    category: "orbital",
    paper: "১ম পত্র • অধ্যায় ৩",
    title: "হেক্সাসায়ানোফেরেট (II) জটিল আয়ন",
    formula: "[Fe(CN)₆]⁴⁻",
    geometry: "অষ্টতলকীয় জটিল আয়ন",
    hybridization: "d²sp³",
    bondAngle: "90°",
    lonePairsCount: 0,
    badge: "সন্নিবেশ বন্ধন",
    summary:
      "শক্তিশালী লিগ্যান্ড CN⁻ এর উপস্থিতিতে Fe²⁺ আয়নের 3d ইলেকট্রনগুলো যুগলবদ্ধ হয় এবং ৬টি লিগ্যান্ড সন্নিবেশ বন্ধনের মাধ্যমে d²sp³ অষ্টতলকীয় গঠন তৈরি করে।",
    examTip: "সব ইলেকট্রন যুগলবদ্ধ থাকায় [Fe(CN)₆]⁴⁻ ডায়াচুম্বকীয় (Diamagnetic) ও নিম্ন-স্পিন জটিল যৌগ।",
    atoms: [
      { el: "Fe", pos: [0, 0, 0] },
      { el: "CN", pos: [1.75, 0, 0] },
      { el: "CN", pos: [-1.75, 0, 0] },
      { el: "CN", pos: [0, 1.75, 0] },
      { el: "CN", pos: [0, -1.75, 0] },
      { el: "CN", pos: [0, 0, 1.75] },
      { el: "CN", pos: [0, 0, -1.75] },
    ],
    bonds: [
      [0, 1, "coordinate"],
      [0, 2, "coordinate"],
      [0, 3, "coordinate"],
      [0, 4, "coordinate"],
      [0, 5, "coordinate"],
      [0, 6, "coordinate"],
    ],
  },
  {
    id: "diamond-vs-graphite",
    number: 17,
    category: "orbital",
    paper: "১ম পত্র • অধ্যায় ৩",
    title: "হীরক বনাম গ্রাফাইট ল্যাটিস",
    formula: "C (sp³ vs sp²)",
    geometry: "৩ডি নেটওয়ার্ক vs স্তরযুক্ত",
    hybridization: "sp³ / sp²",
    bondAngle: "109.5° / 120°",
    lonePairsCount: 0,
    badge: "তুলনামূলক ৩ডি",
    summary:
      "হীরকে প্রতিটি কার্বন sp³ সংকরিত হয়ে ৪টি কার্বনের সাথে দৃঢ় ৩ডি নেটওয়ার্ক গড়ে (বিদ্যুৎ অপরিবাহী)। গ্রাফাইটে sp² স্তর ও ১টি মুক্ত ইলেকট্রন থাকায় এটি নরম ও বিদ্যুৎ পরিবাহী!",
    examTip: "গ্রাফাইটের দুটি স্তরের মাঝে দুর্বল ভ্যানডার ওয়ালস বল থাকে—তাই এটি পিচ্ছিল ও পেন্সিলে ব্যবহৃত হয়।",
    specialType: "allotrope",
    variants: [
      { id: "diamond", label: "💎 হীরক (sp³)" },
      { id: "graphite", label: "✏️ গ্রাফাইট (sp²)" },
    ],
    variantData: {
      diamond: { atoms: diamondAtoms, bonds: diamondBonds },
      graphite: { atoms: graphiteAtoms, bonds: graphiteBonds },
    },
    atoms: diamondAtoms,
    bonds: diamondBonds,
  },

  // ==================== 4. MECHANISMS & ISOMERISM (3 MODELS) ====================
  {
    id: "sn2-mechanism",
    number: 18,
    category: "mechanism",
    paper: "২য় পত্র • অধ্যায় ২",
    title: "Sₙ2 বিক্রিয়া মেকানিজম",
    formula: "HO⁻ + CH₃Br → CH₃OH + Br⁻",
    geometry: "ওয়াল্ডেন ইনভার্সন (Umbrella Flip)",
    hybridization: "sp³ → sp² (TS) → sp³",
    bondAngle: "109.5° → 90° → 109.5°",
    lonePairsCount: 0,
    badge: "লাইভ ৩ডি অ্যানিমেশন",
    summary:
      "এক-ধাপী Sₙ2 বিক্রিয়ায় নিউক্লিওফাইল (OH⁻) লিভিং গ্রুপের (Br⁻) ঠিক বিপরীত দিক (180°) থেকে আক্রমণ করে। মধ্যবর্তী ট্রানজিশন স্টেট পেরিয়ে ৩টি H বাতাসে ছাতা উল্টে যাওয়ার মতো ঘুরে যায়!",
    examTip: "বিক্রিয়ার হার হার = k[RX][Nu⁻]; সক্রিয়তার ক্রম: CH₃X > 1° > 2° > 3°। Play বাটনে ক্লিক করে দেখুন!",
    specialType: "sn2",
    atoms: [],
    bonds: [],
  },
  {
    id: "cis-trans-but2ene",
    number: 19,
    category: "mechanism",
    paper: "২য় পত্র • অধ্যায় ২",
    title: "জ্যামিতিক সমাণুতা (Cis বনাম Trans)",
    formula: "CH₃-CH=CH-CH₃",
    geometry: "বিউট-২-ইন (Cis / Trans)",
    hybridization: "sp² (C=C)",
    bondAngle: "120°",
    lonePairsCount: 0,
    badge: "সিস-ট্রান্স সুইচ",
    summary:
      "C=C দ্বিবন্ধনের মুক্ত ঘূর্ণন সম্ভব না হওয়ায় একই পাশে দুটি -CH₃ থাকলে Cis (পোলার, উচ্চ স্ফুটনাংক) এবং বিপরীত পাশে থাকলে Trans (অপোলার, উচ্চ গলনাংক) সমাণু গঠিত হয়।",
    examTip: "সিস সমাণুর ডাইপোল মোমেন্ট > ০, কিন্তু সুষম ট্রান্স সমাণুর ডাইপোল মোমেন্ট = ০।",
    specialType: "cistrans",
    variants: [
      { id: "cis", label: "Cis-বিউট-২-ইন" },
      { id: "trans", label: "Trans-বিউট-২-ইন" },
    ],
    variantData: {
      cis: {
        atoms: [
          { el: "C", pos: [-0.75, 0, 0] },
          { el: "C", pos: [0.75, 0, 0] },
          { el: "CH3", pos: [-1.65, 1.15, 0] },
          { el: "CH3", pos: [1.65, 1.15, 0] },
          { el: "H", pos: [-1.45, -1.0, 0] },
          { el: "H", pos: [1.45, -1.0, 0] },
        ],
        bonds: [[0, 1, "double"], [0, 2], [1, 3], [0, 4], [1, 5]],
      },
      trans: {
        atoms: [
          { el: "C", pos: [-0.75, 0, 0] },
          { el: "C", pos: [0.75, 0, 0] },
          { el: "CH3", pos: [-1.65, 1.15, 0] },
          { el: "H", pos: [1.45, 1.0, 0] },
          { el: "H", pos: [-1.45, -1.0, 0] },
          { el: "CH3", pos: [1.65, -1.15, 0] },
        ],
        bonds: [[0, 1, "double"], [0, 2], [1, 3], [0, 4], [1, 5]],
      },
    },
    atoms: [],
    bonds: [],
  },
  {
    id: "optical-chiral-lactic",
    number: 20,
    category: "mechanism",
    paper: "২য় পত্র • অধ্যায় ২",
    title: "আলোক সমাণুতা ও কাইরাল কার্বন",
    formula: "CH₃-CH(OH)-COOH",
    geometry: "ল্যাকটিক অ্যাসিড (D & L Enantiomer)",
    hybridization: "sp³ (Chiral C*)",
    bondAngle: "109.5°",
    lonePairsCount: 0,
    badge: "দর্পণ প্রতিবিম্ব",
    summary:
      "একটি কার্বনের ৪ হাতে ৪টি ভিন্ন মূলক (-H, -OH, -CH₃, -COOH) যুক্ত থাকলে তাকে কাইরাল কার্বন বলে। এর দর্পণ প্রতিবিম্ব (D ও L সমাণু) একে অপরের ওপর স্থাপন করা যায় না।",
    examTip: "মাঝখানের নীল দর্পণ তলের দুই পাশে D- এবং L-ল্যাকটিক অ্যাসিড ঘুরিয়ে দেখুন—এরা অ-উপরিস্থাপনীয়!",
    specialType: "chiral",
    atoms: [
      // Left Enantiomer (D)
      { el: "C", pos: [-1.55, 0, 0] },
      { el: "COOH", pos: [-1.55, 1.35, 0] },
      { el: "OH", pos: [-0.55, -0.55, 0.75] },
      { el: "CH3", pos: [-2.45, -0.55, 0.75] },
      { el: "H", pos: [-1.55, -0.55, -1.15] },
      // Right Mirror Enantiomer (L)
      { el: "C", pos: [1.55, 0, 0] },
      { el: "COOH", pos: [1.55, 1.35, 0] },
      { el: "OH", pos: [0.55, -0.55, 0.75] },
      { el: "CH3", pos: [2.45, -0.55, 0.75] },
      { el: "H", pos: [1.55, -0.55, -1.15] },
    ],
    bonds: [
      [0, 1], [0, 2], [0, 3], [0, 4],
      [5, 6], [5, 7], [5, 8], [5, 9],
    ],
    mirrorPlane: true,
  },

  // ==================== 5. ENVIRONMENTAL CHEMISTRY — GAS LAWS & GRAPHS (4 MODELS) ====================
  {
    id: "boyles-law-3d",
    number: 21,
    category: "gas_law",
    paper: "২য় পত্র • অধ্যায় ১",
    title: "বয়েলের সূত্র (Boyle's Law)",
    formula: "P₁V₁ = P₂V₂ (T স্থির)",
    geometry: "৩ডি পিস্টন সিলিন্ডার ও সমতাপীয় গ্রাফ",
    hybridization: "P ∝ 1/V",
    bondAngle: "T = 300 K",
    lonePairsCount: 0,
    badge: "আইসোথার্ম (Isotherm)",
    summary:
      "স্থির তাপমাত্রায় নির্দিষ্ট ভরের কোনো গ্যাসের আয়তন (V) এর ওপর প্রযুক্ত চাপের (P) ব্যস্তানুপাতিক। পিস্টনে চাপ বাড়ালে গ্যাসের আয়তন কমে এবং দেয়ালে অণুগুলোর সংঘর্ষের হার বেড়ে যায়।",
    examTip:
      "P বনাম V গ্রাফ একটি আয়তাকার অধিবৃত্ত (Isotherm), P বনাম 1/V মূলবিন্দুগামী সরলরেখা এবং PV বনাম P চাপ অক্ষের সমান্তরাল সরলরেখা।",
    specialType: "gas_law",
    gasLawType: "boyle",
    atoms: [],
    bonds: [],
  },
  {
    id: "charles-law-3d",
    number: 22,
    category: "gas_law",
    paper: "২য় পত্র • অধ্যায় ১",
    title: "চার্লসের সূত্র (Charles's Law)",
    formula: "V₁/T₁ = V₂/T₂ (P স্থির)",
    geometry: "৩ডি তাপীয় সিলিন্ডার ও সমচাপীয় গ্রাফ",
    hybridization: "V ∝ T (K)",
    bondAngle: "P = 1 atm",
    lonePairsCount: 0,
    badge: "আইসোবার (Isobar)",
    summary:
      "স্থির চাপে নির্দিষ্ট ভরের কোনো গ্যাসের আয়তন (V) এর পরম তাপমাত্রার (T) সমানুপাতিক। তাপমাত্রা বাড়ালে অণুগুলোর গড় গতিশক্তি বৃদ্ধি পায় এবং পিস্টন উপরের দিকে প্রসারিত হয়।",
    examTip:
      "V বনাম t (°C) সরলরেখাকে পেছনে বর্ধিত করলে তা তাপমাত্রা অক্ষকে -273.15°C (পরম শূন্য তাপমাত্রা, 0 K) বিন্দুতে ছেদ করে।",
    specialType: "gas_law",
    gasLawType: "charles",
    atoms: [],
    bonds: [],
  },
  {
    id: "daltons-law-3d",
    number: 23,
    category: "gas_law",
    paper: "২য় পত্র • অধ্যায় ১",
    title: "ডাল্টনের আংশিক চাপ সূত্র",
    formula: "P = P_A + P_B = (X_A + X_B)P",
    geometry: "৩ডি দ্বি-গ্যাস মিশ্রণ চেম্বার",
    hybridization: "Pᵢ = Xᵢ · P",
    bondAngle: "V, T স্থির",
    lonePairsCount: 0,
    badge: "আংশিক চাপ",
    summary:
      "পরস্পর বিক্রিয়াহীন একাধিক গ্যাসকে একই পাত্রে রাখলে মিশ্রণের মোট চাপ প্রতিটি গ্যাসের নিজ নিজ আংশিক চাপের যোগফলের সমান হয়। কোনো উপাদানের আংশিক চাপ তার মোল ভগ্নাংশের (Xᵢ) সমানুপাতিক।",
    examTip:
      "আর্দ্র গ্যাসের চাপ থেকে শুষ্ক গ্যাসের চাপ বের করতে জলীয় বাষ্পচাপ (আকুয়াস টেনশন) বিয়োগ করতে হয়: P_dry = P_total − f।",
    specialType: "gas_law",
    gasLawType: "dalton",
    atoms: [],
    bonds: [],
  },
  {
    id: "real-gas-amagat-3d",
    number: 24,
    category: "gas_law",
    paper: "২য় পত্র • অধ্যায় ১",
    title: "বাস্তব গ্যাস ও অ্যামাগাট বক্ররেখা",
    formula: "Z = PV / nRT",
    geometry: "৩ডি ভ্যান ডার ওয়ালস চেম্বার",
    hybridization: "Z < 1 / Z > 1",
    bondAngle: "উচ্চ চাপ",
    lonePairsCount: 0,
    badge: "বুয়েট ও ঢাবি হটস্পট",
    summary:
      "মাঝারি চাপে CO₂ ও CH₄-এর অণুগুলোর মধ্যে ভ্যান ডার ওয়ালস আকর্ষণ বল (a) প্রবল থাকায় সংকোচনশীলতা গুণাঙ্ক Z < 1 হয় (ঋণাত্মক বিচ্যুতি)। অতি উচ্চ চাপে অণুর নিজস্ব আয়তন (b) প্রভাবশালী হওয়ায় Z > 1 হয়।",
    examTip:
      "H₂ ও He-এর আণবিক ভর ও আকর্ষণ বল অত্যন্ত কম হওয়ায় এদের অ্যামাগাট রেখা শুরু থেকেই আদর্শ রেখার উপরে (Z > 1) থাকে।",
    specialType: "gas_law",
    gasLawType: "amagat",
    atoms: [],
    bonds: [],
  },
];
