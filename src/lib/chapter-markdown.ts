/**
 * Turns one guide file into the parts a chapter page shows.
 *
 * The guide file is the source and its text is shown as written. Only two
 * sections are lifted out so they can be interactive, "Lỗi hiểu thường gặp"
 * (flip cards) and "Tự kiểm tra" (a self-marked quiz), and only when every
 * line of the section has the shape we know. Anything else, including a
 * section that is shaped differently, stays plain Markdown, so no text can
 * ever be dropped by a parse that went wrong.
 */

/** A piece of the file, still as Markdown source. */
export type ChapterSourcePart =
  | { kind: "markdown"; source: string }
  | { kind: "mistakes"; items: { wrong: string; actual: string }[] }
  | { kind: "selfCheck"; items: { question: string; answer: string }[] };

const FENCE_OPEN = /^ {0,3}(`{3,}|~{3,})/;

/** Heading text compared loosely: case, a trailing colon, extra spaces. */
function headingKey(line: string): string {
  return line
    .replace(/^#+\s*/, "")
    .trim()
    .replace(/[:：]\s*$/, "")
    .toLocaleLowerCase("vi");
}

/** "- **Hiểu sai:** … → **Thực tế:** …" */
const MISTAKE_LINE =
  /^\s*[-*+]\s+\*\*Hiểu sai\s*:?\s*\*\*\s*:?\s*(.+?)\s*(?:→|->)\s*\*\*Thực tế\s*:?\s*\*\*\s*:?\s*(.+?)\s*$/iu;

/** "1. **Question?** Đáp án: …" (the label may be bold too). */
const SELF_CHECK_LINE =
  /^\s*\d+[.)]\s+\*\*(.+?)\*\*\s*(?:\*\*)?Đáp án\s*:\s*(?:\*\*)?\s*(.+?)\s*$/iu;

function parseLines<T>(
  lines: string[],
  pattern: RegExp,
  make: (match: RegExpMatchArray) => T,
): T[] | undefined {
  const items: T[] = [];
  for (const line of lines) {
    if (line.trim() === "") continue;
    const match = line.match(pattern);
    if (!match) return undefined;
    items.push(make(match));
  }
  return items.length > 0 ? items : undefined;
}

function parseSection(
  key: string,
  body: string[],
): Exclude<ChapterSourcePart, { kind: "markdown" }> | undefined {
  if (key === "lỗi hiểu thường gặp") {
    const items = parseLines(body, MISTAKE_LINE, (m) => ({
      wrong: m[1]!,
      actual: m[2]!,
    }));
    return items && { kind: "mistakes", items };
  }
  if (key === "tự kiểm tra") {
    const items = parseLines(body, SELF_CHECK_LINE, (m) => ({
      question: m[1]!,
      answer: m[2]!,
    }));
    return items && { kind: "selfCheck", items };
  }
  return undefined;
}

export function splitChapter(source: string): ChapterSourcePart[] {
  const lines = source.split("\n");

  // Lines that start a level-1 or level-2 section, outside code fences.
  const starts: number[] = [];
  let fence: string | null = null;
  lines.forEach((line, index) => {
    const open = line.match(FENCE_OPEN);
    if (fence === null) {
      if (open) fence = open[1]!;
      else if (/^#{1,2}\s/.test(line)) starts.push(index);
      return;
    }
    const close = line.match(/^ {0,3}(`{3,}|~{3,})\s*$/);
    if (close && close[1]![0] === fence[0] && close[1]!.length >= fence.length) {
      fence = null;
    }
  });

  const parts: ChapterSourcePart[] = [];
  let cursor = 0;
  starts.forEach((start, i) => {
    if (!lines[start]!.startsWith("## ")) return;
    const end = starts[i + 1] ?? lines.length;
    const lifted = parseSection(
      headingKey(lines[start]!),
      lines.slice(start + 1, end),
    );
    if (!lifted) return;
    // The heading itself stays in the Markdown, so it keeps its place in
    // the text and in the table of contents.
    parts.push({ kind: "markdown", source: lines.slice(cursor, start + 1).join("\n") });
    parts.push(lifted);
    cursor = end;
  });
  if (cursor < lines.length) {
    parts.push({ kind: "markdown", source: lines.slice(cursor).join("\n") });
  }
  return parts.filter((part) => part.kind !== "markdown" || part.source.trim() !== "");
}

const COPY_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="size-3.5"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';

/** The labels a callout is drawn for, and the class each one gets. */
const CALLOUTS: Record<string, string> = {
  "Kết quả mong đợi": "callout callout-expected",
  "Tự kiểm tra": "callout callout-check",
};

/**
 * Presentation only: wraps what the renderer produced, never changes the
 * text. Code blocks get a bar with their language and a copy button, tables
 * get a scroll box for narrow screens, and a paragraph that opens with a
 * bold "Kết quả mong đợi" or "Tự kiểm tra" becomes a callout.
 */
export function decorateHtml(
  html: string,
  labels: { copy: string; copied: string },
): string {
  return html
    .replace(/<pre\b([^>]*)>([\s\S]*?)<\/pre>/g, (_, attributes: string, body: string) => {
      const language = attributes.match(/data-language="([^"]*)"/)?.[1] ?? "";
      const bar =
        `<div class="code-block-bar"><span class="code-block-lang">${language}</span>` +
        `<button type="button" class="code-block-copy" data-copy-code data-copy-label="${labels.copy}" data-copied-label="${labels.copied}">` +
        `${COPY_ICON}<span data-copy-text>${labels.copy}</span></button></div>`;
      return `<div class="code-block">${bar}<pre${attributes}>${body}</pre></div>`;
    })
    .replace(/<table>/g, '<div class="table-wrap"><table>')
    .replace(/<\/table>/g, "</table></div>")
    .replace(
      /<p><strong>(Kết quả mong đợi|Tự kiểm tra)/g,
      (_, label: string) => `<p class="${CALLOUTS[label]}"><strong>${label}`,
    );
}

/** One line of inline Markdown, rendered without its wrapping paragraph. */
export function unwrapParagraph(html: string): string {
  return html.trim().replace(/^<p>([\s\S]*)<\/p>$/, "$1");
}
