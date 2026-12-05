import { getSql } from "@/lib/db";
import { isAdminEmail } from "@/lib/admin.server";
import {
  bookById,
  bookOfRef,
  stages,
  themeById,
  testamentOfRef,
  type Stage,
  type StageIcon,
} from "@/lib/catalog";
import { questions, quizBank, questionsFor, mainQuestions, isDiscernimento, type Question } from "@/lib/questions";
import { hash, shuffle } from "@/lib/shuffle";
import bookCards from "@/data/book-cards.json";
import lettoriModulesJson from "@/data/lettori-modules.json";
import lettoriQuestionsJson from "@/data/lettori-questions.json";
import { parseLettoriContent, type LettoriMod, type LettoriQ } from "@/lib/content-schema";
import {
  assertBlobSize,
  decodeLettori,
  decodeProgress,
  decodeQuiz,
  encodeLettori,
  encodeProgress,
  encodeQuiz,
  type DayRow,
  type KeepVerse,
  type LettoriBlob,
  type LettoriMissed,
  type MissedItem,
  type ProgressBlob,
  type PublicQuestion,
  type PastQuiz,
  type QuizBlob,
} from "./blobs";
import { nextPublic as nextPublicWith, ensurePlayQuestion as ensurePlayQuestionWith } from "./session-play";
import { bankQuestionProgress, isOpenReview, amboneQuestionProgress } from "./question-progress";

export { hash, shuffle };
export { isOpenReview } from "./question-progress";
export type {
  DayRow,
  KeepVerse,
  LettoriBlob,
  LettoriMissed,
  MissedItem,
  PastQuiz,
  ProgressBlob,
  PublicQuestion,
  QuizBlob,
};

export type Sql = Awaited<ReturnType<typeof getSql>>;

export type { LettoriMod, LettoriQ };

const lettori = parseLettoriContent(lettoriModulesJson, lettoriQuestionsJson);
export const LETTORI_MODULES = lettori.modules;
export const LETTORI_QS = lettori.questions;
export const LETTORI_CYCLES = lettori.cycles;
export const CARDS = bookCards as Record<
  string,
  {
    author: string;
    date: string;
    addressed: string;
    reason: string;
    theme: string;
    keyword: string;
    keywordRef: string;
    characters: string;
    keyVerseRef: string;
    keyVerse: string;
    outlineTitle: string;
    outline: { label: string; ref: string }[];
  }
>;

export { COLORS, memberColor, nextFreeColor, uniquifyMemberColors } from "./member-colors";
export const WEEK = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];

export function todayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function emptyProgress(): ProgressBlob {
  return {
    correct: 0,
    wrong: 0,
    heard: [],
    answered: [],
    byBook: {},
    days: lastSeven(0),
    missed: [],
  };
}

export function lastSeven(seedSeconds: number): DayRow[] {
  const out: DayRow[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push({
      ymd: todayKey(d),
      label: WEEK[d.getDay()] ?? "",
      seconds: i === 0 ? seedSeconds : 0,
    });
  }
  return out;
}

export function mergeDays(existing: DayRow[]): DayRow[] {
  const map = new Map(existing.map((d) => [d.ymd, d.seconds]));
  return lastSeven(0).map((d) => ({ ...d, seconds: map.get(d.ymd) ?? 0 }));
}

export async function loadJson<T>(sql: Sql, table: string, userId: string, fallback: T): Promise<T> {
  assertBlobTable(table);
  const rows = await sql.query<{ data: string }>(`select data from ${table} where user_id = $1`, [userId]);
  if (!rows[0]?.data) return fallback;
  const parsed = parseBlob(rows[0].data);
  if (!parsed) return fallback;
  if (table === "pv_progress") return decodeProgress(parsed, fallback as ProgressBlob) as T;
  if (table === "pv_quiz") return decodeQuiz(parsed, fallback as QuizBlob | Record<string, never>) as T;
  if (table === "pv_lettori") return decodeLettori(parsed, fallback as LettoriBlob) as T;
  return fallback;
}

