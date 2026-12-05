import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GuestNeedAccount } from "@/components/guest-need-account";
import { WordVerseCard } from "@/components/word-verse";
import { LiveDot } from "@/components/marks";
import { useMounted } from "@/components/use-mounted";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { useAccess } from "@/lib/access";
import { clearInvite, inviteUrl, saveInvite } from "@/lib/invite";
import { openingVerse } from "@/lib/word-verses";
import {
  createGroup,
  getGroup,
  joinGroup,
  leaveGroup,
  renameGroup,
} from "@/lib/server/pv";

export const Route = createFileRoute("/gruppo")({
  validateSearch: (s: Record<string, unknown>): { codice?: string } => {
    const codice = typeof s.codice === "string" ? s.codice : undefined;
    return codice ? { codice } : {};
  },
  component: Gruppo,
});

type Data = Awaited<ReturnType<typeof getGroup>>;
type Group = NonNullable<Data["group"]>;
type Member = Group["members"][number];

function Bars({ members, total }: { members: Member[]; total: number }) {
  const t = Math.max(1, total);
  return (
    <ul className="flex flex-col gap-4">
      {members.map((m) => {
        const good = Math.min(m.correct, t);
        const n = t ? (good / t) * 100 : 0;
        const r = Math.min(100 - n, t ? (m.wrong / t) * 100 : 0);
        return (
          <li key={m.userId}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <span className="flex items-center gap-2 text-sm font-medium">
                <LiveDot color={m.color} />
                {m.displayName}
                {m.isMe ? <span className="font-normal text-muted"> · tu</span> : null}
              </span>
              <span className="text-xs tabular-nums text-muted">
                <span className="font-medium text-success">{good}</span>
                <span className="text-subtle"> / {t}</span>
                {m.wrong > 0 ? (
                  <>
                    <span className="mx-1.5 text-subtle">·</span>
                    <span className="text-danger">{m.wrong}</span>
                    <span className="text-subtle"> no</span>
                  </>
                ) : null}
              </span>
            </div>
            <div className="flex h-2.5 overflow-hidden rounded-full bg-paper-deep">
              <div className="h-full bg-success transition-[width] duration-500" style={{ width: `${n}%` }} />
              <div className="h-full bg-danger/80 transition-[width] duration-500" style={{ width: `${r}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function DiscBars({ members, total }: { members: Member[]; total: number }) {
  const t = Math.max(1, total);
  return (
    <ul className="flex flex-col gap-4">
      {members.map((m) => {
        const good = Math.min(m.discGood, t);
        const n = t ? (good / t) * 100 : 0;
        const r = Math.min(100 - n, t ? (m.discWrong / t) * 100 : 0);
        return (
          <li key={m.userId}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <span className="flex items-center gap-2 text-sm font-medium">
                <LiveDot color={m.color} />
                {m.displayName}
                {m.isMe ? <span className="font-normal text-muted"> · tu</span> : null}
              </span>
              <span className="text-xs tabular-nums text-muted">
                <span className="font-medium text-accent">{good}</span>
                <span className="text-subtle"> / {t}</span>
                {m.discWrong > 0 ? (
                  <>
                    <span className="mx-1.5 text-subtle">·</span>
                    <span className="text-danger">{m.discWrong}</span>
                    <span className="text-subtle"> no</span>
                  </>
                ) : null}
              </span>
            </div>
            <div className="flex h-2.5 overflow-hidden rounded-full bg-paper-deep">
              <div className="h-full bg-accent transition-[width] duration-500" style={{ width: `${n}%` }} />
              <div className="h-full bg-danger/80 transition-[width] duration-500" style={{ width: `${r}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function LettoriBars({ members, total }: { members: Member[]; total: number }) {
  const t = Math.max(1, total);
  return (
    <ul className="flex flex-col gap-4">
      {members.map((m) => {
        const good = Math.min(m.lettoriGood, t);
        const n = (good / t) * 100;
        const r = Math.min(100 - n, (m.lettoriWrong / t) * 100);
        return (
          <li key={m.userId}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <span className="flex items-center gap-2 text-sm font-medium">
                <LiveDot color={m.color} />
                {m.displayName}
                {m.isMe ? <span className="font-normal text-muted"> · tu</span> : null}
              </span>
              <span className="text-xs tabular-nums text-muted">
                <span className="font-medium text-scheda">{good}</span>
                <span className="text-subtle"> / {t}</span>
                {m.lettoriWrong > 0 ? (
                  <>
                    <span className="mx-1.5 text-subtle">·</span>
                    <span className="text-danger">{m.lettoriWrong}</span>
                    <span className="text-subtle"> no</span>
                  </>
                ) : null}
              </span>
            </div>
            <div className="flex h-2.5 overflow-hidden rounded-full bg-paper-deep">
              <div className="h-full bg-scheda/80 transition-[width] duration-500" style={{ width: `${n}%` }} />
              <div className="h-full bg-danger/80 transition-[width] duration-500" style={{ width: `${r}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Gruppo() {
  const { user, isPending } = useCurrentUserState();
  const { admin } = useAccess();
  const mounted = useMounted();
  const { codice } = Route.useSearch();
  if (codice) saveInvite(codice);
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [gName, setGName] = useState("Casa");
  const [display, setDisplay] = useState("");
  const [code, setCode] = useState(codice ?? "");
  const [busy, setBusy] = useState(false);
  const [synced, setSynced] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const joining = useRef(false);

  const reload = useCallback(async () => {
    const g = await getGroup();
    setData(g);
    setSynced(true);
  }, []);

  useEffect(() => {
    if (codice) {
      saveInvite(codice);
      setCode(codice);
    }
  }, [codice]);

  useEffect(() => {
    if (!user) return;
    let live = true;
    reload().catch((e) => live && setErr(e instanceof Error ? e.message : "Errore"));
    const t = window.setInterval(() => {
      reload().catch(() => undefined);
    }, 2500);
    return () => {
      live = false;
      window.clearInterval(t);
    };
  }, [user, reload]);

  useEffect(() => {
    if (!user || !codice || !data) return;
    if (data.group?.id === codice) {
      clearInvite();
      joining.current = false;
      return;
    }
    if (joining.current || busy) return;
    joining.current = true;
    setBusy(true);
    setErr(null);
    const name = (user.displayName ?? "").trim().slice(0, 40) || "Pellegrino";
    joinGroup({ data: { code: codice, displayName: name } })
      .then(async () => {
        clearInvite();
        await reload();
      })
      .catch((e) => {
        joining.current = false;
        setErr(e instanceof Error ? e.message : "Impossibile entrare");
      })
      .finally(() => setBusy(false));
  }, [user, codice, data, busy, reload]);

  if (!mounted || isPending) return <Skel />;
  if (!user) {
    const next = codice ? `/gruppo?codice=${codice}` : "/gruppo";
    return (
      <GuestNeedAccount
        why={
          codice
            ? "Per entrare nel gruppo a cui sei stato invitato serve un account. I progressi restano tuoi."
            : "Il gruppo mostra i progressi insieme, senza classifica. Serve un account per entrare."
        }
        next={next}
      />
    );
  }

  const group = data?.group;
  if (!data) {
    return err ? <p className="text-sm text-danger">{err}</p> : <Skel />;
  }

  if (!group || (codice && group.id !== codice)) {
    const leaveNote = !!(group && codice && group.id !== codice);
    if (codice && busy) {
      return (
        <div className="flex flex-col gap-4 py-8">
          <h1 className="font-display text-3xl leading-tight">Invito al gruppo</h1>
          <p className="text-sm text-muted">Sto entrando nel gruppo {codice}…</p>
        </div>
      );
    }
    return (
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="font-display text-3xl leading-tight">{codice ? "Invito al gruppo" : "Il gruppo"}</h1>
          <p className="mt-1 text-sm text-muted">
            {codice
              ? leaveNote
                ? `Codice ${codice} già inserito. Entrando lascerai il gruppo «${group?.name}». I progressi restano tuoi.`
                : `Codice ${codice} già inserito. Scegli come comparire e entra.`
              : "Stesso codice, stessi progressi in tempo reale: giuste e sbagliate, con un grafico condiviso. Lasciare o creare un gruppo non toglie ciò che hai già risposto."}
          </p>
        </div>
        {err ? <p className="text-sm text-danger">{err}</p> : null}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setBusy(true);
            setErr(null);
            joinGroup({ data: { code, displayName: display.trim() || "Pellegrino" } })
              .then(() => reload())
              .catch((ex) => setErr(ex instanceof Error ? ex.message : "Impossibile entrare"))
              .finally(() => setBusy(false));
          }}
          className="grid gap-3 rounded-2xl border border-line bg-surface p-4"
        >
          <h2 className="font-display text-xl">{codice ? "Entra con l'invito" : "Unisciti"}</h2>
          <Input value={display} onChange={(e) => setDisplay(e.target.value)} placeholder="Il tuo nome nel gruppo" required />
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Codice (4 caratteri)"
            maxLength={6}
            required
            readOnly={!!codice}
          />
          <Button type="submit" disabled={busy}>
            Entra
          </Button>
        </form>
        {!codice ? (
          <CreateGroupCard
            display={display}
            gName={gName}
            busy={busy}
            onDisplay={setDisplay}
            onName={setGName}
            onCreate={() => {
              setBusy(true);
              setErr(null);
              createGroup({ data: { name: gName, displayName: display.trim() || "Pellegrino" } })
                .then(() => reload())
                .catch((ex) => setErr(ex instanceof Error ? ex.message : "Impossibile creare"))
                .finally(() => setBusy(false));
            }}
          />
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">Gruppo</p>
          <h1 className="font-display text-3xl leading-tight">{group.name}</h1>
          {admin || group.isOwner ? <Rename id={group.id} name={group.name} onRenamed={() => void reload()} /> : null}
          <p className="mt-1 text-sm text-muted">
            Codice <span className="font-medium tracking-[0.2em] text-ink">{group.id}</span> · {group.members.length}{" "}
            {group.members.length === 1 ? "membro" : "membri"}
          </p>
        </div>
        <span className="flex items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-1 text-[11px] font-medium text-success">
          <span className="size-1.5 rounded-full bg-success" />
          {synced ? "Insieme" : "Sincronizzo"}
        </span>
      </div>
      <WordVerseCard verse={openingVerse()} />
      <Invite code={group.id} groupName={group.name} note={note} onNote={setNote} />
      <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
        <p className="mb-4 text-xs font-medium uppercase tracking-[0.16em] text-success">Quiz biblico</p>
        {group.members.every((m) => m.correct + m.wrong === 0) ? (
          <p className="py-8 text-center text-sm text-muted">Ancora silenzio. La prima risposta farà muovere il grafico.</p>
        ) : (
          <Bars members={group.members} total={group.quizTotal} />
        )}
      </div>
      <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
        <p className="mb-4 text-xs font-medium uppercase tracking-[0.16em] text-accent">Discernimento</p>
        {group.members.every((m) => m.discGood + m.discWrong === 0) ? (
          <p className="py-8 text-center text-sm text-muted">Ancora silenzio su questo banco. La prima risposta farà muovere il grafico.</p>
        ) : (
          <DiscBars members={group.members} total={group.discernimentoTotal} />
        )}
      </div>
      <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
        <p className="mb-4 text-xs font-medium uppercase tracking-[0.16em] text-scheda">All'ambone</p>
        {group.members.every((m) => m.lettoriGood === 0) ? (
          <p className="py-6 text-center text-sm text-muted">
            Nessuno ha ancora superato una verifica. Il primo modulo farà muovere queste barre.
          </p>
        ) : (
          <LettoriBars members={group.members} total={group.lettoriTotal} />
        )}
      </div>
      <p className="text-sm leading-relaxed text-muted">
        Lasciare o creare un altro gruppo non toglie i progressi: quiz, Discernimento, All'ambone e i versetti restano
        sul tuo account. Cambia solo con chi cammini.
      </p>
      <Button
        variant="ghost"
        onClick={() => {
          leaveGroup()
            .then(() => reload())
            .catch(() => undefined);
        }}
      >
        Lascia il gruppo
      </Button>
      <CreateGroupCard
        display={display}
        gName={gName}
        busy={busy}
        leaving={group.name}
        onDisplay={setDisplay}
        onName={setGName}
        onCreate={() => {
          setBusy(true);
          setErr(null);
          const mine = display.trim() || group.members.find((m) => m.isMe)?.displayName || "Pellegrino";
          createGroup({ data: { name: gName, displayName: mine } })
            .then(() => reload())
            .catch((ex) => setErr(ex instanceof Error ? ex.message : "Impossibile creare"))
            .finally(() => setBusy(false));
        }}
      />
      {err ? <p className="text-sm text-danger">{err}</p> : null}
    </div>
  );
}

function CreateGroupCard({
  display,
  gName,
  busy,
  leaving,
  onDisplay,
  onName,
  onCreate,
}: {
  display: string;
  gName: string;
  busy: boolean;
  leaving?: string;
  onDisplay: (v: string) => void;
  onName: (v: string) => void;
  onCreate: () => void;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onCreate();
      }}
      className="grid gap-3 rounded-2xl border border-line bg-surface p-4"
    >
      <h2 className="font-display text-xl">Crea un gruppo tuo</h2>
      <p className="text-sm text-muted">
        {leaving
          ? `Creandolo lasci «${leaving}». I tuoi progressi restano. Poi invita gli altri con il nuovo codice.`
          : "Scegli un nome, ricevi un codice e invita chi vuoi. I progressi restano sul tuo account."}
      </p>
      <Input value={display} onChange={(e) => onDisplay(e.target.value)} placeholder="Il tuo nome nel gruppo" required />
      <Input value={gName} onChange={(e) => onName(e.target.value)} placeholder="Nome del gruppo" required />
      <Button type="submit" variant="secondary" disabled={busy}>
        {busy ? "Creo…" : "Crea"}
      </Button>
    </form>
  );
}

function Invite({
  code,
  groupName,
  note,
  onNote,
}: {
  code: string;
  groupName: string;
  note: string | null;
  onNote: (s: string | null) => void;
}) {
  const url = inviteUrl(code);
  const text = `Unisciti al gruppo «${groupName}» su Parola Viva. Il codice ${code} è già nel link.`;
  async function share() {
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: "Parola Viva", text, url });
        onNote("Invito inviato.");
        return;
      }
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return;
    }
    await copy(`${text} ${url}`);
  }
  async function copy(value = url) {
    try {
      await navigator.clipboard.writeText(value);
      onNote("Link copiato. Il codice è già incluso.");
    } catch {
      onNote(`Copia questo link: ${url}`);
    }
  }
  return (
    <div className="grid gap-2">
      <Button type="button" size="lg" className="w-full" onClick={() => void share()}>
        <Share2 className="size-4" />
        Invita al gruppo
      </Button>
      <Button type="button" variant="secondary" className="w-full" onClick={() => void copy()}>
        {note?.startsWith("Link copiato") ? <Check className="size-4" /> : <Copy className="size-4" />}
        Copia link con codice
      </Button>
      {note ? <p className="text-center text-sm text-muted">{note}</p> : null}
      <p className="break-all text-center text-xs text-subtle">{url}</p>
    </div>
  );
}

function Rename({ id, name, onRenamed }: { id: string; name: string; onRenamed: () => void }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(name);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => setValue(name), [name]);
  if (open) {
    return (
      <form
        className="mt-2 flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const n = value.trim();
          if (!n || n === name || busy) return;
          setBusy(true);
          setErr(null);
          renameGroup({ data: { groupId: id, name: n } })
            .then(() => {
              setOpen(false);
              onRenamed();
            })
            .catch((ex) => setErr(ex instanceof Error ? ex.message : "Rinomina non riuscita"))
            .finally(() => setBusy(false));
        }}
      >
        <Input value={value} maxLength={40} aria-label="Nuovo nome del gruppo" className="h-10 max-w-[16rem]" onChange={(e) => setValue(e.target.value)} />
        <Button type="submit" size="sm" disabled={busy || !value.trim() || value.trim() === name}>
          Salva
        </Button>
        <button
          type="button"
          className="text-sm text-muted"
          onClick={() => {
            setOpen(false);
            setValue(name);
            setErr(null);
          }}
        >
          Annulla
        </button>
        {err ? <p className="w-full text-sm text-danger">{err}</p> : null}
      </form>
    );
  }
  return (
    <button type="button" className="mt-1 text-sm font-medium text-muted underline-offset-2 hover:underline" onClick={() => setOpen(true)}>
      Cambia nome
    </button>
  );
}

function Skel() {
  return (
    <div className="flex flex-col gap-3">
      <div className="h-10 w-1/2 animate-pulse rounded bg-paper-deep" />
      <div className="h-48 animate-pulse rounded-2xl bg-paper-deep" />
    </div>
  );
}
