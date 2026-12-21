import React, { useMemo } from "react";
import { hasBlockMarkdown, parseBlocks, renderBlocks, renderInline, renderTex } from "./markdownEngine";

/**
 * KaTeXMath
 * - `$...$` / `$$...$$` মিশ্রিত বাংলা টেক্সট → ইনলাইন মার্কডাউন + সমীকরণ
 * - টেবিল, লিস্ট বা মাল্টি-লাইন মার্কডাউন → ব্লক মার্কডাউন + KaTeX রেন্ডারিং
 * - ডিলিমিটার ছাড়া কাঁচা LaTeX (যেমন `\text{মোট অরবিটাল} = n^2`) → সরাসরি KaTeX
 * `math` বা `text` (alias) prop দুটোই সাপোর্টেড।
 */
export default function KaTeXMath({ math, text, children, block = false, className = "" }) {
  const raw =
    math !== undefined && math !== null
      ? math
      : text !== undefined && text !== null
      ? text
      : typeof children === "string"
      ? children
      : "";

  const rendered = useMemo(() => {
    if (raw === "" || raw === null || raw === undefined) return null;
    const str = String(raw);

    const hasDelims = /\$|\\\(|\\\[/.test(str);
    if (hasDelims) {
      if (hasBlockMarkdown(str)) {
        return { isBlock: true, node: renderBlocks(parseBlocks(str), "km") };
      }
      return { isBlock: false, node: renderInline(str, "km") };
    }

    const looksLatex = /\\[a-zA-Z]+|[\^_]\{|[\^_][0-9a-zA-Z+\-]|\\\\/.test(str);
    // \text{...} এর বাইরে বাংলা থাকলে সেটা সাধারণ বাক্য
    const banglaOutsideText = /[\u0980-\u09FF]/.test(
      str.replace(/\\(text|mathrm|textbf|mbox)\{[^}]*\}/g, "")
    );

    if (block || (looksLatex && !banglaOutsideText && !hasBlockMarkdown(str))) {
      return {
        isBlock: false,
        node: (
          <span
            className={block ? "block overflow-x-auto overflow-y-hidden py-1" : "cc-inline-math"}
            dangerouslySetInnerHTML={{ __html: renderTex(str, block) }}
          />
        ),
      };
    }

    if (hasBlockMarkdown(str)) {
      return { isBlock: true, node: renderBlocks(parseBlocks(str), "km") };
    }

    return { isBlock: false, node: renderInline(str, "km") };
  }, [raw, block]);

  if (rendered === null) return null;

  if (rendered.isBlock) {
    return (
      <div
        className={`cc-katex-blocks leading-relaxed [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&>p]:my-1.5 [&>p]:text-inherit [&>div:has(table)]:my-2.5 ${className}`}
      >
        {rendered.node}
      </div>
    );
  }

  return <span className={`${block ? "block" : "inline"} leading-relaxed ${className}`}>{rendered.node}</span>;
}
