import { z } from "zod";

const id = z.string().min(1).max(40).regex(/^[a-z0-9-]+$/, "id: solo minuscole, numeri e trattini");
const verse = z.object({
  ref: z.string().min(1).max(80),
  text: z.string().min(1).max(2000),
  bookName: z.string().max(80).optional(),
});

export const LettoriModSchema = z.object({
  id,
  n: z.number().int().min(1).max(99),
  cycle: z.number().int().min(1).max(20),
  title: z.string().min(1).max(160),
  subtitle: z.string().min(1).max(320),
  intro: z.string().max(1200).optional(),
  prova: z.boolean().optional(),
  keepVerse: verse.optional(),
  passedText: z.string().max(500).optional(),
  serviceBadge: z.boolean().optional(),
  openAlways: z.boolean().optional(),
});

export const LettoriQSchema = z.object({
  id,
  moduleId: id,
  track: z.enum(["formative", "verify"]),
  question: z.string().min(1).max(800),
  options: z.tuple([z.string().min(1).max(400), z.string().min(1).max(400), z.string().min(1).max(400), z.string().min(1).max(400)]),
  correct: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  explain: z.string().min(1).max(2000),
  source: z.string().min(1).max(400),
});

export const BibleQuestionSchema = z.object({
  id,
  prompt: z.string().min(1).max(800),
  options: z.tuple([z.string().min(1).max(400), z.string().min(1).max(400), z.string().min(1).max(400), z.string().min(1).max(400)]),
  answer: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  verseRef: z.string().min(1).max(80),
  verseText: z.string().min(1).max(2000),
  bookId: z.string().min(1).max(40),
  themes: z.array(z.string().min(1).max(40)).min(1).max(12),
});

export type LettoriMod = z.infer<typeof LettoriModSchema>;
export type LettoriQ = z.infer<typeof LettoriQSchema>;
export type BibleQuestion = z.infer<typeof BibleQuestionSchema>;

function issuePath(err: z.ZodError) {
  return err.issues
    .slice(0, 8)
    .map((i) => `${i.path.join(".") || "(radice)"}: ${i.message}`)
    .join("; ");
}

function uniqueIds(kind: string, ids: string[]) {
  const seen = new Set<string>();
  for (const value of ids) {
    if (seen.has(value)) throw new Error(`${kind}: id duplicato «${value}»`);
    seen.add(value);
  }
}

export function parseLettoriContent(modulesRaw: unknown, questionsRaw: unknown) {
  const mods = z.array(LettoriModSchema).min(1).safeParse(modulesRaw);
  if (!mods.success) throw new Error(`Moduli All'ambone non validi. ${issuePath(mods.error)}`);
  const qs = z.array(LettoriQSchema).min(1).safeParse(questionsRaw);
  if (!qs.success) throw new Error(`Domande All'ambone non valide. ${issuePath(qs.error)}`);

  uniqueIds("Moduli All'ambone", mods.data.map((m) => m.id));
  uniqueIds("Domande All'ambone", qs.data.map((q) => q.id));

  const byId = new Map(mods.data.map((m) => [m.id, m]));
  for (const q of qs.data) {
    if (!byId.has(q.moduleId)) throw new Error(`Domanda «${q.id}»: modulo «${q.moduleId}» inesistente`);
  }
  for (const mod of mods.data) {
    const pool = qs.data.filter((q) => q.moduleId === mod.id);
    const formative = pool.filter((q) => q.track === "formative");
    const verify = pool.filter((q) => q.track === "verify");
    if (!formative.length) throw new Error(`Modulo «${mod.id}»: manca almeno una domanda formative`);
    if (!verify.length) throw new Error(`Modulo «${mod.id}»: manca almeno una domanda verify`);
  }
  const cycles = [...new Set(mods.data.map((m) => m.cycle))].sort((a, b) => a - b);
  for (let i = 0; i < cycles.length; i += 1) {
    if (cycles[i] !== i + 1) throw new Error(`Cicli All'ambone: servono 1,2,3… consecutivi (trovato ${cycles.join(",")})`);
  }
  return { modules: mods.data, questions: qs.data, cycles };
}

export function parseBibleQuestions(raw: unknown, bookIds: Iterable<string>) {
  const parsed = z.array(BibleQuestionSchema).min(1).safeParse(raw);
  if (!parsed.success) throw new Error(`Domande bibliche non valide. ${issuePath(parsed.error)}`);
  uniqueIds("Domande bibliche", parsed.data.map((q) => q.id));
  const books = new Set(bookIds);
  for (const q of parsed.data) {
    if (!books.has(q.bookId)) throw new Error(`Domanda «${q.id}»: libro «${q.bookId}» assente dal catalogo`);
  }
  return parsed.data;
}
