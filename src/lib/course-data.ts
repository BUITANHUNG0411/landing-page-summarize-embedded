/**
 * The one place that reads the course data. A lesson's chapters come from
 * the course syllabus, and a chapter counts as written only when its guide
 * file exists in `src/content/chapters/`, so no component and no stored
 * figure can ever claim a chapter that has not been written.
 */
import { getCollection, getEntry, type CollectionEntry } from "astro:content";

import {
  withChapterCounts,
  type ChapterCount,
  type CourseLesson,
  type RoadmapLesson,
} from "@/lib/course";

export interface Course {
  updated: string;
  /** True while anything on the site is a placeholder. */
  sample: boolean;
  source: string;
  lessons: CourseLesson[];
}

/** One chapter of a lesson, as the syllabus names it. */
export interface LessonChapter {
  number: number;
  /** URL segment: "chuong-02". */
  slug: string;
  /** The name the course gives the chapter. */
  title: string;
  /** The guide file, when one has been written. */
  entry?: CollectionEntry<"chapters">;
}

export function chapterSlug(number: number): string {
  return `chuong-${String(number).padStart(2, "0")}`;
}

/** "Chương 02" */
export function chapterLabel(number: number): string {
  return `Chương ${String(number).padStart(2, "0")}`;
}

/** Every lesson's chapters, with the written ones attached. */
export async function loadChapters(): Promise<Record<string, LessonChapter[]>> {
  const syllabus = (await getEntry("syllabus", "syllabus"))!.data.lessons;
  const written = await getCollection("chapters");

  for (const entry of written) {
    const known = syllabus[entry.data.lesson]?.some(
      (chapter) => chapter.number === entry.data.number,
    );
    if (!known) {
      throw new Error(
        `src/content/chapters/${entry.id}.md has no chapter ${entry.data.number} in syllabus.json for ${entry.data.lesson}.`,
      );
    }
  }

  const result: Record<string, LessonChapter[]> = {};
  for (const [lesson, chapters] of Object.entries(syllabus)) {
    result[lesson] = chapters.map((chapter) => ({
      number: chapter.number,
      slug: chapterSlug(chapter.number),
      // Backticks are Markdown markup in a heading, not part of its name.
      title: chapter.title.replaceAll("`", ""),
      entry: written.find(
        (entry) => entry.data.lesson === lesson && entry.data.number === chapter.number,
      ),
    }));
  }
  return result;
}

export async function loadCourse(): Promise<Course> {
  const entry = await getEntry("course", "course");
  const data = entry!.data;
  const chapters = await loadChapters();

  const counts: Record<string, ChapterCount> = {};
  for (const [lesson, list] of Object.entries(chapters)) {
    counts[lesson] = {
      total: list.length,
      done: list.filter((chapter) => chapter.entry).length,
    };
  }

  return {
    updated: data.updated,
    sample: data.sample,
    source: data.source,
    lessons: withChapterCounts(data.lessons as RoadmapLesson[], counts),
  };
}
