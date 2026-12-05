import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Quote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GuestNeedAccount } from "@/components/guest-need-account";
import { useMounted } from "@/components/use-mounted";
import { KeptVerseCard } from "@/components/word-verse";
import { VerseRun } from "@/components/verse-run";
import { ModalSheet } from "@/components/modal-sheet";
import { StarMark } from "@/components/marks";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { formatHeard, stages, type StageIcon } from "@/lib/catalog";
import { tempoVerse } from "@/lib/word-verses";
import { cn } from "@/lib/utils";
import { getProgress } from "@/lib/server/pv";
import { openQuizPicker } from "@/lib/open-quiz";

export const Route = createFileRoute("/progressi")({
  component: Progressi,
  head: () => ({ meta: [{ title: "I tuoi progressi — Parola Viva" }] }),
});

type Data = Awaited<ReturnType<typeof getProgress>>;

function Fish({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden>
      <path d="M4.8 16c3.6-6.4 11.4-8 18.6-3.4L28.8 16l-5.4 3.4C16.2 24 8.4 22.4 4.8 16Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M23.4 12.8 28.8 16l-5.4 3.2" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <circle cx="11.2" cy="14.6" r="1.15" fill="currentColor" />
    </svg>
  );
}
function Flame({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden>
      <path d="M16 27c-4.6 0-7.8-3.5-7.8-7.8 0-5.4 4.8-8.6 7.8-13.7 3 5.1 7.8 8.3 7.8 13.7 0 4.3-3.2 7.8-7.8 7.8Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M16 22.4c-1.8 0-3.1-1.4-3.1-3.2 0-2.2 1.8-3.6 3.1-5.6 1.3 2 3.1 3.4 3.1 5.6 0 1.8-1.3 3.2-3.1 3.2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}
function Scroll({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden>
      <path d="M8 10.2c0-1.7 1.5-3 3.2-3h12.2c.9 0 1.6.7 1.6 1.6v14.4c0 .9-.7 1.6-1.6 1.6H11.2c-1.7 0-3.2-1.2-3.2-2.8V10.2Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M8 10.4c0 1.5 1.4 2.4 3.2 2.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M13.2 15.2h8.2M13.2 18.6h6.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M21.2 24.6 26 21.8l-4.8-2.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function Lamp({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden>
      <path d="M16 5.2c.5 1.6.5 2.8 0 3.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M10.2 14.2c0-3.4 2.6-5.4 5.8-5.4s5.8 2 5.8 5.4c0 2.6-1.6 4.2-3.4 5.2v1.6h-4.8v-1.6c-1.8-1-3.4-2.6-3.4-5.2Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M12.4 22.8h7.2M13.6 25.2h4.8M14.6 27.2h2.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

const ICONS: Record<StageIcon, (p: { className?: string }) => React.ReactNode> = {
  fish: Fish,
  flame: Flame,
  scroll: Scroll,
  lamp: Lamp,
};
const TONES: Record<StageIcon, { on: string; soft: string }> = {
  fish: { on: "bg-accent text-accent-fg", soft: "bg-accent-soft text-accent" },
  flame: { on: "bg-gold text-gold-fg", soft: "bg-gold-soft text-gold" },
  scroll: { on: "bg-scheda text-cream", soft: "bg-danger-soft text-scheda" },
  lamp: { on: "bg-success text-cream", soft: "bg-success-soft text-success" },
};

const MILESTONE_SEEN = "pv.milestone.800.seen";

function formatReached(ymd: string) {
  const [y, m, d] = ymd.split("-").map(Number);
  if (!y || !m || !d) return ymd;
  return new Date(y, m - 1, d).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });
}

function Milestone800({
  verse,
  userId,
}: {
  verse: { ref: string; text: string; at: string; step?: number };
  userId: string;
}) {
  const [open, setOpen] = useState(false);
  const dateLabel = formatReached(verse.at);
  const seenKey = `${MILESTONE_SEEN}:${userId}:${verse.step ?? verse.at}`;

  useEffect(() => {
    try {
      if (localStorage.getItem(seenKey)) return;
      setOpen(true);
    } catch {
      setOpen(true);
    }
  }, [seenKey]);

  function close() {
    setOpen(false);
    try {
      localStorage.setItem(seenKey, "1");
    } catch {
      /* ignore */
    }
  }

  return (
    <>
      <section className="rounded-2xl border border-gold/35 bg-gold-soft/40 px-5 py-6 text-center shadow-card">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">Ogni 200 risposte giuste</p>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Questo versetto è stato pescato a caso. Si rinnova ogni 200 risposte giuste.
        </p>
        <blockquote className="mt-4">
          <Quote className="mx-auto size-4 text-gold" aria-hidden />
          <VerseRun text={verse.text} className="mt-3 font-display text-[1.28rem] font-semibold leading-[1.45] italic text-verse" />
          <p className="mt-4 text-xs font-medium tracking-wide text-muted">
            {verse.ref} · CEI 2008
          </p>
        </blockquote>
        <p className="mt-4 text-sm font-medium text-ink">Raggiunto il {dateLabel}</p>
      </section>
      <ModalSheet open={open} onClose={close} labelledBy="milestone-800-title" className="max-w-md border-gold/35 bg-paper px-6 py-7 text-center shadow-card">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">Ogni 200 risposte giuste</p>
        <h2 id="milestone-800-title" className="mt-2 font-display text-2xl leading-tight text-ink">
          Un versetto per te
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Questo versetto è stato pescato a caso. Si rinnova ogni 200 risposte giuste.
        </p>
        <blockquote className="mt-5 rounded-2xl border border-gold/25 bg-gold-soft/40 px-4 py-5">
          <Quote className="mx-auto size-4 text-gold" aria-hidden />
          <VerseRun text={verse.text} className="mt-3 font-display text-[1.28rem] font-semibold leading-[1.45] italic text-verse" />
          <p className="mt-4 text-xs font-medium tracking-wide text-muted">
            {verse.ref} · CEI 2008
          </p>
        </blockquote>
        <p className="mt-4 text-sm font-medium text-ink">Raggiunto il {dateLabel}</p>
        <Button size="lg" className="mt-5 w-full" onClick={close}>
          Continua
        </Button>
      </ModalSheet>
    </>
  );
}

function StageCard({ stage }: { stage: Data["stage"] }) {
  const tone = TONES[stage.icon];
  const Icon = ICONS[stage.icon];
  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-card">
      <div className="flex items-start gap-4">
        <span className={cn("grid size-12 shrink-0 place-items-center rounded-full", tone.soft)}>
          <Icon className="size-6" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">Tappa</p>
          <h2 className="font-display text-2xl leading-tight">{stage.name}</h2>
          {stage.nextName && stage.remaining != null ? (
            <p className="mt-1 text-sm text-muted">
              Ancora {stage.remaining} {stage.remaining === 1 ? "risposta giusta" : "risposte giuste"} verso {stage.nextName}.
            </p>
          ) : (
            <p className="mt-1 text-sm text-muted">Rimani nella Parola. Il cammino non finisce.</p>
          )}
        </div>
      </div>
      <ol className="mt-5 flex items-center justify-between gap-2 px-1">
        {stages.map((s) => {
          const unlocked = stage.unlocked.includes(s.id);
          const current = stage.id === s.id || (stage.id === "cammino" && s.id === "discepolo");
          const t = TONES[s.icon];
          const I = ICONS[s.icon];
          return (
            <li key={s.id} className="flex flex-1 flex-col items-center gap-1.5">
              <span className={cn("grid size-9 place-items-center rounded-full", unlocked ? t.on : current ? t.soft : "bg-paper-deep text-subtle")}>
                <I className="size-4" />
              </span>
              <span className={cn("text-center text-[14px] font-medium leading-tight", unlocked || current ? "text-ink" : "text-subtle")}>
                {s.name.split(" ")[0]}
              </span>
            </li>
          );
        })}
      </ol>
      <blockquote className="mt-5 border-t border-line pt-4 text-center">
        <VerseRun text={stage.verse} className="font-display text-[1.22rem] font-semibold leading-[1.4] italic text-verse" />
        <p className="mt-3 text-xs font-medium tracking-wide text-muted">
          {stage.verseRef} · CEI 2008
        </p>
      </blockquote>
    </section>
  );
}

function Presence({ days }: { days: Data["days"] }) {
  const pad = { l: 8, r: 8, t: 28, b: 28 };
  const w = 320 - pad.l - pad.r;
  const h = 168 - pad.t - pad.b;
  const mins = days.map((d) => d.seconds / 60);
  const max = Math.max(15, ...mins);
  const n = Math.max(1, days.length);
  const pts = days.map((d, i) => ({
    x: pad.l + (n === 1 ? w / 2 : (i / (n - 1)) * w),
    y: pad.t + h - (d.seconds / 60 / max) * h,
    ...d,
  }));
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1];
  const first = pts[0];
  const area = first && last ? `${line} L${last.x.toFixed(1)},${(pad.t + h).toFixed(1)} L${first.x.toFixed(1)},${(pad.t + h).toFixed(1)} Z` : "";
  const sum = days.reduce((a, d) => a + d.seconds, 0);
  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-card">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">Presenza</p>
          <h2 className="font-display text-xl leading-tight">Tempo in ascolto</h2>
        </div>
        <p className="text-sm tabular-nums text-muted">{formatHeard(sum)} in 7 giorni</p>
      </div>
      <svg viewBox="0 0 320 168" className="mt-3 w-full" role="img" aria-label="Minuti passati sull'app, giorno per giorno">
        <path className="growth-area" d={area} fill="var(--color-accent)" />
        <path className="growth-line" d={line} fill="none" pathLength={1} stroke="var(--color-accent)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p, i) => (
          <g key={p.ymd} className="growth-dot" style={{ animationDelay: `${0.55 + i * 0.07}s` }}>
            <circle cx={p.x} cy={p.y} r={i === pts.length - 1 ? 4 : 3.2} fill="var(--color-surface)" stroke="var(--color-accent)" strokeWidth="1.6" />
            {p.seconds > 0 ? (
              <text x={p.x} y={p.y - 10} textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="var(--font-sans)">
                {formatHeard(p.seconds)}
              </text>
            ) : null}
            <text x={p.x} y={160} textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="var(--font-sans)">
              {p.label}
            </text>
          </g>
        ))}
      </svg>
    </section>
  );
}

