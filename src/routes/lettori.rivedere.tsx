import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, Quote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GuestNeedAccount } from "@/components/guest-need-account";
import { useMounted } from "@/components/use-mounted";
import { QuestionText } from "@/components/question-text";
import { GradedOptions } from "@/components/graded-options";
import { AnsweredBox, PastAnswers, StickyContinue, type PastItem } from "@/components/answered-review";
import { PlayOptions, usePlayRound } from "@/components/play-round";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { answerLettori, getLettoriModule, getLettoriReview, startLettoriReview } from "@/lib/server/pv";
import modules from "@/data/lettori-modules.json";

export const Route = createFileRoute("/lettori/rivedere")({
  component: LettoriRivedere,
  head: () => ({ meta: [{ title: "Da rivedere — All'ambone" }] }),
});

const REVIEW_ID = "__review__";
const byId = Object.fromEntries((modules as { id: string; n: number; title: string }[]).map((m) => [m.id, m]));

type Review = Awaited<ReturnType<typeof getLettoriReview>>;
type Mod = Awaited<ReturnType<typeof getLettoriModule>>;
type Ans = Awaited<ReturnType<typeof answerLettori>>;

function LettoriRivedere() {
  const { user, isPending } = useCurrentUserState();
  const mounted = useMounted();
  const [list, setList] = useState<Review | null>(null);
  const [mod, setMod] = useState<Mod | null>(null);
  const [ans, setAns] = useState<Ans | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const { picked, busy, err: playErr, showPast, dispatch } = usePlayRound();
  const uid = user?.id;

  const loadList = useCallback(async () => {
    const d = await getLettoriReview();
    setList(d);
  }, []);

  const loadPlay = useCallback(async () => {
    const t = await getLettoriModule({ data: { moduleId: REVIEW_ID } });
    setMod(t);
    setAns(null);
    dispatch({ type: "next" });
  }, []);

  useEffect(() => {
    if (!uid) return;
    let live = true;
    Promise.all([getLettoriReview(), getLettoriModule({ data: { moduleId: REVIEW_ID } })])
      .then(([d, t]) => {
        if (!live) return;
        setList(d);
        setMod(t);
      })
      .catch((e) => live && setErr(e instanceof Error ? e.message : "Errore"));
    return () => {
      live = false;
    };
  }, [uid]);

  async function startRipasso() {
    dispatch({ type: "busy", value: true });
    dispatch({ type: "err", message: null });
    setErr(null);
    try {
      const r = await startLettoriReview();
      if (r.empty) {
        await loadList();
        setMod(null);
        return;
      }
      await loadPlay();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Impossibile avviare il ripasso");
    } finally {
      dispatch({ type: "busy", value: false });
    }
  }

  async function pick(choice: number) {
    if (!mod?.question || picked !== null || busy) return;
    if (choice < 0 || choice > 3) return;
    dispatch({ type: "pick", choice });
    try {
      const r = await answerLettori({ data: { moduleId: REVIEW_ID, questionId: mod.question.id, choice } });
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
      if (ans.finished || ans.phase === "practice-done") {
        await loadList();
        await loadPlay();
        return;
      }
      const t = await getLettoriModule({ data: { moduleId: REVIEW_ID } });
      setMod(t);
      setAns(null);
      dispatch({ type: "next" });
    } catch (e) {
      dispatch({ type: "fail", message: e instanceof Error ? e.message : "Errore" });
    } finally {
      dispatch({ type: "busy", value: false });
    }
  }

  if (!mounted || isPending) return <p className="text-sm text-muted">Caricamento…</p>;
  if (!user) {
    return <GuestNeedAccount why="All'ambone è la formazione per chi proclama nel rito ambrosiano. Si salva sul tuo account, modulo dopo modulo." />;
  }
  if (err) return <p className="text-sm text-danger">{err}</p>;
  if (!list) return <p className="text-sm text-muted">Caricamento…</p>;

  const playing = !!mod?.question && (mod.phase === "practice" || mod.phase === "formative");
  const done = mod?.phase === "practice-done" && !mod.question;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Link to="/lettori" className="inline-flex items-center gap-1 text-sm font-medium text-muted">
          <ChevronLeft className="size-4" />
          All'ambone
        </Link>
        <h1 className="mt-2 font-display text-3xl leading-tight">Ripassa</h1>
        <p className="mt-1 text-sm text-muted">
          Le risposte sbagliate del corso. Puoi rivederle e rispondere di nuovo: se indovini, escono da questa lista.
        </p>
      </div>
      {playErr ? <p className="text-sm text-danger">{playErr}</p> : null}
      {playing && mod?.question ? (
        <>
          <p className="text-xs tabular-nums text-muted">
            {mod.currentIndex + 1} / {mod.total} · ripasso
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
                {ans.finished ? "Fine del ripasso" : "Continua"}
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
      ) : (
        <>
          {done ? (
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
              <p className="font-display text-2xl">Ripasso concluso</p>
              <p className="mt-2 text-sm text-muted">
                {mod?.correctCount ?? 0} corrette, {mod?.wrongCount ?? 0} ancora da rivedere. Gli errori di questo
                ripasso non toccano i moduli già superati.
              </p>
            </div>
          ) : null}
          {list.items.length === 0 ? (
            <p className="rounded-2xl border border-line bg-surface p-5 text-sm text-muted shadow-card">
              Nessun errore da ripassare, per ora.
            </p>
          ) : (
            <>
              <Button size="lg" className="w-full" disabled={busy} onClick={() => void startRipasso()}>
                {busy ? "Apro il ripasso…" : "Ripassa ora"}
              </Button>
              <ul className="flex flex-col gap-4">
                {list.items.map((item) => {
                  const modInfo = byId[item.moduleId];
                  return (
                    <li key={item.id} className="rounded-2xl border border-line bg-surface p-4 shadow-card">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-scheda">
                        {modInfo ? `Modulo ${modInfo.n} · ${modInfo.title}` : item.moduleId}
                        {item.track === "verify" ? " · verifica" : ""}
                      </p>
                      <QuestionText as="h2" text={item.question} className="mt-2 font-display text-xl leading-snug" />
                      <GradedOptions
                        options={item.options}
                        correctIndex={item.correctIndex}
                        chosenIndex={item.chosenIndex}
                        tone="ambone"
                      />
                      <p className="mt-3 text-sm leading-relaxed text-muted">{item.explain}</p>
                      <p className="mt-1 text-xs text-subtle">{item.source}</p>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </>
      )}
    </div>
  );
}
