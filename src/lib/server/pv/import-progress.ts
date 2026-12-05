import { z } from "zod";
import { bookById, themeById } from "@/lib/catalog";
import { questions } from "@/lib/questions";
import {
  nextFreeColor,
  memberColor,
  LETTORI_MODULES,
  LETTORI_QS,
  WEEK,
  emptyProgress,
  loadJson,
  mergeDays,
  publicQ,
  saveJson,
  todayKey,
  type LettoriBlob,
  type LettoriMissed,
  type MissedItem,
  type ProgressBlob,
  type QuizBlob,
  type Sql,
} from "./core";
import {
  asEmail,
  groupCode,
  hexColor,
  parseImportFile,
  type ImportCommit,
  type ImportPersona,
} from "./import-format";

export {
  MAX_IMPORT_BYTES,
  assertImportSize,
  parseImportFile,
  previewImport,
  type ImportCommit,
  type ImportPersona,
  type ImportPreview,
} from "./import-format";

const ReviewState = z.enum(["da_ripassare", "in_custodia", "consolidato"]);

function ymd(value?: string | null) {
  if (!value) return todayKey();
  const m = String(value).match(/^(\d{4}-\d{2}-\d{2})/);
  return m?.[1] ?? todayKey();
}

function findQ(id: string) {
  return questions.find((q) => q.id === id);
}

export function progressFromPerson(p: ImportPersona): ProgressBlob {
  const progress = emptyProgress();
  let correct = 0;
  let wrong = 0;
  const answered: string[] = [];
  for (const a of p.answers ?? []) {
    if (a.isCorrect) correct += 1;
    else wrong += 1;
    if (a.questionId && !answered.includes(a.questionId)) answered.push(a.questionId);
    const q = findQ(a.questionId);
    if (!q) continue;
    if (!progress.heard.includes(q.verseRef)) progress.heard.push(q.verseRef);
    const book = (progress.byBook[q.bookId] ??= { correct: 0, wrong: 0 });
    if (a.isCorrect) book.correct += 1;
    else book.wrong += 1;
  }
  progress.correct = correct;
  progress.wrong = wrong;
  progress.heard = progress.heard.slice(0, 4000);
  progress.answered = answered.slice(0, 4000);

  const missed: MissedItem[] = [];
  for (const r of p.review ?? []) {
    const q = findQ(r.questionId);
    if (!q) continue;
    const state = ReviewState.safeParse(r.state).success
      ? (r.state as MissedItem["state"])
      : "da_ripassare";
    const dueAt = ymd(r.dueAt);
    const theme = q.themes[0] ? themeById[q.themes[0]]?.name ?? q.themes[0] : "";
    missed.push({
      id: q.id,
      question: q.prompt,
      options: [...q.options],
      correctIndex: q.answer,
      chosenIndex: null,
      verse: q.verseRef,
      verseText: q.verseText,
      book: bookById[q.bookId]?.name ?? q.bookId,
      topic: theme,
      state,
      due: state === "da_ripassare" || dueAt <= todayKey(),
      dueAt,
    });
  }
  progress.missed = missed.slice(0, 80);

  const days: ProgressBlob["days"] = [];
  for (const row of p.presence ?? []) {
    const day = ymd(row.day);
    const d = new Date(`${day}T12:00:00`);
    days.push({
      ymd: day,
      label: WEEK[d.getDay()] ?? "",
      seconds: Math.max(0, Math.round(row.seconds)),
    });
  }
  progress.days = mergeDays(days);

  const profile = p.profile;
  if (profile?.keptVerseRef && profile.keptVerseText) {
    progress.kept = {
      ref: profile.keptVerseRef.slice(0, 80),
      text: profile.keptVerseText.slice(0, 2000),
      bookName: profile.keptVerseBook?.slice(0, 80) || undefined,
      date: ymd(profile.keptVerseAt),
    };
  }
  if (profile?.lastFilterKind) progress.lastKind = profile.lastFilterKind.slice(0, 24);
  if (profile?.lastFilterId) progress.lastId = profile.lastFilterId.slice(0, 40);
  if (profile?.lastFilterLabel) progress.lastLabel = profile.lastFilterLabel.slice(0, 80);
  if (profile?.lastStudiedAt) progress.lastAt = profile.lastStudiedAt.slice(0, 40);
  return progress;
}

