import { Quote } from "lucide-react";
import type { WordVerse } from "@/lib/word-verses";
import { VerseRun } from "./verse-run";

export function WordVerseCard({
  verse,
  kicker = "Perché leggere la Parola",
}: {
  verse: WordVerse;
  kicker?: string;
}) {
  return (
    <blockquote className="rounded-2xl border border-line bg-surface p-5 shadow-card">
      <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] text-muted">
        <Quote className="size-3.5" />
        {kicker}
      </p>
      <VerseRun text={verse.text} className="mt-2.5 font-display text-[1.2rem] leading-snug italic text-ink" />
      <p className="mt-3 text-xs font-medium text-accent">
        {verse.ref} · CEI 2008
      </p>
    </blockquote>
  );
}

export function KeptVerseCard({ text, refLabel, kicker = "Oggi custodisci" }: { text: string; refLabel: string; kicker?: string }) {
  return (
    <div className="rounded-2xl border border-scheda/25 bg-scheda/10 px-5 py-6 text-center shadow-card">
      <p className="text-xs font-medium uppercase tracking-[0.16em] text-scheda">{kicker}</p>
      <VerseRun text={text} className="mt-4 font-display text-[1.35rem] font-semibold leading-[1.45] italic text-verse" />
      <p className="mt-3 text-sm font-medium text-muted">{refLabel}</p>
    </div>
  );
}
