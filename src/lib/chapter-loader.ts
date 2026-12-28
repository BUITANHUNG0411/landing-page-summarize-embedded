/**
 * Content loader for the chapter files in `src/content/chapters/`.
 *
 * Each file is a guide file copied in as written, at
 * `<lesson>/chuong-NN.md`. The loader renders it with Astro's own Markdown
 * processor, lifts out the two interactive sections (see
 * `chapter-markdown.ts`), and stores the parts in order.
 *
 * The files arrive as raw text through Vite's `import.meta.glob`, written
 * out in `content.config.ts`, so the loader needs no file system access.
 */
import type { Loader } from "astro/loaders";

import { decorateHtml, splitChapter, unwrapParagraph } from "./chapter-markdown";
import { ui } from "./strings";

/** "./content/chapters/bai02/chuong-01.md" → lesson and chapter number. */
const FILE_PATH = /\/(bai\d{2})\/chuong-(\d{2})\.md$/;

/**
 * The frontmatter block at the top of a chapter file, if any. It holds data
 * about the file (such as `status`), never guide text: the body below it is
 * what the page shows. Only flat `key: value` lines are read.
 */
const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

export function splitFrontmatter(raw: string): { meta: Record<string, string>; body: string } {
  const match = raw.match(FRONTMATTER);
  if (!match) return { meta: {}, body: raw };
  const meta: Record<string, string> = {};
  for (const line of match[1]!.split(/\r?\n/)) {
    const pair = line.match(/^([A-Za-z][\w-]*):\s*(.*?)\s*$/);
    if (pair) meta[pair[1]!] = pair[2]!.replace(/^(["'])(.*)\1$/, "$2");
  }
  return { meta, body: raw.slice(match[0].length) };
}

interface Heading {
  depth: number;
  slug: string;
  text: string;
}

export function chapterLoader(options: {
  /** Raw file text by path relative to `src/`, from `import.meta.glob`. */
  files: Record<string, string>;
}): Loader {
  return {
    name: "chapter-loader",
    load: async ({ config, store, parseData, generateDigest, logger }) => {
      // Astro's own renderer, created directly so that smart punctuation can
      // be switched off: it would turn "--version" in running text into
      // "–version", and a guide's text must stay exactly as written.
      const renderer = await config.markdown.processor.createRenderer({
        image: config.image,
        syntaxHighlight: config.markdown.syntaxHighlight,
        shikiConfig: config.markdown.shikiConfig,
        smartypants: false,
      });
      const labels = { copy: ui.copy, copied: ui.copied };

      store.clear();
      for (const [path, raw] of Object.entries(options.files).sort()) {
        const match = path.match(FILE_PATH);
        const filePath = `src/${path.replace(/^\.\//, "")}`;
        if (!match) {
          logger.warn(`${filePath} is not named <baiXX>/chuong-NN.md and was skipped.`);
          continue;
        }
        const lesson = match[1]!;
        const id = `${lesson}/chuong-${match[2]}`;

        const parts = [];
        const headings: Heading[] = [];
        const seen = new Set<string>();
        let title = "";

        const { meta, body } = splitFrontmatter(raw);

        for (const part of splitChapter(body)) {
          if (part.kind === "markdown") {
            const { code, metadata } = await renderer.render(part.source);
            let html = decorateHtml(code, labels);
            for (const heading of metadata.headings) {
              // Each part is rendered on its own, so two parts could hand
              // out the same id. The later one gets a suffix.
              let slug = heading.slug;
              for (let n = 1; seen.has(slug); n += 1) slug = `${heading.slug}-${n}`;
              if (slug !== heading.slug) {
                html = html.replace(`id="${heading.slug}"`, `id="${slug}"`);
              }
              seen.add(slug);
              if (heading.depth === 1 && !title) title = heading.text;
              headings.push({ depth: heading.depth, slug, text: heading.text });
            }
            parts.push({ kind: "markdown", html });
          } else if (part.kind === "mistakes") {
            const items = [];
            for (const item of part.items) {
              items.push({
                wrong: unwrapParagraph((await renderer.render(item.wrong)).code),
                actual: unwrapParagraph((await renderer.render(item.actual)).code),
              });
            }
            parts.push({ kind: "mistakes", items });
          } else {
            const items = [];
            for (const item of part.items) {
              items.push({
                question: unwrapParagraph((await renderer.render(item.question)).code),
                answer: unwrapParagraph((await renderer.render(item.answer)).code),
              });
            }
            parts.push({ kind: "selfCheck", items });
          }
        }

        const data = await parseData({
          id,
          data: { lesson, number: Number(match[2]), status: meta.status, title, parts, headings },
          filePath,
        });
        store.set({ id, data, digest: generateDigest(raw), filePath });
      }
    },
  };
}
