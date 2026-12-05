import { z } from "zod";

const MAX_BLOB = 500_000;

function stripProto(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).filter(
      ([key]) => key !== "__proto__" && key !== "constructor" && key !== "prototype",
    ),
  );
}

function recoverList<T>(schema: z.ZodType<T>, value: unknown, max = 80): T[] {
  if (!Array.isArray(value)) return [];
  const out: T[] = [];
  for (const item of value) {
    const parsed = schema.safeParse(item);
    if (parsed.success) out.push(parsed.data);
    if (out.length >= max) break;
  }
  return out;
}

const nonNegInt = z.number().int().min(0).max(1_000_000);
const index4 = z.number().int().min(-1).max(7);
const shortId = z.string().max(40);
const label = z.string().max(80);
const verse = z.string().max(80);
const longText = z.string().max(2000);

export const KeepVerseSchema = z.object({
  ref: verse,
  text: longText,
  bookName: label.optional(),
  date: z.string().max(16).optional(),
});

export const DayRowSchema = z.object({
  ymd: z.string().max(16),
  label: z.string().max(8),
  seconds: z.number().finite().min(0).max(10_000_000),
});

export const MissedItemSchema = z.object({
  id: shortId,
  question: longText,
  options: z.array(z.string().max(400)).min(2).max(8),
  correctIndex: index4,
  chosenIndex: index4.nullable(),
  verse,
  verseText: longText,
  book: label,
  topic: label,
  state: z.enum(["da_ripassare", "in_custodia", "consolidato"]),
  due: z.boolean(),
  dueAt: z.string().max(16),
});

const BookStatSchema = z.object({
  correct: nonNegInt,
  wrong: nonNegInt,
});

export const ProgressSchema = z.object({
  correct: nonNegInt,
  wrong: nonNegInt,
  heard: z.array(verse).max(4000),
  answered: z.array(shortId).max(4000).optional(),
  byBook: z.record(z.string().max(40), BookStatSchema),
  days: z.array(DayRowSchema).max(14),
  missed: z.array(MissedItemSchema).max(400),
  kept: KeepVerseSchema.optional(),
  lastKind: z.string().max(24).optional(),
  lastId: shortId.optional(),
  lastLabel: label.optional(),
  lastAt: z.string().max(40).optional(),
  lastTick: z.number().finite().min(0).optional(),
  milestone800: z
    .object({
      ref: verse,
      text: longText,
      at: z.string().max(16),
      step: nonNegInt.optional(),
    })
    .optional(),
});

export const PublicQuestionSchema = z.object({
  id: shortId,
  kind: z.string().max(24).optional(),
  question: longText,
  options: z.array(z.string().max(400)).min(2).max(8),
  bookName: label.optional(),
});

export const PastQuizSchema = z.object({
  index: nonNegInt,
  question: PublicQuestionSchema,
  picked: index4,
  correctIndex: index4,
  verse,
  verseText: longText,
});

export const QuizSchema = z.object({
  kind: z.string().max(24),
  id: shortId,
  filterLabel: label,
  filterId: shortId.optional(),
  bookName: label.optional(),
  mode: z.enum(["quiz", "path"]),
  phase: z.enum(["play", "verse", "impression", "done", "pathdone"]),
  currentIndex: nonNegInt,
  total: nonNegInt,
  correctCount: nonNegInt,
  wrongCount: nonNegInt,
  questionIds: z.array(shortId).max(40),
  finished: z.boolean(),
  question: PublicQuestionSchema.optional(),
  past: z.array(PastQuizSchema).max(40),
  verses: z.array(KeepVerseSchema).max(8).optional(),
  keptVerse: KeepVerseSchema.nullable().optional(),
  impressions: z.array(z.string().max(240)).max(8).optional(),
  impression: z.string().max(240).optional(),
  closing: KeepVerseSchema.nullable().optional(),
});

export const LettoriMissedSchema = z.object({
  id: shortId,
  moduleId: shortId,
  track: z.string().max(24),
  question: longText,
  options: z.array(z.string().max(400)).min(2).max(8),
  correctIndex: index4,
  chosenIndex: index4,
  explain: longText,
  source: z.string().max(400),
});

export const LettoriSessionSchema = z.object({
  moduleId: shortId,
  track: z.enum(["formative", "verify", "practice"]),
  questionIds: z.array(shortId).max(80),
  currentIndex: nonNegInt,
  correctCount: nonNegInt,
  wrongCount: nonNegInt,
  missed: z.array(LettoriMissedSchema).max(80),
  past: z.array(PastQuizSchema).max(80),
  question: PublicQuestionSchema.optional(),
});

export const LettoriSchema = z.object({
  passed: z.array(shortId).max(80),
  missed: z.array(LettoriMissedSchema).max(400),
  answered: z.array(shortId).max(400).optional(),
  session: LettoriSessionSchema.optional(),
});

