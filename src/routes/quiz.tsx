import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Quote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WordVerseCard } from "@/components/word-verse";
import { VerseRun } from "@/components/verse-run";
import { GuestNeedAccount } from "@/components/guest-need-account";
import { ReplayConfirm } from "@/components/replay-confirm";
import { useMounted } from "@/components/use-mounted";
import { QuestionText } from "@/components/question-text";
import {
  AnsweredBox,
  ContinueWhenReady,
  LISTEN_MS,
  PastAnswers,
  StickyContinue,
  type PastItem,
} from "@/components/answered-review";
import { PlayOptions, PlayProgress, usePlayRound } from "@/components/play-round";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { closingVerse } from "@/lib/word-verses";
import { cn } from "@/lib/utils";
import { openQuizPicker } from "@/lib/open-quiz";
import {
  answerQuiz,
  clearQuizSession,
  confirmKeptVerse,
  getQuizCatalog,
  getQuizSession,
  keepPathVerse,
  saveImpression,
  startPath,
  startQuiz,
} from "@/lib/server/pv";

type Search = { nuovo?: boolean };
export const Route = createFileRoute("/quiz")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    nuovo: s.nuovo !== undefined && s.nuovo !== false && s.nuovo !== "false" && s.nuovo !== 0 && s.nuovo !== "0",
  }),
  component: QuizPage,
});

type Catalog = Awaited<ReturnType<typeof getQuizCatalog>>;
type Session = NonNullable<Awaited<ReturnType<typeof getQuizSession>>["session"]>;
type Q = NonNullable<Session["question"]>;
type Answer = Awaited<ReturnType<typeof answerQuiz>>;
type Keep = { ref: string; text: string; bookName?: string };

