import { bookById, bookOfRef, type Testament } from "./catalog";
import questionsJson from "@/data/questions.json";
import discernimentoJson from "@/data/discernimento.json";
import { parseBibleQuestions, type BibleQuestion } from "./content-schema";

export type Question = BibleQuestion;

export const questions = parseBibleQuestions(
  [...questionsJson, ...discernimentoJson],
  Object.keys(bookById),
);

for (const q of questions) {
  const fromVerse = bookOfRef(q.verseRef);
  if (fromVerse && fromVerse.id !== q.bookId) {
    throw new Error(`Domanda «${q.id}»: bookId «${q.bookId}» non coincide col versetto ${q.verseRef} (${fromVerse.id})`);
  }
}

export function isDiscernimento(q: Question) {
  return q.themes.includes("discernimento");
}

export const mainQuestions = questions.filter((q) => !isDiscernimento(q));

function countTestament(t: Testament, pool: Question[] = mainQuestions) {
  return pool.filter((q) => bookById[q.bookId]?.testament === t).length;
}

/** Totali del banco principale (Progressi / Gruppo), senza Discernimento. */
export const quizBank = {
  total: mainQuestions.length,
  nt: countTestament("nt"),
  at: countTestament("at"),
  discernimento: questions.filter(isDiscernimento).length,
} as const;

export function questionsFor(filter: {
  kind: "theme" | "topic" | "book" | "nt" | "testament" | "daily" | "deserto" | "review" | "path" | "discernimento";
  id?: string;
}) {
  if (filter.kind === "discernimento") {
    const pool = questions.filter(isDiscernimento);
    if (filter.id && filter.id !== "all") {
      return pool.filter((q) => q.themes.includes(filter.id!));
    }
    return pool;
  }
  if ((filter.kind === "theme" || filter.kind === "topic") && filter.id) {
    return mainQuestions.filter((q) => q.themes.includes(filter.id!));
  }
  if ((filter.kind === "book" || filter.kind === "path") && filter.id) {
    return mainQuestions.filter((q) => q.bookId === filter.id);
  }
  if (filter.kind === "nt" || (filter.kind === "testament" && filter.id === "nt")) {
    return mainQuestions.filter((q) => bookById[q.bookId]?.testament === "nt");
  }
  if (filter.kind === "testament" && filter.id === "at") {
    return mainQuestions.filter((q) => bookById[q.bookId]?.testament === "at");
  }
  if (filter.kind === "deserto" || filter.kind === "daily") {
    const tags = new Set(["preghiera", "parola", "pace", "vocazione", "fede", "discepolato"]);
    const pool = mainQuestions.filter((q) => q.themes.some((t) => tags.has(t)));
    return pool.length >= 5 ? pool : mainQuestions;
  }
  return mainQuestions;
}
