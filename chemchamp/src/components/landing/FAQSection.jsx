import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronDown, HelpCircle } from "lucide-react";
import { DEFAULT_FAQS } from "../../services/landingConfigService";

export default function FAQSection({ faqs = DEFAULT_FAQS }) {
  const [openIndex, setOpenIndex] = useState(0);
  const activeFaqs = (faqs || DEFAULT_FAQS).filter((f) => f.enabled !== false);

  if (activeFaqs.length === 0) return null;

  return (
    <section id="faq" className="py-16 sm:py-24 px-4 sm:px-6 max-w-3xl mx-auto">
      <div className="text-center mb-10 sm:mb-12">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal-400 bg-teal-500/10 border border-teal-500/20 px-3.5 py-1 rounded-full">
          <HelpCircle className="w-3 h-3" />
          সাধারণ জিজ্ঞাসা
        </span>
        <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight mt-4">
          প্রায়শই জিজ্ঞাসিত প্রশ্নোত্তর
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 mt-2.5">
          ChemChamp সম্পর্কে শিক্ষার্থীদের মনের সাধারণ প্রশ্ন ও বিস্তারিত সমাধান।
        </p>
      </div>

      <div className="space-y-3">
        {activeFaqs.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={faq.id || idx}
              className={`rounded-2xl border overflow-hidden transition-all duration-200 ${
                isOpen
                  ? "bg-slate-900/95 border-emerald-500/40 shadow-lg shadow-emerald-500/5"
                  : "bg-slate-900/65 border-slate-800/90 hover:border-slate-700"
              }`}
            >
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-3 text-xs sm:text-sm font-bold text-white hover:text-emerald-400 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <span
                    className={`w-6 h-6 rounded-lg text-[10px] font-mono font-black flex items-center justify-center shrink-0 border transition-colors ${
                      isOpen
                        ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-400"
                        : "bg-slate-950 border-slate-800 text-slate-400"
                    }`}
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="leading-snug">{faq.q}</span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ${
                    isOpen ? "rotate-180 text-emerald-400" : ""
                  }`}
                />
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className="overflow-hidden"
                  >
                    <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-2 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-slate-800/70 bg-slate-950/40">
                      {faq.a}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
