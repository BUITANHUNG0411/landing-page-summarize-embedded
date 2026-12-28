import { defineCollection } from "astro:content";
import { file, glob } from "astro/loaders";
import { docsSchema } from "@astrojs/starlight/schema";
import { z as astroZ } from "astro/zod";
import { z } from "zod";

import { chapterLoader } from "./lib/chapter-loader";

/** The four groups of the roadmap. Reader-facing labels live in the UI. */
const groupSchema = z.enum(["foundation", "peripherals", "vehicle-bus", "capstone"]);

/**
 * The roadmap entry for a lesson: its name and its place, nothing more. How
 * many chapters it has, and how many are written, are never stored here:
 * the chapters come from `syllabus.json` and the written ones are counted
 * from the files in `src/content/chapters/`.
 */
const courseLessonSchema = z.object({
  id: z.string(),
  number: z.number().int().min(1).max(24),
  title: z.string(),
  shortTitle: z.string(),
  group: groupSchema,
});

const course = defineCollection({
  loader: file("src/content/course.json", {
    parser: (text) => ({ course: JSON.parse(text) }),
  }),
  schema: z.object({
    updated: z.string(),
    /** True while any placeholder is on the site. The UI then says so out loud. */
    sample: z.boolean(),
    /** Credit for the original course material, shown on every lesson page. */
    source: z.string().min(1),
    lessons: z.array(courseLessonSchema).length(24),
  }),
});

/**
 * The real chapter list of each lesson: number and name only, taken from the
 * "##" headings of the course files by `scripts/build-syllabus.mjs`.
 */
const syllabusChapterSchema = z.object({
  number: z.number().int().min(1),
  title: z.string().min(1),
});

const syllabus = defineCollection({
  loader: file("src/content/syllabus.json", {
    parser: (text) => ({ syllabus: JSON.parse(text) }),
  }),
  schema: z.object({
    lessons: z
      .record(z.string().regex(/^bai\d{2}$/), z.array(syllabusChapterSchema))
      .refine((lessons) => Object.keys(lessons).length === 24, {
        message: "syllabus.json must list all 24 lessons",
      }),
  }),
});

/**
 * One part of a chapter page, in the order of the guide file. "markdown" is
 * the guide's own text, rendered as written; the other two are the sections
 * lifted out to be interactive, in the guide's own words. All strings are
 * HTML rendered from the guide file at build time.
 */
const chapterPartSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("markdown"), html: z.string() }),
  z.object({
    kind: z.literal("mistakes"),
    /** "Lỗi hiểu thường gặp": "Hiểu sai" and "Thực tế", word for word. */
    items: z.array(z.object({ wrong: z.string().min(1), actual: z.string().min(1) })).min(1),
  }),
  z.object({
    kind: z.literal("selfCheck"),
    /** "Tự kiểm tra": the question and the "Đáp án", word for word. */
    items: z.array(z.object({ question: z.string().min(1), answer: z.string().min(1) })).min(1),
  }),
]);

const chapterSchema = z.object({
  lesson: z.string().regex(/^bai\d{2}$/),
  number: z.number().int().min(1),
  /**
   * From the file's frontmatter: "studied" (I studied it, shown as "Đã học")
   * or "ai-draft" (written by an AI, not yet reviewed: "Chưa kiểm duyệt").
   */
  status: z.enum(["studied", "ai-draft"]),
  /** The file's own "#" heading. */
  title: z.string(),
  parts: z.array(chapterPartSchema).min(1),
  /** Every heading of the file, for the table of contents. */
  headings: z.array(z.object({ depth: z.number(), slug: z.string(), text: z.string() })),
});

const chapters = defineCollection({
  loader: chapterLoader({
    files: import.meta.glob<string>("./content/chapters/*/*.md", {
      query: "?raw",
      import: "default",
      eager: true,
    }),
  }),
  schema: chapterSchema,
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
    /** Extra widgets this lesson shows, in this order, above its chapters. */
    widgets: z.array(z.enum(["pipeline", "memory-map"])).default([]),
    pipeline: z.array(pipelineStageSchema).default([]),
    facts: z.record(z.string(), factSchema).default({}),
  }),
});

/**
 * One made-up chapter file, rendered the same way as the real ones, so
 * `/styleguide` shows exactly what a chapter page looks like. Never shown on
 * a lesson page.
 */
const styleguideChapters = defineCollection({
  loader: chapterLoader({
    files: import.meta.glob<string>("./components/styleguide/sample-chapter/*/*.md", {
      query: "?raw",
      import: "default",
      eager: true,
    }),
  }),
  schema: chapterSchema,
});

/**
 * Starlight requires a `docs` collection with its schema. It stays empty: lesson and chapter
 * pages are our own routes that use Starlight's layout. The two extra fields
 * are what those pages pass to it (see src/components/starlight/PageTitle.astro).
 */
const docs = defineCollection({
  // Nothing to load: there is no src/content/docs/ folder on purpose.
  loader: () => [],
  schema: docsSchema({
    extend: astroZ.object({
      status: astroZ.enum(["studied", "ai-draft"]).optional(),
      hideTitle: astroZ.boolean().optional(),
    }),
  }),
});

export const collections = { docs, course, syllabus, chapters, lessons, styleguideChapters };
