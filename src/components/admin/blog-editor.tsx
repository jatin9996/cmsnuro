"use client";

import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import Youtube from "@tiptap/extension-youtube";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableHeader } from "@tiptap/extension-table-header";
import { TableCell } from "@tiptap/extension-table-cell";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Strikethrough,
  Table2,
  Underline as UnderlineIcon,
  Undo2,
  Unlink,
  Video,
} from "lucide-react";
import { markdownLiteToHtml } from "@/lib/blog-content";

async function uploadImage(file: File) {
  const body = new FormData();
  body.set("file", file);
  const response = await fetch("/api/admin/upload", { method: "POST", body });
  const payload = (await response.json()) as { url?: string; error?: string };
  if (!response.ok || !payload.url) throw new Error(payload.error || "Upload failed.");
  return payload.url;
}

function ToolButton({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-lg px-2 text-xs font-semibold transition disabled:opacity-40 ${
        active ? "is-active bg-navy text-white" : "text-navy hover:bg-white"
      }`}
    >
      {children}
    </button>
  );
}

export function BlogEditor({
  label,
  value,
  onChange,
  help,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  help?: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [tableOpen, setTableOpen] = useState(false);
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: { rel: "noopener noreferrer nofollow" },
      }),
      Image.configure({
        allowBase64: false,
        HTMLAttributes: { class: "rounded-2xl" },
      }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Placeholder.configure({
        placeholder: "Start writing your article… Use the toolbar like WordPress.",
      }),
      Youtube.configure({
        controls: true,
        nocookie: true,
        width: 640,
        height: 360,
      }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: markdownLiteToHtml(value || ""),
    editorProps: {
      attributes: {
        class: "wp-editor-content focus:outline-none",
      },
    },
    onUpdate: ({ editor: current }) => {
      onChange(current.getHTML());
    },
  });

  useEffect(() => {
    if (!editor) return;
    const incoming = markdownLiteToHtml(value || "");
    const current = editor.getHTML();
    if (incoming.replace(/\s+/g, "") !== current.replace(/\s+/g, "")) {
      editor.commands.setContent(incoming, false);
    }
  }, [editor, value]);

  async function insertImage(file: File) {
    if (!editor) return;
    setError("");
    if (file.size > 8 * 1024 * 1024) {
      setError("Images must be 8 MB or smaller.");
      return;
    }
    setUploading(true);
    try {
      const url = await uploadImage(file);
      editor.chain().focus().setImage({ src: url, alt: file.name.replace(/\.[^.]+$/, "") }).run();
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  function setLink() {
    if (!editor) return;
    const previous = editor.getAttributes("link").href as string | undefined;
    const next = window.prompt("Link URL", previous || "https://");
    if (next === null) return;
    if (!next.trim()) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: next.trim() }).run();
  }

  function insertYoutube() {
    if (!editor) return;
    const url = window.prompt("YouTube URL", "https://www.youtube.com/watch?v=");
    if (!url?.trim()) return;
    editor.commands.setYoutubeVideo({ src: url.trim() });
  }

  function insertTable() {
    if (!editor) return;
    editor
      .chain()
      .focus()
      .insertTable({
        rows: Math.max(1, Math.min(12, tableRows)),
        cols: Math.max(1, Math.min(8, tableCols)),
        withHeaderRow: true,
      })
      .run();
    setTableOpen(false);
  }

  return (
    <div className="grid gap-2 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-navy">{label}</span>
        <span className="rounded-full bg-[#eef4fb] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-navy">
          Visual editor
        </span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
        <div className="wp-toolbar flex flex-wrap items-center gap-0.5 border-b border-line bg-[#f7fafc] p-2">
          <ToolButton label="Undo" disabled={!editor?.can().undo()} onClick={() => editor?.chain().focus().undo().run()}>
            <Undo2 className="h-4 w-4" />
          </ToolButton>
          <ToolButton label="Redo" disabled={!editor?.can().redo()} onClick={() => editor?.chain().focus().redo().run()}>
            <Redo2 className="h-4 w-4" />
          </ToolButton>
          <span className="mx-1 h-5 w-px bg-line" />
          <ToolButton label="Heading" active={editor?.isActive("heading", { level: 2 })} onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}>
            <Heading2 className="h-4 w-4" />
          </ToolButton>
          <ToolButton label="Subheading" active={editor?.isActive("heading", { level: 3 })} onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}>
            <Heading3 className="h-4 w-4" />
          </ToolButton>
          <span className="mx-1 h-5 w-px bg-line" />
          <ToolButton label="Bold" active={editor?.isActive("bold")} onClick={() => editor?.chain().focus().toggleBold().run()}>
            <Bold className="h-4 w-4" />
          </ToolButton>
          <ToolButton label="Italic" active={editor?.isActive("italic")} onClick={() => editor?.chain().focus().toggleItalic().run()}>
            <Italic className="h-4 w-4" />
          </ToolButton>
          <ToolButton label="Underline" active={editor?.isActive("underline")} onClick={() => editor?.chain().focus().toggleUnderline().run()}>
            <UnderlineIcon className="h-4 w-4" />
          </ToolButton>
          <ToolButton label="Strikethrough" active={editor?.isActive("strike")} onClick={() => editor?.chain().focus().toggleStrike().run()}>
            <Strikethrough className="h-4 w-4" />
          </ToolButton>
          <span className="mx-1 h-5 w-px bg-line" />
          <ToolButton label="Bulleted list" active={editor?.isActive("bulletList")} onClick={() => editor?.chain().focus().toggleBulletList().run()}>
            <List className="h-4 w-4" />
          </ToolButton>
          <ToolButton label="Numbered list" active={editor?.isActive("orderedList")} onClick={() => editor?.chain().focus().toggleOrderedList().run()}>
            <ListOrdered className="h-4 w-4" />
          </ToolButton>
          <ToolButton label="Quote" active={editor?.isActive("blockquote")} onClick={() => editor?.chain().focus().toggleBlockquote().run()}>
            <Quote className="h-4 w-4" />
          </ToolButton>
          <span className="mx-1 h-5 w-px bg-line" />
          <ToolButton label="Align left" active={editor?.isActive({ textAlign: "left" })} onClick={() => editor?.chain().focus().setTextAlign("left").run()}>
            <AlignLeft className="h-4 w-4" />
          </ToolButton>
          <ToolButton label="Align center" active={editor?.isActive({ textAlign: "center" })} onClick={() => editor?.chain().focus().setTextAlign("center").run()}>
            <AlignCenter className="h-4 w-4" />
          </ToolButton>
          <ToolButton label="Align right" active={editor?.isActive({ textAlign: "right" })} onClick={() => editor?.chain().focus().setTextAlign("right").run()}>
            <AlignRight className="h-4 w-4" />
          </ToolButton>
          <span className="mx-1 h-5 w-px bg-line" />
          <ToolButton label="Link" active={editor?.isActive("link")} onClick={setLink}>
            <Link2 className="h-4 w-4" />
          </ToolButton>
          <ToolButton label="Remove link" onClick={() => editor?.chain().focus().unsetLink().run()}>
            <Unlink className="h-4 w-4" />
          </ToolButton>
          <ToolButton label="Insert image" disabled={uploading} onClick={() => fileRef.current?.click()}>
            <ImagePlus className="h-4 w-4" />
            {uploading ? "…" : null}
          </ToolButton>
          <ToolButton label="YouTube" onClick={insertYoutube}>
            <Video className="h-4 w-4" />
          </ToolButton>
          <ToolButton label="Table" active={editor?.isActive("table")} onClick={() => setTableOpen((open) => !open)}>
            <Table2 className="h-4 w-4" />
          </ToolButton>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void insertImage(file);
              event.target.value = "";
            }}
          />
        </div>

        {tableOpen ? (
          <div className="grid gap-2 border-b border-line bg-canvas/60 p-3 sm:grid-cols-[1fr_1fr_auto_auto]">
            <label className="grid gap-1 text-xs font-semibold text-navy">
              Rows
              <input type="number" min={1} max={12} value={tableRows} onChange={(event) => setTableRows(Number(event.target.value) || 1)} className="rounded-lg border border-line px-2 py-1.5" />
            </label>
            <label className="grid gap-1 text-xs font-semibold text-navy">
              Columns
              <input type="number" min={1} max={8} value={tableCols} onChange={(event) => setTableCols(Number(event.target.value) || 1)} className="rounded-lg border border-line px-2 py-1.5" />
            </label>
            <button type="button" onClick={insertTable} className="self-end rounded-xl bg-navy px-3 py-2 text-sm font-semibold text-white">
              Insert table
            </button>
            {editor?.isActive("table") ? (
              <button type="button" onClick={() => editor.chain().focus().deleteTable().run()} className="self-end rounded-xl px-3 py-2 text-sm font-semibold text-red-700 ring-1 ring-red-200">
                Delete table
              </button>
            ) : (
              <span />
            )}
            {editor?.isActive("table") ? (
              <div className="flex flex-wrap gap-2 sm:col-span-4">
                <button type="button" className="rounded-lg bg-white px-2 py-1 text-xs font-semibold text-navy ring-1 ring-line" onClick={() => editor.chain().focus().addColumnAfter().run()}>Add column</button>
                <button type="button" className="rounded-lg bg-white px-2 py-1 text-xs font-semibold text-navy ring-1 ring-line" onClick={() => editor.chain().focus().deleteColumn().run()}>Delete column</button>
                <button type="button" className="rounded-lg bg-white px-2 py-1 text-xs font-semibold text-navy ring-1 ring-line" onClick={() => editor.chain().focus().addRowAfter().run()}>Add row</button>
                <button type="button" className="rounded-lg bg-white px-2 py-1 text-xs font-semibold text-navy ring-1 ring-line" onClick={() => editor.chain().focus().deleteRow().run()}>Delete row</button>
              </div>
            ) : null}
          </div>
        ) : null}

        <EditorContent editor={editor} />
      </div>

      {help ? <span className="text-xs text-muted">{help}</span> : null}
      {error ? <span className="text-xs font-medium text-red-700">{error}</span> : null}
    </div>
  );
}
