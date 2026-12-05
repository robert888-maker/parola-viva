import { createServerFn } from "@tanstack/react-start";
import { getSql } from "@/lib/db";
import { authMiddleware } from "@/lib/auth/middleware";
import { isAdminEmail } from "@/lib/admin.server";
import {
  emptyProgress,
  loadJson,
  mergeDays,
  userEmail,
  requireAdmin,
  openSession,
  isBlockedEmail,
  dropSessions,
  clip,
  nextFreeColor,
  rateLimit,
} from "./core";
import { assertImportSize, commitImport, parseImportFile, previewImport } from "./import-progress";
import { exportAllProgress } from "./export-progress";

export const getAccess = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await getSql();
    const u = await userEmail(sql, context.userId);
    const admin = isAdminEmail(u.email);
    const blocked = admin ? false : await isBlockedEmail(sql, u.email);
    if (blocked) await dropSessions(sql, context.userId);
    return { admin, blocked };
  });

export const adminOverview = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await openSession(context.userId);
    await requireAdmin(sql, context.userId);
    const groupsRaw = await sql.query<{
      id: string;
      name: string;
      created_by: string;
      created_at: string;
    }>(`select id, name, created_by, created_at from pv_groups order by created_at desc`);
    const mine = await sql.query<{ group_id: string }>(
      `select group_id from pv_group_members where user_id = $1 limit 1`,
      [context.userId],
    );
    const groups = [];
    for (const g of groupsRaw) {
      const people = await sql.query<{ user_id: string; display_name: string; color: string }>(
        `select user_id, display_name, color from pv_group_members where group_id = $1 order by joined_at`,
        [g.id],
      );
      const members = [];
      for (const m of people) {
        const who = await userEmail(sql, m.user_id);
        members.push({
          userId: m.user_id,
          displayName: m.display_name,
          email: who.email,
          color: m.color,
        });
      }
      const creator = await userEmail(sql, g.created_by);
      groups.push({
        id: g.id,
        name: g.name,
        createdAt: g.created_at,
        members: members.length,
        people: members,
        creatorName: creator.name,
        creatorEmail: creator.email,
        isMine: mine[0]?.group_id === g.id,
      });
    }
    const usersRaw = await sql.query<{
      id: string;
      name: string;
      email: string;
      createdAt: string;
    }>(`select id, name, email, "createdAt" as createdAt from "user" order by "createdAt" desc`);
    const blocks = await sql.query<{ email: string }>(`select email from pv_blocks`);
    const blocked = new Set(blocks.map((b) => b.email.toLowerCase()));
    const accounts = await sql.query<{ userId: string; providerId: string }>(
      `select "userId" as userId, "providerId" as providerId from account`,
    );
    const methodBy = new Map<string, string>();
    for (const a of accounts) {
      const provider = (a.providerId ?? "").toLowerCase();
      methodBy.set(
        a.userId,
        provider.includes("google") ? "Google" : provider.includes("twitter") || provider === "x" ? "X" : "Email",
      );
    }
    const users = [];
    for (const u of usersRaw) {
      const email = (u.email ?? "").toLowerCase();
      const p = await loadJson(sql, "pv_progress", u.id, emptyProgress());
      const days = mergeDays(p.days);
      users.push({
        id: u.id,
        name: u.name,
        email: u.email ?? "",
        createdAt: u.createdAt,
        status: email && blocked.has(email) ? "blocked" : "active",
        isAdmin: isAdminEmail(email),
        method: methodBy.get(u.id) ?? "Email",
        secondsTotal: p.days.reduce((s, d) => s + d.seconds, 0),
        secondsWeek: days.reduce((s, d) => s + d.seconds, 0),
      });
    }
    return { groups, users };
  });

export const adminAddMember = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((d: { groupId: string; email: string; displayName: string }) => ({
    groupId: clip(d.groupId, 8).toUpperCase(),
    email: clip(d.email, 120).toLowerCase(),
    displayName: clip(d.displayName, 40),
  }))
  .handler(async ({ context, data }) => {
    const sql = await openSession(context.userId);
    await requireAdmin(sql, context.userId);
    if (!data.groupId || !data.email) throw new Error("Richiesta non valida");
    const u = await sql.query<{ id: string }>(`select id from "user" where lower(email) = $1`, [data.email]);
    if (!u[0]) throw new Error("Nessun account con questa email");
    const exists = await sql.query(`select user_id from pv_group_members where group_id = $1 and user_id = $2`, [
      data.groupId,
      u[0].id,
    ]);
    if (exists.length) return { already: true };
    await sql.query(`delete from pv_group_members where user_id = $1`, [u[0].id]);
    const used = await sql.query<{ color: string }>(`select color from pv_group_members where group_id = $1`, [data.groupId]);
    await sql.query(
      `insert into pv_group_members (group_id, user_id, display_name, color) values ($1, $2, $3, $4)`,
      [data.groupId, u[0].id, data.displayName || "Pellegrino", nextFreeColor(used.map((r) => r.color))],
    );
    return { already: false };
  });

