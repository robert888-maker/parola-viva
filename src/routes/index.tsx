import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BookOpen, ChevronRight, Quote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BrandMark } from "@/components/marks";
import { KeptVerseCard, WordVerseCard } from "@/components/word-verse";
import { ReplayConfirm } from "@/components/replay-confirm";
import { QuizCaption } from "@/components/quiz-caption";
import { useMounted } from "@/components/use-mounted";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { useAccess } from "@/lib/access";
import { openingVerse } from "@/lib/word-verses";
import { openQuizPicker } from "@/lib/open-quiz";
import { createGroup, getHome, getLettoriHome, pingPresence, startPath, startQuiz, resumeQuiz } from "@/lib/server/pv";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const { user, isPending } = useCurrentUserState();
  const mounted = useMounted();
  if (!mounted || isPending) return <Skeleton />;
  if (user) return <SignedHome />;
  return <GuestHome />;
}

function GuestHome() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted">Sussidio e ripasso</p>
        <h1 className="mt-2 font-display text-[2.4rem] leading-[0.95] tracking-tight">Parola Viva</h1>
      </div>
      <p className="max-w-[34ch] text-[15px] leading-relaxed text-muted">
        Una domanda alla volta, quattro risposte, la Scrittura CEI 2008 come compagna. Per il gruppo e per te.
      </p>
      <WordVerseCard verse={openingVerse()} />
      <p className="flex items-start gap-2 text-sm leading-relaxed text-muted">
        <Quote className="mt-0.5 size-4 shrink-0 text-accent" />
        Ogni risposta giusta apre un versetto. Non è una gara contro nessuno: è un ascolto.
      </p>
      <Button asChild size="lg" className="w-full">
        <Link to="/login">Accedi</Link>
      </Button>
      <p className="text-center text-sm text-muted">Per tenerla tra le app, tocca Installa in alto.</p>
      <p className="text-center text-xs text-subtle">
        <Link to="/come-funziona" className="underline-offset-2 hover:underline">
          Come funziona
        </Link>
        {" · "}
        <Link to="/privacy" className="underline-offset-2 hover:underline">
          Privacy
        </Link>
      </p>
    </div>
  );
}

type HomeData = Awaited<ReturnType<typeof getHome>>;
type LettoriHome = Awaited<ReturnType<typeof getLettoriHome>>;