function Shield({ percent = 0, className }: { percent?: number; className?: string }) {
  const n = Math.max(0, Math.min(100, percent));
  return (
    <svg viewBox="0 0 72 80" className={cn("size-16", className)} aria-hidden>
      <defs>
        <clipPath id="lc-shield">
          <path d="M36 4 64 16v22c0 18-12 30-28 36C20 68 8 56 8 38V16Z" />
        </clipPath>
      </defs>
      <path d="M36 4 64 16v22c0 18-12 30-28 36C20 68 8 56 8 38V16Z" fill="#f7efe8" stroke="#9c2f2a" strokeWidth="2.2" />
      <g clipPath="url(#lc-shield)">
        <rect x="8" y={76 - (n / 100) * 72} width="56" height="72" fill="#9c2f2a" opacity="0.14" />
      </g>
      <path d="M22 34.5c0-2.2 1.8-3.6 4.2-3.6h8.2V48H26.2C23.8 48 22 46.2 22 44Z" fill="none" stroke="#9c2f2a" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M50 34.5c0-2.2-1.8-3.6-4.2-3.6H37.6V48h8.2c2.4 0 4.2-1.8 4.2-4Z" fill="none" stroke="#9c2f2a" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M36 30.9V48" stroke="#9c2f2a" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M36 24c0-5 3.4-8.2 3.4-12" fill="none" stroke="#c4a35a" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="36" cy="11.2" r="1.6" fill="#c4a35a" />
    </svg>
  );
}

