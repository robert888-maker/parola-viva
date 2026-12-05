import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VerseRun } from "@/components/verse-run";
import { ReplayConfirm } from "@/components/replay-confirm";
import { bookById, bookGroups } from "@/lib/catalog";
import { useCurrentUser } from "@/lib/auth/use-current-user";
import { startPath, startQuiz } from "@/lib/server/pv";
import bookCards from "@/data/book-cards.json";

export const Route = createFileRoute("/libri/$id")({ component: Libro });

type Card = {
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
};

const CARDS = bookCards as Record<string, Card>;

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <p className="text-[15px] leading-relaxed">
      <span className="mr-1.5 text-[14px] font-bold uppercase tracking-[0.06em] text-scheda">{label}: </span>
      <span className="text-ink/90">{children}</span>
    </p>
  );
}

function Libro() {
  const { id } = Route.useParams();
  const book = bookById[id];
  const card = CARDS[id];
  const navigate = useNavigate();
  const user = useCurrentUser();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [replay, setReplay] = useState<{ kind: "path" | "book"; label: string } | null>(null);
  const group = bookGroups.find((g) => g.books.includes(id));

  if (!book || !card) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-muted">Libro non trovato.</p>
        <Button asChild variant="secondary">
          <Link to="/libri">Torna alla mappa</Link>
        </Button>
      </div>
    );
  }

  async function goPath(force = false) {
    if (!user) {
      await navigate({ to: "/login" });
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const r = await startPath({ data: { bookId: id, replay: force } });
      if (r.replayNeeded) {
        setReplay({ kind: "path", label: r.label });
        return;
      }
      setReplay(null);
      await navigate({ to: "/quiz", search: { nuovo: false } });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Impossibile avviare il percorso");
    } finally {
      setBusy(false);
    }
  }

  async function goQuiz(force = false) {
    if (!user) {
      await navigate({ to: "/login" });
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const r = await startQuiz({ data: { kind: "book", id, replay: force } });
      if (r.replayNeeded) {
        setReplay({ kind: "book", label: r.label });
        return;
      }
      setReplay(null);
      await navigate({ to: "/quiz", search: { nuovo: false } });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Impossibile avviare il quiz");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Link to="/libri" className="inline-flex items-center gap-1 text-sm font-medium text-accent">
        <ChevronLeft className="size-4" />
        Tutti i libri
      </Link>
      <article className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
        <div className="border-b border-accent/20 px-5 pb-4 pt-5">
          {group ? (
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
              {group.name} · {book.testament === "nt" ? "Nuovo Testamento" : "Antico Testamento"}
            </p>
          ) : null}
          <h1 className="font-display mt-1 text-[2rem] leading-none tracking-tight text-scheda">
            <span className="border-b-[3px] border-scheda pb-1">{book.name}</span>
          </h1>
          <p className="mt-2 text-sm text-muted">
            {book.short} · CEI 2008
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 border-b border-line px-5 py-3">
          {err ? <p className="col-span-2 text-sm text-danger">{err}</p> : null}
          {user ? (
            <>
              <Button size="md" className="w-full" onClick={() => void goPath()} disabled={busy}>
                {busy ? "Apro…" : "Percorso"}
              </Button>
              <Button size="md" variant="secondary" className="w-full" onClick={() => void goQuiz()} disabled={busy}>
                Quiz
              </Button>
            </>
          ) : (
            <Button asChild size="md" className="col-span-2 w-full">
              <Link to="/login" search={{ next: `/libri/${id}` }}>
                Accedi per il percorso e il quiz
              </Link>
            </Button>
          )}
        </div>
        <div className="flex flex-col gap-3.5 px-5 py-5">
          <Field label="Autore">{card.author}</Field>
          <Field label="Data">{card.date}</Field>
          <Field label="Indirizzato">{card.addressed}</Field>
          <Field label="Motivo">{card.reason}</Field>
          <Field label="Tema chiave">{card.theme}</Field>
          <Field label="Parola chiave">
            {card.keyword} ({card.keywordRef})
          </Field>
          <Field label="Personaggi chiave">{card.characters}</Field>
          <div>
            <p className="text-[14px] font-bold uppercase tracking-[0.06em] text-scheda">Versetto chiave</p>
            <VerseRun text={card.keyVerse} className="mt-1.5 font-display text-[17px] leading-snug text-ink" />
            <p className="mt-1 text-xs text-muted">{card.keyVerseRef}</p>
          </div>
          <div className="mt-1 rounded-xl bg-paper-deep/60 px-4 py-3">
            <p className="text-[14px] font-bold uppercase tracking-[0.06em] text-scheda">{card.outlineTitle}</p>
            <ul className="mt-2 divide-y divide-line/80">
              {card.outline.map((row) => (
                <li key={row.label + row.ref} className="flex items-baseline justify-between gap-3 py-1.5 text-[14px]">
                  <span>{row.label}</span>
                  <span className="shrink-0 text-xs tabular-nums text-muted">{row.ref}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </article>
      <ReplayConfirm
        open={!!replay}
        label={replay?.label ?? ""}
        busy={busy}
        onContinue={() => {
          if (!replay) return;
          void (replay.kind === "path" ? goPath(true) : goQuiz(true));
        }}
        onCancel={() => setReplay(null)}
      />
    </div>
  );
}
