import type { PublicQuestion, QuizBlob } from "./blobs.ts";

export type BankQuestion = { id: string; prompt: string; options: string[] };

export function nextPublic<Q extends BankQuestion>(
  s: QuizBlob,
  find: (id: string) => Q | undefined,
  toPublic: (q: Q) => PublicQuestion,
) {
  while (s.currentIndex < s.questionIds.length) {
    const id = s.questionIds[s.currentIndex];
    const q = id ? find(id) : undefined;
    if (q) {
      s.question = toPublic(q);
      s.finished = false;
      if (s.phase !== "play") s.phase = "play";
      return;
    }
    s.currentIndex += 1;
  }
  s.question = undefined;
  s.finished = s.mode !== "path";
  s.phase = s.mode === "path" ? "verse" : "done";
}

export function ensurePlayQuestion<Q extends BankQuestion>(
  s: QuizBlob,
  find: (id: string) => Q | undefined,
  toPublic: (q: Q) => PublicQuestion,
) {
  if (s.finished || s.phase !== "play") return s;
  if (s.question?.id && find(s.question.id)) return s;
  nextPublic(s, find, toPublic);
  return s;
}