export async function saveJson(sql: Sql, table: string, userId: string, data: unknown) {
  assertBlobTable(table);
  let encoded: unknown = data;
  if (table === "pv_progress") encoded = encodeProgress(data);
  else if (table === "pv_quiz") encoded = encodeQuiz(data);
  else if (table === "pv_lettori") encoded = encodeLettori(data);
  const raw = JSON.stringify(encoded);
  assertBlobSize(raw);
  await sql.query(
    `insert into ${table} (user_id, data, updated_at) values ($1, $2, now())
     on conflict (user_id) do update set data = excluded.data, updated_at = now()`,
    [userId, raw],
  );
}

export async function userEmail(sql: Sql, userId: string) {
  const rows = await sql.query<{ email: string; name: string }>(
    `select email, name from "user" where id = $1`,
    [userId],
  );
  return rows[0] ?? { email: "", name: "Pellegrino" };
}

const BLOB_TABLES = new Set(["pv_progress", "pv_quiz", "pv_lettori"]);

function assertBlobTable(table: string) {
  if (!BLOB_TABLES.has(table)) throw new Error("Richiesta non valida");
}

function parseBlob(raw: string): Record<string, unknown> | null {
  try {
    const value = JSON.parse(raw) as unknown;
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).filter(
        ([key]) => key !== "__proto__" && key !== "constructor" && key !== "prototype",
      ),
    );
  } catch {
    return null;
  }
}

export class BlockedError extends Error {
  readonly status = 403;
  constructor() {
    super("Questo account è stato bloccato");
    this.name = "BlockedError";
  }
}

export async function isBlockedEmail(sql: Sql, email: string) {
  const value = email.trim().toLowerCase();
  if (!value) return false;
  const rows = await sql.query(`select 1 from pv_blocks where email = $1`, [value]);
  return rows.length > 0;
}

export async function rejectIfBlocked(sql: Sql, userId: string) {
  const u = await userEmail(sql, userId);
  if (isAdminEmail(u.email)) return;
  if (await isBlockedEmail(sql, u.email)) {
    await dropSessions(sql, userId);
    throw new BlockedError();
  }
}

export async function openSession(userId: string) {
  const sql = await getSql();
  await rejectIfBlocked(sql, userId);
  return sql;
}

export async function dropSessions(sql: Sql, userId: string) {
  await sql.query(`delete from "session" where "userId" = $1`, [userId]);
}

const RATE = new Map<string, { n: number; t: number }>();

export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const row = RATE.get(key);
  if (!row || now - row.t > windowMs) {
    RATE.set(key, { n: 1, t: now });
    return;
  }
  row.n += 1;
  if (row.n > max) throw new Error("Troppe richieste. Riprova tra poco.");
}

export function clip(value: unknown, max: number) {
  return String(value ?? "").trim().slice(0, max);
}

export function choiceIndex(value: unknown) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 3) throw new Error("Scelta non valida");
  return n;
}

export function publicQ(q: Question): PublicQuestion {
  const salt = (Date.now() ^ (Math.random() * 0x7fffffff)) >>> 0;
  return {
    id: q.id,
    question: q.prompt,
    options: shuffle(q.options, hash(q.id) + salt),
    bookName: bookOfRef(q.verseRef)?.name ?? bookById[q.bookId]?.name,
  };
}

export function findQuestion(id: string) {
  return questions.find((q) => q.id === id);
}

export function stageOf(correct: number) {
  const unlocked = stages.filter((s) => correct >= s.at).map((s) => s.id);
  let current: Stage = {
    id: "cammino",
    at: 0,
    name: "In cammino",
    icon: "fish" as StageIcon,
    verseRef: stages[0]!.verseRef,
    verse: stages[0]!.verse,
  };
  let next: Stage | undefined = stages[0];
  for (let i = 0; i < stages.length; i += 1) {
    if (correct >= stages[i]!.at) {
      current = stages[i]!;
      next = stages[i + 1];
    }
  }
  const remaining = next ? Math.max(0, next.at - correct) : undefined;
  return {
    id: current.id,
    name: current.name,
    icon: current.icon,
    verse: current.verse,
    verseRef: current.verseRef,
    unlocked,
    nextName: next?.name,
    remaining,
  };
}

