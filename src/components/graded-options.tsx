import { Check, X } from "lucide-react";
import { CheckMark, CrossMark } from "@/components/marks";
import { QuestionText } from "@/components/question-text";
import { cn } from "@/lib/utils";

export function GradedOptions({
  options,
  correctIndex,
  chosenIndex,
  captions = false,
  tone = "quiz",
  dim = false,
}: {
  options: string[];
  correctIndex: number;
  chosenIndex: number | null;
  captions?: boolean;
  tone?: "quiz" | "ambone";
  dim?: boolean;
}) {
  return (
    <ul className={tone === "ambone" ? "mt-3 grid gap-2" : "mt-3 grid gap-2"}>
      {options.map((opt, n) => {
        const right = n === correctIndex;
        const mine = chosenIndex === n && !right;
        const mineOnly = chosenIndex === n;
        if (tone === "ambone") {
          return (
            <li
              key={opt}
              className={cn(
                "flex items-start gap-2 rounded-xl border px-3 py-2 text-sm",
                right && "border-success bg-success-soft",
                mineOnly && !right && "border-danger bg-danger-soft",
                !right && !mineOnly && "border-line",
              )}
            >
              {right ? (
                <Check className="mt-0.5 size-4 shrink-0 text-success" />
              ) : mineOnly ? (
                <X className="mt-0.5 size-4 shrink-0 text-danger" />
              ) : (
                <span className="mt-0.5 size-4 shrink-0" />
              )}
              <QuestionText as="span" text={opt} />
            </li>
          );
        }
        return (
          <li
            key={n}
            className={cn(
              "flex items-start gap-3 rounded-xl border px-3 py-3 text-[15px] leading-snug",
              right && "border-success bg-success-soft text-success",
              mine && "border-danger bg-danger-soft text-danger",
              !right && !mine && (dim ? "border-line/70 bg-paper text-ink/70" : "border-line bg-paper text-ink/80"),
            )}
          >
            <span
              className={cn(
                "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border text-xs",
                right && "border-success bg-success text-accent-fg",
                mine && "border-danger bg-danger text-accent-fg",
                !right && !mine && "border-line text-muted",
              )}
            >
              {right ? <CheckMark className="size-3.5" /> : mine ? <CrossMark className="size-3.5" /> : String.fromCharCode(65 + n)}
            </span>
            <span className="flex-1">
              <QuestionText as="span" text={opt} />
              {captions && mine ? <span className="mt-0.5 block text-xs font-medium">La tua risposta</span> : null}
              {captions && right ? <span className="mt-0.5 block text-xs font-medium">Risposta giusta</span> : null}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
