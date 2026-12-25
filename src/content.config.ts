import { defineCollection } from "astro:content";
import { file, glob } from "astro/loaders";
import { z } from "zod";

/**
 * Whether a chapter's guide has been written. Nothing here records how far
 * anyone has studied: the site is a guide, not a diary.
 */
const statusSchema = z.enum(["done", "todo"]);

/** The four groups of the roadmap. Reader-facing labels live in the UI. */
const groupSchema = z.enum(["foundation", "peripherals", "vehicle-bus", "capstone"]);

const courseLessonSchema = z
  .object({
    id: z.string(),
    number: z.number().int().min(1).max(24),
    title: z.string(),
    shortTitle: z.string(),
    group: groupSchema,
    /** How many chapters the lesson is known to have. 0 while unknown. */
    chaptersTotal: z.number().int().min(0),
    /** How many of them already have a written guide. */
    chaptersDone: z.number().int().min(0),
  })
  .refine((lesson) => lesson.chaptersDone <= lesson.chaptersTotal, {
    message: "chaptersDone cannot be larger than chaptersTotal",
  });

const course = defineCollection({
  loader: file("src/content/course.json", {
    parser: (text) => ({ course: JSON.parse(text) }),
  }),
  schema: z.object({
    updated: z.string(),
    /** True while the figures are placeholders. The UI then says so out loud. */
    sample: z.boolean(),
    /** Credit for the original course material, shown on every lesson page. */
    source: z.string().min(1),
    lessons: z.array(courseLessonSchema).length(24),
  }),
});

/** "Lỗi hiểu thường gặp": what people usually believe, and what is actually true. */
const commonMistakeSchema = z.object({
  question: z.string(),
  wrong: z.string(),
  actual: z.string(),
  why: z.string().default(""),
});

/** "Khái niệm cần nắm". */
const conceptSchema = z.object({
  term: z.string(),
  explain: z.string(),
});

/** "Thực hành từng bước". */
const stepSchema = z.object({
  title: z.string(),
  detail: z.string().default(""),
  command: z.string().default(""),
});

/** "Ví dụ output thật". */
const outputSchema = z.object({
  command: z.string(),
  output: z.string(),
  /** true only when the output was really produced and appears in a guide file. */
  real: z.boolean(),
  note: z.string().default(""),
});

/** "Tự kiểm tra". */
const selfCheckSchema = z.object({
  question: z.string(),
  options: z.array(z.string()).min(2),
  answer: z.number().int().min(0),
  explain: z.string(),
});

/** "Đọc tiếp": where to go next, inside this site. */
const readNextSchema = z.object({
  label: z.string(),
  href: z.string(),
});

/** One chapter of a lesson, in the order of the guide template. */
const chapterSchema = z.object({
  id: z.string(),
  title: z.string(),
  status: statusSchema,
  /** "Vì sao cần bước này" */
  why: z.string().default(""),
  concepts: z.array(conceptSchema).default([]),
  steps: z.array(stepSchema).default([]),
  outputs: z.array(outputSchema).default([]),
  commonMistakes: z.array(commonMistakeSchema).default([]),
  selfCheck: z.array(selfCheckSchema).default([]),
  /** "Tóm tắt": a few short lines. */
  summary: z.array(z.string()).default([]),
  readNext: z.array(readNextSchema).default([]),
});

/** One stage of a build chain, for the PipelineDiagram widget. */
const pipelineStageSchema = z.object({
  id: z.string(),
  /** Short label on the block, e.g. ".elf". */
  label: z.string(),
  title: z.string(),
  /** The program that produces this stage. Empty for the first one. */
  tool: z.string().default(""),
  input: z.string().default(""),
  output: z.string().default(""),
  command: z.string().default(""),
});

/** A real figure from a build; no source means no entry. */
const factSchema = z.object({
  value: z.string(),
  source: z.string().min(1),
});

const lessons = defineCollection({
  loader: glob({ pattern: "*.json", base: "./src/content/lessons" }),
  schema: z.object({
    title: z.string(),
    tagline: z.string().default(""),
    updated: z.string(),
    /** Overrides the course-wide credit line when this lesson needs its own. */
    source: z.string().default(""),
    chapters: z.array(chapterSchema).default([]),
    /** Extra widgets this lesson shows, in this order, above its chapters. */
    widgets: z.array(z.enum(["pipeline", "memory-map"])).default([]),
    pipeline: z.array(pipelineStageSchema).default([]),
    facts: z.record(z.string(), factSchema).default({}),
  }),
});

export const collections = { course, lessons };