export function mergeProgress(existing: ProgressBlob, incoming: ProgressBlob): ProgressBlob {
  const heard = [...existing.heard];
  for (const v of incoming.heard) if (!heard.includes(v)) heard.push(v);
  const answered = [...(existing.answered ?? [])];
  for (const id of incoming.answered ?? []) if (!answered.includes(id)) answered.push(id);
  const byBook = { ...existing.byBook };
  for (const [id, stat] of Object.entries(incoming.byBook)) {
    const cur = byBook[id] ?? { correct: 0, wrong: 0 };
    byBook[id] = {
      correct: Math.max(cur.correct, stat.correct),
      wrong: Math.max(cur.wrong, stat.wrong),
    };
  }
  const missedBy = new Map(existing.missed.map((m) => [m.id, m]));
  const rank = { da_ripassare: 2, in_custodia: 1, consolidato: 0 };
  for (const m of incoming.missed) {
    const cur = missedBy.get(m.id);
    if (!cur || (rank[m.state] ?? 0) >= (rank[cur.state] ?? 0)) missedBy.set(m.id, m);
  }
  const dayMap = new Map<string, number>();
  for (const d of [...existing.days, ...incoming.days]) {
    dayMap.set(d.ymd, Math.max(dayMap.get(d.ymd) ?? 0, d.seconds));
  }
  const days = mergeDays(
    [...dayMap.entries()].map(([k, seconds]) => ({ ymd: k, label: "", seconds })),
  );
  const existingAt = existing.lastAt ? Date.parse(existing.lastAt) : 0;
  const incomingAt = incoming.lastAt ? Date.parse(incoming.lastAt) : 0;
  const newer = incomingAt >= existingAt ? incoming : existing;
  const keepExistingKept = existing.kept?.date === todayKey();
  return {
    correct: Math.max(existing.correct, incoming.correct),
    wrong: Math.max(existing.wrong, incoming.wrong),
    heard: heard.slice(0, 4000),
    answered: answered.slice(0, 4000),
    byBook,
    days,
    missed: [...missedBy.values()].slice(0, 80),
    kept: keepExistingKept ? existing.kept : incoming.kept ?? existing.kept,
    lastKind: newer.lastKind,
    lastId: newer.lastId,
    lastLabel: newer.lastLabel,
    lastAt: newer.lastAt,
    lastTick: existing.lastTick,
    milestone800: existing.milestone800 ?? incoming.milestone800,
  };
}

const QUIZ_PHASES = new Set(["play", "verse", "impression", "done", "pathdone"]);

export function quizFromPerson(p: ImportPersona): QuizBlob | null {
  const s = p.session;
  if (!s) return null;
  const ids = (s.questionIds ?? []).filter((id) => Boolean(findQ(id))).slice(0, 40);
  if (!ids.length) return null;
  const kind = (s.filterKind ?? "deserto").slice(0, 24) || "deserto";
  const id = (s.filterId ?? kind).slice(0, 40) || kind;
  const phase = QUIZ_PHASES.has(s.phase ?? "") ? (s.phase as QuizBlob["phase"]) : "play";
  const mode: QuizBlob["mode"] = kind === "path" || kind === "book" ? "path" : "quiz";
  const currentIndex = Math.min(s.currentIndex ?? 0, ids.length);
  const q = findQ(ids[Math.min(currentIndex, ids.length - 1)] ?? "");
  const blob: QuizBlob = {
    kind,
    id,
    filterLabel: (s.filterLabel ?? "Quiz").slice(0, 80) || "Quiz",
    filterId: id,
    mode,
    phase: currentIndex >= ids.length ? (mode === "path" ? "pathdone" : "done") : phase,
    currentIndex,
    total: ids.length,
    correctCount: Math.max(0, s.correctCount ?? 0),
    wrongCount: Math.max(0, s.wrongCount ?? 0),
    questionIds: ids,
    finished: currentIndex >= ids.length || phase === "done" || phase === "pathdone",
    past: [],
  };
  if (q && !blob.finished) blob.question = publicQ(q);
  if (s.keptVerseRef && s.keptVerseText) {
    blob.keptVerse = { ref: s.keptVerseRef.slice(0, 80), text: s.keptVerseText.slice(0, 2000) };
  }
  if (s.impression) blob.impression = s.impression.slice(0, 240);
  return blob;
}

