import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import { themes, discernimentoTopics } from "@/lib/catalog";
import { quizBank } from "@/lib/questions";
import {
  emptyProgress,
  loadJson,
  saveJson,
  applyAnswer,
  beginQuiz,
  sessionView,
  nextPublic,
  markDone,
  findQuestion,
  encourage,
  todayKey,
  type QuizBlob,
  type KeepVerse,
  openSession,
  clip,
  choiceIndex,
  rateLimit,
  ensurePlayQuestion,
} from "./core";

export const getQuizCatalog = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    await openSession(context.userId);
    return {
      total: quizBank.total,
      ntCount: quizBank.nt,
      atCount: quizBank.at,
      discernimentoCount: quizBank.discernimento,
      topics: themes.map((t) => ({ id: t.id, name: t.name })),
      discernimento: discernimentoTopics.map((t) => ({ id: t.id, name: t.name })),
    };
  });

export const getQuizSession = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await openSession(context.userId);
    const quiz = await loadJson<QuizBlob | Record<string, never>>(sql, "pv_quiz", context.userId, {});
    const s = quiz as QuizBlob;
    if (!s.kind) return { session: null };
    const had = s.question;
    ensurePlayQuestion(s);
    if (had !== s.question) await saveJson(sql, "pv_quiz", context.userId, s);
    return { session: sessionView(s) };
  });

export const startQuiz = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((d: { kind: string; id: string; replay?: boolean }) => ({
    kind: clip(d.kind, 24),
    id: clip(d.id, 40),
    replay: Boolean(d.replay),
  }))
  .handler(async ({ context, data }) => {
    rateLimit(`quiz:${context.userId}`, 40, 60_000);
    return beginQuiz(context.userId, data.kind, data.id, data.replay, "quiz");
  });

export const startPath = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((d: { bookId: string; replay?: boolean }) => ({
    bookId: clip(d.bookId, 40),
    replay: Boolean(d.replay),
  }))
  .handler(async ({ context, data }) => {
    rateLimit(`path:${context.userId}`, 40, 60_000);
    return beginQuiz(context.userId, "path", data.bookId, data.replay, "path");
  });

export const resumeQuiz = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    rateLimit(`resume:${context.userId}`, 20, 60_000);
    const sql = await openSession(context.userId);
    const quiz = await loadJson<QuizBlob | Record<string, never>>(sql, "pv_quiz", context.userId, {});
    const s = quiz as QuizBlob;
    if (s.kind && !s.finished) {
      const had = s.question;
      ensurePlayQuestion(s);
      if (had !== s.question) await saveJson(sql, "pv_quiz", context.userId, s);
      return { replayNeeded: false as const, live: true as const, empty: false as const };
    }
    const progress = await loadJson(sql, "pv_progress", context.userId, emptyProgress());
    const kind = progress.lastKind;
    if (!kind) return { replayNeeded: false as const, live: false as const, empty: true as const };
    const id = progress.lastId || (kind === "testament" ? "all" : kind === "discernimento" ? "all" : "");
    if (!id && kind !== "deserto" && kind !== "review") {
      return { replayNeeded: false as const, live: false as const, empty: true as const };
    }
    const mode = kind === "path" ? "path" : "quiz";
    const started = await beginQuiz(context.userId, kind, id || "all", true, mode);
    return { ...started, live: false as const, empty: false as const };
  });

