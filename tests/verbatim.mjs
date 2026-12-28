// Checks that every chapter page shows its guide file as written.
// Run after `npm run build` (it is part of `npm run qa`).
//
// For each src/content/chapters/<lesson>/chuong-NN.md and its built page:
//   1. every code block is on the page character for character, in order;
//   2. every word of the file appears on the page, in the same order.
// The page may add words of its own (buttons, labels), never drop one.
import { readdir, readFile } from "node:fs/promises";

const SRC = "src/content/chapters";
const DIST = "dist/bai";

const decode = (text) =>
  text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");

const words = (text) => text.match(/[\p{L}\p{N}]+/gu) ?? [];

function pageText(article) {
  return decode(
    article
      .replace(/<(script|style|button|summary|template)\b[\s\S]*?<\/\1>/g, " ")
      // Inside code, tags only wrap colour spans: drop them without a gap.
      .replace(/<pre\b[\s\S]*?<\/pre>/g, (pre) => ` ${pre.replace(/<[^>]+>/g, "")} `)
      .replace(/<\/?(strong|code|em|a)\b[^>]*>/g, "")
      .replace(/<[^>]+>/g, " "),
  );
}

let failures = 0;
let checked = 0;

for (const lesson of (await readdir(SRC)).sort()) {
  for (const name of (await readdir(`${SRC}/${lesson}`)).sort()) {
    if (!name.endsWith(".md")) continue;
    const slug = name.replace(/\.md$/, "");
    // The frontmatter (`status: …`) is data about the file, not guide text.
    const source = (await readFile(`${SRC}/${lesson}/${name}`, "utf8")).replace(
      /^---\r?\n[\s\S]*?\r?\n---\r?\n?/,
      "",
    );
    const html = await readFile(`${DIST}/${lesson}/${slug}/index.html`, "utf8");
    const article = html.slice(html.indexOf("<article"), html.indexOf("</article>"));
    const problems = [];

    const blocks = [...source.matchAll(/^(`{3,}|~{3,})[^\n]*\n([\s\S]*?)^\1\s*$/gm)].map((m) => m[2]);
    const pres = [...article.matchAll(/<pre\b[^>]*>([\s\S]*?)<\/pre>/g)].map((m) =>
      decode(m[1].replace(/<[^>]+>/g, "")),
    );
    if (blocks.length !== pres.length) {
      problems.push(`${blocks.length} code blocks in the file, ${pres.length} on the page`);
    }
    blocks.forEach((block, i) => {
      if (pres[i] !== undefined && block.replace(/\n$/, "") !== pres[i].replace(/\n$/, "")) {
        problems.push(`code block ${i + 1} differs`);
      }
    });

    const onPage = words(pageText(article));
    let at = 0;
    const missing = [];
    for (const word of words(source)) {
      const found = onPage.indexOf(word, at);
      if (found === -1) missing.push(word);
      else at = found + 1;
    }
    if (missing.length > 0) {
      problems.push(`${missing.length} words missing or out of order: ${missing.slice(0, 10).join(" ")}`);
    }

    checked += 1;
    if (problems.length > 0) {
      failures += 1;
      console.error(`✗ ${lesson}/${slug}\n  ${problems.join("\n  ")}`);
    } else {
      console.log(`✓ ${lesson}/${slug}: ${blocks.length} code blocks, all words in order`);
    }
  }
}

console.log(`${checked} chapter page(s) checked, ${failures} with problems.`);
if (failures > 0) process.exit(1);
