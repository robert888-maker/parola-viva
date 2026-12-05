import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, ChevronLeft, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GuestNeedAccount } from "@/components/guest-need-account";
import { useMounted } from "@/components/use-mounted";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { cn } from "@/lib/utils";
import { getLettoriHome } from "@/lib/server/pv";

export const Route = createFileRoute("/lettori/")({
  component: LettoriIndex,
  head: () => ({ meta: [{ title: "All'ambone — rito ambrosiano" }] }),
});

type Data = Awaited<ReturnType<typeof getLettoriHome>>;

function LettoriIndex() {
  const { user, isPending } = useCurrentUserState();
  const mounted = useMounted();
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [openCycle, setOpenCycle] = useState<number | null>(null);

  useEffect(() => {
    if (!user) return;
    let live = true;
    getLettoriHome()
      .then((d) => live && setData(d))
      .catch((e) => live && setErr(e instanceof Error ? e.message : "Errore"));
    return () => {
      live = false;
    };
  }, [user]);

  if (!mounted || isPending) return <Skel />;
  if (!user) {
    return <GuestNeedAccount why="All'ambone è la formazione per chi proclama nel rito ambrosiano. Si salva sul tuo account, modulo dopo modulo." />;
  }
  if (err) return <p className="text-sm text-danger">{err}</p>;
  if (!data) return <Skel />;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Link to="/" className="inline-flex items-center gap-1 text-sm font-medium text-muted">
          <ChevronLeft className="size-4" />
          Home
        </Link>
        <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-scheda">
          Formazione · rito ambrosiano
        </p>
        <h1 className="font-display mt-1 text-3xl leading-tight">All'ambone</h1>
        <p className="mt-1.5 text-sm text-muted">
          Per chi proclama nel rito ambrosiano. Un modulo alla volta, poi la verifica: tutte le risposte esatte per
          aprire il successivo. Tono di chiesa, non di gara.
        </p>
      </div>
      <section className="rounded-2xl border border-line bg-surface px-4 py-3 shadow-card">
        <p className="font-display text-xl">{data.stage.name}</p>
        <p className="mt-1 text-sm text-muted">
          {data.verifiedCount} di {data.stage.total} verifiche superate
          {data.stage.nextName ? ` · prossima: ${data.stage.nextName}` : " · corso compiuto"}
        </p>
        {data.badge ? <p className="mt-2 text-sm font-medium text-scheda">Al servizio della Parola</p> : null}
        {data.courseDone ? (
          <p className="mt-2 text-sm leading-relaxed text-ink">
            Sotto l'albero della fede comparirà un lettore nuovo, all'ambone: tu, con il libro.
          </p>
        ) : null}
      </section>
      {data.currentId ? (
        <Button asChild size="lg">
          <Link to="/lettori/$id" params={{ id: data.currentId }}>
            {data.cta}
          </Link>
        </Button>
      ) : null}
      {data.missedCount > 0 ? (
        <Button asChild size="lg" variant="secondary">
          <Link to="/lettori/rivedere">Ripassa le sbagliate</Link>
        </Button>
      ) : null}
      {data.cycles.map(({ n: cycle }) => {
        const list = data.modules.filter((m) => m.cycle === cycle && !m.openAlways);
        const done = list.length > 0 && list.every((m) => m.status === "passed");
        const anyOpen = list.some((m) => m.status !== "locked");
        const prev = data.cycles.find((c) => c.n === cycle - 1);
        const prevDone = prev ? prev.done : true;
        const ol = (
          <ol className="flex flex-col gap-2">
            {list.map((m) => {
              const locked = m.status === "locked";
              const row = (
                <div
                  className={cn(
                    "flex items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-card",
                    locked ? "border-line/70 bg-paper-deep/40 text-muted" : "border-line bg-surface",
                    m.status === "passed" && "border-success/25",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold tabular-nums",
                      m.status === "passed"
                        ? "bg-success-soft text-success"
                        : locked
                          ? "bg-paper-deep text-subtle"
                          : "bg-scheda/10 text-scheda",
                    )}
                  >
                    {m.status === "passed" ? <Check className="size-4" /> : m.n}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium leading-snug">{m.title}</p>
                    <p className="mt-0.5 text-[13px] leading-snug text-muted">{m.subtitle}</p>
                    <p className="mt-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-subtle">
                      {locked
                        ? cycle > 1 && !prevDone
                          ? `Si apre dopo tutte le verifiche del ciclo ${cycle - 1}`
                          : "Si apre dopo la verifica del modulo precedente"
                        : m.status === "passed"
                          ? m.prova
                            ? "Prova compiuta"
                            : "Verifica superata"
                          : m.status === "verify"
                            ? "Pronto per la verifica"
                            : m.status === "formative"
                              ? "In corso"
                              : "Aperto"}
                    </p>
                  </div>
                  {locked ? <Lock className="mt-1 size-4 shrink-0 text-subtle" /> : null}
                </div>
              );
              return locked ? (
                <li key={m.id}>{row}</li>
              ) : (
                <li key={m.id}>
                  <Link to="/lettori/$id" params={{ id: m.id }} className="block active:scale-[0.99]">
                    {row}
                  </Link>
                </li>
              );
            })}
          </ol>
        );
        if (done) {
          const open = openCycle === cycle;
          return (
            <div key={cycle} className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-xl leading-snug">
                  Ciclo {cycle} <span className="text-scheda">compiuto</span>
                </h2>
                <Button type="button" variant="secondary" size="sm" onClick={() => setOpenCycle(open ? null : cycle)}>
                  {open ? "Chiudi" : "Ripassa"}
                </Button>
              </div>
              {open ? ol : null}
            </div>
          );
        }
        if (cycle > 2 && !anyOpen) {
          return (
            <h2 key={cycle} className="font-display text-xl">
              Ciclo {cycle}
              <span className="ml-2 text-sm font-sans font-normal text-muted">
                · si apre con tutte le verifiche del ciclo {cycle - 1}
              </span>
            </h2>
          );
        }
        return (
          <div key={cycle} className="flex flex-col gap-2">
            <h2 className="font-display text-xl">
              Ciclo {cycle}
              {cycle > 1 && !prevDone ? (
                <span className="ml-2 text-sm font-sans font-normal text-muted">
                  · si apre con tutte le verifiche del ciclo {cycle - 1}
                </span>
              ) : null}
            </h2>
            {ol}
          </div>
        );
      })}
      {(() => {
        const side = data.modules.filter((m) => m.openAlways);
        if (!side.length) return null;
        return (
          <ol className="flex flex-col gap-2">
            {side.map((m) => {
              const row = (
                <div
                  className={cn(
                    "flex items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-card",
                    "border-line bg-surface",
                    m.status === "passed" && "border-success/25",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold tabular-nums",
                      m.status === "passed" ? "bg-success-soft text-success" : "bg-scheda/10 text-scheda",
                    )}
                  >
                    {m.status === "passed" ? <Check className="size-4" /> : "·"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium leading-snug">{m.title}</p>
                    <p className="mt-0.5 text-[13px] leading-snug text-muted">{m.subtitle}</p>
                    <p className="mt-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-subtle">
                      {m.status === "passed"
                        ? "Verifica superata"
                        : m.status === "verify"
                          ? "Pronto per la verifica"
                          : m.status === "formative"
                            ? "In corso"
                            : "Sempre aperta"}
                    </p>
                  </div>
                </div>
              );
              return (
                <li key={m.id}>
                  <Link to="/lettori/$id" params={{ id: m.id }} className="block active:scale-[0.99]">
                    {row}
                  </Link>
                </li>
              );
            })}
          </ol>
        );
      })()}
      {data.missedCount > 0 ? (
        <Button asChild variant="secondary">
          <Link to="/lettori/rivedere">Ripassa le sbagliate</Link>
        </Button>
      ) : null}
    </div>
  );
}

function Skel() {
  return (
    <div className="flex flex-col gap-3">
      <div className="h-8 w-2/3 animate-pulse rounded-lg bg-paper-deep" />
      <div className="h-20 animate-pulse rounded-2xl bg-paper-deep" />
      <div className="h-24 animate-pulse rounded-2xl bg-paper-deep" />
    </div>
  );
}
