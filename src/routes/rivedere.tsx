import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ChevronLeft, Quote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GuestNeedAccount } from "@/components/guest-need-account";
import { useMounted } from "@/components/use-mounted";
import { QuestionText } from "@/components/question-text";
import { VerseRun } from "@/components/verse-run";
import { CheckCircleMark, ClockMark, CrossMark } from "@/components/marks";
import { GradedOptions } from "@/components/graded-options";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { getReviewItems, startQuiz } from "@/lib/server/pv";
import { openQuizPicker } from "@/lib/open-quiz";

export const Route = createFileRoute("/rivedere")({
  component: Rivedere,
  head: () => ({ meta: [{ title: "Seconda lectio — Parola Viva" }] }),
});

type Data = Awaited<ReturnType<typeof getReviewItems>>;

function Rivedere() {
  const { user, isPending } = useCurrentUserState();
  const mounted = useMounted();
  const navigate = useNavigate();
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    let live = true;
    getReviewItems()
      .then((d) => live && setData(d))
      .catch((e) => live && setErr(e instanceof Error ? e.message : "Errore"));
    return () => {
      live = false;
    };
  }, [user]);

  if (!mounted || isPending) return <Skel />;
  if (!user) {
    return <GuestNeedAccount why="I versetti da rileggere si salvano sul tuo account, dopo le risposte." />;
  }
  if (err) return <p className="text-sm text-danger">{err}</p>;
  if (!data) return <Skel />;

  const quizItems = data.items.filter((e) => !e.discernimento);
  const discItems = data.items.filter((e) => e.discernimento);
  const quizDue = quizItems.some((e) => e.due || e.state === "da_ripassare");
  const discDue = discItems.some((e) => e.due || e.state === "da_ripassare");

  function startReview(id: string) {
    setBusy(true);
    setErr(null);
    startQuiz({ data: { kind: "review", id, replay: true } })
      .then((r) => {
        if (r.replayNeeded) throw new Error("Impossibile avviare il ripasso");
        return navigate({ to: "/quiz", search: { nuovo: false } });
      })
      .catch((e) => setErr(e instanceof Error ? e.message : "Impossibile avviare il ripasso"))
      .finally(() => setBusy(false));
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link to="/progressi" className="inline-flex items-center gap-1 text-sm font-medium text-muted">
          <ChevronLeft className="size-4" />
          Progressi
        </Link>
        <h1 className="mt-2 font-display text-3xl leading-tight">Seconda lectio</h1>
        <p className="mt-1 text-sm text-muted">
          Non è un backlog di fallimenti: è un invito a custodire di nuovo il versetto. Stati: da ripassare, in
          custodia, consolidato.
        </p>
      </div>
      {data.items.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-6 text-center shadow-card">
          <p className="font-display text-xl">Niente da rivedere</p>
          <p className="mt-2 text-sm text-muted">Quando una risposta non è quella, apparirà qui, con il versetto come maestra.</p>
        </div>
      ) : (
        <>
          {quizItems.length > 0 ? (
            <section className="flex flex-col gap-4">
              <h2 className="font-display text-xl">Quiz biblico</h2>
              {quizDue ? (
                <Button size="lg" className="w-full" disabled={busy} onClick={() => startReview("due")}>
                  {busy ? "Apro il ripasso…" : "Ripassa ora"}
                </Button>
              ) : null}
              <ReviewList items={quizItems} />
            </section>
          ) : null}
          {discItems.length > 0 ? (
            <section id="discernimento" className="flex flex-col gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">Discernimento</p>
                <h2 className="font-display text-xl">Da rivedere</h2>
              </div>
              {discDue ? (
                <Button size="lg" className="w-full" disabled={busy} onClick={() => startReview("discernimento")}>
                  {busy ? "Apro il ripasso…" : "Ripassa ora"}
                </Button>
              ) : null}
              <ReviewList items={discItems} />
            </section>
          ) : null}
        </>
      )}
      <Button
        size="lg"
        disabled={busy}
        onClick={() => {
          setBusy(true);
          setErr(null);
          void openQuizPicker((opts) => navigate(opts))
            .catch((e) => setErr(e instanceof Error ? e.message : "Impossibile aprire il banco"))
            .finally(() => setBusy(false));
        }}
      >
        Continua a giocare
      </Button>
    </div>
  );
}

function ReviewList({ items }: { items: Data["items"] }) {
  return (
    <ul className="flex flex-col gap-5">
      {items.map((item, i) => (
        <li key={item.id} className="rounded-2xl border border-line bg-surface p-4 shadow-card">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted">
            {i + 1} · {item.book} · {item.topic}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-accent">
            {item.state === "consolidato" ? (
              <CheckCircleMark className="size-4" />
            ) : item.state === "in_custodia" ? (
              <ClockMark className="size-4" />
            ) : (
              <CrossMark className="size-4" />
            )}
            {item.state === "consolidato" ? "Consolidato" : item.state === "in_custodia" ? "In custodia" : "Da ripassare"}
          </p>
          <QuestionText as="h2" text={item.question} className="mt-2 font-display text-xl leading-snug" />
          <GradedOptions
            options={item.options}
            correctIndex={item.correctIndex}
            chosenIndex={item.chosenIndex}
            captions
          />
          {item.chosenIndex == null ? (
            <p className="mt-2 text-xs text-muted">La scelta di allora non è stata conservata: resta il versetto.</p>
          ) : null}
          <blockquote className="mt-4 border-t border-line pt-3">
            <p className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-accent">
              <Quote className="size-3.5" />
              {item.verse} · CEI 2008
            </p>
            <VerseRun text={item.verseText} className="mt-1.5 font-display text-lg leading-snug italic text-ink" />
          </blockquote>
        </li>
      ))}
    </ul>
  );
}

function Skel() {
  return (
    <div className="flex flex-col gap-3">
      <div className="h-10 w-1/2 animate-pulse rounded bg-paper-deep" />
      <div className="h-48 animate-pulse rounded-2xl bg-paper-deep" />
      <div className="h-48 animate-pulse rounded-2xl bg-paper-deep" />
    </div>
  );
}
