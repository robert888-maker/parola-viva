import { isAdminEmail } from "@/lib/admin.server";
import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import { quizBank } from "@/lib/questions";
import {
  emptyProgress,
  loadJson,
  saveJson,
  userEmail,
  makeCode,
  COLORS,
  memberColor,
  nextFreeColor,
  uniquifyMemberColors,
  LETTORI_QS,
  lettoriQuestionProgress,
  quizQuestionProgress,
  discernimentoQuestionProgress,
  allCyclesDone,
  type LettoriBlob,
  openSession,
  clip,
  rateLimit,
} from "./core";

export const getGroup = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await openSession(context.userId);
    const mine = await sql.query<{ group_id: string; name: string; created_by: string }>(
      `select g.id as group_id, g.name, g.created_by from pv_group_members me join pv_groups g on g.id = me.group_id where me.user_id = $1 limit 1`,
      [context.userId],
    );
    if (!mine[0]) return { group: null };
    const gid = mine[0].group_id;
    const members = await sql.query<{
      user_id: string;
      display_name: string;
      color: string;
    }>(`select user_id, display_name, color from pv_group_members where group_id = $1 order by joined_at`, [gid]);
    const colors = uniquifyMemberColors(members.map((m) => m.color));
    for (let i = 0; i < members.length; i += 1) {
      const next = colors[i]!;
      if (memberColor(members[i]!.color).toLowerCase() !== next.toLowerCase()) {
        await sql.query(`update pv_group_members set color = $1 where group_id = $2 and user_id = $3`, [
          next,
          gid,
          members[i]!.user_id,
        ]);
      }
    }
    const rich = [];
    for (const [i, m] of members.entries()) {
      const p = await loadJson(sql, "pv_progress", m.user_id, emptyProgress());
      const l = await loadJson<LettoriBlob>(sql, "pv_lettori", m.user_id, { passed: [], missed: [] });
      const quiz = quizQuestionProgress(p);
      const disc = discernimentoQuestionProgress(p);
      const ambone = lettoriQuestionProgress(l);
      rich.push({
        userId: m.user_id,
        displayName: m.display_name,
        color: colors[i]!,
        isMe: m.user_id === context.userId,
        correct: quiz.good,
        wrong: quiz.wrong,
        quizTotal: quiz.total,
        discGood: disc.good,
        discWrong: disc.wrong,
        discTotal: disc.total,
        lettoriGood: ambone.good,
        lettoriTotal: ambone.total,
        lettoriWrong: ambone.wrong,
      });
    }
    return {
      group: {
        id: gid,
        name: mine[0].name,
        isOwner: mine[0].created_by === context.userId,
        quizTotal: quizBank.total,
        discernimentoTotal: quizBank.discernimento,
        lettoriTotal: LETTORI_QS.length,
        members: rich,
      },
    };
  });

export const createGroup = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((d: { name: string; displayName: string }) => ({
    name: clip(d.name, 40),
    displayName: clip(d.displayName, 40),
  }))
  .handler(async ({ context, data }) => {
    rateLimit(`create-group:${context.userId}`, 8, 60 * 60_000);
    const sql = await openSession(context.userId);
    let id = makeCode();
    for (let i = 0; i < 8; i += 1) {
      const hit = await sql.query(`select id from pv_groups where id = $1`, [id]);
      if (!hit.length) break;
      id = makeCode();
    }
    const name = data.name.trim().slice(0, 40) || "Casa";
    await sql.query(`insert into pv_groups (id, name, created_by) values ($1, $2, $3)`, [id, name, context.userId]);
    await sql.query(`delete from pv_group_members where user_id = $1`, [context.userId]);
    await sql.query(
      `insert into pv_group_members (group_id, user_id, display_name, color) values ($1, $2, $3, $4)`,
      [id, context.userId, data.displayName.trim().slice(0, 40) || "Pellegrino", COLORS[0]],
    );
    return { id };
  });