export function lettoriFromPerson(p: ImportPersona): LettoriBlob {
  const known = new Set(LETTORI_MODULES.map((m) => m.id));
  const passed: string[] = [];
  let session: LettoriBlob["session"];
  let sessionAt = 0;
  for (const row of p.lettoriProgress ?? []) {
    if (!known.has(row.moduleId)) continue;
    if (row.verifiedAt) {
      if (!passed.includes(row.moduleId)) passed.push(row.moduleId);
      continue;
    }
    const ids = (row.questionIds ?? []).filter((id) => LETTORI_QS.some((q) => q.id === id));
    const track =
      row.phase === "verify" || row.phase === "practice" || row.phase === "formative" ? row.phase : null;
    if (!track || !ids.length) continue;
    const at = row.updatedAt ? Date.parse(row.updatedAt) || 0 : 0;
    if (at >= sessionAt) {
      sessionAt = at;
      session = {
        moduleId: row.moduleId,
        track,
        questionIds: ids,
        currentIndex: Math.min(row.currentIndex ?? 0, ids.length),
        correctCount: Math.max(0, row.correctCount ?? 0),
        wrongCount: Math.max(0, row.wrongCount ?? 0),
        missed: [],
        past: [],
      };
    }
  }
  const missed: LettoriMissed[] = [];
  const answered: string[] = [];
  for (const a of p.lettoriAnswers ?? []) {
    if (a.isCorrect) {
      if (!answered.includes(a.questionId)) answered.push(a.questionId);
      continue;
    }
    const q = LETTORI_QS.find((x) => x.id === a.questionId);
    if (!q) continue;
    missed.push({
      id: q.id,
      moduleId: q.moduleId,
      track: q.track,
      question: q.question,
      options: [...q.options],
      correctIndex: q.correct,
      chosenIndex: a.chosenIndex ?? 0,
      explain: q.explain,
      source: q.source,
    });
  }
  return { passed: passed.slice(0, 80), missed: missed.slice(0, 400), answered: answered.slice(0, 400), session };
}

export function mergeLettori(existing: LettoriBlob, incoming: LettoriBlob): LettoriBlob {
  const passed = [...existing.passed];
  for (const id of incoming.passed) if (!passed.includes(id)) passed.push(id);
  const missedBy = new Map(existing.missed.map((m) => [m.id, m]));
  for (const m of incoming.missed) if (!missedBy.has(m.id)) missedBy.set(m.id, m);
  const incomingWrong = new Set(incoming.missed.map((m) => m.id));
  for (const id of incoming.answered ?? []) {
    if (!incomingWrong.has(id)) missedBy.delete(id);
  }
  const answered = [...new Set([...(existing.answered ?? []), ...(incoming.answered ?? [])])];
  const session = existing.session ?? incoming.session;
  return {
    passed: passed.slice(0, 80),
    missed: [...missedBy.values()].slice(0, 400),
    answered: answered.slice(0, 400),
    session,
  };
}

