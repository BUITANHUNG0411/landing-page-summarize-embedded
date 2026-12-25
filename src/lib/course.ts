/** Helpers over the course data. No component works out these rules itself. */

export type Group = "foundation" | "peripherals" | "vehicle-bus" | "capstone";

export interface CourseLesson {
  id: string;
  number: number;
  title: string;
  shortTitle: string;
  group: Group;
  chaptersTotal: number;
  chaptersDone: number;
}

/** The order the roadmap shows the four groups in. */
export const GROUP_ORDER: Group[] = [
  "foundation",
  "peripherals",
  "vehicle-bus",
  "capstone",
];

/**
 * How complete a lesson's guide is. This is about the guide, never about how
 * far anyone has studied.
 */
export type LessonState = "done" | "partial" | "todo";

export function lessonState(lesson: CourseLesson): LessonState {
  if (lesson.chaptersDone === 0) return "todo";
  if (lesson.chaptersTotal > 0 && lesson.chaptersDone >= lesson.chaptersTotal) {
    return "done";
  }
  return "partial";
}

export function groupedLessons(
  lessons: CourseLesson[],
): { group: Group; lessons: CourseLesson[] }[] {
  return GROUP_ORDER.map((group) => ({
    group,
    lessons: lessons
      .filter((lesson) => lesson.group === group)
      .sort((a, b) => a.number - b.number),
  }));
}

export interface Coverage {
  done: number;
  total: number;
  /** 0 to 1. Zero when nothing is known yet, so no division by zero. */
  ratio: number;
  lessonsStarted: number;
}

export function coverage(lessons: CourseLesson[]): Coverage {
  const done = lessons.reduce((sum, lesson) => sum + lesson.chaptersDone, 0);
  const total = lessons.reduce((sum, lesson) => sum + lesson.chaptersTotal, 0);
  return {
    done,
    total,
    ratio: total === 0 ? 0 : done / total,
    lessonsStarted: lessons.filter((lesson) => lesson.chaptersDone > 0).length,
  };
}

/** The lessons a reader can actually start with, best first. */
export function readyLessons(lessons: CourseLesson[], limit = 3): CourseLesson[] {
  return lessons
    .filter((lesson) => lesson.chaptersDone > 0)
    .sort((a, b) => a.number - b.number)
    .slice(0, limit);
}
