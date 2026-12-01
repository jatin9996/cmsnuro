"use client";

import { Bold, ImagePlus, Link2, Table2 } from "lucide-react";
import { useRef, useState } from "react";
import { fieldClass } from "@/components/public/ui";

async function uploadImage(file: File) {
  const body = new FormData();
  body.set("file", file);
  const response = await fetch("/api/admin/upload", { method: "POST", body });
  const payload = (await response.json()) as { url?: string; error?: string };
  if (!response.ok || !payload.url) throw new Error(payload.error || "Upload failed.");
  return payload.url;
}

function wrapSelection(value: string, start: number, end: number, before: string, after: string, placeholder = "text") {
  const selected = value.slice(start, end) || placeholder;
  const next = `${value.slice(0, start)}${before}${selected}${after}${value.slice(end)}`;
  const cursor = start + before.length + selected.length + after.length;
  return { next, cursor, selectStart: start + before.length, selectEnd: start + before.length + selected.length };
}

function insertAt(value: string, start: number, end: number, snippet: string) {
  const next = `${value.slice(0, start)}${snippet}${value.slice(end)}`;
  const cursor = start + snippet.length;
  return { next, cursor };
}

function buildTable(rows: number, cols: number) {
  const safeRows = Math.max(1, Math.min(12, rows));
  const safeCols = Math.max(1, Math.min(8, cols));
  const header = Array.from({ length: safeCols }, (_, index) => `Header ${index + 1}`).join(" | ");
  const divider = Array.from({ length: safeCols }, () => "---").join(" | ");
  const body = Array.from({ length: safeRows }, (_, row) =>
    Array.from({ length: safeCols }, (_, col) => `R${row + 1}C${col + 1}`).join(" | "),
  );
  return [`| ${header} |`, `| ${divider} |`, ...body.map((line) => `| ${line} |`)].join("\n");
}

export function ProseEditor({
  label,
  value,
  onChange,
  rows = 14,
  help,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  help?: string;
}) {
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [tableOpen, setTableOpen] = useState(false);
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);

  function applyEdit(result: { next: string; cursor: number; selectStart?: number; selectEnd?: number }) {
    onChange(result.next);
    requestAnimationFrame(() => {
      const area = areaRef.current;
      if (!area) return;
      area.focus();
      const from = result.selectStart ?? result.cursor;
      const to = result.selectEnd ?? result.cursor;
      area.setSelectionRange(from, to);
    });
  }

  function withSelection(run: (value: string, start: number, end: number) => { next: string; cursor: number; selectStart?: number; selectEnd?: number }) {
    const area = areaRef.current;
    const start = area?.selectionStart ?? value.length;
    const end = area?.selectionEnd ?? value.length;
    applyEdit(run(value, start, end));
  }

  function makeBold() {
    withSelection((current, start, end) => wrapSelection(current, start, end, "**", "**", "bold text"));
  }

  function makeLink() {
    const href = window.prompt("Link URL (https://…)", "https://");
    if (!href?.trim()) return;
    withSelection((current, start, end) => {
      const labelText = current.slice(start, end) || "link text";
      return insertAt(current, start, end, `[${labelText}](${href.trim()})`);
    });
  }

  async function insertImage(file: File) {
    setError("");
    if (file.size > 8 * 1024 * 1024) {
      setError("Images must be 8 MB or smaller.");
      return;
    }
    setUploading(true);
    try {
      const url = await uploadImage(file);
      const alt = window.prompt("Image description (optional)", file.name.replace(/\.[^.]+$/, "")) || "Image";
      withSelection((current, start, end) => {
        const block = `\n\n![${alt}](${url})\n\n`;
        return insertAt(current, start, end, block);
      });
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  function insertTable() {
    withSelection((current, start, end) => {
      const block = `\n\n${buildTable(tableRows, tableCols)}\n\n`;
      return insertAt(current, start, end, block);
    });
    setTableOpen(false);
  }

  return (
    <div className="grid gap-1.5 text-sm">
      <span className="font-semibold text-navy">{label}</span>
      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-line bg-canvas/70 p-1.5">
        <button type="button" onClick={makeBold} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold text-navy hover:bg-white" title="Bold">
          <Bold className="h-4 w-4" /> Bold
        </button>
        <button type="button" onClick={makeLink} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold text-navy hover:bg-white" title="Link">
          <Link2 className="h-4 w-4" /> Link
        </button>
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold text-navy hover:bg-white disabled:opacity-60"
          title="Insert image"
        >
          <ImagePlus className="h-4 w-4" /> {uploading ? "Uploading…" : "Image"}
        </button>
        <button type="button" onClick={() => setTableOpen((open) => !open)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold text-navy hover:bg-white" title="Insert table">
          <Table2 className="h-4 w-4" /> Table
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/jpg"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void insertImage(file);
            event.target.value = "";
          }}
        />
      </div>
      {tableOpen ? (
        <div className="grid gap-2 rounded-xl border border-line bg-white p-3 sm:grid-cols-[1fr_1fr_auto]">
          <label className="grid gap-1 text-xs font-semibold text-navy">
            Rows
            <input type="number" min={1} max={12} value={tableRows} onChange={(event) => setTableRows(Number(event.target.value) || 1)} className={fieldClass} />
          </label>
          <label className="grid gap-1 text-xs font-semibold text-navy">
            Columns
            <input type="number" min={1} max={8} value={tableCols} onChange={(event) => setTableCols(Number(event.target.value) || 1)} className={fieldClass} />
          </label>
          <button type="button" onClick={insertTable} className="self-end rounded-xl bg-navy px-3 py-2.5 text-sm font-semibold text-white">
            Insert table
          </button>
          <p className="sm:col-span-3 text-xs text-muted">Choose rows and columns, then insert. Edit the cell text in the article box.</p>
        </div>
      ) : null}
      <textarea
        ref={areaRef}
        rows={rows}
        className={`${fieldClass} font-mono text-[13px] leading-6`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {help ? <span className="text-xs text-muted">{help}</span> : null}
      {error ? <span className="text-xs font-medium text-red-700">{error}</span> : null}
    </div>
  );
}