function Progressi() {
  const { user, isPending } = useCurrentUserState();
  const mounted = useMounted();
  const navigate = useNavigate();
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function toPicker() {
    if (busy) return;
    setBusy(true);
    void openQuizPicker((opts) => navigate(opts)).finally(() => setBusy(false));
  }
  useEffect(() => {
    if (!user) return;
    let live = true;
    getProgress()
      .then((d) => live && setData(d))
      .catch((e) => live && setErr(e instanceof Error ? e.message : "Errore"));
    return () => {
      live = false;
    };
  }, [user]);
  if (!mounted || isPending) return <Skel />;
  if (!user) {
    return (
      <GuestNeedAccount why="I progressi sono personali: tappe, versetti da rileggere e il tempo passato sulla Parola. Servono dopo l'accesso." />
    );
  }
  if (err) return <p className="text-sm text-danger">{err}</p>;
  if (!data) return <Skel />;
  const total = data.correct + data.wrong;
  const week = (data.days ?? []).reduce((a, d) => a + d.seconds, 0);
  const verse = tempoVerse();
  return (
    <div className="flex flex-col gap-6">
      {data.milestone800 ? <Milestone800 verse={data.milestone800} userId={user.id} /> : null}
      <div>
        <h1 className="font-display text-3xl leading-tight">I tuoi progressi</h1>
        <p className="mt-1 text-sm text-muted">
          Non è una classifica. È un cammino: tappe, ascolto, e i minuti di presenza giorno dopo giorno.
        </p>
      </div>
      <StageCard stage={data.stage} />
      <Link to="/lettori" className="flex items-center gap-4 rounded-2xl border border-scheda/25 bg-surface p-5 shadow-card active:scale-[0.99]">
        <Shield percent={data.lettori.percent} className="size-[4.25rem] shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-scheda">All'ambone · rito ambrosiano</p>
          <h2 className="mt-0.5 font-display text-xl leading-tight">{data.lettori.stage.name}</h2>
          <p className="mt-1 text-sm text-muted">
            {data.lettori.good} di {data.lettori.total} domande
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-paper-deep">
            <div
              className="h-full rounded-full bg-scheda/80"
              style={{ width: `${data.lettori.total ? (data.lettori.good / data.lettori.total) * 100 : 0}%` }}
            />
          </div>
        </div>
        <p className="font-display text-3xl tabular-nums text-scheda">
          {data.lettori.good}
          <span className="text-lg font-normal text-muted">/{data.lettori.total}</span>
        </p>
      </Link>
      <button type="button" disabled={busy} onClick={toPicker} className="flex items-center gap-4 rounded-2xl border border-success/25 bg-surface p-5 text-left shadow-card active:scale-[0.99] disabled:opacity-60">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-success">Quiz biblico</p>
          <h2 className="mt-0.5 font-display text-xl leading-tight">Tutta la Scrittura</h2>
          <p className="mt-1 text-sm text-muted">
            {data.quiz.good} di {data.quiz.total} domande
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-paper-deep">
            <div
              className="h-full rounded-full bg-success"
              style={{ width: `${data.quiz.total ? (data.quiz.good / data.quiz.total) * 100 : 0}%` }}
            />
          </div>
        </div>
        <p className="font-display text-3xl tabular-nums text-success">
          {data.quiz.good}
          <span className="text-lg font-normal text-muted">/{data.quiz.total}</span>
        </p>
      </button>
      {data.discernimento.wrong > 0 ? (
        <Link to="/rivedere" className="flex items-center gap-4 rounded-2xl border border-accent/25 bg-surface p-5 shadow-card active:scale-[0.99]">
          <DiscProgress data={data} />
        </Link>
      ) : (
        <button type="button" disabled={busy} onClick={toPicker} className="flex items-center gap-4 rounded-2xl border border-accent/25 bg-surface p-5 text-left shadow-card active:scale-[0.99] disabled:opacity-60">
          <DiscProgress data={data} />
        </button>
      )}
      <Presence days={data.days} />
      <KeptVerseCard
        kicker="Il tempo nella Parola"
        text={verse.text}
        refLabel={`${verse.ref} · CEI 2008${week > 0 ? ` · ${formatHeard(week)} in 7 giorni` : ""}`}
      />
      <div className="grid grid-cols-2 gap-3">
        <Num n={data.correct} label="Giuste" className="text-success" />
        <Link to="/rivedere" className="block active:scale-[0.99]">
          <Num n={data.quiz.wrong + data.discernimento.wrong} label="Da rivedere" className="text-danger" hint="Vedi dove" />
        </Link>
      </div>
      <Heard
        nt={data.byTestament.nt.correct + data.byTestament.nt.wrong}
        at={data.byTestament.at.correct + data.byTestament.at.wrong}
        versesNt={data.heard.nt}
        versesAt={data.heard.at}
      />
      <Block title="Nuovo Testamento" block={data.byTestament.nt} highlight />
      <Block title="Antico Testamento" block={data.byTestament.at} />
      {total === 0 ? (
        <p className="text-sm text-muted">Ancora nessuna risposta. Il primo versetto è il più bello da scoprire.</p>
      ) : null}
      <Button size="lg" disabled={busy} onClick={toPicker}>
        Continua a giocare
      </Button>
    </div>
  );
}

