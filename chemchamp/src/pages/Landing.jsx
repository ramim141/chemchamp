import React, { useState, useEffect, lazy, Suspense } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Sparkles, ArrowRight, Home, Layers, Play, BookOpen, Target, ChevronRight } from "lucide-react";
import Seo from "../components/common/Seo";
import LandingNavbar from "../components/landing/LandingNavbar";
import HeroSection from "../components/landing/HeroSection";
import { ScrollReveal } from "../components/common/MotionScroll";
import { landingConfigService } from "../services/landingConfigService";
import { LandingSectionSkeleton } from "../components/common/SkeletonLoader";

// Below-the-fold sections lazy-loaded so Hero paints instantly without waiting for KaTeX (259 kB)
const FeaturesGrid = lazy(() => import("../components/landing/FeaturesGrid"));
const TargetTracksSection = lazy(() => import("../components/landing/TargetTracksSection"));
const InteractiveDemoSection = lazy(() => import("../components/landing/InteractiveDemoSection"));
const SyllabusSection = lazy(() => import("../components/landing/SyllabusSection"));
const TestimonialsSection = lazy(() => import("../components/landing/TestimonialsSection"));
const FAQSection = lazy(() => import("../components/landing/FAQSection"));
const CTASection = lazy(() => import("../components/landing/CTASection"));
const LandingFooter = lazy(() => import("../components/landing/LandingFooter"));

