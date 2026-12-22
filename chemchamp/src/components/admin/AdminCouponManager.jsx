import React, { useState, useEffect, useMemo } from "react";
import { db } from "../../services/firebase";
import {
  collection,
  getDocs,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import {
  Ticket,
  Plus,
  Copy,
  Check,
  Trash2,
  RefreshCw,
  Sparkles,
  Calendar,
  Users,
  Search,
  X,
} from "lucide-react";
import { SkeletonList } from "../common/SkeletonLoader";
import { useAdminToast } from "./AdminUxContext";
import { logAdminAction } from "../../services/adminAuditService";

function generateRandomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 5; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `CHEM-${suffix}`;
}

export default function AdminCouponManager() {
  const toast = useAdminToast();
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copiedCode, setCopiedCode] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Form state
  const [code, setCode] = useState(() => generateRandomCode());
  const [rewardType, setRewardType] = useState("pro_days"); // pro_days | discount
  const [rewardValue, setRewardValue] = useState(30);
  const [maxUses, setMaxUses] = useState(50);
  const [expiresAt, setExpiresAt] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split("T")[0];
  });
  const [note, setNote] = useState("");

  const fetchCoupons = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, "coupons"));
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
      setCoupons(list);
    } catch (err) {
      console.error("Fetch coupons error:", err);
      toast.error("কুপন তালিকা লোড করতে সমস্যা হয়েছে।");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase().replace(/\s+/g, "");
    if (!cleanCode) {
      toast.error("কুপন কোড লিখুন।");
      return;
    }

    setSaving(true);
    try {
      const id = cleanCode;
      const payload = {
        code: cleanCode,
        rewardType,
        rewardValue: Number(rewardValue) || 1,
        maxUses: Number(maxUses) || 1,
        usedCount: 0,
        expiresAt: expiresAt || "",
        note: note.trim(),
        isActive: true,
        createdAt: serverTimestamp(),
      };

      await setDoc(doc(db, "coupons", id), payload, { merge: true });
      await logAdminAction(
        "COUPON_CREATED",
        cleanCode,
        rewardType === "pro_days" ? `${rewardValue} দিন ফ্রি PRO` : `${rewardValue}% ডিসকাউন্ট`
      );
      toast.success(`কুপন "${cleanCode}" তৈরি হয়েছে!`);
      setCode(generateRandomCode());
      setNote("");
      fetchCoupons();
    } catch (err) {
      toast.error("কুপন সেভ ব্যর্থ: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item) => {
    const next = !item.isActive;
    setCoupons((prev) => prev.map((c) => (c.id === item.id ? { ...c, isActive: next } : c)));
    try {
      await updateDoc(doc(db, "coupons", item.id), { isActive: next });
      toast.success(next ? `"${item.code}" সক্রিয় করা হয়েছে।` : `"${item.code}" বন্ধ করা হয়েছে।`);
    } catch (err) {
      toast.error("আপডেট ব্যর্থ: " + err.message);
      fetchCoupons();
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`কুপন "${item.code}" মুছে ফেলতে চান?`)) return;
    try {
      await deleteDoc(doc(db, "coupons", item.id));
      await logAdminAction("COUPON_DELETED", item.code, item.note || "");
      setCoupons((prev) => prev.filter((c) => c.id !== item.id));
      toast.success("কুপন মুছে ফেলা হয়েছে।");
    } catch (err) {
      toast.error("ডিলিট ব্যর্থ: " + err.message);
    }
  };

  const handleCopy = (val) => {
    navigator.clipboard.writeText(val);
    setCopiedCode(val);
    toast.success(`"${val}" কপি হয়েছে!`);
    window.setTimeout(() => setCopiedCode(""), 1800);
  };

  const filteredCoupons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return coupons;
    return coupons.filter(
      (c) =>
        (c.code || "").toLowerCase().includes(q) ||
        (c.note || "").toLowerCase().includes(q)
    );
  }, [coupons, searchQuery]);

  const activeCount = coupons.filter((c) => c.isActive).length;
  const totalRedeemed = coupons.reduce((sum, c) => sum + (Number(c.usedCount) || 0), 0);

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Header */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Ticket className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-white">
              PRO কুপন ও অ্যাক্সেস কোড ম্যানেজার
            </h2>
            <p className="text-xs text-slate-400">
              প্রোমো কোড, ফ্রি PRO অ্যাক্সেস ও মেয়াদ নিয়ন্ত্রণ করুন
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-emerald-400 font-bold font-mono">
            সক্রিয়: {activeCount}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-amber-400 font-bold font-mono">
            ব্যবহৃত: {totalRedeemed}
          </span>
          <button
            type="button"
            onClick={fetchCoupons}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
            title="রিফ্রেশ"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-amber-400" : ""}`} />
          </button>
        </div>
      </div>

      {/* Create Coupon Form */}
      <form
        onSubmit={handleCreateCoupon}
        className="p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4"
      >
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Plus className="w-4 h-4 text-amber-400" />
          <span>নতুন কুপন / অ্যাক্সেস কোড তৈরি করুন</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">কুপন কোড *</label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="HSC26PRO"
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-amber-300 font-mono font-bold uppercase focus:outline-none focus:border-amber-500"
              />
              <button
                type="button"
                onClick={() => setCode(generateRandomCode())}
                title="র‍্যান্ডম কোড"
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700"
              >
                <Sparkles className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">সুবিধার ধরন</label>
            <select
              value={rewardType}
              onChange={(e) => setRewardType(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
            >
              <option value="pro_days">ফ্রি PRO অ্যাক্সেস (দিন)</option>
              <option value="discount">ডিসকাউন্ট (%)</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">
              {rewardType === "pro_days" ? "মেয়াদ (দিন)" : "ডিসকাউন্ট (%)"}
            </label>
            <input
              type="number"
              min="1"
              max={rewardType === "discount" ? 100 : 365}
              value={rewardValue}
              onChange={(e) => setRewardValue(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">সর্বোচ্চ ব্যবহার লিমিট</label>
            <input
              type="number"
              min="1"
              max="10000"
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs items-end">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">মেয়াদ শেষের তারিখ</label>
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">নোট / ক্যাম্পেইন নাম (ঐচ্ছিক)</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="যেমন: HSC-26 ঈদ অফার / কলেজ অ্যাম্বাসেডর"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? "তৈরি হচ্ছে..." : "কুপন তৈরি করুন"}</span>
          </button>
        </div>
      </form>

      {/* Coupon List */}
      <div className="space-y-3">
        {coupons.length > 0 && (
          <div className="relative max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="কুপন কোড বা ক্যাম্পেইন খুঁজুন..."
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-8 pr-8 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {loading ? (
          <SkeletonList count={4} />
        ) : filteredCoupons.length === 0 ? (
          <div className="py-12 text-center bg-slate-900/60 rounded-2xl border border-slate-800 text-xs text-slate-400">
            এখনো কোনো কুপন তৈরি করা হয়নি। উপরে নতুন কুপন তৈরি করুন।
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredCoupons.map((c) => {
              const isExpired = c.expiresAt && new Date(c.expiresAt) < new Date();
              return (
                <div
                  key={c.id}
                  className={`p-4 rounded-2xl bg-slate-900 border space-y-3 ${
                    c.isActive && !isExpired ? "border-amber-500/30" : "border-slate-800 opacity-75"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopy(c.code)}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-300 font-mono font-black text-sm hover:bg-amber-500/25"
                      title="কপি করুন"
                    >
                      <span>{c.code}</span>
                      {copiedCode === c.code ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(c)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                          c.isActive
                            ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                            : "bg-slate-800 text-slate-400 border-slate-700"
                        }`}
                      >
                        {c.isActive ? "চালু" : "বন্ধ"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(c)}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400"
                        title="মুছে ফেলুন"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded bg-teal-500/10 text-teal-300 border border-teal-500/25 font-bold">
                      {c.rewardType === "pro_days"
                        ? `⭐ ${c.rewardValue} দিন ফ্রি PRO`
                        : `💸 ${c.rewardValue}% ডিসকাউন্ট`}
                    </span>
                    <span className="text-slate-400 flex items-center gap-1 font-mono">
                      <Users className="w-3 h-3" /> {c.usedCount || 0}/{c.maxUses || "∞"}
                    </span>
                    {c.expiresAt && (
                      <span
                        className={`flex items-center gap-1 font-mono ${
                          isExpired ? "text-rose-400 font-bold" : "text-slate-400"
                        }`}
                      >
                        <Calendar className="w-3 h-3" /> {c.expiresAt}
                      </span>
                    )}
                  </div>

                  {c.note && <p className="text-xs text-slate-400">{c.note}</p>}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
