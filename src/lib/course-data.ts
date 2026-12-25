/**
 * The one place that reads the course data. The chapter counts are worked
 * out here from the lesson files that really exist, so no component and no
 * stored figure can ever claim a chapter that has not been written.
 */
import { getCollection, getEntry } from "astro:content";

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

export async function loadCourse(): Promise<Course> {
  const entry = await getEntry("course", "course");
  const data = entry!.data;
  const written = await getCollection("lessons");

  const counts: Record<string, ChapterCount> = {};
  for (const lesson of written) {
    counts[lesson.id] = {
      total: lesson.data.chapters.length,
      done: lesson.data.chapters.filter((c) => c.status === "done").length,
    };
  }

  return {
    updated: data.updated,
    sample: data.sample,
    source: data.source,
    lessons: withChapterCounts(data.lessons as RoadmapLesson[], counts),
  };
}
