import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Settings,
  Save,
  RefreshCw,
  Wrench,
  Mail,
  MessageCircle,
  Globe,
  Gift,
  Sparkles,
  Database,
  Crown,
  Sliders,
  AlertTriangle,
  CheckCircle2,
  Bot,
} from "lucide-react";
import {
  siteSettingsService,
  DEFAULT_SITE_SETTINGS,
} from "../../services/siteSettingsService";
import { featureFlagService, DEFAULT_FLAGS } from "../../services/featureFlagService";
import { contentVersionService } from "../../services/contentVersionService";
import { logAdminAction } from "../../services/adminAuditService";
import { useAdminToast } from "./AdminUxContext";

export default function AdminSettingsManager() {
  const toast = useAdminToast();
  const [settings, setSettings] = useState(() => siteSettingsService.getLocalSettings());
  const [flags, setFlags] = useState(() => featureFlagService.getFlagsSync());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [bumpingDomain, setBumpingDomain] = useState("");

  const loadAll = async (force = false) => {
    setLoading(true);
    try {
      const [remoteSettings, remoteFlags] = await Promise.all([
        siteSettingsService.getSettings(force),
        featureFlagService.getFlags(),
      ]);
      setSettings({ ...DEFAULT_SITE_SETTINGS, ...(remoteSettings || {}) });
      setFlags({ ...DEFAULT_FLAGS, ...(remoteFlags || {}) });
    } catch (err) {
      toast.error("সেটিংস লোড করতে সমস্যা হয়েছে: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      siteSettingsService.getSettings(true),
      featureFlagService.getFlags(),
    ])
      .then(([remoteSettings, remoteFlags]) => {
        if (!active) return;
        setSettings({ ...DEFAULT_SITE_SETTINGS, ...(remoteSettings || {}) });
        setFlags({ ...DEFAULT_FLAGS, ...(remoteFlags || {}) });
      })
      .catch((err) => {
        if (active) toast.error("সেটিংস লোড করতে সমস্যা হয়েছে: " + err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveSettings = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      const saved = await siteSettingsService.saveSettings(settings);
      setSettings(saved);
      await logAdminAction(
        "SITE_SETTINGS_UPDATED",
        "site_settings",
        `Maintenance: ${saved.maintenanceMode ? "ON" : "OFF"} | Referral: ${
          saved.referralEnabled ? `+${saved.referralBonusDays}d` : "OFF"
        } | AI Tutor: ${
          saved.aiTutorEnabled ? `ON (Free:${saved.aiFreeDailyLimit}, PRO:${saved.aiProDailyLimit})` : "OFF"
        }`
      );
      toast.success("সিস্টেম সেটিংস সফলভাবে সেভ হয়েছে!");
    } catch (err) {
      toast.error("সেটিংস সেভ করতে সমস্যা: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFlag = async (key) => {
    const nextVal = !flags[key];
    setFlags((prev) => ({ ...prev, [key]: nextVal }));
    try {
      await featureFlagService.updateFlag(key, nextVal);
      await logAdminAction("FEATURE_FLAG_UPDATED", key, `${key} -> ${String(nextVal)}`);
      toast.success("ফিচার ফ্ল্যাগ আপডেট হয়েছে!");
    } catch (err) {
      setFlags((prev) => ({ ...prev, [key]: !nextVal }));
      toast.error("ফিচার ফ্ল্যাগ আপডেট ব্যর্থ: " + err.message);
    }
  };

  const handleBumpCache = async (domain, label) => {
    setBumpingDomain(domain);
    try {
      const nextVer = await contentVersionService.bumpVersion(domain);
      await logAdminAction("CACHE_BUMP", domain, `${label} -> v${nextVer || "updated"}`);
      toast.success(`${label} ক্যাশ ভার্সন আপডেট হয়েছে! সব ইউজার নতুন ডেটা পাবে।`);
    } catch (err) {
      toast.error("ক্যাশ আপডেট করতে সমস্যা: " + err.message);
    } finally {
      setBumpingDomain("");
    }
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-[11px] font-black">
            <Settings className="w-3.5 h-3.5" />
            <span>সেন্ট্রাল সিস্টেম কন্ট্রোল</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white">অ্যাডমিন সিস্টেম সেটিংস</h1>
          <p className="text-xs text-slate-400">
            সাপোর্ট যোগাযোগ, মেইনটেন্যান্স মোড, রেফারেল প্রোগ্রাম, ফিচার ফ্ল্যাগ এবং গ্লোবাল ক্যাশ নিয়ন্ত্রণ করুন।
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => loadAll(true)}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>রিফ্রেশ</span>
          </button>
          <button
            type="button"
            onClick={handleSaveSettings}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md transition disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? "সেভ হচ্ছে..." : "সব সেটিংস সেভ করুন"}</span>
          </button>
        </div>
      </div>

      {/* Quick Shortcuts to Related Config Panels */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Link
          to="/admin/subscriptions?tab=plans"
          className="p-4 rounded-2xl bg-slate-900/80 hover:bg-slate-900 border border-slate-800 hover:border-amber-500/40 flex items-center justify-between gap-3 transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-black text-white">সাবস্ক্রিপশন, প্ল্যান ও bKash/Nagad</p>
              <p className="text-[11px] text-slate-400">ফ্রি লিমিট, দাম ও পেমেন্ট নম্বর পরিবর্তন করুন</p>
            </div>
          </div>
          <span className="text-xs font-bold text-amber-400">খুলুন →</span>
        </Link>

        <Link
          to="/admin/landing-manager"
          className="p-4 rounded-2xl bg-slate-900/80 hover:bg-slate-900 border border-slate-800 hover:border-emerald-500/40 flex items-center justify-between gap-3 transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-black text-white">হোম পেজ ও ল্যান্ডিং কন্ট্রোল</p>
              <p className="text-[11px] text-slate-400">হিরো ব্যানার, FAQ ও রিভিউ আপডেট করুন</p>
            </div>
          </div>
          <span className="text-xs font-bold text-emerald-400">খুলুন →</span>
        </Link>
      </div>

      <form onSubmit={handleSaveSettings} className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Card 1: Support & Contact Info */}
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <Mail className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-black text-white">সাপোর্ট ও যোগাযোগ তথ্য</h2>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                প্ল্যাটফর্মের নাম
              </label>
              <input
                type="text"
                value={settings.siteName}
                onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>অফিশিয়াল সাপোর্ট ইমেইল</span>
              </label>
              <input
                type="email"
                value={settings.supportEmail}
                onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                placeholder="support@chemchamp.com"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1 flex items-center gap-1.5">
                <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                <span>সাপোর্ট WhatsApp নম্বর (যেমন: 88017XXXXXXXX)</span>
              </label>
              <input
                type="text"
                value={settings.supportWhatsapp}
                onChange={(e) => setSettings({ ...settings, supportWhatsapp: e.target.value })}
                placeholder="88017XXXXXXXX"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-sky-400" />
                <span>Facebook পেজ / স্টুডেন্ট কমিউনিটি লিংক (ঐচ্ছিক)</span>
              </label>
              <input
                type="url"
                value={settings.facebookGroupUrl}
                onChange={(e) => setSettings({ ...settings, facebookGroupUrl: e.target.value })}
                placeholder="https://facebook.com/groups/..."
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-400"
              />
            </div>
          </div>
        </section>

        {/* Card 2: Maintenance Mode */}
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Wrench className="w-4 h-4 text-rose-400" />
              <h2 className="text-sm font-black text-white">জরুরি মেইনটেন্যান্স মোড</h2>
            </div>
            <button
              type="button"
              onClick={() =>
                setSettings((prev) => ({ ...prev, maintenanceMode: !prev.maintenanceMode }))
              }
              className={`px-3 py-1 rounded-full text-[11px] font-black border transition cursor-pointer ${
                settings.maintenanceMode
                  ? "bg-rose-500/20 border-rose-500/50 text-rose-300"
                  : "bg-slate-800 border-slate-700 text-slate-400"
              }`}
            >
              {settings.maintenanceMode ? "চালু আছে (ON)" : "বন্ধ আছে (OFF)"}
            </button>
          </div>

          {settings.maintenanceMode && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/35 text-xs text-rose-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>
                সেভ করলে সব সাধারণ শিক্ষার্থী মেইনটেন্যান্স স্ক্রিন দেখবে। অ্যাডমিনরা আগের মতোই প্যানেল ব্যবহার করতে পারবেন।
              </span>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-1">
              মেইনটেন্যান্স নোটিশ মেসেজ
            </label>
            <textarea
              rows={3}
              value={settings.maintenanceMessage}
              onChange={(e) => setSettings({ ...settings, maintenanceMessage: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-rose-400"
            />
          </div>

          {/* Referral Program Settings inside right column */}
          <div className="pt-3 border-t border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Gift className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-black text-white">বন্ধু রেফারেল প্রোগ্রাম</h3>
              </div>
              <button
                type="button"
                onClick={() =>
                  setSettings((prev) => ({ ...prev, referralEnabled: !prev.referralEnabled }))
                }
                className={`px-3 py-1 rounded-full text-[11px] font-black border transition cursor-pointer ${
                  settings.referralEnabled
                    ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                    : "bg-slate-800 border-slate-700 text-slate-400"
                }`}
              >
                {settings.referralEnabled ? "চালু (ON)" : "বন্ধ (OFF)"}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <label className="text-xs text-slate-300">
                রেফারেল বোনাস দিন (ক্রেতা ও রেফারার দুজনের জন্য)
              </label>
              <input
                type="number"
                min={1}
                max={90}
                value={settings.referralBonusDays}
                onChange={(e) =>
                  setSettings({ ...settings, referralBonusDays: Number(e.target.value) || 7 })
                }
                className="w-20 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-center text-amber-300 font-bold"
              />
            </div>
          </div>
        </section>
        {/* Card 3: AI Chemistry Tutor Controls */}
        <section className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-emerald-400" />
              <div>
                <h2 className="text-sm font-black text-white">AI কেমিস্ট্রি টিউটর (অন/অফ ও ডেইলি লিমিট কন্ট্রোল)</h2>
                <p className="text-[11px] text-slate-400">
                  এখান থেকে AI টিউটর লাইভ চালু বা "শীঘ্রই আসছে" মোডে রাখুন এবং ফ্রি/PRO দৈনিক কোটা নির্ধারণ করুন
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                setSettings((prev) => ({ ...prev, aiTutorEnabled: !prev.aiTutorEnabled }))
              }
              className={`px-3.5 py-1.5 rounded-full text-[11px] font-black border transition cursor-pointer ${
                settings.aiTutorEnabled
                  ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                  : "bg-amber-500/15 border-amber-500/40 text-amber-300"
              }`}
            >
              {settings.aiTutorEnabled ? "চালু আছে (LIVE)" : "বন্ধ — শীঘ্রই আসছে (OFF)"}
            </button>
          </div>

          {!settings.aiTutorEnabled && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                বর্তমানে AI টিউটর <strong>"শীঘ্রই আসছে"</strong> মোডে আছে। ফ্রি ও PRO সব শিক্ষার্থী নেভবার ও ড্যাশবোর্ডে "শীঘ্রই আসছে" ব্যাজ দেখবে। প্রস্তুত হলে ওপরের টগল <strong>ON</strong> করে সেভ করলেই লাইভ হয়ে যাবে।
              </span>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-1">
              বন্ধ থাকলে শিক্ষার্থীদের দেখানো "শীঘ্রই আসছে" মেসেজ
            </label>
            <input
              type="text"
              value={settings.aiTutorComingSoonMessage || ""}
              onChange={(e) =>
                setSettings({ ...settings, aiTutorComingSoonMessage: e.target.value })
              }
              placeholder="খুব শীঘ্রই AI কেমিস্ট্রি টিউটর চালু হচ্ছে..."
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-emerald-400"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-800 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-white">Free ইউজার দৈনিক AI লিমিট</p>
                <p className="text-[11px] text-slate-400">
                  ফ্রি শিক্ষার্থী প্রতিদিন সর্বোচ্চ কয়টি AI প্রশ্ন করতে পারবে (০ দিলে ফ্রিদের জন্য লক)
                </p>
              </div>
              <input
                type="number"
                min={0}
                max={20}
                value={settings.aiFreeDailyLimit}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    aiFreeDailyLimit: Math.max(0, Math.min(20, Number(e.target.value) || 0)),
                  })
                }
                className="w-20 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-center text-slate-100 font-bold"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-800 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-white">PRO ইউজার দৈনিক AI লিমিট</p>
                <p className="text-[11px] text-slate-400">
                  ChemChamp PRO সদস্য প্রতিদিন সর্বোচ্চ কয়টি AI সমাধান পাবে (ডিফল্ট: ৫টি)
                </p>
              </div>
              <input
                type="number"
                min={1}
                max={50}
                value={settings.aiProDailyLimit}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    aiProDailyLimit: Math.max(1, Math.min(50, Number(e.target.value) || 5)),
                  })
                }
                className="w-20 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-emerald-500/40 text-xs font-mono text-center text-emerald-300 font-bold"
              />
            </div>
          </div>

          <p className="text-[11px] text-slate-400">
            নোট: সিকিউরিটির জন্য AI API Key কখনো কোডে রাখা হয় না — Cloudflare Workers Secrets-এ{" "}
            <code className="text-emerald-300 font-mono">OPENROUTER_API_KEY</code> (অথবা ব্যাকআপ হিসেবে{" "}
            <code className="text-emerald-300 font-mono">GEMINI_API_KEY</code> /{" "}
            <code className="text-emerald-300 font-mono">GROQ_API_KEY</code>) যোগ করে টগল ON করলেই AI টিউটর লাইভ কাজ করবে।
          </p>
        </section>
      </form>

      {/* Bottom Row: Feature Flags & Global Cache Control */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Feature Flags */}
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <Sparkles className="w-4 h-4 text-purple-400" />
            <h2 className="text-sm font-black text-white">লাইভ ফিচার ফ্ল্যাগস</h2>
          </div>

          <div className="space-y-2.5">
            {[
              {
                key: "audioRecapEnabled",
                label: "অডিও রিক্যাপ (Audio Recap)",
                desc: "অধ্যায় ও টপিকের ভয়েস রিক্যাপ ফিচার চালু/বন্ধ করুন",
              },
              {
                key: "lab3dEnabled",
                label: "৩ডি কেমিস্ট্রি ল্যাব (3D Lab)",
                desc: "ইন্টারেক্টিভ ৩ডি অণু ও ল্যাব সিমুলেশন মডিউল",
              },
              {
                key: "liveDuelEnabled",
                label: "১v১ লাইভ কুইজ ডুয়েল",
                desc: "লিডারবোর্ডে বন্ধুদের সাথে ১v১ লাইভ ডুয়েল ব্যাটল",
              },
              {
                key: "bossFightEnabled",
                label: "চ্যাপ্টার বস ফাইট (Boss Fight)",
                desc: "এক্সাম রুমে অধ্যায়ভিত্তিক বস ফাইট চ্যালেঞ্জ",
              },
              {
                key: "doubtBoxEnabled",
                label: "স্যারের ডাউট বক্স (Doubt Box)",
                desc: "ফ্লোটিং ডাউট বাটন ও ছবি সহ প্রশ্ন পাঠানোর সুবিধা",
              },
              {
                key: "couponsEnabled",
                label: "প্রোমো / কুপন কোড বক্স",
                desc: "প্রাইসিং পেজে কুপন কোড অ্যাপ্লাই করার অপশন",
              },
              {
                key: "registrationEnabled",
                label: "নতুন শিক্ষার্থী সাইনআপ",
                desc: "নতুন অ্যাকাউন্ট রেজিস্ট্রেশন চালু/বন্ধ (জরুরি কিল-সুইচ)",
              },
            ].map((item) => {
              const isOn = Boolean(flags[item.key]);
              return (
                <div
                  key={item.key}
                  className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-800 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-bold text-white">{item.label}</p>
                    <p className="text-[11px] text-slate-400">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleFlag(item.key)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black border transition cursor-pointer shrink-0 ${
                      isOn
                        ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                        : "bg-slate-800 border-slate-700 text-slate-400"
                    }`}
                  >
                    {isOn ? "চালু (ON)" : "বন্ধ (OFF)"}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Global Content Cache Sync */}
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <Database className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm font-black text-white">গ্লোবাল ক্যাশ রিফ্রেশ (Version Sync)</h2>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            বড় কোনো কনটেন্ট আপডেট করলে নিচের বাটনে ক্লিক করে সব শিক্ষার্থীর লোকাল ক্যাশ রিসেট করে নতুন ডেটা পুশ করুন।
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              { domain: "curriculum", label: "সিলেবাস ও নোট" },
              { domain: "questions", label: "প্রশ্ন ব্যাংক" },
              { domain: "vault", label: "ফর্মুলা ও ভল্ট" },
            ].map((item) => (
              <button
                key={item.domain}
                type="button"
                disabled={bumpingDomain === item.domain}
                onClick={() => handleBumpCache(item.domain, item.label)}
                className="p-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/40 text-xs font-bold text-slate-200 flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
              >
                {bumpingDomain === item.domain ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
                )}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
