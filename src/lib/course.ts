/** Helpers over the course data. No component works out these rules itself. */

export type Group = "foundation" | "peripherals" | "vehicle-bus" | "capstone";

/** What `course.json` stores: the name and the place of a lesson. */
export interface RoadmapLesson {
  id: string;
  number: number;
  title: string;
  shortTitle: string;
  group: Group;
}

/**
 * A lesson with its chapters counted. The two counts never come from
 * `course.json`: the total is the length of the lesson's syllabus entry and
 * the done count is the number of guide files that really exist.
 */
export interface CourseLesson extends RoadmapLesson {
  chaptersTotal: number;
  chaptersDone: number;
}

/** Counted from the syllabus and the chapter files: `{ bai02: { total: 11, done: 2 } }`. */
export interface ChapterCount {
  total: number;
  done: number;
}

export function withChapterCounts(
  lessons: RoadmapLesson[],
  counts: Record<string, ChapterCount>,
): CourseLesson[] {
  return lessons.map((lesson) => ({
    ...lesson,
    chaptersTotal: counts[lesson.id]?.total ?? 0,
    chaptersDone: counts[lesson.id]?.done ?? 0,
  }));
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
  /** Lessons that have at least one written chapter, out of all of them. */
  lessonsDone: number;
  lessonsTotal: number;
  /** 0 to 1, over the lessons. */
  ratio: number;
  /**
   * Chapters: the total from the syllabus, the done count only from guide
   * files that really exist. With no syllabus at all both are 0, and the
   * interface then shows no number
   * rather than a made-up one.
   */
  chaptersDone: number;
  chaptersTotal: number;
}

export function coverage(lessons: CourseLesson[]): Coverage {
  const lessonsDone = lessons.filter(
    (lesson) => lesson.chaptersDone > 0,
  ).length;
  return {
    lessonsDone,
    lessonsTotal: lessons.length,
    ratio: lessons.length === 0 ? 0 : lessonsDone / lessons.length,
    chaptersDone: lessons.reduce((sum, l) => sum + l.chaptersDone, 0),
    chaptersTotal: lessons.reduce((sum, l) => sum + l.chaptersTotal, 0),
  };
}

/** The lessons a reader can actually start with, best first. */
export function readyLessons(lessons: CourseLesson[], limit = 3): CourseLesson[] {
  return lessons
    .filter((lesson) => lesson.chaptersDone > 0)
    .sort((a, b) => a.number - b.number)
    .slice(0, limit);
}
