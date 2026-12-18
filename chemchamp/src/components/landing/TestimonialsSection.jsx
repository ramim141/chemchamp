import React from "react";
import { Star, Quote, CheckCircle2, Sparkles } from "lucide-react";
import { DEFAULT_TESTIMONIALS } from "../../services/landingConfigService";

export default function TestimonialsSection({ testimonials = DEFAULT_TESTIMONIALS }) {
  const activeTestimonials = (testimonials || DEFAULT_TESTIMONIALS).filter((t) => t.enabled !== false);

  if (activeTestimonials.length === 0) return null;

  return (
    <section id="testimonials" className="py-16 sm:py-24 px-4 sm:px-6 max-w-6xl mx-auto relative">
      <div className="text-center mb-12 sm:mb-16">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3.5 py-1 rounded-full">
          <Sparkles className="w-3 h-3" />
          শিক্ষার্থীদের অভিজ্ঞতা
        </span>
        <h2 className="text-2xl sm:text-4xl md:text-[2.75rem] font-black text-white tracking-tight mt-4 leading-tight">
          চ্যাম্পিয়নদের{" "}
          <span className="bg-gradient-to-r from-amber-400 to-orange-400 bg-clip-text text-transparent">
            পথচলা ও সাফল্য
          </span>
        </h2>
        <p className="text-xs sm:text-sm md:text-base text-slate-400 mt-3 max-w-2xl mx-auto leading-relaxed">
          দেশসেরা কলেজ ও বিভিন্ন ভর্তি পরীক্ষায় শীর্ষে থাকা শিক্ষার্থীরা কীভাবে ChemChamp ব্যবহার করে রসায়নে সর্বোচ্চ প্রস্তুতি নিয়েছে।
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
        {activeTestimonials.map((t, idx) => (
          <div
            key={t.id || idx}
            className="landing-card p-6 sm:p-7 rounded-3xl bg-slate-900/75 border border-slate-800/90 hover:border-amber-500/35 flex flex-col justify-between group shadow-lg overflow-hidden"
          >
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/35 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-1">
                  {[...Array(t.rating || 5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <Quote className="w-6 h-6 text-slate-700 group-hover:text-amber-500/40 transition-colors" />
              </div>

              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed mb-6">
                "{t.quote}"
              </p>
            </div>

            <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-400 flex items-center justify-center font-black text-slate-950 text-sm shadow-md shrink-0">
                  {t.avatar || t.name?.[0] || "চ"}
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs sm:text-sm font-extrabold text-white group-hover:text-amber-300 transition-colors truncate">
                    {t.name}
                  </h4>
                  <span className="text-[11px] text-slate-400 block font-medium truncate">
                    {t.college || t.institution}
                  </span>
                </div>
              </div>

              {t.target && (
                <div className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-mono text-emerald-400 font-bold shrink-0">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>{t.target}</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
