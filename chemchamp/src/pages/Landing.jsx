import React, { useState, useEffect, lazy, Suspense } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Seo from "../components/common/Seo";
import LandingNavbar from "../components/landing/LandingNavbar";
import HeroSection from "../components/landing/HeroSection";
import { ScrollReveal } from "../components/common/MotionScroll";
import { landingConfigService } from "../services/landingConfigService";
import { LandingSectionSkeleton } from "../components/common/SkeletonLoader";

// Below-the-fold sections lazy-loaded so Hero paints instantly without waiting for KaTeX (259 kB)
const NewFeaturesShowcaseSection = lazy(() => import("../components/landing/NewFeaturesShowcaseSection"));
const ProductShowcaseSection = lazy(() => import("../components/landing/ProductShowcaseSection"));
const InteractiveDemoSection = lazy(() => import("../components/landing/InteractiveDemoSection"));
const AiTutorShowcaseSection = lazy(() => import("../components/landing/AiTutorShowcaseSection"));
const FeaturesGrid = lazy(() => import("../components/landing/FeaturesGrid"));
const TargetTracksSection = lazy(() => import("../components/landing/TargetTracksSection"));
const SyllabusSection = lazy(() => import("../components/landing/SyllabusSection"));
const PricingSection = lazy(() => import("../components/landing/PricingSection"));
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

  const handleRegisterAction = () => {
    if (user) {
      if (profile?.onboardingCompleted) {
        navigate("/dashboard");
      } else {
        navigate("/onboarding");
      }
    } else {
      navigate("/login");
    }
  };

  const toggles = landingConfig.sectionToggles || {};

  return (
    <div className="landing-shell min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-emerald-500/30 selection:text-emerald-200 relative overflow-x-clip">
      <Seo
        path="/"
        title="ChemChamp | HSC ও মেডিকেল-ইঞ্জিনিয়ারিং কেমিস্ট্রি লার্নিং প্ল্যাটফর্ম"
        description="ChemChamp - HSC ও এডমিশন কেমিস্ট্রি প্রস্তুতির জন্য বাংলাদেশের প্রথম পূর্ণাঙ্গ স্মার্ট লার্নিং প্ল্যাটফর্ম। অধ্যায়ভিত্তিক সিলেবাস, রিয়েল ওএমআর মক টেস্ট, বস ফাইট ও কেমিস্ট্রি ভল্ট।"
      />
      <LandingNavbar toggles={toggles} />
      <main>
        <HeroSection />

        <Suspense fallback={<LandingSectionSkeleton />}>
          {/* 0. নতুন ফ্ল্যাগশিপ ফিচার শোকেস (3D অ্যানিমেশন, কাস্টম PDF, ৩০ সেকেন্ড রিভিশন) */}
          <div className="cv-auto">
            <ScrollReveal delay={0.04}>
              <NewFeaturesShowcaseSection onStartClick={handleRegisterAction} user={user} />
            </ScrollReveal>
          </div>

          {/* 0.25. ৩ ধাপের ডেইলি স্টাডি লুপ ও লাইভ প্রোডাক্ট প্রিভিউ */}
          <div className="cv-auto">
            <ScrollReveal delay={0.05}>
              <ProductShowcaseSection />
            </ScrollReveal>
          </div>

          {/* 0.5. লগইন ছাড়াই লাইভ ইন্টারেক্টিভ কেমিস্ট্রি সিমুলেটর (Try Before Signup) */}
          {toggles.showDemo !== false && (
            <div className="cv-auto">
              <ScrollReveal delay={0.06}>
                <InteractiveDemoSection
                  demoConfig={landingConfig.demoConfig}
                  onRegisterClick={handleRegisterAction}
                />
              </ScrollReveal>
            </div>
          )}

          {/* 0.75. AI কেমিস্ট্রি টিউটর ফিচার ও কার্যপদ্ধতি */}
          <div className="cv-auto">
            <ScrollReveal delay={0.06}>
              <AiTutorShowcaseSection
                onStartClick={handleRegisterAction}
                user={user}
              />
            </ScrollReveal>
          </div>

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

          {/* 4. পূর্ণাঙ্গ সিলেবাস রোডম্যাপ */}
          {toggles.showSyllabus !== false && (
            <div className="cv-auto">
              <ScrollReveal delay={0.08}>
                <SyllabusSection />
              </ScrollReveal>
            </div>
          )}

          {/* 4.5. ফ্রি বনাম ChemChamp PRO প্রাইসিং সেকশন (Admin Controlled Live Plans & Limits) */}
          <div className="cv-auto">
            <ScrollReveal delay={0.08}>
              <PricingSection onStartClick={handleRegisterAction} user={user} />
            </ScrollReveal>
          </div>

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
    </div>
  );
}
