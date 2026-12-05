import type { LettoriBlob, ProgressBlob, QuizBlob } from "./blobs.ts";
import { asEmail, groupCode, type ImportPersona } from "./import-format.ts";

export const EXPORT_KIND = "parola-viva-progress" as const;
export const EXPORT_VERSION = 1 as const;

export type ExportEnvelope = {
  kind: typeof EXPORT_KIND;
  version: typeof EXPORT_VERSION;
  exportedAt: string;
  people: ImportPersona[];
  groups: { id: string; name: string }[];
  blockedEmails: string[];
};

export type ExportSource = {
  email: string;
  name: string;
  progress: ProgressBlob;
  quiz: QuizBlob | Record<string, never>;
  lettori: LettoriBlob;
  group: { id: string; name: string; displayName: string; joinedAt?: string } | null;
  color?: string | null;
};

function liveQuiz(q: QuizBlob | Record<string, never>): q is QuizBlob {
  return Boolean(q && "kind" in q && typeof q.kind === "string" && q.kind);
}

function isoTime(value?: string | null) {
  const raw = (value ?? "").trim();
  if (raw.length >= 10 && !Number.isNaN(Date.parse(raw))) {
    const d = new Date(raw);
    return d.toISOString().slice(0, 40);
  }
  return new Date().toISOString().slice(0, 40);
}

function choice(n?: number | null) {
  if (typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 7) return n;
  return 0;
}

export function personFromBlobs(src: ExportSource): ImportPersona {
  const email = asEmail(src.email);
  const progress = src.progress;
  const at = isoTime(progress.lastAt);
  const groupId = src.group?.id ? groupCode(src.group.id) : null;
  const missedBy = new Map(progress.missed.map((m) => [m.id, m]));
  const ids = [...new Set([...(progress.answered ?? []), ...progress.missed.map((m) => m.id)])].slice(0, 8000);
  const answers = ids.map((questionId) => {
    const miss = missedBy.get(questionId);
    const open = miss?.state === "da_ripassare";
    return {
      questionId,
      isCorrect: !open,
      chosenIndex: choice(miss?.chosenIndex),
      answeredAt: at,
      groupId,
    };
  });
  const review = progress.missed.slice(0, 200).map((m) => ({
    questionId: m.id,
    state: m.state,
    dueAt: m.dueAt || at.slice(0, 10),
    streak: m.state === "consolidato" ? 2 : m.state === "in_custodia" ? 1 : 0,
    updatedAt: at,
  }));
  const presence = (progress.days ?? [])
    .filter((d) => d.seconds > 0)
    .slice(0, 800)
    .map((d) => ({ day: d.ymd, seconds: d.seconds }));

  const quiz = liveQuiz(src.quiz) ? src.quiz : null;
  const session =
    quiz && !quiz.finished && quiz.questionIds.length
      ? {
          filterKind: quiz.kind,
          filterId: quiz.id,
          filterLabel: quiz.filterLabel,
          questionIds: quiz.questionIds,
          currentIndex: quiz.currentIndex,
          correctCount: quiz.correctCount,
          wrongCount: quiz.wrongCount,
          phase: quiz.phase,
          keptVerseRef: quiz.keptVerse?.ref,
          keptVerseText: quiz.keptVerse?.text,
          impression: quiz.impression,
          updatedAt: at,
        }
      : null;

  const lettori = src.lettori;
  const lettoriProgress = [
    ...lettori.passed.slice(0, 80).map((moduleId) => ({
      moduleId,
      phase: "verify",
      verifiedAt: at,
      updatedAt: at,
    })),
    ...(lettori.session
      ? [
          {
            moduleId: lettori.session.moduleId,
            phase: lettori.session.track,
            questionIds: lettori.session.questionIds,
            currentIndex: lettori.session.currentIndex,
            correctCount: lettori.session.correctCount,
            wrongCount: lettori.session.wrongCount,
            updatedAt: at,
          },
        ]
      : []),
  ];
  const lettoriAnswers = lettori.missed.slice(0, 80).map((m) => ({
    questionId: m.id,
    isCorrect: false,
    chosenIndex: choice(m.chosenIndex),
    answeredAt: at,
  }));

  const kept = progress.kept;
  const profile = {
    lastFilterKind: progress.lastKind ?? null,
    lastFilterId: progress.lastId ?? null,
    lastFilterLabel: progress.lastLabel ?? null,
    lastStudiedAt: progress.lastAt ?? null,
    keptVerseRef: kept?.ref ?? null,
    keptVerseText: kept?.text ?? null,
    keptVerseBook: kept?.bookName ?? null,
    keptVerseAt: kept?.date ?? null,
    lastImpression: quiz?.impression ?? null,
    everAnswered: ids.length > 0 || progress.correct > 0,
  };

  const group = src.group
    ? {
        id: groupCode(src.group.id),
        name: src.group.name.slice(0, 80),
        displayName: (src.group.displayName || src.name || "Pellegrino").slice(0, 40),
        joinedAt: src.group.joinedAt,
      }
    : null;

  return {
    email,
    name: (src.name || "").slice(0, 80),
    displayName: (src.group?.displayName || src.name || "Pellegrino").slice(0, 40),
    profile,
    answers,
    review,
    session,
    lettoriProgress,
    lettoriAnswers,
    presence,
    color: src.color ?? null,
    group,
  };
}

export function buildExportFile(input: {
  people: ImportPersona[];
  groups: { id: string; name: string }[];
  blockedEmails: string[];
  exportedAt?: string;
}): ExportEnvelope {
  const seen = new Set<string>();
  const people: ImportPersona[] = [];
  for (const p of input.people) {
    const email = asEmail(p.email);
    if (!email.includes("@") || seen.has(email)) continue;
    seen.add(email);
    people.push({ ...p, email });
    if (people.length >= 5000) break;
  }
  const groups: { id: string; name: string }[] = [];
  const gSeen = new Set<string>();
  for (const g of input.groups) {
    const id = groupCode(g.id);
    if (!id || gSeen.has(id)) continue;
    gSeen.add(id);
    groups.push({ id, name: (g.name || id).slice(0, 40) });
    if (groups.length >= 500) break;
  }
  const blockedEmails: string[] = [];
  const bSeen = new Set<string>();
  for (const raw of input.blockedEmails) {
    const email = asEmail(raw);
    if (!email.includes("@") || bSeen.has(email)) continue;
    bSeen.add(email);
    blockedEmails.push(email);
    if (blockedEmails.length >= 2000) break;
  }
  return {
    kind: EXPORT_KIND,
    version: EXPORT_VERSION,
    exportedAt: input.exportedAt ?? new Date().toISOString(),
    people,
    groups,
    blockedEmails,
  };
}