export function lettoriStage(verified: number) {
  const total = LETTORI_MODULES.length;
  const cycle1 = LETTORI_MODULES.filter((m) => m.cycle === 1).length;
  const through2 = LETTORI_MODULES.filter((m) => m.cycle <= 2).length;
  if (through2 && verified >= through2) return { name: "Al servizio della Parola", total, nextName: undefined as string | undefined };
  if (cycle1 && verified >= cycle1) return { name: "Lettore del Lezionario", total, nextName: "Al servizio della Parola" };
  return { name: "In ascolto", total, nextName: "Lettore del Lezionario" };
}

export function lettoriQuestionProgress(blob: LettoriBlob) {
  return amboneQuestionProgress(blob, LETTORI_QS);
}

export function quizQuestionProgress(p: ProgressBlob) {
  return bankQuestionProgress(p, mainQuestions, quizBank.total);
}

export function discernimentoQuestionProgress(p: ProgressBlob) {
  return bankQuestionProgress(
    p,
    questions.filter(isDiscernimento),
    quizBank.discernimento,
  );
}

export function cycleUnlocked(mod: LettoriMod, passed: string[]) {
  if (mod.openAlways) return true;
  if (mod.cycle <= 1) return true;
  return cycleDone(mod.cycle - 1, passed);
}

export function moduleStatus(mod: LettoriMod, passed: string[], session?: LettoriBlob["session"]) {
  const prev = previousModule(mod);
  const unlocked = cycleUnlocked(mod, passed) && (!prev || passed.includes(prev.id));
  if (passed.includes(mod.id)) return "passed" as const;
  if (!unlocked) return "locked" as const;
  if (session?.moduleId === mod.id) {
    if (session.track === "verify") return "verify" as const;
    if (session.track === "formative") return "formative" as const;
  }
  return "open" as const;
}

export function previousModule(mod: LettoriMod) {
  if (mod.openAlways) return undefined;
  const same = LETTORI_MODULES.filter((m) => m.cycle === mod.cycle && !m.openAlways).sort((a, b) => a.n - b.n);
  const i = same.findIndex((m) => m.id === mod.id);
  if (i > 0) return same[i - 1];
  if (mod.cycle > 1) return LETTORI_MODULES.filter((m) => m.cycle === mod.cycle - 1 && !m.openAlways).sort((a, b) => a.n - b.n).at(-1);
  return undefined;
}

export function cycleDone(cycle: number, passed: string[]) {
  const list = LETTORI_MODULES.filter((m) => m.cycle === cycle && !m.openAlways);
  return list.length > 0 && list.every((m) => passed.includes(m.id));
}

export function courseCycles() {
  return LETTORI_CYCLES.filter((n) => LETTORI_MODULES.some((m) => m.cycle === n && !m.openAlways));
}

export function allCyclesDone(passed: string[]) {
  const cycles = courseCycles();
  return cycles.length > 0 && cycles.every((n) => cycleDone(n, passed));
}

export function firstOpen(passed: string[]) {
  for (const m of LETTORI_MODULES) {
    if (passed.includes(m.id)) continue;
    const prev = previousModule(m);
    if (!cycleUnlocked(m, passed)) continue;
    if (!prev || passed.includes(prev.id)) return m;
  }
  return undefined;
}

export function filterLabel(kind: string, id: string) {
  if (kind === "testament" && id === "all") return "Tutta la Bibbia";
  if (kind === "testament" && id === "nt") return "Nuovo Testamento";
  if (kind === "deserto") return "Deserto";
  if (kind === "discernimento") {
    if (!id || id === "all") return "Discernimento";
    const name = themeById[id]?.name ?? id;
    return `Discernimento · ${name}`;
  }
  if (kind === "review") {
    if (id === "discernimento") return "Discernimento · da rivedere";
    return "Seconda lectio";
  }
  if (kind === "topic" || kind === "theme") return themeById[id]?.name ?? "Argomento";
  if (kind === "book" || kind === "path") return bookById[id]?.name ?? "Libro";
  return "Quiz";
}