export const adminDeleteGroup = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((d: { groupId: string }) => ({ groupId: clip(d.groupId, 8).toUpperCase() }))
  .handler(async ({ context, data }) => {
    const sql = await openSession(context.userId);
    await requireAdmin(sql, context.userId);
    await sql.query(`delete from pv_group_members where group_id = $1`, [data.groupId]);
    await sql.query(`delete from pv_groups where id = $1`, [data.groupId]);
    return { ok: true };
  });

export const adminJoinGroup = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((d: { groupId: string }) => ({ groupId: clip(d.groupId, 8).toUpperCase() }))
  .handler(async ({ context, data }) => {
    const sql = await openSession(context.userId);
    const me = await requireAdmin(sql, context.userId);
    const g = await sql.query(`select id from pv_groups where id = $1`, [data.groupId]);
    if (!g.length) throw new Error("Gruppo non trovato");
    const already = await sql.query(
      `select user_id from pv_group_members where group_id = $1 and user_id = $2`,
      [data.groupId, context.userId],
    );
    if (already.length) return { ok: true };
    await sql.query(`delete from pv_group_members where user_id = $1`, [context.userId]);
    const used = await sql.query<{ color: string }>(`select color from pv_group_members where group_id = $1`, [data.groupId]);
    await sql.query(
      `insert into pv_group_members (group_id, user_id, display_name, color) values ($1, $2, $3, $4)`,
      [data.groupId, context.userId, me.name || "Pellegrino", nextFreeColor(used.map((r) => r.color))],
    );
    return { ok: true };
  });

export const adminDeleteUser = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((d: { userId: string }) => ({ userId: clip(d.userId, 80) }))
  .handler(async ({ context, data }) => {
    const sql = await openSession(context.userId);
    await requireAdmin(sql, context.userId);
    if (!data.userId || data.userId === context.userId) throw new Error("Non puoi eliminare te stesso");
    const target = await userEmail(sql, data.userId);
    if (isAdminEmail(target.email)) throw new Error("Accesso riservato");
    await dropSessions(sql, data.userId);
    await sql.query(`delete from pv_progress where user_id = $1`, [data.userId]);
    await sql.query(`delete from pv_quiz where user_id = $1`, [data.userId]);
    await sql.query(`delete from pv_lettori where user_id = $1`, [data.userId]);
    await sql.query(`delete from pv_group_members where user_id = $1`, [data.userId]);
    await sql.query(`delete from pv_done where user_id = $1`, [data.userId]);
    await sql.query(`delete from "user" where id = $1`, [data.userId]);
    return { ok: true };
  });

export const adminBlockUser = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((d: { userId: string; email?: string }) => ({ userId: clip(d.userId, 80) }))
  .handler(async ({ context, data }) => {
    const sql = await openSession(context.userId);
    await requireAdmin(sql, context.userId);
    if (!data.userId || data.userId === context.userId) throw new Error("Richiesta non valida");
    const target = await userEmail(sql, data.userId);
    if (!target.email) throw new Error("Utente non trovato");
    if (isAdminEmail(target.email)) throw new Error("Accesso riservato");
    await sql.query(
      `insert into pv_blocks (email, message) values ($1, $2) on conflict (email) do nothing`,
      [target.email.trim().toLowerCase(), "Questo account è stato bloccato"],
    );
    await dropSessions(sql, data.userId);
    return { ok: true };
  });

export const adminPreviewImport = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((d: { json: unknown }) => d)
  .handler(async ({ context, data }) => {
    const sql = await openSession(context.userId);
    await requireAdmin(sql, context.userId);
    rateLimit(`import-preview:${context.userId}`, 20, 60 * 60_000);
    const raw = JSON.stringify(data.json ?? null);
    assertImportSize(raw);
    const file = parseImportFile(data.json);
    const users = await sql.query<{ email: string }>(`select email from "user"`);
    return previewImport(
      file,
      users.map((u) => u.email),
    );
  });

export const adminCommitImport = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((d: { json: unknown }) => d)
  .handler(async ({ context, data }) => {
    const sql = await openSession(context.userId);
    await requireAdmin(sql, context.userId);
    rateLimit(`import-commit:${context.userId}`, 8, 60 * 60_000);
    const raw = JSON.stringify(data.json ?? null);
    assertImportSize(raw);
    const file = parseImportFile(data.json);
    return commitImport(sql, file, context.userId);
  });

export const adminExportProgress = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await openSession(context.userId);
    await requireAdmin(sql, context.userId);
    rateLimit(`export-progress:${context.userId}`, 10, 60 * 60_000);
    return exportAllProgress(sql);
  });