export default function Landing() {
  const { user, profile, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  // Real-time synchronization with Admin Panel
  const [landingConfig, setLandingConfig] = useState(() => landingConfigService.getLocalConfig());

  useEffect(() => {
    // 1-Hour cached fetch (Zero persistent onSnapshot listeners for anonymous traffic)
    landingConfigService.getConfig().then((cfg) => {
      if (cfg) setLandingConfig(cfg);
    });
  }, []);

  const handleRegisterAction = async () => {
    if (user) {
      if (profile?.onboardingCompleted) {
        navigate("/dashboard");
      } else {
        navigate("/onboarding");
      }
    } else {
      try {
        await loginWithGoogle();
      } catch (err) {
        console.error("Login failed:", err);
      }
    }
  };

  const toggles = landingConfig.sectionToggles || {};

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-emerald-500/30 selection:text-emerald-300 pb-24 md:pb-0 relative overflow-x-clip">
      <Seo
        path="/"
        title="ChemChamp | HSC ও মেডিকেল-ইঞ্জিনিয়ারিং কেমিস্ট্রি লার্নিং প্ল্যাটফর্ম"
        description="ChemChamp - HSC ও এডমিশন কেমিস্ট্রি প্রস্তুতির জন্য বাংলাদেশের প্রথম পূর্ণাঙ্গ স্মার্ট লার্নিং প্ল্যাটফর্ম। অধ্যায়ভিত্তিক সিলেবাস, রিয়েল ওএমআর মক টেস্ট, বস ফাইট ও কেমিস্ট্রি ভল্ট।"
      />
      <LandingNavbar toggles={toggles} />
      <main>
        <HeroSection />

        <Suspense fallback={<LandingSectionSkeleton />}>
          {/* 1. কোর ফিচার ও পাওয়ার টুলস (Admin Controlled) */}
          {toggles.showFeatures !== false && (
            <div className="cv-auto">
              <ScrollReveal delay={0.06}>
                <FeaturesGrid features={landingConfig.features} />
              </ScrollReveal>
            </div>
          )}

          {/* 2. টার্গেট ভিত্তিক প্রস্তুতি (Admin Controlled CRUD) */}
          {toggles.showTracks !== false && (
            <div className="cv-auto">
              <ScrollReveal delay={0.08}>
                <TargetTracksSection tracks={landingConfig.tracks} />
              </ScrollReveal>
            </div>
          )}

          {/* 3. হ্যান্ডস-অন লাইভ ল্যাব (Admin Controlled 4 Multi-Tools) */}
          {toggles.showDemo !== false && (
            <div className="cv-auto">
              <ScrollReveal delay={0.08}>
                <InteractiveDemoSection
                  demoConfig={landingConfig.demoConfig}
                  onRegisterClick={handleRegisterAction}
                />
              </ScrollReveal>
            </div>
          )}

          {/* 4. পূর্ণাঙ্গ সিলেবাস রোডম্যাপ */}
          {toggles.showSyllabus !== false && (
            <div className="cv-auto">
              <ScrollReveal delay={0.08}>
                <SyllabusSection />
              </ScrollReveal>
            </div>
          )}

          {/* 5. শিক্ষার্থীদের অভিজ্ঞতা (Admin Controlled - Default OFF as requested) */}
          {Boolean(toggles.showTestimonials) && (
            <div className="cv-auto">
              <ScrollReveal delay={0.08}>
                <TestimonialsSection testimonials={landingConfig.testimonials} />
              </ScrollReveal>
            </div>
          )}

          {/* 6. সাধারণ জিজ্ঞাসা (Admin Controlled CRUD) */}
          {toggles.showFAQ !== false && (
            <div className="cv-auto">
              <ScrollReveal delay={0.08}>
                <FAQSection faqs={landingConfig.faqs} />
              </ScrollReveal>
            </div>
          )}

          {/* প্রি-ফুটার কনভার্সন কল-টু-অ্যাকশন */}
          <div className="cv-auto">
            <ScrollReveal delay={0.08}>
              <CTASection onStartClick={handleRegisterAction} user={user} />
            </ScrollReveal>
          </div>
        </Suspense>
      </main>

      <Suspense fallback={null}>
        <LandingFooter />
      </Suspense>

      {/* Mobile App Floating Bottom Action Dock */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 px-3 pb-[calc(0.65rem+env(safe-area-inset-bottom,0px))] pt-1 pointer-events-none">
        <div className="max-w-md mx-auto pointer-events-auto bg-slate-900/95 backdrop-blur-2xl border border-white/10 rounded-3xl p-2 shadow-[0_-10px_35px_rgba(0,0,0,0.7),0_8px_24px_rgba(0,0,0,0.5)] ring-1 ring-white/5 flex items-center justify-between gap-2">
          {/* Quick Anchor Jumps */}
          <div className="flex items-center gap-1 pl-0.5">
            {toggles.showFeatures !== false && (
              <a
                href="#features"
                title="ফিচারসমূহ"
                aria-label="ফিচারসমূহ"
                className="p-2.5 rounded-xl text-slate-400 hover:text-emerald-400 active:bg-slate-800/80 transition-all"
              >
                <Layers className="w-4 h-4" />
              </a>
            )}
            {toggles.showTracks !== false && (
              <a
                href="#tracks"
                title="টার্গেট ট্র্যাক"
                aria-label="টার্গেট ট্র্যাক"
                className="p-2.5 rounded-xl text-slate-400 hover:text-cyan-400 active:bg-slate-800/80 transition-all"
              >
                <Target className="w-4 h-4" />
              </a>
            )}
            {toggles.showDemo !== false && (
              <a
                href="#demo"
                title="লাইভ ডেমো"
                aria-label="লাইভ ডেমো"
                className="p-2.5 rounded-xl text-slate-400 hover:text-teal-400 active:bg-slate-800/80 transition-all"
              >
                <Play className="w-4 h-4" />
              </a>
            )}
            {toggles.showSyllabus !== false && (
              <a
                href="#syllabus"
                title="সিলেবাস"
                aria-label="সিলেবাস"
                className="p-2.5 rounded-xl text-slate-400 hover:text-amber-400 active:bg-slate-800/80 transition-all"
              >
                <BookOpen className="w-4 h-4" />
              </a>
            )}
          </div>

          {/* Primary Mobile App Action CTA */}
          <button
            onClick={handleRegisterAction}
            className="flex-1 py-2.5 px-4 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 active:scale-[0.98] text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{user ? "ড্যাশবোর্ডে যান" : "শুরু করুন (ফ্রি)"}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