export type KeepVerse = z.infer<typeof KeepVerseSchema>;
export type DayRow = z.infer<typeof DayRowSchema>;
export type MissedItem = z.infer<typeof MissedItemSchema>;
export type ProgressBlob = z.infer<typeof ProgressSchema>;
export type PublicQuestion = z.infer<typeof PublicQuestionSchema>;
export type PastQuiz = z.infer<typeof PastQuizSchema>;
export type QuizBlob = z.infer<typeof QuizSchema>;
export type LettoriMissed = z.infer<typeof LettoriMissedSchema>;
export type LettoriBlob = z.infer<typeof LettoriSchema>;

export function decodeProgress(raw: unknown, fallback: ProgressBlob): ProgressBlob {
  const obj = stripProto(raw);
  if (!obj) return fallback;
  const merged: Record<string, unknown> = { ...fallback, ...obj };
  merged.heard = recoverList(verse, merged.heard, 4000);
  merged.answered = recoverList(shortId, merged.answered, 4000);
  merged.days = recoverList(DayRowSchema, merged.days, 14);
  if (!(merged.days as DayRow[]).length) merged.days = fallback.days;
  merged.missed = recoverList(MissedItemSchema, merged.missed, 400);
  const books = stripProto(merged.byBook);
  if (books) {
    const byBook: ProgressBlob["byBook"] = {};
    for (const [key, value] of Object.entries(books)) {
      const parsed = BookStatSchema.safeParse(value);
      if (parsed.success) byBook[key.slice(0, 40)] = parsed.data;
    }
    merged.byBook = byBook;
  } else {
    merged.byBook = fallback.byBook;
  }
  if (merged.kept != null) {
    const kept = KeepVerseSchema.safeParse(merged.kept);
    if (kept.success) merged.kept = kept.data;
    else delete merged.kept;
  }
  if (merged.milestone800 != null) {
    const mile = ProgressSchema.shape.milestone800.safeParse(merged.milestone800);
    if (mile.success) merged.milestone800 = mile.data;
    else delete merged.milestone800;
  }
  const parsed = ProgressSchema.safeParse(merged);
  return parsed.success ? parsed.data : fallback;
}

export function decodeQuiz(raw: unknown, fallback: QuizBlob | Record<string, never>): QuizBlob | Record<string, never> {
  const obj = stripProto(raw);
  if (!obj || typeof obj.kind !== "string" || !obj.kind) return fallback;
  obj.questionIds = recoverList(shortId, obj.questionIds, 40);
  obj.past = recoverList(PastQuizSchema, obj.past, 40);
  if (obj.verses != null) obj.verses = recoverList(KeepVerseSchema, obj.verses, 8);
  if (obj.impressions != null) obj.impressions = recoverList(z.string().max(240), obj.impressions, 8);
  if (obj.question != null) {
    const q = PublicQuestionSchema.safeParse(obj.question);
    if (q.success) obj.question = q.data;
    else delete obj.question;
  }
  if (obj.keptVerse != null) {
    const kept = KeepVerseSchema.safeParse(obj.keptVerse);
    obj.keptVerse = kept.success ? kept.data : null;
  }
  if (obj.closing != null) {
    const closing = KeepVerseSchema.safeParse(obj.closing);
    obj.closing = closing.success ? closing.data : null;
  }
  const parsed = QuizSchema.safeParse(obj);
  return parsed.success ? parsed.data : fallback;
}

export function decodeLettori(raw: unknown, fallback: LettoriBlob): LettoriBlob {
  const obj = stripProto(raw);
  if (!obj) return fallback;
  const passed = recoverList(shortId, obj.passed, 40);
  const missed = recoverList(LettoriMissedSchema, obj.missed, 400);
  const answered = recoverList(shortId, obj.answered, 400);
  let session: LettoriBlob["session"];
  if (obj.session && typeof obj.session === "object") {
    const src = stripProto(obj.session) ?? {};
    src.questionIds = recoverList(shortId, src.questionIds, 80);
    src.missed = recoverList(LettoriMissedSchema, src.missed, 80);
    src.past = recoverList(PastQuizSchema, src.past, 80);
    const parsed = LettoriSessionSchema.safeParse(src);
    if (parsed.success) session = parsed.data;
  }
  const parsed = LettoriSchema.safeParse({ passed, missed, answered: answered.length ? answered : undefined, session });
  return parsed.success ? parsed.data : fallback;
}

function encodeOrThrow<T>(schema: z.ZodType<T>, data: unknown): T {
  const parsed = schema.safeParse(data);
  if (parsed.success) return parsed.data;
  throw new Error("Salvataggio non riuscito");
}

export function encodeProgress(data: unknown): ProgressBlob {
  return encodeOrThrow(ProgressSchema, data);
}

export function encodeQuiz(data: unknown): QuizBlob {
  return encodeOrThrow(QuizSchema, data);
}

export function encodeLettori(data: unknown): LettoriBlob {
  return encodeOrThrow(LettoriSchema, data);
}

export function assertBlobSize(raw: string) {
  if (raw.length > MAX_BLOB) throw new Error("Dati troppo grandi");
}