export async function commitImport(
  sql: Sql,
  file: ReturnType<typeof parseImportFile>,
  adminUserId: string,
): Promise<ImportCommit> {
  const result: ImportCommit = { imported: [], skipped: [], errors: [], groups: 0, blocked: 0 };
  const users = await sql.query<{ id: string; email: string }>(`select id, email from "user"`);
  const byEmail = new Map(users.map((u) => [asEmail(u.email), u.id]));

  for (const g of file.groups) {
    try {
      await sql.query(
        `insert into pv_groups (id, name, created_by) values ($1, $2, $3)
         on conflict (id) do update set name = excluded.name`,
        [g.id, g.name, adminUserId],
      );
      result.groups += 1;
    } catch (e) {
      result.errors.push({ message: `Gruppo ${g.id}: ${e instanceof Error ? e.message : "errore"}` });
    }
  }

  for (const email of file.blockedEmails) {
    try {
      await sql.query(
        `insert into pv_blocks (email, message) values ($1, $2) on conflict (email) do nothing`,
        [email, "Questo account è stato bloccato"],
      );
      result.blocked += 1;
    } catch (e) {
      result.errors.push({ email, message: e instanceof Error ? e.message : "Blocco non riuscito" });
    }
  }

  const seen = new Set<string>();
  for (const p of file.people) {
    if (seen.has(p.email)) continue;
    seen.add(p.email);
    const userId = byEmail.get(p.email);
    if (!userId) {
      result.skipped.push({ email: p.email, reason: "Deve prima registrarsi con questa email." });
      continue;
    }
    try {
      const incomingP = progressFromPerson(p);
      const existingP = await loadJson<ProgressBlob>(sql, "pv_progress", userId, emptyProgress());
      await saveJson(sql, "pv_progress", userId, mergeProgress(existingP, incomingP));

      const quiz = quizFromPerson(p);
      if (quiz) {
        const existingQ = await loadJson<QuizBlob | Record<string, never>>(sql, "pv_quiz", userId, {});
        const live = existingQ && "kind" in existingQ && existingQ.kind && !existingQ.finished;
        if (!live) await saveJson(sql, "pv_quiz", userId, quiz);
      }

      const incomingL = lettoriFromPerson(p);
      const existingL = await loadJson<LettoriBlob>(sql, "pv_lettori", userId, { passed: [], missed: [] });
      await saveJson(sql, "pv_lettori", userId, mergeLettori(existingL, incomingL));

      if (p.group?.id) {
        const gid = groupCode(p.group.id);
        if (gid) {
          const name = (p.group.name ?? gid).trim().slice(0, 40) || gid;
          await sql.query(
            `insert into pv_groups (id, name, created_by) values ($1, $2, $3)
             on conflict (id) do update set name = excluded.name`,
            [gid, name, adminUserId],
          );
          const prev = await sql.query<{ color: string }>(
            `select color from pv_group_members where user_id = $1 limit 1`,
            [userId],
          );
          await sql.query(`delete from pv_group_members where user_id = $1`, [userId]);
          const used = await sql.query<{ color: string }>(
            `select color from pv_group_members where group_id = $1`,
            [gid],
          );
          const taken = used.map((r) => memberColor(r.color));
          let color = prev[0]?.color ? memberColor(prev[0].color) : hexColor(p.color) ?? "";
          if (!color || taken.some((c) => c.toLowerCase() === color.toLowerCase())) color = nextFreeColor(taken);
          const display =
            (p.group.displayName || p.displayName || p.name || "Pellegrino").trim().slice(0, 40) || "Pellegrino";
          await sql.query(
            `insert into pv_group_members (group_id, user_id, display_name, color) values ($1, $2, $3, $4)`,
            [gid, userId, display, color],
          );
        }
      }

      result.imported.push({ email: p.email });
    } catch (e) {
      result.errors.push({ email: p.email, message: e instanceof Error ? e.message : "Import non riuscito" });
    }
  }
  return result;
}