function SignedHome() {
  const navigate = useNavigate();
  const { admin } = useAccess();
  const [home, setHome] = useState<HomeData | null>(null);
  const [lettori, setLettori] = useState<LettoriHome | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<null | "resume" | "picker" | "review">(null);
  const [replay, setReplay] = useState<{ kind: string; id: string; label: string } | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        await pingPresence();
        const [h, l] = await Promise.all([getHome(), getLettoriHome()]);
        if (live) {
          setHome(h);
          setLettori(l);
        }
      } catch (e) {
        if (live) setErr(e instanceof Error ? e.message : "Errore di caricamento");
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  if (!home) {
    if (err) return <p className="text-sm text-danger">{err}</p>;
    return <Skeleton />;
  }

  async function resumeFrom(h: HomeData) {
    if (!h.resume) return;
    setBusy("resume");
    setErr(null);
    try {
      const r = h.resume.live
        ? await resumeQuiz()
        : h.resume.kind === "path"
          ? await startPath({ data: { bookId: h.resume.id, replay: true } })
          : await startQuiz({ data: { kind: h.resume.kind, id: h.resume.id || "all", replay: true } });
      if ("empty" in r && r.empty) {
        await openQuizPicker((opts) => navigate(opts));
        return;
      }
      if ("replayNeeded" in r && r.replayNeeded) {
        setReplay({ kind: r.kind, id: r.id, label: r.label });
        return;
      }
      setReplay(null);
      await navigate({ to: "/quiz", search: { nuovo: false } });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Impossibile riprendere");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {err ? <p className="text-sm text-danger">{err}</p> : null}
      <div className="flex items-center gap-3">
        <BrandMark className="size-12" />
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted">Bibbia CEI 2008</p>
          <h1 className="font-display text-2xl leading-none">Pace a te</h1>
        </div>
      </div>
      {home.keptToday ? (
        <KeptVerseCard text={home.keptToday.text} refLabel={`${home.keptToday.ref}${home.keptToday.bookName ? ` · ${home.keptToday.bookName}` : ""} · CEI 2008`} />
      ) : (
        <WordVerseCard verse={openingVerse()} />
      )}
      {home.dueReview > 0 ? (
        <section className="rounded-2xl border border-line bg-surface p-5 shadow-card">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">Seconda lectio</p>
          <p className="mt-1 font-display text-xl">{home.dueReview} versetti da ripassare oggi</p>
          <Button
            className="mt-4 w-full"
            size="lg"
            disabled={busy === "review"}
            onClick={() => {
              setBusy("review");
              startQuiz({ data: { kind: "review", id: "due", replay: true } })
                .then((r) => {
                  if (r.replayNeeded) throw new Error("Impossibile avviare il ripasso");
                  return navigate({ to: "/quiz", search: { nuovo: false } });
                })
                .catch((e) => setErr(e instanceof Error ? e.message : "Impossibile avviare"))
                .finally(() => setBusy(null));
            }}
          >
            Ripassa ora
          </Button>
        </section>
      ) : null}
      {home.resume ? (
        <section className="rounded-2xl border border-line bg-surface p-5 shadow-card">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">Continuità</p>
          <h2 className="mt-1 font-display text-[1.65rem] leading-tight">
            {home.resume.when} hai approfondito {home.resume.phrase}.
          </h2>
          {home.resume.inProgress ? (
            <p className="mt-2 text-sm text-muted">
              Domanda {home.resume.currentIndex + 1} di {home.resume.total}. Vuoi continuare da lì o scegliere un nuovo
              percorso?
            </p>
          ) : (
            <p className="mt-2 text-sm text-muted">Vuoi continuare da lì o scegliere un nuovo percorso?</p>
          )}
          <div className="mt-4 grid gap-2">
            <Button type="button" size="lg" className="w-full" disabled={busy === "resume"} onClick={() => void resumeFrom(home)}>
              Continua da lì
            </Button>
            <Button
              type="button"
              size="lg"
              variant="secondary"
              className="w-full"
              disabled={busy === "picker"}
              onClick={() => {
                setBusy("picker");
                setErr(null);
                void openQuizPicker((opts) => navigate(opts))
                  .catch((e) => setErr(e instanceof Error ? e.message : "Impossibile aprire il banco"))
                  .finally(() => setBusy(null));
              }}
            >
              Nuovo percorso
            </Button>
          </div>
        </section>
      ) : null}
      {lettori ? (
        <Link to="/lettori" className="block rounded-2xl border border-line bg-surface p-5 shadow-card active:scale-[0.99]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-scheda">
            Formazione · rito ambrosiano
          </p>
          <h2 className="mt-1 font-display text-[1.45rem] leading-tight">All'ambone</h2>
          <p className="mt-1 text-sm text-muted">
            {lettori.verifiedCount === 0
              ? "Per chi proclama nel rito ambrosiano: chi è il lettore, come si prepara, cosa non si fa all'ambone."
              : lettori.stage.name}
          </p>
          <p className="mt-2 text-sm font-medium text-accent">{lettori.cta}</p>
        </Link>
      ) : null}
      {home.resume ? null : (
        <QuizCaption id="home-quiz" caption="Apre il banco dei quiz. Non è il corso lettori.">
          <Button
            type="button"
            size="lg"
            className="w-full"
            disabled={busy === "picker"}
            onClick={() => {
              setBusy("picker");
              setErr(null);
              void openQuizPicker((opts) => navigate(opts))
                .catch((e) => setErr(e instanceof Error ? e.message : "Impossibile aprire il banco"))
                .finally(() => setBusy(null));
            }}
          >
            <BookOpen className="size-4" />
            Scegli un quiz
          </Button>
        </QuizCaption>
      )}
      {home.group ? (
        <Link to="/gruppo" className="flex items-center justify-between rounded-2xl border border-line bg-surface px-4 py-3">
          <div>
            <p className="text-sm font-medium">{home.group.name}</p>
            <p className="text-xs text-muted">
              {home.group.memberCount} {home.group.memberCount === 1 ? "membro" : "membri"}
            </p>
          </div>
          <ChevronRight className="size-4 text-muted" />
        </Link>
      ) : null}
      <p className="flex items-start gap-2 text-sm leading-relaxed text-muted">
        <Quote className="mt-0.5 size-4 shrink-0 text-accent" />
        Ogni risposta giusta apre un versetto. Non è una gara contro nessuno: è un ascolto.
      </p>
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        <Link to="/libri" className="underline-offset-2 hover:underline">
          Libri
        </Link>
        <Link to="/progressi" className="underline-offset-2 hover:underline">
          Progressi
        </Link>
      </p>
      <ReplayConfirm
        open={!!replay}
        label={replay?.label ?? ""}
        busy={!!busy}
        onContinue={() => {
          if (!replay) return;
          void (async () => {
            setBusy("resume");
            try {
              const r =
                replay.kind === "path"
                  ? await startPath({ data: { bookId: replay.id, replay: true } })
                  : await startQuiz({ data: { kind: replay.kind, id: replay.id, replay: true } });
              if (!r.replayNeeded) {
                setReplay(null);
                await navigate({ to: "/quiz", search: { nuovo: false } });
              }
            } catch (e) {
              setErr(e instanceof Error ? e.message : "Impossibile avviare");
            } finally {
              setBusy(null);
            }
          })();
        }}
        onCancel={() => setReplay(null)}
      />
      {admin ? <AdminCreateGroup /> : null}
    </div>
  );
}

function AdminCreateGroup() {
  const navigate = useNavigate();
  const [name, setName] = useState("Casa");
  const [display, setDisplay] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setBusy(true);
        setErr(null);
        createGroup({ data: { name, displayName: display.trim() || "Pellegrino" } })
          .then(() => navigate({ to: "/gruppo" }))
          .catch((ex) => setErr(ex instanceof Error ? ex.message : "Impossibile creare"))
          .finally(() => setBusy(false));
      }}
      className="grid gap-3 rounded-2xl border border-line bg-surface p-5 shadow-card"
    >
      <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">Amministrazione</p>
      <h2 className="font-display text-xl leading-tight">Crea Gruppo</h2>
      <Input value={display} onChange={(e) => setDisplay(e.target.value)} placeholder="Il tuo nome nel gruppo" required />
      <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome del gruppo" required />
      {err ? <p className="text-sm text-danger">{err}</p> : null}
      <Button type="submit" size="lg" disabled={busy}>
        {busy ? "Creo…" : "Crea Gruppo"}
      </Button>
    </form>
  );
}

function Skeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="aspect-[16/11] animate-pulse rounded-3xl bg-paper-deep" />
      <div className="h-8 w-2/3 animate-pulse rounded-lg bg-paper-deep" />
      <div className="h-4 w-full animate-pulse rounded bg-paper-deep" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-24 animate-pulse rounded-2xl bg-paper-deep" />
        <div className="h-24 animate-pulse rounded-2xl bg-paper-deep" />
      </div>
    </div>
  );
}
