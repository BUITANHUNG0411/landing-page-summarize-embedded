// Builds the chapter list of the 24 lessons from the "##" headings of the course files.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const [root, out] = process.argv.slice(2);
const lessons = {};
const report = [];
for (const dir of readdirSync(root).filter((d) => /^Bai_\d\d_/.test(d)).sort()) {
  const id = "bai" + dir.slice(4, 6);
  const file = readdirSync(join(root, dir)).find((f) => /^BAI_.*\.md$/.test(f));
  const lines = readFileSync(join(root, dir, file), "utf8").split("\n");
  let fence = null;
  const h2 = [];
  for (const line of lines) {
    const m = line.match(/^\s*(```+|~~~+)/);
    if (m) { if (!fence) fence = m[1][0]; else if (m[1][0] === fence) fence = null; continue; }
    if (!fence && /^## /.test(line)) h2.push(line.slice(3).trim());
  }
  const numbered = [];
  const parts = [];
  for (const h of h2) {
    let m = h.match(/^(?:Chương\s+)?(\d+)\.\s+(.+)$/);
    if (m) { numbered.push({ number: Number(m[1]), title: m[2].trim() }); continue; }
    m = h.match(/^(?:Phần|PHẦN)\s+([IVX]+|[A-Z])\s*[—–.-]\s*(.+)$/);
    if (m && !/^Phần mở rộng/i.test(h)) parts.push({ title: m[2].trim(), key: m[1] });
  }
  let chapters = numbered;
  if (numbered.length === 0) chapters = parts.map((p, i) => ({ number: i + 1, title: p.title }));
  chapters.forEach((c, i) => { if (c.number !== i + 1) report.push(`${id}: chapter ${i + 1} is numbered ${c.number}`); });
  lessons[id] = chapters.map(({ number, title }) => ({ number, title }));
  report.push(`${id}: ${chapters.length} (${numbered.length ? "numbered" : "parts"}) skipped: ${h2.filter((h) => !chapters.some((c) => h.endsWith(c.title))).join(" | ")}`);
}
writeFileSync(out, JSON.stringify({ lessons }, null, 2) + "\n");
console.log(report.join("\n"));
