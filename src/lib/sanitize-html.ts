const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "strike",
  "h1",
  "h2",
  "h3",
  "h4",
  "ul",
  "ol",
  "li",
  "blockquote",
  "a",
  "img",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "colgroup",
  "col",
  "hr",
  "div",
  "span",
  "iframe",
]);

const ALLOWED_ATTRS = new Set([
  "href",
  "src",
  "alt",
  "title",
  "target",
  "rel",
  "class",
  "colspan",
  "rowspan",
  "width",
  "height",
  "allow",
  "allowfullscreen",
  "frameborder",
  "scrolling",
  "style",
]);

function safeUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/^(https?:\/\/|\/|#|mailto:)/i.test(trimmed)) return trimmed;
  return "";
}

/** Lightweight HTML sanitizer for blog visual-editor content (no jsdom dependency). */
export function sanitizeHtml(html: string) {
  let clean = html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");

  clean = clean.replace(/<\/?([a-z0-9]+)(\s[^>]*)?>/gi, (full, rawTag: string, rawAttrs = "") => {
    const tag = rawTag.toLowerCase();
    const closing = full.startsWith("</");
    if (!ALLOWED_TAGS.has(tag)) return "";
    if (closing) return `</${tag}>`;

    const attrs: string[] = [];
    const attrPattern = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/g;
    let match: RegExpExecArray | null;
    while ((match = attrPattern.exec(rawAttrs))) {
      const name = match[1].toLowerCase();
      const value = match[3] ?? match[4] ?? match[5] ?? "";
      if (!ALLOWED_ATTRS.has(name)) continue;
      if (name.startsWith("on")) continue;
      if (name === "href" || name === "src") {
        const url = safeUrl(value);
        if (!url) continue;
        if (tag === "iframe" && name === "src" && !/^(https?:\/\/)?(www\.)?(youtube\.com|youtube-nocookie\.com|youtu\.be)\//i.test(url)) {
          continue;
        }
        attrs.push(`${name}="${url.replace(/"/g, "&quot;")}"`);
        continue;
      }
      if (name === "style") {
        const safeStyle = value
          .replace(/expression\s*\(/gi, "")
          .replace(/url\s*\(\s*['"]?\s*javascript:/gi, "")
          .replace(/[<>]/g, "");
        if (safeStyle.trim()) attrs.push(`style="${safeStyle.replace(/"/g, "&quot;")}"`);
        continue;
      }
      attrs.push(`${name}="${String(value).replace(/"/g, "&quot;")}"`);
    }

    if (tag === "a") {
      if (!attrs.some((item) => item.startsWith("rel="))) attrs.push('rel="noopener noreferrer"');
    }
    if (tag === "iframe") {
      attrs.push('loading="lazy"');
    }

    return `<${tag}${attrs.length ? ` ${attrs.join(" ")}` : ""}>`;
  });

  return clean;
}
