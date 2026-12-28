/**
 * The Starlight sidebar, built once when the site config loads: the four
 * roadmap groups, each lesson as a collapsed group, and every chapter the
 * syllabus lists. A chapter whose guide file is missing stays in the list,
 * dimmed, with a "Chưa có" badge.
 *
 * It reads the same files as the content collections (course.json,
 * syllabus.json, src/content/chapters/), because astro.config.mjs runs
 * before the collections exist.
 */
import { existsSync, readFileSync } from "node:fs";

import { groupLabel } from "./strings";

type Group = keyof typeof groupLabel;

interface CourseFile {
  lessons: { id: string; number: number; shortTitle: string; group: Group }[];
}

interface SyllabusFile {
  lessons: Record<string, { number: number; title: string }[]>;
}

const pad = (n: number) => String(n).padStart(2, "0");

export function buildSidebar(root: URL) {
  const read = <T>(path: string): T =>
    JSON.parse(readFileSync(new URL(path, root), "utf8")) as T;
  const course = read<CourseFile>("src/content/course.json");
  const syllabus = read<SyllabusFile>("src/content/syllabus.json");

  return (Object.keys(groupLabel) as Group[]).map((group) => ({
    label: groupLabel[group],
    items: course.lessons
      .filter((lesson) => lesson.group === group)
      .map((lesson) => ({
        label: `Bài ${pad(lesson.number)} · ${lesson.shortTitle}`,
        collapsed: true,
        items: [
          { label: "Tổng quan bài", link: `/bai/${lesson.id}/` },
          ...(syllabus.lessons[lesson.id] ?? []).map((chapter) => {
            const slug = `chuong-${pad(chapter.number)}`;
            const written = existsSync(
              new URL(`src/content/chapters/${lesson.id}/${slug}.md`, root),
            );
            // Backticks are Markdown markup in a heading, not part of its name.
            const label = `${pad(chapter.number)} · ${chapter.title.replaceAll("`", "")}`;
            const link = `/bai/${lesson.id}/${slug}/`;
            return written
              ? { label, link }
              : {
                  label,
                  link,
                  attrs: { class: "chapter-missing" },
                  badge: { text: "Chưa có", class: "chapter-missing-badge" },
                };
          }),
        ],
      })),
  }));
}
