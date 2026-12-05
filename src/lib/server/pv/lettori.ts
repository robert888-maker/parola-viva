import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import {
  loadJson,
  saveJson,
  shuffle,
  LETTORI_MODULES,
  LETTORI_QS,
  previousModule,
  cycleUnlocked,
  publicLettoriQ,
  gradeLettori,
  buildLettoriHome,
  allCyclesDone,
  type LettoriBlob,
  type LettoriMissed,
  type LettoriMod,
  type PublicQuestion,
  openSession,
  clip,
  choiceIndex,
  rateLimit,
} from "./core";

const REVIEW_ID = "__review__";

function reviewModule(): LettoriMod {
  return {
    id: REVIEW_ID,
    n: 1,
    cycle: 1,
    title: "Ripassa",
    subtitle: "Le risposte sbagliate del corso",
    intro: "Solo le domande che hai sbagliato. Se rispondi bene, escono da questa lista.",
    openAlways: true,
  };
}

export const getLettoriHome = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => buildLettoriHome(context.userId));

export const getLettoriModule = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((d: { moduleId: string }) => ({ moduleId: clip(d.moduleId, 40) }))
  .handler(async ({ context, data }) => {
    const sql = await openSession(context.userId);
    const blob = await loadJson<LettoriBlob>(sql, "pv_lettori", context.userId, { passed: [], missed: [] });
    if (data.moduleId === REVIEW_ID) {
      const sess = blob.session?.moduleId === REVIEW_ID ? blob.session : undefined;
      let phase: string = sess ? sess.track : "idle";
      let question: PublicQuestion | undefined;
      if (sess) {
        const qid = sess.questionIds[sess.currentIndex];
        const q = LETTORI_QS.find((x) => x.id === qid);
        if (q && sess.question?.id === q.id) {
          question = sess.question;
        } else if (q) {
          question = publicLettoriQ(q);
          sess.question = question;
          await saveJson(sql, "pv_lettori", context.userId, blob);
        }
        if (!question) {
          if (sess.track === "practice") phase = "practice-done";
        }
      }
      return {
        module: reviewModule(),
        unlocked: true,
        passed: false,
        phase,
        question,
        currentIndex: sess?.currentIndex ?? 0,
        total: sess?.questionIds.length ?? 0,
        correctCount: sess?.correctCount ?? 0,
        wrongCount: sess?.wrongCount ?? 0,
        missed: blob.missed,
        past: sess?.past ?? [],
        courseDone: allCyclesDone(blob.passed),
      };
    }
    const mod = LETTORI_MODULES.find((m) => m.id === data.moduleId);
    if (!mod) throw new Error("Modulo non trovato");
    const prev = previousModule(mod);
    let unlocked = !prev || blob.passed.includes(prev.id);
    if (!cycleUnlocked(mod, blob.passed)) unlocked = false;
    const passed = blob.passed.includes(mod.id);
    const sess = blob.session?.moduleId === mod.id ? blob.session : undefined;
    let phase: string = passed ? "passed" : "idle";
    let question: PublicQuestion | undefined;
    if (sess) {
      phase = sess.track;
      const qid = sess.questionIds[sess.currentIndex];
      const q = LETTORI_QS.find((x) => x.id === qid);
      if (q && sess.question?.id === q.id) {
        question = sess.question;
      } else if (q) {
        question = publicLettoriQ(q);
        sess.question = question;
        await saveJson(sql, "pv_lettori", context.userId, blob);
      }
      if (!question) {
        if (sess.track === "formative") phase = "formative-done";
        else if (sess.track === "practice") phase = "practice-done";
        else if (sess.track === "verify") phase = sess.correctCount === sess.questionIds.length && sess.wrongCount === 0 ? "passed" : "verify-failed";
      }
    }
    return {
      module: mod,
      unlocked,
      passed,
      phase,
      question,
      currentIndex: sess?.currentIndex ?? 0,
      total: sess?.questionIds.length ?? 0,
      correctCount: sess?.correctCount ?? 0,
      wrongCount: sess?.wrongCount ?? 0,
      missed: sess?.missed ?? blob.missed.filter((m) => m.moduleId === mod.id),
      past: sess?.past ?? [],
      courseDone: allCyclesDone(blob.passed),
    };
  });

export const startLettoriTrack = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((d: { moduleId: string; track: "formative" | "verify" | "practice" }) => {
    const track = d.track;
    if (track !== "formative" && track !== "verify" && track !== "practice") throw new Error("Richiesta non valida");
    return { moduleId: clip(d.moduleId, 40), track };
  })
  .handler(async ({ context, data }) => {
    rateLimit(`lettori:${context.userId}`, 40, 60_000);
    const sql = await openSession(context.userId);
    const pool =
      data.track === "practice"
        ? LETTORI_QS.filter((q) => q.moduleId === data.moduleId)
        : LETTORI_QS.filter((q) => q.moduleId === data.moduleId && q.track === data.track);
    const list =
      pool.length
        ? pool
        : LETTORI_QS.filter((q) => q.moduleId === data.moduleId && q.track === "formative");
    if (!list.length) throw new Error("Nessuna domanda in questo modulo");
    const ordered = shuffle(list, Date.now());
    const blob = await loadJson<LettoriBlob>(sql, "pv_lettori", context.userId, { passed: [], missed: [] });
    const first = publicLettoriQ(ordered[0]!);
    blob.session = {
      moduleId: data.moduleId,
      track: data.track,
      questionIds: ordered.map((q) => q.id),
      currentIndex: 0,
      correctCount: 0,
      wrongCount: 0,
      missed: [],
      past: [],
      question: first,
    };
    await saveJson(sql, "pv_lettori", context.userId, blob);
    return { question: first, currentIndex: 0, total: ordered.length };
  });

