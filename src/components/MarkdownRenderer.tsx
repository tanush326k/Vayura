"use client";

import React from "react";

interface MarkdownRendererProps {
  content: string;
  dark?: boolean;
}

function renderInline(text: string, dark: boolean): React.ReactNode[] {
  // Split on **bold**, `code`, and [label](https://...)
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)]+\))/g;
  const parts = text.split(pattern);

  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong
          key={idx}
          className={`font-semibold ${dark ? "text-[#FCFBF8]" : "text-[#141918]"}`}
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className={`font-mono text-[0.88em] px-1.5 py-0.5 rounded ${
            dark
              ? "bg-white/10 text-[#A7DFCD]"
              : "bg-[#EAE7DF] text-[#0F5142]"
          }`}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    const linkMatch = /^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/.exec(part);
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className={`underline underline-offset-2 ${
            dark ? "text-[#8AD1BA] hover:text-white" : "text-[#0F5142] hover:text-[#09362C]"
          }`}
        >
          {linkMatch[1]}
        </a>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export default function MarkdownRenderer({ content, dark = false }: MarkdownRendererProps) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? "";
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Headings
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1]!.length;
      const title = headingMatch[2]!;
      blocks.push(
        <h4
          key={`h-${i}`}
          className={`font-bold tracking-tight ${
            level === 1 ? "text-base mt-3 mb-1" : "text-sm mt-2.5 mb-1"
          } ${dark ? "text-[#F4F2EC]" : "text-[#141918]"}`}
        >
          {renderInline(title, dark)}
        </h4>
      );
      i++;
      continue;
    }

    // Bullet list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test((lines[i] ?? "").trim())) {
        items.push((lines[i] ?? "").trim().replace(/^[-*•]\s+/, ""));
        i++;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="list-disc pl-5 space-y-1 my-1.5">
          {items.map((item, k) => (
            <li key={k} className="leading-relaxed">
              {renderInline(item, dark)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Numbered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test((lines[i] ?? "").trim())) {
        items.push((lines[i] ?? "").trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="list-decimal pl-5 space-y-1 my-1.5">
          {items.map((item, k) => (
            <li key={k} className="leading-relaxed">
              {renderInline(item, dark)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (collect contiguous non-empty, non-list, non-heading lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      (lines[i] ?? "").trim() !== "" &&
      !/^(#{1,3}|[-*•]|\d+\.)\s+/.test((lines[i] ?? "").trim())
    ) {
      paraLines.push((lines[i] ?? "").trim());
      i++;
    }
    blocks.push(
      <p key={`p-${i}`} className="leading-relaxed">
        {renderInline(paraLines.join(" "), dark)}
      </p>
    );
  }

  return <div className="space-y-2 text-[13.5px] sm:text-sm">{blocks}</div>;
}