export const answerQuiz = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((d: { questionId: string; choice: number }) => ({
    questionId: clip(d.questionId, 40),
    choice: choiceIndex(d.choice),
  }))
  .handler(async ({ context, data }) => {
    const sql = await openSession(context.userId);
    const quiz = await loadJson<QuizBlob | Record<string, never>>(sql, "pv_quiz", context.userId, {});
    const s = quiz as QuizBlob;
    if (!s.kind || !s.question || s.question.id !== data.questionId) throw new Error("Sessione non valida");
    const q = findQuestion(data.questionId);
    if (!q) throw new Error("Domanda non trovata");
    const chosen = s.question.options[data.choice] ?? "";
    const correctIndex = s.question.options.indexOf(q.options[q.answer]!);
    const isCorrect = chosen === q.options[q.answer];
    const progress = await loadJson(sql, "pv_progress", context.userId, emptyProgress());
    applyAnswer(progress, q, isCorrect, q.options.indexOf(chosen));
    if (isCorrect) s.correctCount += 1;
    else s.wrongCount += 1;
    s.past.push({
      index: s.currentIndex,
      question: s.question,
      picked: data.choice,
      correctIndex,
      verse: q.verseRef,
      verseText: q.verseText,
    });
    const last = s.currentIndex + 1 >= s.total;
    if (last) {
      s.finished = s.mode !== "path";
      s.phase = s.mode === "path" ? "verse" : "done";
      s.question = undefined;
      await markDone(sql, context.userId, s.mode === "path" ? "path" : s.kind, s.id);
    } else {
      s.currentIndex += 1;
      nextPublic(s);
    }
    await saveJson(sql, "pv_quiz", context.userId, s);
    await saveJson(sql, "pv_progress", context.userId, progress);
    return {
      isCorrect,
      correctIndex,
      encouragement: encourage(isCorrect),
      verse: q.verseRef,
      verseText: q.verseText,
      correctCount: s.correctCount,
      wrongCount: s.wrongCount,
      finished: last && s.mode !== "path",
      pathContinue: last && s.mode === "path",
    };
  });

export const keepPathVerse = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((d: KeepVerse) => ({
    ref: clip(d.ref, 40),
    text: clip(d.text, 800),
    bookName: d.bookName ? clip(d.bookName, 80) : undefined,
  }))
  .handler(async ({ context, data }) => {
    const sql = await openSession(context.userId);
    const quiz = (await loadJson(sql, "pv_quiz", context.userId, {})) as QuizBlob;
    const allowed = (quiz.verses ?? []).some((v) => v.ref === data.ref && v.text === data.text);
    if (!allowed) throw new Error("Richiesta non valida");
    quiz.keptVerse = data;
    await saveJson(sql, "pv_quiz", context.userId, quiz);
    return { ok: true };
  });

export const confirmKeptVerse = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await openSession(context.userId);
    const quiz = (await loadJson(sql, "pv_quiz", context.userId, {})) as QuizBlob;
    const progress = await loadJson(sql, "pv_progress", context.userId, emptyProgress());
    if (quiz.keptVerse) {
      progress.kept = { ...quiz.keptVerse, date: todayKey() };
      await saveJson(sql, "pv_progress", context.userId, progress);
    }
    quiz.phase = "impression";
    await saveJson(sql, "pv_quiz", context.userId, quiz);
    return { keptVerse: quiz.keptVerse, impressions: quiz.impressions, bookName: quiz.bookName };
  });

export const saveImpression = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((d: { choice: number }) => ({ choice: Number(d.choice) }))
  .handler(async ({ context, data }) => {
    const sql = await openSession(context.userId);
    const quiz = (await loadJson(sql, "pv_quiz", context.userId, {})) as QuizBlob;
    if (!quiz.impressions || data.choice < 0 || data.choice >= quiz.impressions.length) {
      throw new Error("Richiesta non valida");
    }
    const impression = quiz.impressions?.[data.choice] ?? "";
    quiz.impression = impression;
    quiz.phase = "pathdone";
    quiz.finished = true;
    quiz.closing = quiz.keptVerse ?? quiz.verses?.[0] ?? null;
    await saveJson(sql, "pv_quiz", context.userId, quiz);
    return {
      impression,
      closing: quiz.closing,
      bookName: quiz.bookName,
      correctCount: quiz.correctCount,
      wrongCount: quiz.wrongCount,
    };
  });

export const clearQuizSession = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await openSession(context.userId);
    await sql.query(`delete from pv_quiz where user_id = $1`, [context.userId]);
    return { ok: true };
  });
