import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import { relativeWhen } from "@/lib/catalog";
import { isDiscernimento } from "@/lib/questions";
import { pickEncourage800 } from "@/lib/word-verses";
import {
  emptyProgress,
  loadJson,
  saveJson,
  mergeDays,
  todayKey,
  heardSplit,
  testamentBlock,
  stageOf,
  lettoriStage,
  lettoriQuestionProgress,
  quizQuestionProgress,
  discernimentoQuestionProgress,
  findQuestion,
  isOpenReview,
  type QuizBlob,
  type LettoriBlob,
  openSession,
  markDone,
  clip,
} from "./core";

export const pingPresence = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await openSession(context.userId);
    const progress = await loadJson(sql, "pv_progress", context.userId, emptyProgress());
    const now = Date.now();
    const last = progress.lastTick ?? now;
    const delta = Math.max(0, Math.min(120, Math.round((now - last) / 1000)));
    progress.days = mergeDays(progress.days);
    const today = progress.days.find((d) => d.ymd === todayKey());
    if (today && delta > 2) today.seconds += delta;
    progress.lastTick = now;
    await saveJson(sql, "pv_progress", context.userId, progress);
    return { ok: true };
  });

export const getHome = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await openSession(context.userId);
    const progress = await loadJson(sql, "pv_progress", context.userId, emptyProgress());
    const quiz = await loadJson<QuizBlob | Record<string, never>>(sql, "pv_quiz", context.userId, {});
    const dueReview = progress.missed.filter((m) => {
      if (!isOpenReview(m)) return false;
      const q = findQuestion(m.id);
      return q ? !isDiscernimento(q) : true;
    }).length;
    const keptToday =
      progress.kept && progress.kept.date === todayKey()
        ? { text: progress.kept.text, ref: progress.kept.ref, bookName: progress.kept.bookName ?? "" }
        : null;
    let resume: {
      kind: string;
      id: string;
      phrase: string;
      when: string;
      live: boolean;
      inProgress: boolean;
      currentIndex: number;
      total: number;
    } | null = null;
    const q = quiz as Partial<QuizBlob>;
    if (q.kind && q.filterLabel && !q.finished) {
      resume = {
        kind: q.kind,
        id: q.id ?? "",
        phrase: q.filterLabel,
        when: relativeWhen(progress.lastAt),
        live: true,
        inProgress: q.phase === "play",
        currentIndex: q.currentIndex ?? 0,
        total: q.total ?? 0,
      };
    } else if (progress.lastLabel) {
      resume = {
        kind: progress.lastKind ?? "testament",
        id: progress.lastId ?? "all",
        phrase: progress.lastLabel,
        when: relativeWhen(progress.lastAt),
        live: false,
        inProgress: false,
        currentIndex: 0,
        total: 0,
      };
    }
    const gm = await sql.query<{ group_id: string; name: string; n: string }>(
      `select g.id as group_id, g.name, count(m.user_id)::text as n
       from pv_group_members me
       join pv_groups g on g.id = me.group_id
       join pv_group_members m on m.group_id = g.id
       where me.user_id = $1
       group by g.id, g.name
       limit 1`,
      [context.userId],
    );
    const group = gm[0]
      ? { name: gm[0].name, memberCount: Number(gm[0].n) }
      : null;
    return { dueReview, keptToday, resume, group };
  });

export const getProgress = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await openSession(context.userId);
    const progress = await loadJson(sql, "pv_progress", context.userId, emptyProgress());
    const lettori = await loadJson<LettoriBlob>(sql, "pv_lettori", context.userId, { passed: [], missed: [] });
    const verified = lettori.passed.length;
    const ambone = lettoriQuestionProgress(lettori);
    const heard = heardSplit(progress);
    const quiz = quizQuestionProgress(progress);
    const disc = discernimentoQuestionProgress(progress);
    const nt = testamentBlock(progress, "nt");
    const at = testamentBlock(progress, "at");
    const answers = quiz.good + quiz.wrong + disc.good + disc.wrong + ambone.good + ambone.wrong;
    const correct = quiz.good + disc.good + ambone.good;
    const step = Math.floor(correct / 200);
    const current = progress.milestone800;
    if (answers >= 800 && !current) {
      const pick = pickEncourage800();
      progress.milestone800 = { ref: pick.ref, text: pick.text, at: todayKey(), step };
      await saveJson(sql, "pv_progress", context.userId, progress);
    } else if (answers >= 800 && current && current.step == null) {
      progress.milestone800 = { ...current, step };
      await saveJson(sql, "pv_progress", context.userId, progress);
    } else if (answers >= 800 && current && current.step !== step) {
      let pick = pickEncourage800();
      if (pick.ref === current.ref) pick = pickEncourage800();
      progress.milestone800 = { ref: pick.ref, text: pick.text, at: todayKey(), step };
      await saveJson(sql, "pv_progress", context.userId, progress);
    }
    return {
      correct: quiz.good,
      wrong: quiz.wrong,
      days: mergeDays(progress.days),
      stage: stageOf(progress.correct),
      heard,
      quiz: { good: quiz.good, total: quiz.total, wrong: quiz.wrong },
      discernimento: { good: disc.good, total: disc.total, wrong: disc.wrong },
      byTestament: { nt, at },
      lettori: {
        good: ambone.good,
        total: ambone.total,
        wrong: ambone.wrong,
        percent: ambone.total ? Math.round((ambone.good / ambone.total) * 100) : 0,
        verified,
        stage: lettoriStage(verified),
      },
      milestone800: progress.milestone800 ?? null,
    };
  });

export const getReviewItems = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await openSession(context.userId);
    const progress = await loadJson(sql, "pv_progress", context.userId, emptyProgress());
    const today = todayKey();
    const items = progress.missed.map((m) => {
      const q = findQuestion(m.id);
      return {
        ...m,
        due: isOpenReview(m, today),
        discernimento: q ? isDiscernimento(q) : m.topic.startsWith("Discernimento"),
      };
    });
    return { items };
  });

export const getNovitaSeen = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await openSession(context.userId);
    const rows = await sql.query<{ item_id: string }>(
      `select item_id from pv_done where user_id = $1 and kind = $2 and item_id <> 'ack' order by finished_at desc limit 1`,
      [context.userId, "novita"],
    );
    return { id: rows[0]?.item_id ?? null };
  });

export const ackNovita = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((d: { id?: string }) => ({ id: clip((d ?? {}).id, 16) }))
  .handler(async ({ context, data }) => {
    const sql = await openSession(context.userId);
    if (data.id) await markDone(sql, context.userId, "novita", data.id);
    return { ok: true };
  });
