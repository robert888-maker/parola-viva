import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

export function VerseRun({
  text,
  className,
  glow = true,
  steady = false,
}: {
  text: string;
  className?: string;
  glow?: boolean;
  steady?: boolean;
}) {
  const [run, setRun] = useState(true);
  const n = Array.from(text).length;
  const step = n > 1 ? Math.min(18, 1600 / n) : 18;
  const ms = Math.min(2000, 400 + n * step);
  const tokens = useMemo(() => text.split(/(\s+)/), [text]);

  useEffect(() => {
    if (steady) return;
    setRun(true);
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setRun(false);
      return;
    }
    const t = window.setTimeout(() => setRun(false), ms);
    return () => window.clearTimeout(t);
  }, [text, ms, steady]);

  if (steady) {
    let i = 0;
    return (
      <p className={cn("verse-run is-steady", className)} aria-label={text}>
        {tokens.map((token, t) => {
          if (/^\s+$/.test(token)) {
            return (
              <span key={t} className="verse-gap">
                {token}
              </span>
            );
          }
          return (
            <span key={t} className="verse-word">
              {Array.from(token).map((ch) => {
                const delay = i * step;
                i += 1;
                return (
                  <span key={delay} className="verse-letter is-plain is-steady" style={{ animationDelay: `${delay}ms` }}>
                    {ch}
                  </span>
                );
              })}
            </span>
          );
        })}
      </p>
    );
  }

  return (
    <p className={cn("verse-run", className)} aria-label={text}>
      {run
        ? Array.from(text).map((ch, i) =>
            ch === " " ? (
              <span key={i} className="verse-letter-space" />
            ) : (
              <span
                key={i}
                className={cn("verse-letter", !glow && "is-plain")}
                style={{ animationDelay: `${i * step}ms` }}
              >
                {ch}
              </span>
            ),
          )
        : text}
    </p>
  );
}