export function pickSet(kind: string, id: string, progress: ProgressBlob, replay: boolean) {
  let pool: Question[] = [];
  if (kind === "review") {
    const due = progress.missed.filter((m) => isOpenReview(m));
    pool = due.map((m) => findQuestion(m.id)).filter((q): q is Question => Boolean(q));
    pool = id === "discernimento" ? pool.filter(isDiscernimento) : pool.filter((q) => !isDiscernimento(q));
    if (!pool.length) {
      pool = id === "discernimento" ? questionsFor({ kind: "discernimento", id: "all" }) : questionsFor({ kind: "deserto" });
    }
  } else if (kind === "path" || kind === "book") {
    pool = questionsFor({ kind: "book", id });
    if (pool.length < 4) {
      const t = bookById[id]?.testament;
      pool = mainQuestions.filter((q) => bookById[q.bookId]?.testament === t);
    }
  } else if (kind === "testament") {
    pool = id === "nt" ? questionsFor({ kind: "nt" }) : questionsFor({ kind: "testament", id: "all" });
  } else if (kind === "topic" || kind === "theme") {
    pool = questionsFor({ kind: "topic", id });
    if (pool.length < 4) pool = questionsFor({ kind: "testament", id: "all" });
  } else if (kind === "deserto") {
    pool = questionsFor({ kind: "deserto" });
  } else if (kind === "discernimento") {
    pool = questionsFor({ kind: "discernimento", id });
  } else {
    pool = questionsFor({ kind: "testament", id: "all" });
  }
  const n = kind === "deserto" ? 5 : kind === "path" ? Math.min(6, Math.max(4, pool.length)) : 10;
  return shuffle(pool, Date.now() + (replay ? 7 : 0)).slice(0, Math.min(n, pool.length));
}

