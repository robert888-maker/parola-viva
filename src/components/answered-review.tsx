import { useEffect, useRef, useState } from "react";
import { Quote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QuestionText } from "@/components/question-text";
import { GradedOptions } from "@/components/graded-options";
import { cn, tap } from "@/lib/utils";
import { ModalSheet } from "./modal-sheet";

export function StickyContinue({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <>
      <div className="h-36 shrink-0" aria-hidden />
      <div
        className={cn(
          "soft-in-late fixed inset-x-0 z-40 mx-auto w-full max-w-3xl px-4 pb-2 pt-2",
          "bottom-[calc(4.55rem+env(safe-area-inset-bottom,0px))]",
          className,
        )}
      >
        {children}
      </div>
    </>
  );
}

export const LISTEN_MS = 2000;

export function ContinueWhenReady({
  ready,
  finished,
  onClick,
}: {
  ready: boolean;
  finished?: boolean;
  onClick: () => void;
}) {
  const next = finished ? "Vedi il risultato" : "Continua";
  return (
    <Button
      size="lg"
      className={cn("listen-btn w-full disabled:opacity-100", ready && "is-ready")}
      disabled={!ready}
      onClick={() => {
        if (!ready) return;
        tap();
        onClick();
      }}
      aria-label={ready ? next : "Ascolto"}
    >
      <span className="relative grid place-items-center">
        <span className={cn("listen-label col-start-1 row-start-1", ready ? "is-out" : "is-on")} aria-hidden={ready}>
          Ascolto
        </span>
        <span className={cn("listen-label col-start-1 row-start-1", ready ? "is-on" : "is-wait")} aria-hidden={!ready}>
          {next}
        </span>
      </span>
    </Button>
  );
}

export function AnsweredBox({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, []);
  return (
    <section ref={ref} className={cn("pv-card soft-in scroll-mb-40", className)}>
      {children}
    </section>
  );
}

export type PastItem = {
  index: number;
  question: string;
  options: string[];
  picked: number;
  correctIndex: number;
  verse?: string;
  verseText?: string;
  explain?: string;
  source?: string;
};

export function PastAnswers({
  open = true,
  total,
  items,
  onClose,
}: {
  open?: boolean;
  total: number;
  items: PastItem[];
  onClose: () => void;
}) {
  const [i, setI] = useState(Math.max(0, items.length - 1));
  const held = useRef(items);
  if (open && items.length) held.current = items;
  const list = open && items.length ? items : held.current;
  useEffect(() => {
    if (open) setI(Math.max(0, list.length - 1));
  }, [open, list.length]);
  const item = list[i] ?? list[list.length - 1];

  return (
    <ModalSheet open={open && list.length > 0} onClose={onClose} labelledBy="past-title" className="max-w-md">
      {item ? (
        <>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Risposta precedente</p>
          <h2 id="past-title" className="mt-1 font-display text-2xl leading-tight">
            {item.index + 1} · già risposta
          </h2>
          <PastCard item={item} total={total} />
          {list.length > 1 ? (
            <div className="mt-4 flex items-center justify-between text-sm">
              <button type="button" disabled={i <= 0} className="text-accent disabled:text-subtle" onClick={() => setI((n) => Math.max(0, n - 1))}>
                Precedente
              </button>
              <span className="tabular-nums text-muted">
                {i + 1} / {list.length}
              </span>
              <button
                type="button"
                disabled={i >= list.length - 1}
                className="text-accent disabled:text-subtle"
                onClick={() => setI((n) => Math.min(list.length - 1, n + 1))}
              >
                Successiva
              </button>
            </div>
          ) : null}
          <Button size="lg" className="mt-4 w-full" onClick={onClose}>
            Chiudi
          </Button>
        </>
      ) : null}
    </ModalSheet>
  );
}

function PastCard({ item, total }: { item: PastItem; total: number }) {
  return (
    <div className="mt-3">
      <p className="text-xs text-muted">
        {item.index + 1} / {total}
      </p>
      <QuestionText as="p" text={item.question} className="mt-1 font-display text-lg leading-snug" />
      <GradedOptions options={item.options} correctIndex={item.correctIndex} chosenIndex={item.picked} dim />
      {item.verseText ? (
        <blockquote className="mt-3 border-t border-line pt-3">
          <p className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-accent">
            <Quote className="size-3.5" />
            {item.verse} · CEI 2008
          </p>
          <p className="mt-1 font-display text-lg italic leading-snug">{item.verseText}</p>
        </blockquote>
      ) : null}
      {item.explain ? (
        <p className="mt-3 text-sm leading-relaxed text-muted">
          <QuestionText as="span" text={item.explain} />
        </p>
      ) : null}
      {item.source ? (
        <p className="mt-1 text-xs text-subtle">
          <QuestionText as="span" text={item.source} />
        </p>
      ) : null}
    </div>
  );
}
