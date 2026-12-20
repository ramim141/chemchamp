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
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-400">
          সাধারণ জিজ্ঞাসা
        </p>
        <h2 className="text-2xl sm:text-4xl font-black text-slate-50 tracking-tight mt-3">
          প্রায়শই জিজ্ঞাসিত প্রশ্নোত্তর
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 mt-2.5">
          ChemChamp সম্পর্কে শিক্ষার্থীদের মনের সাধারণ প্রশ্ন ও বিস্তারিত সমাধান।
        </p>
      </div>

      {/* Clean Editorial Hairline Accordion (Zero Individual Box Clutter) */}
      <div className="rounded-xl bg-slate-900 border border-slate-800 divide-y divide-slate-800/80 overflow-hidden">
        {activeFaqs.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={faq.id || idx} className="transition-colors">
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                className="w-full px-4 sm:px-6 py-4 sm:py-5 text-left flex items-center justify-between gap-3 text-xs sm:text-sm font-bold text-slate-100 hover:text-emerald-400 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <span
                    className={`text-xs font-black tabular-nums shrink-0 ${
                      isOpen ? "text-emerald-400" : "text-slate-500"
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
                    <div className="px-4 sm:px-6 pb-5 pt-0 pl-10 sm:pl-12 text-xs sm:text-[13.5px] text-slate-400 leading-relaxed">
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