export function pathVerses(bookId: string): KeepVerse[] {
  const book = bookById[bookId];
  const card = CARDS[bookId];
  const fromQs = mainQuestions
    .filter((q) => q.bookId === bookId)
    .map((q) => ({ ref: q.verseRef, text: q.verseText, bookName: book?.name }));
  const extra = card
    ? [{ ref: card.keyVerseRef, text: card.keyVerse, bookName: book?.name }]
    : [];
  const seen = new Set<string>();
  const out: KeepVerse[] = [];
  for (const v of [...fromQs, ...extra]) {
    const k = `${v.ref}|${v.text}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(v);
  }
  return out.slice(0, 6);
}

export function pathImpressions(bookId: string) {
  const card = CARDS[bookId];
  if (!card) {
    return [
      "La fedeltà di Dio in questo libro",
      "Un personaggio che mi ha colpito",
      "Un invito a convertirmi",
      "Una parola da portare fino a sera",
    ];
  }
  const person = card.characters.split(";")[0]?.trim() ?? "un volto della storia santa";
  return [
    `Il tema: ${card.theme}`,
    `Il volto di ${person}`,
    `La parola chiave «${card.keyword}»`,
    "Un invito a convertirmi oggi",
  ];
}

export function encourage(ok: boolean) {
  if (ok) {
    const a = [
      "Tieni questo versetto fino a sera.",
      "Rileggilo ad alta voce, senza fretta.",
      "Non è un punto: è un seme.",
    ];
    return a[Math.floor(Math.random() * a.length)]!;
  }
  const a = [
    "Il versetto è la maestra: ascoltalo senza fretta.",
    "Sbagliando si torna al testo. È così che i discepoli hanno imparato.",
    "Rileggi. La Scrittura non umilia: invita.",
  ];
  return a[Math.floor(Math.random() * a.length)]!;
}

export function applyAnswer(progress: ProgressBlob, q: Question, ok: boolean, choice: number) {
  const disc = isDiscernimento(q);
  if (!disc) {
    if (ok) progress.correct += 1;
    else progress.wrong += 1;
    const book = (progress.byBook[q.bookId] ??= { correct: 0, wrong: 0 });
    if (ok) book.correct += 1;
    else book.wrong += 1;
    if (!progress.heard.includes(q.verseRef)) progress.heard.push(q.verseRef);
    progress.heard = progress.heard.slice(0, 4000);
  }
  const answered = progress.answered ?? [];
  if (!answered.includes(q.id)) answered.push(q.id);
  progress.answered = answered.slice(0, 4000);
  progress.days = mergeDays(progress.days);
  const today = progress.days.find((d) => d.ymd === todayKey());
  if (today) today.seconds += 20;
  const theme = q.themes[0] ? themeById[q.themes[0]]?.name ?? q.themes[0] : "";
  const topic = disc ? `Discernimento · ${theme}` : theme;
  if (!ok) {
    const existing = progress.missed.find((m) => m.id === q.id);
    if (existing) {
      existing.state = "da_ripassare";
      existing.due = true;
      existing.chosenIndex = choice;
      existing.dueAt = todayKey();
    } else {
      progress.missed.unshift({
        id: q.id,
        question: q.prompt,
        options: q.options,
        correctIndex: q.answer,
        chosenIndex: choice,
        verse: q.verseRef,
        verseText: q.verseText,
        book: bookById[q.bookId]?.name ?? q.bookId,
        topic,
        state: "da_ripassare",
        due: true,
        dueAt: todayKey(),
      });
    }
  } else {
    const existing = progress.missed.find((m) => m.id === q.id);
    if (existing) {
      if (existing.state === "da_ripassare") {
        existing.state = "in_custodia";
        existing.due = false;
        const d = new Date();
        d.setDate(d.getDate() + 3);
        existing.dueAt = todayKey(d);
      } else if (existing.state === "in_custodia") {
        existing.state = "consolidato";
        existing.due = false;
      }
    }
  }
  progress.missed = progress.missed.slice(0, 400);
  progress.lastAt = new Date().toISOString();
}

export function sessionView(s: QuizBlob) {
  return {
    filterLabel: s.filterLabel,
    filterId: s.filterId,
    bookName: s.bookName,
    mode: s.mode,
    phase: s.phase,
    currentIndex: s.currentIndex,
    total: s.total,
    correctCount: s.correctCount,
    wrongCount: s.wrongCount,
    question: s.question,
    finished: s.finished,
    past: s.past,
    verses: s.verses,
    keptVerse: s.keptVerse,
    impressions: s.impressions,
    impression: s.impression,
    closing: s.closing,
  };
}

export function nextPublic(s: QuizBlob) {
  nextPublicWith(s, findQuestion, publicQ);
}

export function ensurePlayQuestion(s: QuizBlob) {
  ensurePlayQuestionWith(s, findQuestion, publicQ);
  if (s.question?.id) {
    const q = findQuestion(s.question.id);
    const name = q ? (bookOfRef(q.verseRef)?.name ?? bookById[q.bookId]?.name) : undefined;
    if (name && s.question.bookName !== name) {
      s.question = { ...s.question, bookName: name };
    }
  }
  return s;
}

export async function markDone(sql: Sql, userId: string, kind: string, itemId: string) {
  await sql.query(
    `insert into pv_done (user_id, kind, item_id, finished_at) values ($1, $2, $3, now())
     on conflict (user_id, kind, item_id) do update set finished_at = now()`,
    [userId, kind, itemId],
  );
}

export async function wasDone(sql: Sql, userId: string, kind: string, itemId: string) {
  const rows = await sql.query<{ n: number }>(
    `select 1 as n from pv_done where user_id = $1 and kind = $2 and item_id = $3`,
    [userId, kind, itemId],
  );
  return rows.length > 0;
}

export function heardSplit(progress: ProgressBlob) {
  let nt = 0;
  let at = 0;
  for (const ref of progress.heard) {
    const fromRef = testamentOfRef(ref);
    const q = fromRef ? undefined : questions.find((x) => x.verseRef === ref);
    const t = fromRef ?? (q ? bookById[q.bookId]?.testament : undefined);
    if (t === "at") at += 1;
    else if (t === "nt") nt += 1;
  }
  return { nt, at };
}

export function testamentBlock(progress: ProgressBlob, t: "nt" | "at") {
  const pool = mainQuestions.filter((q) => bookById[q.bookId]?.testament === t);
  const out = bankQuestionProgress(progress, pool, t === "nt" ? quizBank.nt : quizBank.at);
  return { correct: out.good, wrong: out.wrong, total: out.total };
}

export async function beginQuiz(
  userId: string,
  kind: string,
  id: string,
  replay: boolean,
  mode: "quiz" | "path",
) {
  const sql = await openSession(userId);
  const progress = await loadJson(sql, "pv_progress", userId, emptyProgress());
  const doneKind = mode === "path" ? "path" : kind;
  const doneId = id;
  if (kind !== "review" && !replay && (await wasDone(sql, userId, doneKind, doneId))) {
    return { replayNeeded: true as const, kind: mode === "path" ? "path" : kind, id, label: filterLabel(kind, id) };
  }
  const set = pickSet(kind, id, progress, replay);
  if (!set.length) throw new Error("Nessuna domanda per questo percorso");
  const first = set[0]!;
  const blob: QuizBlob = {
    kind,
    id,
    filterLabel: filterLabel(kind, id),
    filterId: id,
    bookName: mode === "path" || kind === "book" ? bookById[id]?.name : undefined,
    mode,
    phase: "play",
    currentIndex: 0,
    total: set.length,
    correctCount: 0,
    wrongCount: 0,
    questionIds: set.map((q) => q.id),
    finished: false,
    question: publicQ(first),
    past: [],
    verses: mode === "path" ? pathVerses(id) : undefined,
    impressions: mode === "path" ? pathImpressions(id) : undefined,
    keptVerse: null,
    closing: null,
  };
  await saveJson(sql, "pv_quiz", userId, blob);
  progress.lastKind = kind;
  progress.lastId = id;
  progress.lastLabel = blob.filterLabel;
  progress.lastAt = new Date().toISOString();
  await saveJson(sql, "pv_progress", userId, progress);
  return {
    replayNeeded: false as const,
    kind: blob.kind,
    id: blob.id,
    label: blob.filterLabel,
    filterLabel: blob.filterLabel,
    currentIndex: 0,
    total: blob.total,
    question: blob.question,
  };
}
export async function buildLettoriHome(userId: string) {
  const sql = await openSession(userId);
  const blob = await loadJson<LettoriBlob>(sql, "pv_lettori", userId, { passed: [], missed: [] });
  const passed = blob.passed;
  const cycles = courseCycles().map((n) => ({ n, done: cycleDone(n, passed) }));
  const modules = LETTORI_MODULES.map((m) => ({
    id: m.id,
    n: m.n,
    cycle: m.cycle,
    title: m.title,
    subtitle: m.subtitle,
    prova: Boolean(m.prova),
    openAlways: Boolean(m.openAlways),
    status: moduleStatus(m, passed, blob.session),
  }));
  const current = firstOpen(passed);
  const verifiedCount = passed.length;
  const stage = lettoriStage(verifiedCount);
  const cta = current
    ? verifiedCount === 0
      ? `Inizia: ${current.title}`
      : `Continua: ${current.title}`
    : "Corso compiuto";
  return {
    verifiedCount,
    stage,
    badge: cycles.find((c) => c.n === 2)?.done ?? false,
    currentId: current?.id ?? null,
    cta,
    modules,
    cycles,
    courseDone: cycles.length > 0 && cycles.every((c) => c.done),
    missedCount: blob.missed.length,
  };
}
export function publicLettoriQ(q: LettoriQ): PublicQuestion {
  const salt = (Date.now() ^ (Math.random() * 0x7fffffff)) >>> 0;
  return { id: q.id, question: q.question, options: shuffle(q.options, hash(q.id) + salt) };
}
export function gradeLettori(q: LettoriQ, choice: number, shown?: PublicQuestion) {
  const pub = shown?.id === q.id && shown.options.length >= 2 ? shown : publicLettoriQ(q);
  const correctText = q.options[q.correct] ?? "";
  const chosen = pub.options[choice] ?? "";
  const correctIndex = pub.options.indexOf(correctText);
  return {
    pub,
    ok: correctIndex >= 0 && chosen === correctText,
    correctIndex: correctIndex >= 0 ? correctIndex : 0,
  };
}
export const GROUP_ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function makeCode() {
  let s = "";
  for (let i = 0; i < 4; i += 1) s += GROUP_ALPH[Math.floor(Math.random() * GROUP_ALPH.length)];
  return s;
}
export async function requireAdmin(sql: Sql, userId: string) {
  const u = await userEmail(sql, userId);
  if (!isAdminEmail(u.email)) throw new Error("Accesso riservato");
  return u;
}