function QuizPage() {
  const { user, isPending } = useCurrentUserState();
  const mounted = useMounted();
  const { nuovo } = Route.useSearch();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"load" | "pick" | "play" | "done" | "verse" | "impression" | "pathdone">("load");
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [label, setLabel] = useState("");
  const [idx, setIdx] = useState(0);
  const [total, setTotal] = useState(0);
  const [good, setGood] = useState(0);
  const [bad, setBad] = useState(0);
  const [question, setQuestion] = useState<Q | null>(null);
  const { picked, busy, err, showPast, verseReady, dispatch } = usePlayRound();
  const [result, setResult] = useState<Answer | null>(null);
  const [verses, setVerses] = useState<Keep[]>([]);
  const [impressions, setImpressions] = useState<string[] | null>(null);
  const [kept, setKept] = useState<Keep | null>(null);
  const [bookName, setBookName] = useState("");
  const [filterId, setFilterId] = useState("");
  const [closing, setClosing] = useState<Keep | null>(null);
  const [impression, setImpression] = useState<string | null>(null);
  const [replay, setReplay] = useState<{ kind: string; id: string; label: string } | null>(null);
  const [past, setPast] = useState<Session["past"]>([]);
  const [discPick, setDiscPick] = useState(false);
  const listenTimer = useRef(0);
  const uid = user?.id;

  useEffect(() => () => window.clearTimeout(listenTimer.current), []);

  const load = useCallback(async () => {
    dispatch({ type: "err", message: null });
    try {
      if (nuovo) {
        const c = await getQuizCatalog();
        setCatalog(c);
        setDiscPick(false);
        setMode("pick");
        return;
      }
      const { session } = await getQuizSession();
      if (!session) {
        const c = await getQuizCatalog();
        setCatalog(c);
        setDiscPick(false);
        setMode("pick");
        return;
      }
      setLabel(session.filterLabel);
      setIdx(session.currentIndex);
      setTotal(session.total);
      setGood(session.correctCount);
      setBad(session.wrongCount);
      setBookName(session.bookName ?? "");
      setFilterId(session.filterId ?? "");
      setPast(session.past ?? []);
      setVerses(session.verses ?? []);
      setImpressions(session.impressions ?? null);
      setKept(session.keptVerse ?? null);
      setClosing(session.closing ?? null);
      if (session.mode === "path" && session.phase === "verse") {
        setMode("verse");
        return;
      }
      if (session.mode === "path" && session.phase === "impression") {
        setMode("impression");
        return;
      }
      if (session.mode === "path" && session.phase === "done") {
        setImpression(session.impression ?? null);
        setMode("pathdone");
        return;
      }
      if (session.finished || !session.question) {
        setMode("done");
        return;
      }
      setQuestion(session.question);
      setResult(null);
      dispatch({ type: "reset" });
      setMode("play");
    } catch (e) {
      dispatch({ type: "fail", message: e instanceof Error ? e.message : "Errore" });
      try {
        const c = await getQuizCatalog();
        setCatalog(c);
        setDiscPick(false);
      } catch {
        /* picker senza catalogo: resta il messaggio */
      }
      setMode("pick");
    }
  }, [nuovo]);

  useEffect(() => {
    if (uid) void load();
  }, [uid, load]);

  async function begin(kind: string, id: string, force = false) {
    dispatch({ type: "busy", value: true });
    dispatch({ type: "err", message: null });
    try {
      const r =
        kind === "path"
          ? await startPath({ data: { bookId: id, replay: force || nuovo } })
          : await startQuiz({ data: { kind, id, replay: force || nuovo } });
      if (r.replayNeeded) {
        setReplay({ kind, id: r.id, label: r.label });
        return;
      }
      setReplay(null);
      await navigate({ to: "/quiz", search: { nuovo: false } });
      setLabel(r.filterLabel);
      setIdx(r.currentIndex);
      setTotal(r.total);
      setGood(0);
      setBad(0);
      setQuestion(r.question ?? null);
      setResult(null);
      setPast([]);
      setFilterId(kind === "path" ? id : "");
      dispatch({ type: "reset" });
      setMode("play");
    } catch (e) {
      dispatch({ type: "fail", message: e instanceof Error ? e.message : "Impossibile avviare" });
    } finally {
      dispatch({ type: "busy", value: false });
    }
  }

  async function pick(choice: number) {
    if (!question || picked !== null || busy) return;
    dispatch({ type: "pick", choice });
    try {
      const r = await answerQuiz({ data: { questionId: question.id, choice } });
      setResult(r);
      setGood(r.correctCount);
      setBad(r.wrongCount);
      dispatch({ type: "ok", verseReady: false });
      window.clearTimeout(listenTimer.current);
      listenTimer.current = window.setTimeout(() => dispatch({ type: "verse-ready" }), LISTEN_MS);
    } catch (e) {
      dispatch({ type: "fail", message: e instanceof Error ? e.message : "Invio non riuscito" });
    }
  }

  async function goNext() {
    if (!result || busy) return;
    dispatch({ type: "busy", value: true });
    dispatch({ type: "err", message: null });
    try {
      window.scrollTo({ top: 0, behavior: "smooth" });
      if (result.pathContinue) {
        const { session } = await getQuizSession();
        setVerses(session?.verses ?? []);
        setImpressions(session?.impressions ?? null);
        setBookName(session?.bookName ?? "");
        setKept(session?.keptVerse ?? null);
        setClosing(session?.closing ?? null);
        setMode("verse");
        setQuestion(null);
        setResult(null);
        dispatch({ type: "next" });
        return;
      }
      if (result.finished) {
        setMode("done");
        setQuestion(null);
        setResult(null);
        dispatch({ type: "next" });
        return;
      }
      const { session } = await getQuizSession();
      if (!session?.question) {
        setMode("done");
        dispatch({ type: "next" });
        return;
      }
      setIdx(session.currentIndex);
      setQuestion(session.question);
      setPast(session.past ?? []);
      setResult(null);
      dispatch({ type: "next" });
    } catch (e) {
      dispatch({ type: "busy", value: false });
      dispatch({ type: "err", message: e instanceof Error ? e.message : "Non riesco a continuare" });
    }
  }

  async function selectKept(v: Keep) {
    setKept(v);
    dispatch({ type: "busy", value: true });
    try {
      await keepPathVerse({ data: v });
    } catch (e) {
      dispatch({ type: "fail", message: e instanceof Error ? e.message : "Selezione non riuscita" });
    } finally {
      dispatch({ type: "busy", value: false });
    }
  }

  async function confirmKeep() {
    if (!kept || busy) return;
    dispatch({ type: "busy", value: true });
    dispatch({ type: "err", message: null });
    try {
      const r = await confirmKeptVerse();
      setKept(r.keptVerse ?? null);
      setImpressions(r.impressions ?? null);
      setBookName(r.bookName ?? "");
      setMode("impression");
    } catch (e) {
      dispatch({ type: "fail", message: e instanceof Error ? e.message : "Impossibile custodire il versetto" });
    } finally {
      dispatch({ type: "busy", value: false });
    }
  }

  async function chooseImpression(i: number) {
    if (busy) return;
    dispatch({ type: "busy", value: true });
    dispatch({ type: "err", message: null });
    try {
      const r = await saveImpression({ data: { choice: i } });
      setImpression(r.impression);
      setClosing(r.closing);
      setBookName(r.bookName ?? "");
      setGood(r.correctCount);
      setBad(r.wrongCount);
      setMode("pathdone");
    } catch (e) {
      dispatch({ type: "fail", message: e instanceof Error ? e.message : "Impossibile salvare" });
    } finally {
      dispatch({ type: "busy", value: false });
    }
  }

  async function another() {
    await clearQuizSession();
    const c = await getQuizCatalog();
    setCatalog(c);
    setDiscPick(false);
    setMode("pick");
    await navigate({ to: "/quiz", search: { nuovo: true } });
  }

  if (!mounted || isPending) return <Skeleton />;
  if (!user) {
    return (
      <GuestNeedAccount why="I quiz si salvano sul tuo account, così riprendi da dove hai lasciato e il gruppo cresce insieme." />
    );
  }
  if (mode === "load") return <Skeleton />;

  if (mode === "done") {
    const n = good + bad;
    const t = n ? good / n : 0;
    return (
      <div className="pv-swap flex flex-col gap-6">
        <Back to="/quiz" nuovo>
          Indietro
        </Back>
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">{label}</p>
        <h1 className="font-display text-3xl leading-tight">Quiz concluso</h1>
        <div className="grid grid-cols-2 gap-3">
          <Stat tile="Giuste" n={good} good />
          <Stat tile="Da rivedere" n={bad} />
        </div>
        <p className="font-display text-xl leading-snug text-ink/90">
          {t === 1
            ? "Hai ascoltato con un cuore attento. La Parola dimora in te."
            : t >= 0.6
              ? "Bel cammino. Ogni versetto giusto è un seme; quelli sbagliati sono un invito a rileggere."
              : "Non scoraggiarti. Anche i discepoli hanno imparato un passo alla volta. Rileggi e riparti."}
        </p>
        <ClosingCard />
        <Button size="lg" onClick={() => void another()}>
          Un altro quiz
        </Button>
        <Button asChild variant="secondary" size="lg">
          <Link to="/progressi">Vedi i progressi</Link>
        </Button>
      </div>
    );
  }

  if (mode === "pick" && catalog) {
    if (discPick) {
      return (
        <div className="flex flex-col gap-5">
          <ReplayConfirm
            open={!!replay}
            label={replay?.label ?? ""}
            busy={busy}
            onContinue={() => {
              if (replay) void begin(replay.kind, replay.id, true);
            }}
            onCancel={() => setReplay(null)}
          />
          <button
            type="button"
            onClick={() => setDiscPick(false)}
            className="inline-flex items-center gap-1 text-sm font-medium text-accent"
          >
            <ChevronLeft className="size-4" />
            Indietro
          </button>
          <div>
            <h1 className="font-display text-3xl leading-tight">Discernimento</h1>
            <p className="mt-1 text-sm text-muted">Dieci domande per argomento. Un ascolto più stretto sul testo.</p>
          </div>
          {err ? <p className="text-sm text-danger">{err}</p> : null}
          <Tile
            title="Tutti gli argomenti"
            hint={`${catalog.discernimentoCount} domande · sempre nuove`}
            onClick={() => void begin("discernimento", "all")}
            disabled={busy}
            featured
          />
          <h2 className="font-display text-xl">Argomenti</h2>
          <ul className="-mt-2 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {catalog.discernimento.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void begin("discernimento", t.id)}
                  className="flex w-full items-center justify-between px-4 py-3 text-left"
                >
                  <span className="text-[15px] font-medium">{t.name}</span>
                  <ChevronRight className="size-4 shrink-0 text-subtle" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      );
    }
    return (
      <div className="flex flex-col gap-5">
        <ReplayConfirm
          open={!!replay}
          label={replay?.label ?? ""}
          busy={busy}
          onContinue={() => {
            if (replay) void begin(replay.kind, replay.id, true);
          }}
          onCancel={() => setReplay(null)}
        />
        <Back to="/">Indietro</Back>
        <div>
          <h1 className="font-display text-3xl leading-tight">Cammino</h1>
          <p className="mt-1 text-sm text-muted">Dieci domande per argomento. Le tre porte restano un altro ascolto.</p>
        </div>
        {err ? <p className="text-sm text-danger">{err}</p> : null}
        <div className="grid gap-2">
          <Tile
            title="Discernimento"
            hint={`${catalog.discernimentoCount} domande · livello impegnativo`}
            onClick={() => setDiscPick(true)}
            disabled={busy}
          />
          <Tile
            title="Tutta la Bibbia"
            hint={`${catalog.total} domande · sempre nuove`}
            onClick={() => void begin("testament", "all")}
            disabled={busy}
            featured
          />
          <Tile
            title="Nuovo Testamento"
            hint={`${catalog.ntCount} domande · il cuore del quiz`}
            onClick={() => void begin("testament", "nt")}
            disabled={busy}
          />
          <Tile
            title="Deserto"
            hint="Pochi versetti, più silenzio · da portare fino a sera"
            onClick={() => void begin("deserto", "deserto")}
            disabled={busy}
          />
        </div>
        <h2 className="font-display text-xl">Argomenti</h2>
        <ul className="-mt-2 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {catalog.topics.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                disabled={busy}
                onClick={() => void begin("topic", t.id)}
                className="flex w-full items-center justify-between px-4 py-3 text-left"
              >
                <span className="text-[15px] font-medium">{t.name}</span>
                <ChevronRight className="size-4 shrink-0 text-subtle" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (mode === "verse") {
    return (
      <div className="pv-swap flex flex-col gap-5">
        <Back to="/libri">Indietro</Back>
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">{label}</p>
        <h1 className="font-display text-3xl leading-tight">Versetto che mi accompagnerà oggi</h1>
        <p className="text-sm text-muted">
          Scegli un versetto di {bookName || "questo libro"}. Si colora di rosso. Puoi cambiarlo finché non lo custodisci.
        </p>
        <ul className="grid gap-2">
          {verses.map((v) => {
            const on = kept?.ref === v.ref && kept.text === v.text;
            return (
              <li key={v.ref}>
                <button
                  type="button"
                  onClick={() => void selectKept(v)}
                  className={cn(
                    "w-full rounded-2xl border px-4 py-3.5 text-left transition-colors duration-150",
                    on ? "border-[#9b2335] bg-[#9b2335] text-[#faf6f2]" : "border-line bg-surface text-ink hover:border-accent/40",
                  )}
                >
                  <p className={cn("text-xs font-medium tracking-wide", on ? "text-white/80" : "text-muted")}>
                    {v.ref} · CEI 2008
                  </p>
                  <VerseRun text={v.text} className="mt-1 font-display text-[17px] leading-snug" />
                </button>
              </li>
            );
          })}
        </ul>
        {err ? <p className="text-sm text-danger">{err}</p> : null}
        <StickyContinue>
          <Button size="lg" className="w-full" disabled={!kept || busy} onClick={() => void confirmKeep()}>
            Lo custodisco oggi
          </Button>
        </StickyContinue>
      </div>
    );
  }

  if (mode === "impression") {
    return (
      <div className="pv-swap flex flex-col gap-5">
        <Back to="/libri">Indietro</Back>
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">{label}</p>
        <h1 className="font-display text-3xl leading-tight">Hai percorso {bookName}</h1>
        <p className="text-sm text-muted">Cosa ti ha colpito di più?</p>
        <ul className="grid gap-2">
          {(impressions ?? []).map((t, i) => (
            <li key={t}>
              <button
                type="button"
                disabled={busy}
                onClick={() => void chooseImpression(i)}
                className="flex w-full items-center justify-between rounded-2xl border border-line bg-surface px-4 py-4 text-left text-[15px] leading-snug hover:border-accent/40"
              >
                {t}
                <ChevronRight className="size-4 text-muted" />
              </button>
            </li>
          ))}
        </ul>
        {err ? <p className="text-sm text-danger">{err}</p> : null}
      </div>
    );
  }

  if (mode === "pathdone") {
    return (
      <div className="pv-swap flex flex-col gap-6">
        <Back to="/libri">Indietro</Back>
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">{label}</p>
        <h1 className="font-display text-3xl leading-tight">Hai percorso {bookName}</h1>
        {impression ? <p className="font-display text-xl leading-snug text-ink/90">Ti ha colpito: {impression}.</p> : null}
        <div className="grid grid-cols-2 gap-3">
          <Stat tile="Giuste" n={good} good />
          <Stat tile="Da rivedere" n={bad} />
        </div>
        {closing ? (
          <blockquote className="rounded-2xl border border-line bg-surface p-4 shadow-card">
            <p className="text-xs font-medium tracking-wide text-accent">
              {closing.ref} · CEI 2008
            </p>
            <VerseRun text={closing.text} className="mt-2 font-display text-lg leading-snug italic" />
          </blockquote>
        ) : null}
        {kept ? <p className="text-sm text-muted">Oggi custodisci {kept.ref}.</p> : null}
        <Button size="lg" asChild>
          <Link to="/libri">Scegli un altro libro</Link>
        </Button>
        {filterId ? (
          <Button size="lg" variant="secondary" disabled={busy} onClick={() => setReplay({ kind: "path", id: filterId, label: bookName || label })}>
            Ripercorri {bookName || "questo libro"}
          </Button>
        ) : null}
        <ReplayConfirm
          open={!!replay}
          label={replay?.label ?? ""}
          busy={busy}
          onContinue={() => {
            if (replay) void begin(replay.kind, replay.id, true);
          }}
          onCancel={() => setReplay(null)}
        />
        <Button asChild variant="secondary" size="lg">
          <Link to="/">Torna alla home</Link>
        </Button>
      </div>
    );
  }

  if (mode === "play" && question) {
    const prev = past.filter((p) => p.question.id !== question.id);
    return (
      <div className="pv-swap flex flex-col gap-5">
        <Back to="/quiz" nuovo>
          Indietro
        </Back>
        <PlayProgress label={label} index={idx} total={total} answered={result !== null} />
        {question.kind === "meaning" ? (
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">Significato</p>
        ) : null}
        {prev.length > 0 ? (
          <button type="button" className="self-start text-sm font-medium text-muted underline-offset-2 hover:underline" onClick={() => dispatch({ type: "past", value: true })}>
            Rivedi precedente
          </button>
        ) : null}
        <div key={question.id} className="pv-swap flex flex-col gap-5">
          {question.bookName ? (
            <p className="book-glow inline-flex w-fit items-center rounded-full border border-gold/35 bg-gold-soft px-3.5 py-1 font-display text-lg leading-none text-scheda">
              {question.bookName}
            </p>
          ) : null}
          <QuestionText as="h1" text={question.question} className="font-display text-[1.65rem] leading-snug" />
          <PlayOptions
            questionId={question.id}
            options={question.options}
            picked={picked}
            answered={result !== null}
            correctIndex={result?.correctIndex}
            isCorrect={result?.isCorrect}
            onPick={pick}
            collapse
            tone="quiz"
          />
        </div>
        {result ? (
          <AnsweredBox className={result.isCorrect ? "is-ok" : "is-miss"}>
            <p className="text-sm font-medium">{result.isCorrect ? "Giusto. La Parola ti ha preceduto." : "Non esatto."}</p>
            <p className="mt-1 text-sm leading-relaxed text-ink/80">{result.encouragement}</p>
            <blockquote className="mt-3 border-t border-line pt-3">
              <p className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-accent">
                <Quote className="size-3.5" />
                {result.verse} · CEI 2008
              </p>
              <VerseRun
                text={result.verseText}
                glow={false}
                steady
                className="mt-1 font-display text-lg leading-snug italic text-ink"
              />
            </blockquote>
            <p className="mt-3 text-sm text-muted">Leggi il versetto ad alta voce.</p>
          </AnsweredBox>
        ) : null}
        {result ? (
          <StickyContinue>
            <ContinueWhenReady ready={verseReady && !busy} finished={result.finished} onClick={() => void goNext()} />
          </StickyContinue>
        ) : null}
        {err ? <p className="text-sm text-danger">{err}</p> : null}
        <PastAnswers
          open={showPast && prev.length > 0}
          total={total}
          items={prev.map(
            (p): PastItem => ({
              index: p.index,
              question: p.question.question,
              options: p.question.options,
              picked: p.picked,
              correctIndex: p.correctIndex,
              verse: p.verse,
              verseText: p.verseText,
            }),
          )}
          onClose={() => dispatch({ type: "past", value: false })}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {err ? <p className="text-sm text-danger">{err}</p> : <Skeleton />}
    </div>
  );
}

function Back({ to, nuovo, children }: { to: "/" | "/quiz" | "/libri"; nuovo?: boolean; children: React.ReactNode }) {
  const navigate = useNavigate();
  const cls = "inline-flex items-center gap-1 text-sm font-medium text-accent";
  const inner = (
    <>
      <ChevronLeft className="size-4" />
      {children}
    </>
  );
  if (to === "/quiz") {
    if (nuovo) {
      return (
        <button
          type="button"
          className={cls}
          onClick={() => void openQuizPicker((opts) => navigate(opts))}
        >
          {inner}
        </button>
      );
    }
    return (
      <Link to="/quiz" className={cls}>
        {inner}
      </Link>
    );
  }
  if (to === "/libri") {
    return (
      <Link to="/libri" className={cls}>
        {inner}
      </Link>
    );
  }
  return (
    <Link to="/" className={cls}>
      {inner}
    </Link>
  );
}

function Tile({
  title,
  hint,
  onClick,
  disabled,
  featured,
}: {
  title: string;
  hint: string;
  onClick: () => void;
  disabled?: boolean;
  featured?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={
        featured
          ? "flex items-center justify-between rounded-2xl bg-accent px-4 py-4 text-left text-accent-fg"
          : "flex items-center justify-between rounded-2xl border border-line bg-surface px-4 py-4 text-left"
      }
    >
      <span>
        <span className="block font-display text-xl leading-tight">{title}</span>
        <span className={featured ? "mt-0.5 block text-xs text-accent-fg/75" : "mt-0.5 block text-xs text-muted"}>{hint}</span>
      </span>
      <ChevronRight className="size-5 opacity-70" />
    </button>
  );
}

function ClosingCard() {
  const [v] = useState(() => closingVerse());
  return <WordVerseCard verse={v} kicker="La Parola ti accompagna" />;
}

function Stat({ tile, n, good }: { tile: string; n: number; good?: boolean }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <p className="text-xs uppercase tracking-wider text-muted">{tile}</p>
      <p className={cn("mt-1 font-display text-4xl tabular-nums", good ? "text-success" : "text-danger")}>{n}</p>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="flex flex-col gap-3">
      <div className="h-3 w-1/3 animate-pulse rounded bg-paper-deep" />
      <div className="h-16 w-full animate-pulse rounded-xl bg-paper-deep" />
      <div className="h-14 animate-pulse rounded-2xl bg-paper-deep" />
      <div className="h-14 animate-pulse rounded-2xl bg-paper-deep" />
    </div>
  );
}
