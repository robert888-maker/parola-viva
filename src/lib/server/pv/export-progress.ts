import {
  emptyProgress,
  loadJson,
  type LettoriBlob,
  type QuizBlob,
  type Sql,
} from "./core";
import { parseImportFile } from "./import-format";
import { buildExportFile, personFromBlobs, type ExportEnvelope } from "./export-format";

export type { ExportEnvelope } from "./export-format";
export { buildExportFile, personFromBlobs } from "./export-format";

export async function exportAllProgress(sql: Sql): Promise<ExportEnvelope> {
  const users = await sql.query<{ id: string; email: string; name: string }>(
    `select id, email, name from "user" order by email`,
  );
  const groupsRaw = await sql.query<{ id: string; name: string }>(`select id, name from pv_groups order by id`);
  const members = await sql.query<{
    user_id: string;
    group_id: string;
    display_name: string;
    color: string;
    joined_at: string;
  }>(`select user_id, group_id, display_name, color, joined_at from pv_group_members`);
  const blocked = await sql.query<{ email: string }>(`select email from pv_blocks`);

  const groupName = new Map(groupsRaw.map((g) => [g.id, g.name]));
  const memberByUser = new Map(members.map((m) => [m.user_id, m]));

  const people = [];
  for (const u of users) {
    const progress = await loadJson(sql, "pv_progress", u.id, emptyProgress());
    const quiz = await loadJson<QuizBlob | Record<string, never>>(sql, "pv_quiz", u.id, {});
    const lettori = await loadJson<LettoriBlob>(sql, "pv_lettori", u.id, { passed: [], missed: [] });
    const mem = memberByUser.get(u.id);
    const group = mem
      ? {
          id: mem.group_id,
          name: groupName.get(mem.group_id) ?? mem.group_id,
          displayName: mem.display_name,
          joinedAt: typeof mem.joined_at === "string" ? mem.joined_at : new Date(mem.joined_at).toISOString(),
        }
      : null;
    people.push(
      personFromBlobs({
        email: u.email,
        name: u.name,
        progress,
        quiz,
        lettori,
        group,
        color: mem?.color ?? null,
      }),
    );
  }

  const file = buildExportFile({
    people,
    groups: groupsRaw.map((g) => ({ id: g.id, name: g.name })),
    blockedEmails: blocked.map((b) => b.email),
  });
  parseImportFile(file);
  return file;
}
