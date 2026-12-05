import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, Quote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GuestNeedAccount } from "@/components/guest-need-account";
import { useMounted } from "@/components/use-mounted";
import { QuestionText } from "@/components/question-text";
import { VerseRun } from "@/components/verse-run";
import { AnsweredBox, PastAnswers, StickyContinue, type PastItem } from "@/components/answered-review";
import { PlayOptions, usePlayRound } from "@/components/play-round";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { answerLettori, getLettoriModule, startLettoriTrack } from "@/lib/server/pv";

export const Route = createFileRoute("/lettori/$id")({ component: Modulo });

type Mod = Awaited<ReturnType<typeof getLettoriModule>>;
type Ans = Awaited<ReturnType<typeof answerLettori>>;

function errMsg(e: unknown) {
  if (e instanceof Error && e.message) return e.message;
  return "Impossibile avviare la verifica. Riprova.";
}

function Modulo() {
  const { id } = Route.useParams();
  const { user, isPending } = useCurrentUserState();
  const mounted = useMounted();
  const navigate = useNavigate();
  const [mod, setMod] = useState<Mod | null>(null);
  const { picked, busy, err, showPast, dispatch } = usePlayRound();
  const [ans, setAns] = useState<Ans | null>(null);
  const uid = user?.id;

  const load = useCallback(async () => {
    const t = await getLettoriModule({ data: { moduleId: id } });
    setMod(t);
    setAns(null);
    dispatch({ type: "next" });
  }, [id]);

  useEffect(() => {
    if (uid) load().catch((e) => dispatch({ type: "fail", message: e instanceof Error ? e.message : "Errore" }));
  }, [uid, load]);

  async function start(track: "formative" | "verify" | "practice") {
    dispatch({ type: "busy", value: true });
    dispatch({ type: "err", message: null });
    try {
      await startLettoriTrack({ data: { moduleId: id, track } });
      setAns(null);
      const r = await getLettoriModule({ data: { moduleId: id } });
      setMod(r);
      dispatch({ type: "reset" });
    } catch (e) {
      dispatch({ type: "fail", message: errMsg(e) });
    } finally {
      dispatch({ type: "busy", value: false });
    }
  }

  async function pick(choice: number) {
    if (!mod?.question || picked !== null || busy) return;
    if (choice < 0 || choice > 3) return;
    dispatch({ type: "pick", choice });
    try {
      const r = await answerLettori({ data: { moduleId: id, questionId: mod.question.id, choice } });
      setAns(r);
      dispatch({ type: "ok" });
    } catch (e) {
      dispatch({ type: "fail", message: e instanceof Error ? e.message : "Invio non riuscito" });
    }
  }

  async function goNext() {
    if (!ans) return;
    dispatch({ type: "busy", value: true });
    try {
      if (ans.phase === "formative-done" || ans.phase === "practice-done" || ans.finished) {
        await load();
        return;
      }
      const t = await getLettoriModule({ data: { moduleId: id } });
      setMod(t);
      setAns(null);
      dispatch({ type: "next" });
    } catch (e) {
      dispatch({ type: "fail", message: e instanceof Error ? e.message : "Errore" });
    } finally {
      dispatch({ type: "busy", value: false });
    }
  }

  if (!mounted || isPending) return <Skel />;
  if (!user) {
    return <GuestNeedAccount why="All'ambone è la formazione per chi proclama nel rito ambrosiano. Si salva sul tuo account, modulo dopo modulo." />;
  }
  if (!mod) return <Skel />;

  const G = mod.module;
  const formativeDone = !mod.passed && (mod.phase === "formative-done" || ans?.phase === "formative-done");
  const playing =
    !!mod.question && (mod.phase === "formative" || mod.phase === "verify" || mod.phase === "practice") && !formativeDone;

  return (
    <div className="flex flex-col gap-5">
      <Link to="/lettori" className="inline-flex items-center gap-1 text-sm font-medium text-muted">
        <ChevronLeft className="size-4" />
        All'ambone
      </Link>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-scheda">
          {G.openAlways ? "Sempre aperta" : `Modulo ${G.n}`}
          {mod.phase === "verify" || mod.phase === "verify-failed"
            ? " · Verifica"
            : mod.phase === "formative"
              ? " · Formazione"
              : mod.phase === "practice"
                ? " · Ripasso"
                : ""}
        </p>
        <h1 className="font-display mt-1 text-[1.85rem] leading-tight">{G.title}</h1>
        <p className="mt-1 text-sm text-muted">{G.subtitle}</p>
        {G.intro && mod.phase === "idle" ? (
          <p className="mt-3 text-[15px] leading-relaxed text-ink/90">{G.intro}</p>
        ) : null}
      </div>
      {err ? <p className="text-sm text-danger">{err}</p> : null}
      {mod.unlocked ? null : (
        <p className="rounded-2xl border border-line bg-surface p-4 text-sm text-muted shadow-card">
          Questo modulo si apre dopo la verifica del precedente, con tutte le risposte esatte.
        </p>
      )}
      {mod.passed && !playing ? (
        <div className="rounded-2xl border border-success/25 bg-success-soft/50 p-5 shadow-card">
          <p className="font-display text-2xl">{G.prova ? "Prova compiuta" : "Verifica superata"}</p>
          <p className="mt-2 text-sm text-muted">
            {G.passedText
              ? G.passedText
              : G.prova
                ? "Hai servito questo brano con cura. Niente trofei: un servizio."
                : "Hai ascoltato con cura. Il modulo successivo, se c'è, è aperto."}
          </p>
          {G.keepVerse ? (
            <blockquote className="mt-4 border-t border-line pt-3">
              <p className="text-xs tracking-wide text-scheda">
                Custodisci fino a sera · {G.keepVerse.ref} · CEI 2008
              </p>
              <VerseRun text={G.keepVerse.text} className="mt-2 font-display text-lg italic leading-snug" />
            </blockquote>
          ) : null}
          {G.prova || G.serviceBadge ? (
            <p className="mt-4 text-sm font-medium text-scheda">Al servizio della Parola</p>
          ) : null}
          {(mod.courseDone || ans?.courseDone) && !G.passedText ? (
            <p className="mt-4 text-sm leading-relaxed text-ink">
              I tre cicli sono compiuti. Sotto l'albero della fede comparirà un lettore nuovo, all'ambone: tu, con il
              libro, che proclami.
            </p>
          ) : null}
          <div className="mt-4 grid gap-2">
            <Button asChild size="lg">
              <Link to="/lettori">Torna al corso</Link>
            </Button>
            <p className="text-sm leading-relaxed text-muted">
              Puoi ripetere le domande per ascolto personale. Gli errori di questo ripasso non si conteggiano: il modulo
              resta superato.
            </p>
            <Button type="button" variant="secondary" size="lg" disabled={busy} onClick={() => void start("practice")}>
              {busy ? "Apro il ripasso…" : "Ripeti il quiz"}
            </Button>
          </div>
        </div>
      ) : null}
      {formativeDone ? (
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
          <p className="font-display text-2xl">Formazione conclusa</p>
          <p className="mt-2 text-sm text-muted">
            Ora la verifica: domande diverse, stessa sostanza. Serve il cento per cento per aprire il modulo successivo.
          </p>
          <p className="mt-2 text-sm">
            In questo formativo: {ans?.correctCount ?? mod.correctCount} giuste, {ans?.wrongCount ?? mod.wrongCount} da
            rivedere.
          </p>
          <Button size="lg" className="mt-4 w-full" disabled={busy} onClick={() => void start("verify")}>
            {busy ? "Apro la verifica…" : "Inizia la verifica"}
          </Button>
        </div>
      ) : null}
      {mod.phase === "verify-failed" ? (
        <div className="rounded-2xl border border-danger/20 bg-danger-soft/60 p-5 shadow-card">
          <p className="font-display text-2xl">Ancora un passo</p>
          <p className="mt-2 text-sm text-muted">
            La verifica chiede tutte le risposte esatte. Non è un giudizio su di te: è cura per l'assemblea che un giorno
            ascolterà. Ripassa e riprova.
          </p>
          {(() => {
            const missed = ans?.missed?.length ? ans.missed : mod.missed;
            return missed.length ? (
              <ul className="mt-3 flex flex-col gap-3">
                {missed.map((m) => (
                  <li key={m.question} className="text-sm">
                    <p className="font-medium">{m.question}</p>
                    <p className="mt-1 leading-relaxed text-muted">
                      <QuestionText as="span" text={m.explain} />
                    </p>
                    <p className="mt-0.5 text-xs text-subtle">
                      <QuestionText as="span" text={m.source} />
                    </p>
                  </li>
                ))}
              </ul>
            ) : null;
          })()}
          <Button size="lg" className="mt-4 w-full" disabled={busy} onClick={() => void start("verify")}>
            Ripeti la verifica
          </Button>
        </div>
      ) : null}
      {mod.unlocked && mod.phase === "idle" && !mod.passed ? (
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
          <p className="text-sm text-muted">
            Quiz formativo: puoi sbagliare, ogni errore insegna. Alla fine, la verifica sarà diversa e richiederà tutte
            risposte giuste.
          </p>
          <Button size="lg" className="mt-4 w-full" disabled={busy} onClick={() => void start("formative")}>
            Inizia il formativo
          </Button>
        </div>
      ) : null}
      {playing && mod.question ? (
        <>
          <p className="text-xs tabular-nums text-muted">
            {mod.currentIndex + 1} / {mod.total}
            {mod.phase === "verify" ? " · verifica" : ""}
            {mod.phase === "practice" ? " · ripasso" : ""}
          </p>
          {(mod.past ?? []).length > 0 ? (
            <button
              type="button"
              className="self-start text-sm font-medium text-muted underline-offset-2 hover:underline"
              onClick={() => dispatch({ type: "past", value: true })}
            >
              Rivedi precedente
            </button>
          ) : null}
          <div key={mod.question.id} className="pv-swap flex flex-col gap-4">
            <QuestionText as="h2" text={mod.question.question} className="font-display text-[1.45rem] leading-snug" />
            <PlayOptions
              questionId={mod.question.id}
              options={[0, 1, 2, 3].map((i) => mod.question!.options[i] ?? "")}
              picked={picked}
              answered={ans !== null}
              correctIndex={ans?.correctIndex}
              isCorrect={ans?.ok}
              onPick={pick}
              tone="ambone"
            />
          </div>
          {ans ? (
            <AnsweredBox>
              <p className="flex items-start gap-2.5 text-[15px] leading-relaxed text-ink">
                <Quote className="mt-0.5 size-4 shrink-0 text-scheda" />
                <span className="min-w-0 flex-1">
                  <QuestionText as="span" text={ans.explain} />
                </span>
              </p>
              <p className="mt-2 pl-[1.625rem] text-xs leading-snug text-subtle">
                <QuestionText as="span" text={ans.source} />
              </p>
            </AnsweredBox>
          ) : null}
          {ans ? (
            <StickyContinue>
              <Button className="w-full" size="lg" disabled={busy} onClick={() => void goNext()}>
                {ans.finished
                  ? ans.phase === "formative-done"
                    ? "Vedi la verifica"
                    : ans.phase === "practice-done"
                      ? "Fine del ripasso"
                      : ans.phase === "passed"
                        ? "Modulo superato"
                        : ans.phase === "verify-failed"
                          ? "Vedi cosa rivedere"
                          : "Vedi l'esito"
                  : "Continua"}
              </Button>
            </StickyContinue>
          ) : null}
          <PastAnswers
            open={showPast && (mod.past ?? []).length > 0}
            total={mod.total}
            items={(mod.past ?? []).map(
              (p): PastItem => ({
                index: p.index,
                question: p.question.question,
                options: p.question.options,
                picked: p.picked,
                correctIndex: p.correctIndex,
                explain: undefined,
              }),
            )}
            onClose={() => dispatch({ type: "past", value: false })}
          />
        </>
      ) : null}
      {mod.passed && ans?.nextModuleId ? (
        <Button size="lg" onClick={() => void navigate({ to: "/lettori/$id", params: { id: ans.nextModuleId! } })}>
          Vai a: {ans.nextModuleTitle}
        </Button>
      ) : null}
    </div>
  );
}

function Skel() {
  return (
    <div className="flex flex-col gap-3">
      <div className="h-8 w-2/3 animate-pulse rounded-lg bg-paper-deep" />
      <div className="h-40 animate-pulse rounded-2xl bg-paper-deep" />
    </div>
  );
}
