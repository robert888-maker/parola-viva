import { createFileRoute, useNavigate, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMounted } from "@/components/use-mounted";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { LiveDot } from "@/components/marks";
import { formatHeard } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import {
  adminAddMember,
  adminBlockUser,
  adminDeleteGroup,
  adminDeleteUser,
  adminJoinGroup,
  adminOverview,
  adminPreviewImport,
  adminCommitImport,
  adminExportProgress,
  getAccess,
  renameGroup,
} from "@/lib/server/pv";

export const Route = createFileRoute("/admin")({
  component: Admin,
  head: () => ({ meta: [{ title: "Parola Viva" }] }),
  beforeLoad: async () => {
    let access;
    try {
      access = await getAccess();
    } catch {
      throw notFound();
    }
    if (!access.admin || access.blocked) throw notFound();
  },
});

type Data = Awaited<ReturnType<typeof adminOverview>>;

function Admin() {
  const { user, isPending } = useCurrentUserState();
  const mounted = useMounted();
  const navigate = useNavigate();
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [emails, setEmails] = useState<Record<string, string>>({});
  const [names, setNames] = useState<Record<string, string>>({});

  async function reload() {
    const d = await adminOverview();
    setData(d);
  }

  useEffect(() => {
    if (!user?.id) return;
    let live = true;
    reload()
      .then(() => undefined)
      .catch((e) => live && setErr(e instanceof Error ? e.message : "Errore"));
    return () => {
      live = false;
    };
  }, [user?.id]);

  if (!mounted || isPending) return <p className="text-sm text-muted">Un attimo…</p>;
  if (!user) throw notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">Pannello di controllo</p>
        <h1 className="mt-1 font-display text-3xl">Pannello</h1>
        <p className="mt-1 text-sm text-muted">
          Tutti i gruppi, anche quelli creati dagli altri. Accedi per aprirli come loro. I tuoi progressi restano.
        </p>
      </div>
      {err ? <p className="text-sm text-danger">{err}</p> : null}
      <Trasloco onDone={() => void reload()} />
      <section className="flex flex-col gap-3">
        <h2 className="font-display text-2xl">Gruppi</h2>
        <p className="text-sm text-muted">
          {data ? `${data.groups.length} ${data.groups.length === 1 ? "gruppo" : "gruppi"}` : "Carico…"}
        </p>
        {!data ? (
          <div className="h-24 animate-pulse rounded-2xl bg-paper-deep" />
        ) : data.groups.length === 0 ? (
          <p className="text-sm text-muted">Nessun gruppo creato.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {data.groups.map((g) => {
              const created = new Date(g.createdAt);
              const when = Number.isNaN(created.getTime())
                ? "—"
                : created.toLocaleString("it-IT", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Rome" });
              return (
                <li key={g.id} className="rounded-2xl border border-line bg-surface p-4 shadow-card">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <NameEdit
                        name={g.name}
                        busy={busy === `r:${g.id}`}
                        onSave={(n) => {
                          setBusy(`r:${g.id}`);
                          setErr(null);
                          renameGroup({ data: { groupId: g.id, name: n } })
                            .then(() => reload())
                            .catch((e) => setErr(e instanceof Error ? e.message : "Rinomina non riuscita"))
                            .finally(() => setBusy(null));
                        }}
                      />
                      <p className="text-xs text-muted">Codice {g.id}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent">
                      {g.members} {g.members === 1 ? "membro" : "membri"}
                    </span>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-3 text-xs text-muted">
                    <div>
                      <dt className="uppercase tracking-wider">Creato da</dt>
                      <dd className="mt-0.5 text-ink">{g.creatorName}</dd>
                      <dd className="truncate">{g.creatorEmail}</dd>
                    </div>
                    <div>
                      <dt className="uppercase tracking-wider">Data</dt>
                      <dd className="mt-0.5 text-ink">{when}</dd>
                    </div>
                  </dl>
                  {g.people.length ? (
                    <ul className="mt-3 flex flex-col gap-1.5">
                      {g.people.map((p) => (
                        <li key={p.userId} className="flex min-w-0 items-baseline gap-2 text-sm">
                          <LiveDot color={p.color} />
                          <span className="truncate font-medium text-ink">{p.displayName}</span>
                          <span className="truncate text-xs text-muted">{p.email}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-sm text-muted">Nessun membro.</p>
                  )}
                  <div className="mt-4 flex flex-col gap-2">
                    <div className="grid gap-2">
                      <Input
                        type="email"
                        value={emails[g.id] ?? ""}
                        onChange={(e) => setEmails((s) => ({ ...s, [g.id]: e.target.value }))}
                        placeholder="Email da aggiungere"
                      />
                      <Input
                        value={names[g.id] ?? ""}
                        onChange={(e) => setNames((s) => ({ ...s, [g.id]: e.target.value }))}
                        placeholder="Nome nel gruppo"
                        maxLength={40}
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={busy === `a:${g.id}`}
                        onClick={() => {
                          const email = (emails[g.id] ?? "").trim();
                          const display = (names[g.id] ?? "").trim();
                          if (!email) {
                            setErr("Serve un'email");
                            return;
                          }
                          if (!display) {
                            setErr("Serve un nome");
                            return;
                          }
                          setBusy(`a:${g.id}`);
                          setErr(null);
                          adminAddMember({ data: { groupId: g.id, email, displayName: display } })
                            .then((r) => {
                              setEmails((s) => ({ ...s, [g.id]: "" }));
                              setNames((s) => ({ ...s, [g.id]: "" }));
                              void reload();
                              if (r.already) setErr("Già nel gruppo");
                            })
                            .catch((e) => setErr(e instanceof Error ? e.message : "Impossibile aggiungere"))
                            .finally(() => setBusy(null));
                        }}
                      >
                        Aggiungi
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        disabled={busy === `e:${g.id}` || busy === `g:${g.id}`}
                        onClick={() => {
                          if (g.isMine) {
                            void navigate({ to: "/gruppo" });
                            return;
                          }
                          setBusy(`e:${g.id}`);
                          setErr(null);
                          adminJoinGroup({ data: { groupId: g.id } })
                            .then(() => navigate({ to: "/gruppo" }))
                            .catch((e) => setErr(e instanceof Error ? e.message : "Accesso non riuscito"))
                            .finally(() => setBusy(null));
                        }}
                      >
                        {g.isMine ? "Apri scheda" : "Accedi"}
                      </Button>
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        disabled={busy === `g:${g.id}`}
                        onClick={() => {
                          if (!window.confirm(`Eliminare il gruppo ${g.id}?`)) return;
                          setBusy(`g:${g.id}`);
                          adminDeleteGroup({ data: { groupId: g.id } })
                            .then(() => reload())
                            .catch((e) => setErr(e instanceof Error ? e.message : "Eliminazione gruppo non riuscita"))
                            .finally(() => setBusy(null));
                        }}
                      >
                        Elimina gruppo
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="font-display text-2xl">Utenti</h2>
        {!data ? (
          <div className="h-40 animate-pulse rounded-2xl bg-paper-deep" />
        ) : data.users.length === 0 ? (
          <p className="text-sm text-muted">Nessun utente registrato.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {data.users.map((u) => {
              const blocked = u.status === "blocked";
              const on = busy === u.id;
              const created = new Date(u.createdAt);
              const when = Number.isNaN(created.getTime())
                ? "—"
                : created.toLocaleString("it-IT", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZone: "Europe/Rome",
                  });
              return (
                <li key={u.id} className="rounded-2xl border border-line bg-surface p-4 shadow-card">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-display text-xl leading-tight">{u.name}</p>
                      <p className="mt-0.5 truncate text-sm text-muted">{u.email}</p>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2.5 py-1 text-xs font-medium",
                        blocked ? "bg-danger-soft text-danger" : "bg-success-soft text-success",
                      )}
                    >
                      {blocked ? "Bloccato" : "Attivo"}
                    </span>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-3 text-xs text-muted">
                    <div>
                      <dt className="uppercase tracking-wider">Registrazione</dt>
                      <dd className="mt-0.5 text-ink">{when}</dd>
                    </div>
                    <div>
                      <dt className="uppercase tracking-wider">Accesso</dt>
                      <dd className="mt-0.5 text-ink">{u.method}</dd>
                    </div>
                    <div>
                      <dt className="uppercase tracking-wider">Tempo in app</dt>
                      <dd className="mt-0.5 text-ink">{u.secondsTotal > 0 ? formatHeard(u.secondsTotal) : "—"}</dd>
                    </div>
                    <div>
                      <dt className="uppercase tracking-wider">Ultimi 7 giorni</dt>
                      <dd className="mt-0.5 text-ink">{u.secondsWeek > 0 ? formatHeard(u.secondsWeek) : "—"}</dd>
                    </div>
                  </dl>
                  {u.isAdmin ? (
                    <p className="mt-4 text-sm text-muted">Account amministratore</p>
                  ) : (
                    <div className="mt-4 flex gap-2">
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        disabled={on || u.id.startsWith("dev")}
                        onClick={() => {
                          if (!window.confirm(`Eliminare ${u.email}?`)) return;
                          setBusy(u.id);
                          adminDeleteUser({ data: { userId: u.id } })
                            .then(() => reload())
                            .catch((e) => setErr(e instanceof Error ? e.message : "Eliminazione non riuscita"))
                            .finally(() => setBusy(null));
                        }}
                      >
                        Elimina
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={on || blocked}
                        onClick={() => {
                          if (!window.confirm(`Bloccare ${u.email}?`)) return;
                          setBusy(u.id);
                          adminBlockUser({ data: { userId: u.id } })
                            .then(() => reload())
                            .catch((e) => setErr(e instanceof Error ? e.message : "Blocco non riuscito"))
                            .finally(() => setBusy(null));
                        }}
                      >
                        Blocca
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function Trasloco({ onDone }: { onDone: () => void }) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [payload, setPayload] = useState<unknown>(null);
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof adminPreviewImport>> | null>(null);
  const [result, setResult] = useState<Awaited<ReturnType<typeof adminCommitImport>> | null>(null);
  const [busy, setBusy] = useState<"read" | "preview" | "commit" | "export" | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [exported, setExported] = useState<string | null>(null);

  function reset() {
    setFileName(null);
    setPayload(null);
    setPreview(null);
    setResult(null);
    setErr(null);
    setExported(null);
  }

  async function onExport() {
    setErr(null);
    setExported(null);
    setBusy("export");
    try {
      const file = await adminExportProgress();
      const raw = JSON.stringify(file);
      const blob = new Blob([raw], { type: "application/json" });
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download = `parola-viva-progressi-${(file.exportedAt ?? "").slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(href);
      setExported(
        `${file.people.length} ${file.people.length === 1 ? "persona" : "persone"} · ${file.groups.length} ${file.groups.length === 1 ? "gruppo" : "gruppi"}`,
      );
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Esportazione non riuscita");
    } finally {
      setBusy(null);
    }
  }

  async function onFile(file: File | undefined) {
    reset();
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      setErr("File troppo grande (massimo 20 MB).");
      return;
    }
    setFileName(file.name);
    setBusy("read");
    try {
      const text = await file.text();
      const json = JSON.parse(text) as unknown;
      setPayload(json);
      setBusy("preview");
      const p = await adminPreviewImport({ data: { json } });
      setPreview(p);
    } catch (e) {
      setPayload(null);
      setErr(e instanceof Error ? e.message : "File non leggibile");
    } finally {
      setBusy(null);
    }
  }

  async function commit() {
    if (!payload) return;
    if (!window.confirm("Scrivere i progressi di questo file sugli account già registrati?")) return;
    setBusy("commit");
    setErr(null);
    try {
      const r = await adminCommitImport({ data: { json: payload } });
      setResult(r);
      onDone();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Import non riuscito");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-2xl">Trasloco progressi</h2>
      <p className="text-sm text-muted">
        Stesso file JSON per andare e tornare: quiz, Discernimento, All'ambone, gruppi e blocchi. Solo chi si è già
        registrato sull'altra app con la stessa email riceve i dati. Non si creano account, non si toccano password.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" disabled={busy !== null} onClick={() => void onExport()}>
          {busy === "export" ? "Preparo il file…" : "Esporta progressi"}
        </Button>
        <label className="inline-flex">
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(e) => void onFile(e.target.files?.[0])}
          />
          <span className="inline-flex h-11 cursor-pointer items-center rounded-xl border border-line bg-surface px-4 text-[15px] font-medium hover:border-accent/40">
            Importa file JSON
          </span>
        </label>
      </div>
      {exported ? <p className="text-sm text-success">Scaricato: {exported}</p> : null}
      {fileName ? <p className="text-sm text-muted">{fileName}</p> : null}
      {busy === "read" || busy === "preview" ? <p className="text-sm text-muted">Sto leggendo il file…</p> : null}
      {err ? <p className="text-sm text-danger">{err}</p> : null}
      {preview && !result ? (
        <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
          <p className="font-display text-xl">Riepilogo</p>
          <ul className="mt-2 space-y-1 text-sm text-muted">
            <li>{preview.people} {preview.people === 1 ? "persona" : "persone"}</li>
            <li>{preview.answers} {preview.answers === 1 ? "risposta" : "risposte"}</li>
            <li>{preview.groups} {preview.groups === 1 ? "gruppo" : "gruppi"}</li>
            <li>{preview.registered.length} già registrate qui</li>
            <li>{preview.unregistered.length} non ancora registrate (saltate, restano nel file)</li>
            {preview.invalid.length ? <li>{preview.invalid.length} righe illeggibili</li> : null}
          </ul>
          {preview.unregistered.length ? (
            <p className="mt-3 text-sm text-muted">
              Devono prima creare l'account con: {preview.unregistered.slice(0, 8).join(", ")}
              {preview.unregistered.length > 8 ? "…" : ""}
            </p>
          ) : null}
          <Button type="button" className="mt-4" disabled={busy === "commit"} onClick={() => void commit()}>
            {busy === "commit" ? "Importo…" : "Conferma il trasloco"}
          </Button>
        </div>
      ) : null}
      {result ? (
        <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
          <p className="font-display text-xl">Fatto</p>
          <p className="mt-2 text-sm text-muted">
            {result.imported.length} importati · {result.skipped.length} saltati · {result.errors.length} errori ·{" "}
            {result.groups} gruppi · {result.blocked} blocchi
          </p>
          {result.imported.length ? (
            <p className="mt-3 text-sm">
              Importati: {result.imported.map((x) => x.email).join(", ")}
            </p>
          ) : null}
          {result.skipped.length ? (
            <ul className="mt-3 space-y-1 text-sm text-muted">
              {result.skipped.map((s) => (
                <li key={s.email}>
                  {s.email} — {s.reason}
                </li>
              ))}
            </ul>
          ) : null}
          {result.errors.length ? (
            <ul className="mt-3 space-y-1 text-sm text-danger">
              {result.errors.map((e, i) => (
                <li key={`${e.email ?? "e"}-${i}`}>
                  {e.email ? `${e.email}: ` : ""}
                  {e.message}
                </li>
              ))}
            </ul>
          ) : null}
          <Button type="button" variant="secondary" className="mt-4" onClick={reset}>
            Nuovo file
          </Button>
        </div>
      ) : null}
    </section>
  );
}

function NameEdit({ name, busy, onSave }: { name: string; busy: boolean; onSave: (n: string) => void }) {
  const [value, setValue] = useState(name);
  const dirty = value.trim() !== name && value.trim().length > 0;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        value={value}
        maxLength={40}
        aria-label="Nome del gruppo"
        className="h-9 max-w-[16rem]"
        onChange={(e) => setValue(e.target.value)}
      />
      <Button type="button" size="sm" disabled={busy || !dirty} onClick={() => onSave(value.trim())}>
        Salva nome
      </Button>
    </div>
  );
}