function DiscProgress({ data }: { data: Data }) {
  return (
    <>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">Discernimento</p>
        <h2 className="mt-0.5 font-display text-xl leading-tight">Livello impegnativo</h2>
        <p className="mt-1 text-sm text-muted">
          {data.discernimento.good} di {data.discernimento.total} domande
        </p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-paper-deep">
          <div
            className="h-full rounded-full bg-accent"
            style={{ width: `${data.discernimento.total ? (data.discernimento.good / data.discernimento.total) * 100 : 0}%` }}
          />
        </div>
        {data.discernimento.wrong > 0 ? (
          <p className="mt-2 text-sm font-medium text-danger">{data.discernimento.wrong} da rivedere</p>
        ) : null}
      </div>
      <p className="font-display text-3xl tabular-nums text-accent">
        {data.discernimento.good}
        <span className="text-lg font-normal text-muted">/{data.discernimento.total}</span>
      </p>
    </>
  );
}

function Num({ n, label, className, hint }: { n: number; label: string; className?: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
      <p className="text-xs uppercase tracking-wider text-muted">{label}</p>
      <p className={cn("mt-1 font-display text-4xl tabular-nums", className)}>{n}</p>
      {hint ? <p className="mt-2 text-xs font-medium text-danger">{hint}</p> : null}
    </div>
  );
}

