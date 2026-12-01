/** Detect stored HTML from the visual editor vs older markdown-lite posts. */
export function isHtmlContent(text: string) {
  return /<\/?(p|h[1-6]|ul|ol|li|table|thead|tbody|tr|th|td|img|a|blockquote|pre|hr|div|span|strong|em|u)\b/i.test(text);
}

/** Convert legacy markdown-lite into simple HTML for the visual editor. */
export function markdownLiteToHtml(text: string) {
  const source = text.replace(/\r\n/g, "\n").trim();
  if (!source) return "<p></p>";
  if (isHtmlContent(source)) return source;

  const blocks = source.split(/\n{2,}/).filter(Boolean);
  const html: string[] = [];

  for (const block of blocks) {
    const lines = block.split("\n").map((line) => line.trimEnd()).filter((line) => line.length > 0);
    if (/^!\[[^\]]*\]\([^)]+\)$/.test(block.trim())) {
      const match = block.trim().match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      if (match) {
        html.push(`<p><img src="${escapeAttr(match[2])}" alt="${escapeAttr(match[1])}" /></p>`);
        continue;
      }
    }
    if (lines.length >= 2 && lines.every((line) => line.trim().startsWith("|") && line.trim().endsWith("|"))) {
      const divider = lines[1].trim();
      if (/^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?$/.test(divider)) {
        const cells = (line: string) =>
          line
            .trim()
            .replace(/^\|/, "")
            .replace(/\|$/, "")
            .split("|")
            .map((cell) => cell.trim());
        const header = cells(lines[0]);
        const body = lines.slice(2).map(cells);
        html.push(
          [
            "<table>",
            "<thead><tr>",
            ...header.map((cell) => `<th>${inlineMarkdown(cell)}</th>`),
            "</tr></thead>",
            "<tbody>",
            ...body.map((row) => `<tr>${row.map((cell) => `<td>${inlineMarkdown(cell)}</td>`).join("")}</tr>`),
            "</tbody></table>",
          ].join(""),
        );
        continue;
      }
    }
    if (block.startsWith("## ")) {
      html.push(`<h2>${inlineMarkdown(block.slice(3))}</h2>`);
      continue;
    }
    if (block.startsWith("# ")) {
      html.push(`<h2>${inlineMarkdown(block.slice(2))}</h2>`);
      continue;
    }
    if (lines.every((line) => line.startsWith("- "))) {
      html.push(`<ul>${lines.map((line) => `<li>${inlineMarkdown(line.slice(2))}</li>`).join("")}</ul>`);
      continue;
    }
    html.push(`<p>${inlineMarkdown(block.replace(/\n/g, " "))}</p>`);
  }

  return html.join("") || "<p></p>";
}

function escapeAttr(value: string) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function inlineMarkdown(text: string) {
  const pattern = /(\*\*[^*]+\*\*|!\[[^\]]*\]\([^)]+\)|\[[^\]]+\]\([^)]+\))/g;
  return text
    .split(pattern)
    .map((part) => {
      if (part.startsWith("**") && part.endsWith("**")) return `<strong>${escapeHtml(part.slice(2, -2))}</strong>`;
      const image = part.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      if (image) return `<img src="${escapeAttr(image[2])}" alt="${escapeAttr(image[1])}" />`;
      const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (link) return `<a href="${escapeAttr(link[2])}">${escapeHtml(link[1])}</a>`;
      return escapeHtml(part);
    })
    .join("");
}