export const startLettoriReview = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    rateLimit(`lettori:${context.userId}`, 40, 60_000);
    const sql = await openSession(context.userId);
    const blob = await loadJson<LettoriBlob>(sql, "pv_lettori", context.userId, { passed: [], missed: [] });
    const list = blob.missed
      .map((m) => LETTORI_QS.find((q) => q.id === m.id))
      .filter((q): q is NonNullable<typeof q> => Boolean(q));
    if (!list.length) return { empty: true as const, total: 0 };
    const ordered = shuffle(list, Date.now());
    const first = publicLettoriQ(ordered[0]!);
    blob.session = {
      moduleId: REVIEW_ID,
      track: "practice",
      questionIds: ordered.map((q) => q.id),
      currentIndex: 0,
      correctCount: 0,
      wrongCount: 0,
      missed: [],
      past: [],
      question: first,
    };
    await saveJson(sql, "pv_lettori", context.userId, blob);
    return { empty: false as const, question: first, currentIndex: 0, total: ordered.length };
  });

export const answerLettori = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((d: { moduleId: string; questionId: string; choice: number }) => ({
    moduleId: clip(d.moduleId, 40),
    questionId: clip(d.questionId, 40),
    choice: choiceIndex(d.choice),
  }))
  .handler(async ({ context, data }) => {
    const sql = await openSession(context.userId);
    const blob = await loadJson<LettoriBlob>(sql, "pv_lettori", context.userId, { passed: [], missed: [] });
    const sess = blob.session;
    if (!sess || sess.moduleId !== data.moduleId) throw new Error("Sessione non valida");
    const expectedId = sess.questionIds[sess.currentIndex];
    if (!expectedId || expectedId !== data.questionId) throw new Error("Sessione non valida");
    const q = LETTORI_QS.find((x) => x.id === data.questionId);
    if (!q) throw new Error("Domanda non trovata");
    const { pub, ok, correctIndex } = gradeLettori(
      q,
      data.choice,
      sess.question?.id === q.id ? sess.question : undefined,
    );
    blob.answered = blob.answered ?? [];
    if (!blob.answered.includes(q.id)) blob.answered.push(q.id);
    blob.answered = blob.answered.slice(0, 400);
    if (ok) {
      sess.correctCount += 1;
      blob.missed = blob.missed.filter((m) => m.id !== q.id);
      sess.missed = sess.missed.filter((m) => m.id !== q.id);
    } else {
      sess.wrongCount += 1;
      if (sess.track !== "practice") {
        const miss: LettoriMissed = {
          id: q.id,
          moduleId: q.moduleId,
          track: sess.track,
          question: q.question,
          options: pub.options,
          correctIndex,
          chosenIndex: data.choice,
          explain: q.explain,
          source: q.source,
        };
        sess.missed.push(miss);
        blob.missed = [miss, ...blob.missed.filter((m) => m.id !== q.id)].slice(0, 400);
      }
    }
    sess.past.push({
      index: sess.currentIndex,
      question: pub,
      picked: data.choice,
      correctIndex,
      verse: "",
      verseText: "",
    });
    sess.currentIndex += 1;
    const last = sess.currentIndex >= sess.questionIds.length;
    let phase: string = sess.track;
    if (last) {
      if (sess.track === "formative") phase = "formative-done";
      else if (sess.track === "practice") phase = "practice-done";
      else if (sess.wrongCount === 0) {
        phase = "passed";
        if (!blob.passed.includes(data.moduleId)) blob.passed.push(data.moduleId);
        blob.session = undefined;
      } else phase = "verify-failed";
      if (blob.session) blob.session.question = undefined;
    } else {
      const nq = LETTORI_QS.find((x) => x.id === sess.questionIds[sess.currentIndex]);
      sess.question = nq ? publicLettoriQ(nq) : undefined;
    }
    await saveJson(sql, "pv_lettori", context.userId, blob);
    const mods = LETTORI_MODULES;
    const idx = mods.findIndex((m) => m.id === data.moduleId);
    const next = phase === "passed" ? mods[idx + 1] : undefined;
    return {
      ok,
      correctIndex,
      explain: q.explain,
      source: q.source,
      finished: last,
      phase,
      correctCount: sess.correctCount,
      wrongCount: sess.wrongCount,
      missed: sess.missed,
      nextModuleId: next?.id,
      nextModuleTitle: next?.title,
      courseDone: allCyclesDone(blob.passed),
    };
  });

export const getLettoriReview = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await openSession(context.userId);
    const blob = await loadJson<LettoriBlob>(sql, "pv_lettori", context.userId, { passed: [], missed: [] });
    return { items: blob.missed };
  });
