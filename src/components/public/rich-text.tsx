import { Fragment, type ReactNode } from "react";
import { isHtmlContent } from "@/lib/blog-content";
import { sanitizeHtml } from "@/lib/sanitize-html";

function safeHref(href: string) {
  const value = href.trim();
  if (/^(https?:\/\/|\/|#|mailto:)/i.test(value)) return value;
  return null;
}

function inline(text: string): ReactNode[] {
  const pattern = /(\*\*[^*]+\*\*|!\[[^\]]*\]\([^)]+\)|\[[^\]]+\]\([^)]+\))/g;
  const parts = text.split(pattern).filter((part) => part.length > 0);
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={index} className="font-semibold text-navy">
          {inline(part.slice(2, -2))}
        </strong>
      );
    }
    const image = part.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (image) {
      const src = safeHref(image[2]);
      if (!src) return <span key={index}>{part}</span>;
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={index} src={src} alt={image[1]} className="my-2 h-auto max-h-[28rem] w-full rounded-2xl object-cover" />
      );
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      const href = safeHref(link[2]);
      if (!href) return <span key={index}>{link[1]}</span>;
      const external = /^https?:\/\//i.test(href);
      return (
        <a
          key={index}
          href={href}
          className="font-semibold text-navy underline underline-offset-2"
          {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
        >
          {link[1]}
        </a>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

function isTableBlock(lines: string[]) {
  if (lines.length < 2) return false;
  if (!lines.every((line) => line.trim().startsWith("|") && line.trim().endsWith("|"))) return false;
  const divider = lines[1].trim();
  return /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?$/.test(divider);
}

function tableCells(line: string) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function renderTable(lines: string[], key: number) {
  const header = tableCells(lines[0]);
  const body = lines.slice(2).map(tableCells);
  return (
    <div key={key} className="overflow-x-auto rounded-2xl ring-1 ring-navy/10">
      <table className="min-w-full border-collapse text-left text-sm">
        <thead className="bg-canvas">
          <tr>
            {header.map((cell, index) => (
              <th key={index} className="border-b border-line px-3 py-2 font-semibold text-navy">
                {inline(cell)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((row, rowIndex) => (
            <tr key={rowIndex} className="odd:bg-white even:bg-canvas/40">
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="border-b border-line/70 px-3 py-2 align-top">
                  {inline(cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function isImageOnlyBlock(block: string) {
  return /^!\[[^\]]*\]\([^)]+\)$/.test(block.trim());
}

function MarkdownRichText({ text, className = "" }: { text: string; className?: string }) {
  const blocks = text.replace(/\r\n/g, "\n").trim().split(/\n{2,}/).filter(Boolean);
  if (!blocks.length) return null;
  return (
    <div className={`space-y-4 break-words text-[15px] leading-7 text-ink/85 ${className}`}>
      {blocks.map((block, index) => {
        const lines = block.split("\n").map((line) => line.trimEnd()).filter((line) => line.length > 0);
        if (isTableBlock(lines)) return renderTable(lines, index);
        if (block.startsWith("## ")) {
          return (
            <h2 key={index} className="pt-2 text-xl font-semibold tracking-tight text-navy sm:text-2xl">
              {inline(block.slice(3))}
            </h2>
          );
        }
        if (block.startsWith("# ")) {
          return (
            <h2 key={index} className="pt-2 text-2xl font-semibold tracking-tight text-navy">
              {inline(block.slice(2))}
            </h2>
          );
        }
        if (lines.every((line) => line.startsWith("- "))) {
          return (
            <ul key={index} className="list-disc space-y-1 pl-5">
              {lines.map((line, lineIndex) => (
                <li key={lineIndex}>{inline(line.slice(2))}</li>
              ))}
            </ul>
          );
        }
        if (isImageOnlyBlock(block)) {
          return <Fragment key={index}>{inline(block.trim())}</Fragment>;
        }
        return <p key={index}>{inline(block.replace(/\n/g, " "))}</p>;
      })}
    </div>
  );
}

function HtmlRichText({ text, className = "" }: { text: string; className?: string }) {
  const clean = sanitizeHtml(text);
  if (!clean.trim()) return null;
  return (
    <div
      className={`rich-html space-y-4 break-words text-[15px] leading-7 text-ink/85 ${className}`}
      dangerouslySetInnerHTML={{ __html: clean }}
    />
  );
}

export function RichText({ text, className = "" }: { text: string; className?: string }) {
  if (!text?.trim()) return null;
  if (isHtmlContent(text)) return <HtmlRichText text={text} className={className} />;
  return <MarkdownRichText text={text} className={className} />;
}
