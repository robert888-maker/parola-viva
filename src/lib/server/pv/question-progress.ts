export type ProgressSlice = {
  answered?: string[];
  heard?: string[];
  missed?: { id: string; state?: string; due?: boolean; dueAt?: string }[];
};

export type BankItem = { id: string; verseRef: string };

export function ymd(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function isOpenReview(
  m: { state?: string; due?: boolean; dueAt?: string },
  today = ymd(),
) {
  if (m.state === "consolidato") return false;
  if (m.state === "da_ripassare" || m.due) return true;
  if (m.state === "in_custodia" && m.dueAt && m.dueAt <= today) return true;
  return false;
}

export function bankQuestionProgress(p: ProgressSlice, pool: BankItem[], total: number, today = ymd()) {
  const inBank = new Set(pool.map((q) => q.id));
  const answered = new Set<string>();
  if (p.answered && p.answered.length) {
    for (const id of p.answered) {
      if (inBank.has(id)) answered.add(id);
    }
  } else {
    const byRef = new Map(pool.map((q) => [q.verseRef, q.id]));
    for (const ref of p.heard ?? []) {
      const id = byRef.get(ref);
      if (id) answered.add(id);
    }
  }
  const openWrong = new Set<string>();
  for (const m of p.missed ?? []) {
    if (!inBank.has(m.id)) continue;
    if (isOpenReview(m, today)) openWrong.add(m.id);
    else answered.add(m.id);
  }
  const good = [...answered].filter((id) => !openWrong.has(id)).length;
  return {
    good: Math.min(good, total),
    total,
    wrong: openWrong.size,
  };
}

export function amboneQuestionProgress(
  blob: {
    passed?: string[];
    missed?: { id: string }[];
    answered?: string[];
    session?: {
      moduleId: string;
      correctCount?: number;
      past?: { picked: number; correctIndex: number; question?: { id: string } }[];
    };
  },
  pool: { id: string; moduleId: string }[],
) {
  const total = pool.length;
  const inBank = new Set(pool.map((q) => q.id));
  const missed = new Set((blob.missed ?? []).map((m) => m.id).filter((id) => inBank.has(id)));
  const answered = new Set((blob.answered ?? []).filter((id) => inBank.has(id)));
  const passed = new Set(blob.passed ?? []);
  for (const q of pool) {
    if (passed.has(q.moduleId) && !missed.has(q.id)) answered.add(q.id);
  }
  const sess = blob.session;
  let sessionGood = 0;
  if (sess && !passed.has(sess.moduleId)) {
    if (sess.past?.length) {
      for (const p of sess.past) {
        if (p.picked === p.correctIndex && p.question?.id && inBank.has(p.question.id)) {
          answered.add(p.question.id);
        }
      }
    } else {
      sessionGood = Math.max(0, sess.correctCount ?? 0);
    }
  }
  const good = [...answered].filter((id) => !missed.has(id)).length + sessionGood;
  return {
    good: Math.min(good, total),
    total,
    wrong: missed.size,
  };
}
