import { useReducer } from "react";
import { Check, X } from "lucide-react";
import { CheckMark, CrossMark } from "@/components/marks";
import { QuestionText } from "@/components/question-text";
import { cn, tap } from "@/lib/utils";
import { playRoundInitial, playRoundReducer, type PlayRoundAction, type PlayRoundState } from "@/lib/play-round";

export type { PlayRoundAction, PlayRoundState };

export function usePlayRound() {
  const [state, dispatch] = useReducer(playRoundReducer, playRoundInitial);
  return { ...state, dispatch };
}

function OptMark({
  right,
  wrong,
  i,
  tone,
  answered,
}: {
  right: boolean;
  wrong: boolean;
  i: number;
  tone: "quiz" | "ambone";
  answered: boolean;
}) {
  return (
    <span
      className={cn(
        "mt-0.5 size-6 shrink-0 rounded-full border text-xs",
        tone === "quiz" && "grid place-items-center",
        tone === "ambone" && "flex items-center justify-center",
        right && tone === "quiz" && "border-success bg-success text-accent-fg",
        wrong && tone === "quiz" && "border-danger bg-danger text-accent-fg",
        !answered && "border-line text-muted",
        answered && !right && !wrong && "border-line",
        tone === "ambone" && "border-line",
      )}
    >
      {right ? (
        tone === "quiz" ? (
          <CheckMark className="size-3.5" />
        ) : (
          <Check className="size-4 text-success" />
        )
      ) : wrong ? (
        tone === "quiz" ? (
          <CrossMark className="size-3.5" />
        ) : (
          <X className="size-4 text-danger" />
        )
      ) : (
        String.fromCharCode(65 + i)
      )}
    </span>
  );
}

export function PlayProgress({
  label,
  index,
  total,
  answered,
}: {
  label: string;
  index: number;
  total: number;
  answered?: boolean;
}) {
  const pct = total ? ((answered ? index + 1 : index) / total) * 100 : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-xs font-medium uppercase tracking-[0.14em] text-muted">
        <span>{label}</span>
        <span className="tabular-nums">
          {Math.min(index + 1, total)} / {total}
        </span>
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-paper-deep">
        <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function PlayOptions({
  questionId,
  options,
  picked,
  answered,
  correctIndex,
  isCorrect,
  onPick,
  collapse = false,
  tone = "quiz",
}: {
  questionId: string;
  options: string[];
  picked: number | null;
  answered: boolean;
  correctIndex?: number;
  isCorrect?: boolean;
  onPick: (choice: number) => void;
  collapse?: boolean;
  tone?: "quiz" | "ambone";
}) {
  const list = options.length ? options : ["", "", "", ""];
  return (
    <ul className="relative z-[1] mb-8 grid gap-3">
      {list.map((opt, i) => {
        const right = answered && i === correctIndex;
        const wrong = answered && i === picked && !isCorrect;
        const keep = !answered || right || wrong;
        return (
          <li
            key={`${questionId}-${i}`}
            className={cn(
              !answered && "opt-cascade",
              collapse &&
                "grid transition-[grid-template-rows,opacity,margin] duration-200 ease-out",
              collapse && (keep ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"),
            )}
          >
            <div
              className={cn(
                collapse && "min-h-0",
                collapse && !keep && "overflow-hidden",
                keep && "pb-3",
              )}
            >
              {answered ? (
                <div
                  className={cn(
                    "answer-opt relative z-[1] flex min-h-[3.4rem] w-full items-start gap-3 rounded-[1.15rem] px-4 py-3.5 text-left text-[15px] leading-snug",
                    right && "is-right",
                    wrong && "is-wrong",
                    right && tone === "quiz" && "text-success",
                    wrong && tone === "quiz" && "text-danger",
                  )}
                >
                  <OptMark right={right} wrong={wrong} i={i} tone={tone} answered={answered} />
                  <span className="min-w-0 flex-1 whitespace-normal break-words">
                    {opt ? <QuestionText as="span" text={opt} /> : "—"}
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={picked !== null}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    tap();
                    void onPick(i);
                  }}
                  className={cn(
                    "answer-opt relative z-[1] flex min-h-[3.4rem] w-full items-start gap-3 rounded-[1.15rem] px-4 py-3.5 text-left text-[15px] leading-snug",
                    picked === i && "is-tapped",
                  )}
                >
                  <OptMark right={false} wrong={false} i={i} tone={tone} answered={false} />
                  <span className="min-w-0 flex-1 whitespace-normal break-words">
                    {opt ? <QuestionText as="span" text={opt} /> : "—"}
                  </span>
                </button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
