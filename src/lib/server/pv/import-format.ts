import { z } from "zod";

export const MAX_IMPORT_BYTES = 20 * 1024 * 1024;

const emailStr = z.string().min(3).max(120);
const idStr = z.string().max(40);

/** Old app stores id lists as JSON text, sometimes as `{ id, order, choice }[]`. */
function coerceIdList(value: unknown): string[] | undefined {
  if (value == null || value === "") return undefined;
  let raw: unknown = value;
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      return undefined;
    }
  }
  if (!Array.isArray(raw)) return undefined;
  const ids: string[] = [];
  for (const item of raw) {
    const id =
      typeof item === "string"
        ? item
        : item && typeof item === "object" && "id" in item
          ? String((item as { id?: unknown }).id ?? "")
          : "";
    if (id) ids.push(id.slice(0, 40));
  }
  return ids;
}

const idList = z.preprocess(coerceIdList, z.array(idStr).max(80).optional().nullable());

const PersonaSchema = z.object({
  email: emailStr,
  name: z.string().max(80).optional().nullable(),
  displayName: z.string().max(40).optional().nullable(),
  profile: z
    .object({
      lastFilterKind: z.string().max(24).optional().nullable(),
      lastFilterId: z.string().max(40).optional().nullable(),
      lastFilterLabel: z.string().max(80).optional().nullable(),
      lastStudiedAt: z.string().max(40).optional().nullable(),
      keptVerseRef: z.string().max(80).optional().nullable(),
      keptVerseText: z.string().max(2000).optional().nullable(),
      keptVerseBook: z.string().max(80).optional().nullable(),
      keptVerseAt: z.string().max(40).optional().nullable(),
      lastImpression: z.string().max(240).optional().nullable(),
      coachSeen: z.union([z.boolean(), z.string()]).optional().nullable(),
      everAnswered: z.boolean().optional().nullable(),
    })
    .nullable()
    .optional(),
  answers: z
    .array(
      z.object({
        questionId: idStr,
        isCorrect: z.boolean(),
        chosenIndex: z.number().int().min(-1).max(7).optional().nullable(),
        answeredAt: z.string().max(40).optional().nullable(),
        groupId: z.string().max(16).optional().nullable(),
      }),
    )
    .max(8000)
    .optional()
    .nullable(),
  review: z
    .array(
      z.object({
        questionId: idStr,
        state: z.string().max(24).optional().nullable(),
        dueAt: z.string().max(40).optional().nullable(),
        streak: z.number().optional().nullable(),
        updatedAt: z.string().max(40).optional().nullable(),
      }),
    )
    .max(200)
    .optional()
    .nullable(),
  session: z
    .object({
      filterKind: z.string().max(24).optional().nullable(),
      filterId: z.string().max(40).optional().nullable(),
      filterLabel: z.string().max(80).optional().nullable(),
      questionIds: idList,
      currentIndex: z.number().int().min(0).max(400).optional().nullable(),
      correctCount: z.number().int().min(0).optional().nullable(),
      wrongCount: z.number().int().min(0).optional().nullable(),
      phase: z.string().max(24).optional().nullable(),
      keptVerseRef: z.string().max(80).optional().nullable(),
      keptVerseText: z.string().max(2000).optional().nullable(),
      impression: z.string().max(240).optional().nullable(),
      updatedAt: z.string().max(40).optional().nullable(),
    })
    .nullable()
    .optional(),
  lettoriProgress: z
    .array(
      z.object({
        moduleId: idStr,
        phase: z.string().max(40).optional().nullable(),
        questionIds: idList,
        currentIndex: z.number().int().min(0).max(400).optional().nullable(),
        correctCount: z.number().int().min(0).optional().nullable(),
        wrongCount: z.number().int().min(0).optional().nullable(),
        formativeCompletedAt: z.string().max(40).optional().nullable(),
        verifiedAt: z.string().max(40).optional().nullable(),
        updatedAt: z.string().max(40).optional().nullable(),
      }),
    )
    .max(80)
    .optional()
    .nullable(),
  lettoriAnswers: z
    .array(
      z.object({
        questionId: idStr,
        isCorrect: z.boolean(),
        chosenIndex: z.number().int().min(-1).max(7).optional().nullable(),
        answeredAt: z.string().max(40).optional().nullable(),
      }),
    )
    .max(4000)
    .optional()
    .nullable(),
  presence: z
    .array(
      z.object({
        day: z.string().max(16),
        seconds: z.number().finite().min(0).max(10_000_000),
      }),
    )
    .max(800)
    .optional()
    .nullable(),
  color: z.string().max(16).nullable().optional(),
  group: z
    .object({
      id: z.string().max(16),
      name: z.string().max(80).optional().nullable(),
      displayName: z.string().max(40).optional().nullable(),
      joinedAt: z.string().max(40).optional().nullable(),
    })
    .nullable()
    .optional(),
});