function Heard({
  nt,
  at,
  versesNt,
  versesAt,
}: {
  nt: number;
  at: number;
  versesNt: number;
  versesAt: number;
}) {
  const n = nt + at;
  const verses = versesNt + versesAt;
  const w = (x: number) => (x === 1 ? "risposta" : "risposte");
  return (
    <section className="rounded-2xl border border-gold/25 bg-gold-soft/50 px-5 py-5 shadow-card">
      <div className="flex items-center gap-2 text-gold">
        <StarMark className="size-4" />
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em]">Parola ascoltata</p>
      </div>
      <p className="mt-2 font-display text-[1.35rem] leading-snug text-ink">
        {n === 0
          ? "Il primo versetto ti aspetta dopo la prima risposta."
          : n === 1
            ? "Hai ascoltato 1 volta la Scrittura."
            : `Hai ascoltato la Scrittura in ${n} risposte.`}
      </p>
      <p className="mt-1 text-sm text-muted">
        {n === 0
          ? "Ogni risposta apre un versetto. Contiamo quelli distinti, una volta ciascuno."
          : verses === 0
            ? "Ogni risposta apre un versetto."
            : verses === 1
              ? "1 versetto distinto."
              : verses === n
                ? "Ogni risposta ha aperto un versetto."
                : `${verses} versetti distinti, una volta ciascuno.`}
      </p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-surface/80 px-3 py-3">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">Nuovo</p>
          <p className="mt-0.5 font-display text-3xl tabular-nums leading-none text-accent">{nt}</p>
          <p className="mt-1 text-xs text-muted">{w(nt)}</p>
        </div>
        <div className="rounded-xl bg-surface/80 px-3 py-3">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">Antico</p>
          <p className="mt-0.5 font-display text-3xl tabular-nums leading-none text-ink">{at}</p>
          <p className="mt-1 text-xs text-muted">{w(at)}</p>
        </div>
      </div>
    </section>
  );
}

function Block({ title, block, highlight }: { title: string; block: { correct: number; wrong: number; total: number }; highlight?: boolean }) {
  const n = block.correct + block.wrong;
  const pct = block.total ? Math.min(100, Math.round((n / block.total) * 100)) : 0;
  return (
    <div className={cn("rounded-2xl border p-4", highlight ? "border-accent/25 bg-accent-soft" : "border-line bg-surface")}>
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl">{title}</h2>
        <span className="text-sm tabular-nums text-muted">
          {n} di {block.total}
        </span>
      </div>
      <p className="mt-1 text-sm text-muted">
        {block.correct} giuste ·{" "}
        {block.wrong > 0 ? (
          <Link to="/rivedere" className="font-medium text-danger underline-offset-2 hover:underline">
            {block.wrong} da rivedere
          </Link>
        ) : (
          `${block.wrong} da rivedere`
        )}
      </p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-paper-deep">
        <div className={cn("h-full rounded-full", highlight ? "bg-accent" : "bg-ink/40")} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Skel() {
  return (
    <div className="flex flex-col gap-3">
      <div className="h-10 w-1/2 animate-pulse rounded bg-paper-deep" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-24 animate-pulse rounded-2xl bg-paper-deep" />
        <div className="h-24 animate-pulse rounded-2xl bg-paper-deep" />
      </div>
      <div className="h-40 animate-pulse rounded-2xl bg-paper-deep" />
    </div>
  );
}