export const joinGroup = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((d: { code: string; displayName: string }) => ({
    code: clip(d.code, 6).toUpperCase().replace(/[^A-Z0-9]/g, ""),
    displayName: clip(d.displayName, 40),
  }))
  .handler(async ({ context, data }) => {
    rateLimit(`join:${context.userId}`, 10, 60_000);
    const sql = await openSession(context.userId);
    const code = data.code;
    if (code.length < 4) throw new Error("Codice non valido");
    const g = await sql.query(`select id from pv_groups where id = $1`, [code]);
    if (!g.length) throw new Error("Codice non valido");
    await sql.query(`delete from pv_group_members where user_id = $1`, [context.userId]);
    const used = await sql.query<{ color: string }>(`select color from pv_group_members where group_id = $1`, [code]);
    await sql.query(
      `insert into pv_group_members (group_id, user_id, display_name, color) values ($1, $2, $3, $4)
       on conflict (group_id, user_id) do update set display_name = excluded.display_name`,
      [code, context.userId, data.displayName.trim().slice(0, 40) || "Pellegrino", nextFreeColor(used.map((r) => r.color))],
    );
    return { id: code };
  });

export const leaveGroup = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await openSession(context.userId);
    await sql.query(`delete from pv_group_members where user_id = $1`, [context.userId]);
    return { ok: true };
  });

export const renameGroup = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((d: { groupId: string; name: string }) => ({
    groupId: clip(d.groupId, 8).toUpperCase(),
    name: clip(d.name, 40),
  }))
  .handler(async ({ context, data }) => {
    const sql = await openSession(context.userId);
    const me = await userEmail(sql, context.userId);
    const row = await sql.query<{ created_by: string }>(`select created_by from pv_groups where id = $1`, [data.groupId]);
    if (!row[0]) throw new Error("Gruppo non trovato");
    if (!isAdminEmail(me.email) && row[0].created_by !== context.userId) throw new Error("Accesso riservato");
    const name = data.name.trim().slice(0, 40);
    if (!name) throw new Error("Nome vuoto");
    await sql.query(`update pv_groups set name = $1 where id = $2`, [name, data.groupId]);
    return { ok: true };
  });

export const getFaithTree = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await openSession(context.userId);
    const mine = await sql.query<{ group_id: string; name: string }>(
      `select g.id as group_id, g.name from pv_group_members me join pv_groups g on g.id = me.group_id where me.user_id = $1 limit 1`,
      [context.userId],
    );
    const verse = { ref: "Gv 15,5", text: "Io sono la vite, voi i tralci." };
    if (!mine[0]) {
      return {
        groupName: "",
        groupKey: null as string | null,
        members: [] as { userId: string; color: string; toCorrect: number; amboneDone: boolean }[],
        verse,
        message: "Un seme. Ogni risposta giusta farà crescere l'albero.",
      };
    }
    const members = await sql.query<{ user_id: string; color: string }>(
      `select user_id, color from pv_group_members where group_id = $1 order by joined_at`,
      [mine[0].group_id],
    );
    const colors = uniquifyMemberColors(members.map((m) => m.color));
    for (let i = 0; i < members.length; i += 1) {
      const next = colors[i]!;
      if (memberColor(members[i]!.color).toLowerCase() !== next.toLowerCase()) {
        await sql.query(`update pv_group_members set color = $1 where group_id = $2 and user_id = $3`, [
          next,
          mine[0].group_id,
          members[i]!.user_id,
        ]);
      }
    }
    const rich = [];
    let total = 0;
    for (const [i, m] of members.entries()) {
      const p = await loadJson(sql, "pv_progress", m.user_id, emptyProgress());
      const l = await loadJson<LettoriBlob>(sql, "pv_lettori", m.user_id, { passed: [], missed: [] });
      total += p.correct;
      rich.push({
        userId: m.user_id,
        color: colors[i]!,
        toCorrect: p.correct,
        amboneDone: allCyclesDone(l.passed),
      });
    }
    return {
      groupName: mine[0].name,
      groupKey: mine[0].group_id,
      members: rich,
      verse,
      message:
        total <= 0
          ? "Un seme. Ogni risposta giusta farà crescere l'albero."
          : "Ogni risposta giusta fa crescere l'albero. Cresce con noi.",
    };
  });

export const recordFaithTree = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    await openSession(context.userId);
    return { ok: true };
  });