const EnvelopeSchema = z.object({
  kind: z.literal("parola-viva-progress"),
  version: z.literal(1),
  exportedAt: z.string().max(40).optional(),
  people: z.array(z.unknown()).max(5000),
  groups: z.array(z.unknown()).max(500).optional(),
  blockedEmails: z.array(z.unknown()).max(2000).optional(),
});

export type ImportPersona = z.infer<typeof PersonaSchema>;

export type ImportPreview = {
  people: number;
  answers: number;
  groups: number;
  blocked: number;
  registered: { email: string }[];
  unregistered: string[];
  invalid: string[];
};

export type ImportCommit = {
  imported: { email: string }[];
  skipped: { email: string; reason: string }[];
  errors: { email?: string; message: string }[];
  groups: number;
  blocked: number;
};

export function asEmail(value: string) {
  return value.trim().toLowerCase();
}

export function groupCode(raw: string) {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
}

export function hexColor(raw?: string | null) {
  const v = (raw ?? "").trim();
  return /^#[0-9A-Fa-f]{6}$/.test(v) ? v : null;
}

export function assertImportSize(raw: string) {
  if (raw.length > MAX_IMPORT_BYTES) throw new Error("File troppo grande (massimo 20 MB).");
}

export function parseImportFile(raw: unknown) {
  const env = EnvelopeSchema.safeParse(raw);
  if (!env.success) {
    throw new Error('File non valido. Serve kind "parola-viva-progress" e version 1.');
  }
  const people: ImportPersona[] = [];
  const invalid: string[] = [];
  for (const item of env.data.people) {
    const parsed = PersonaSchema.safeParse(item);
    if (!parsed.success) {
      const email =
        item && typeof item === "object" && "email" in item ? String((item as { email?: unknown }).email ?? "") : "";
      invalid.push(email || "(riga illeggibile)");
      continue;
    }
    people.push({ ...parsed.data, email: asEmail(parsed.data.email) });
  }
  const groups: { id: string; name: string }[] = [];
  for (const item of env.data.groups ?? []) {
    if (!item || typeof item !== "object") continue;
    const rec = item as { id?: unknown; name?: unknown };
    const id = groupCode(String(rec.id ?? ""));
    if (!id) continue;
    groups.push({ id, name: String(rec.name ?? id).trim().slice(0, 40) || id });
  }
  const blockedEmails: string[] = [];
  for (const item of env.data.blockedEmails ?? []) {
    const email = asEmail(String(item ?? ""));
    if (email.includes("@")) blockedEmails.push(email);
  }
  return { exportedAt: env.data.exportedAt, people, groups, blockedEmails, invalid };
}

export function previewImport(
  file: ReturnType<typeof parseImportFile>,
  registeredEmails: Iterable<string>,
): ImportPreview {
  const known = new Set([...registeredEmails].map(asEmail));
  const registered: { email: string }[] = [];
  const unregistered: string[] = [];
  const seen = new Set<string>();
  for (const p of file.people) {
    if (seen.has(p.email)) continue;
    seen.add(p.email);
    if (known.has(p.email)) registered.push({ email: p.email });
    else unregistered.push(p.email);
  }
  return {
    people: file.people.length,
    answers: file.people.reduce((n, p) => n + (p.answers?.length ?? 0), 0),
    groups: file.groups.length,
    blocked: file.blockedEmails.length,
    registered,
    unregistered,
    invalid: file.invalid,
  };
}
