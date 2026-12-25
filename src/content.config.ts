import { defineCollection } from "astro:content";
import { file, glob } from "astro/loaders";
import { z } from "zod";

/** Study status of a lesson or of one of its sections. */
const statusSchema = z.enum(["done", "learning", "todo"]);

/** The four groups of the roadmap. Reader-facing labels live in the UI. */
const groupSchema = z.enum(["foundation", "peripherals", "vehicle-bus", "capstone"]);

const courseLessonSchema = z.object({
  id: z.string(),
  number: z.number().int().min(1).max(24),
  title: z.string(),
  shortTitle: z.string(),
  group: groupSchema,
  status: statusSchema,
  /** 0 to 1: done sections divided by the lesson's known total. */
  progress: z.number().min(0).max(1),
  /** Id of the section being studied, when the lesson is in progress. */
  current: z.string().optional(),
});

const course = defineCollection({
  loader: file("src/content/course.json", {
    parser: (text) => ({ course: JSON.parse(text) }),
  }),
  schema: z.object({
    updated: z.string(),
    lessons: z.array(courseLessonSchema).length(24),
  }),
});

const misconceptionSchema = z.object({
  question: z.string(),
  myAnswer: z.string(),
  why: z.string(),
  correct: z.string(),
  resolved: z.boolean().default(false),
});

const outputSchema = z.object({
  command: z.string(),
  output: z.string(),
  /** true only when I ran it myself and it appears in a progress file. */
  real: z.boolean(),
  note: z.string().default(""),
});

const sectionSchema = z.object({
  id: z.string(),
  title: z.string(),
  status: statusSchema,
  remember: z.array(z.string()).default([]),
  misconceptions: z.array(misconceptionSchema).default([]),
  outputs: z.array(outputSchema).default([]),
  review: z.array(z.string()).default([]),
});

const quizItemSchema = z.object({
  question: z.string(),
  options: z.array(z.string()).min(2),
  answer: z.number().int().min(0),
  explain: z.string(),
  section: z.string(),
});

/** A real figure from the build; no source means no entry. */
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
    sections: z.array(sectionSchema).default([]),
    quiz: z.array(quizItemSchema).default([]),
    facts: z.record(z.string(), factSchema).default({}),
  }),
});

export const collections = { course, lessons };
