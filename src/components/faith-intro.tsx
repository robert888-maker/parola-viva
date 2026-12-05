import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { getFaithTree, recordFaithTree } from "@/lib/server/pv";
import { FaithTree } from "./faith-tree";
import { VerseRun } from "./verse-run";

const SESSION_KEY = "pv.faith-tree.session";
const DEFAULT_VERSE = { ref: "Gv 15,5", text: "Io sono la vite, voi i tralci." };
const DEFAULT_MSG = "Un seme. Ogni risposta giusta farà crescere l'albero.";

type Member = { userId: string; color: string; correct: number; amboneDone: boolean };

function seenThisSession() {
  try {
    return sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

function alreadyBooted() {
  try {
    return document.documentElement.classList.contains("pv-booted") || seenThisSession();
  } catch {
    return false;
  }
}

type TreeData = Awaited<ReturnType<typeof getFaithTree>>;

function hideSplash() {
  document.getElementById("pv-splash")?.setAttribute("hidden", "");
  document.documentElement.classList.add("pv-booted");
}

export function FaithIntro() {
  const { user, isPending } = useCurrentUserState();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [data, setData] = useState<TreeData | null>(null);
  const [open, setOpen] = useState(true);
  const [phase, setPhase] = useState<"in" | "out">("in");
  const [timedOut, setTimedOut] = useState(false);
  const [view, setView] = useState<Member[] | null>(null);
  const [reveal, setReveal] = useState(false);
  const closing = useRef(false);
  const readyRef = useRef(false);
  const dataRef = useRef<TreeData | null>(null);
  const skip = pathname === "/login" || pathname === "/admin";

  dataRef.current = data;
  const members: Member[] = useMemo(
    () => (data ? data.members.map((m) => ({ userId: m.userId, color: m.color, correct: m.toCorrect, amboneDone: m.amboneDone })) : []),
    [data],
  );
  const ready = Boolean(data || timedOut || (!isPending && !user));
  readyRef.current = Boolean(open && !skip && phase === "in" && reveal);

  useLayoutEffect(() => {
    if (!skip && !alreadyBooted()) return;
    hideSplash();
    setOpen(false);
  }, [skip]);

  useLayoutEffect(() => {
    const el = document.getElementById("pv-splash");
    if (!el || skip || !open) return;
    el.classList.toggle("is-ready", reveal);
    el.classList.toggle("is-out", phase === "out");
    el.setAttribute("aria-busy", reveal ? "false" : "true");
    el.setAttribute("aria-label", "Albero della Fede");
  }, [reveal, open, phase, skip]);

  useLayoutEffect(() => {
    if (!ready || skip || !open || view !== null) return;
    setView(members);
  }, [ready, skip, open, view, members]);

  useLayoutEffect(() => {
    if (view === null || skip || !open || reveal) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setReveal(true);
      return;
    }
    let id2 = 0;
    const id1 = requestAnimationFrame(() => {
      id2 = requestAnimationFrame(() => setReveal(true));
    });
    return () => {
      cancelAnimationFrame(id1);
      cancelAnimationFrame(id2);
    };
  }, [view, skip, open, reveal]);

  useEffect(() => {
    if (!open || skip) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
    };
  }, [open, skip]);

  useEffect(() => {
    if (!open || skip) return;
    const t = window.setTimeout(() => setTimedOut(true), 2500);
    return () => window.clearTimeout(t);
  }, [open, skip]);

  useEffect(() => {
    if (!open || skip || isPending || !user) return;
    let live = true;
    void getFaithTree()
      .then((d) => {
        if (live) setData(d);
      })
      .catch(() => {
        if (live) setTimedOut(true);
      });
    return () => {
      live = false;
    };
  }, [open, skip, isPending, user]);

  useEffect(() => {
    if (skip || !open) return;
    const el = document.getElementById("pv-splash");
    if (!el) return;
    const dismiss = () => {
      if (closing.current || !readyRef.current) return;
      closing.current = true;
      const el = document.getElementById("pv-splash");
      el?.classList.add("is-out");
      document.documentElement.classList.add("pv-booted");
      setPhase("out");
      try {
        sessionStorage.setItem(SESSION_KEY, "1");
      } catch {
        /* ignore */
      }
      window.dispatchEvent(new Event("pv-tree-done"));
      if (dataRef.current) {
        void recordFaithTree().catch(() => undefined);
      }
      window.setTimeout(() => {
        el?.setAttribute("hidden", "");
        setOpen(false);
      }, 720);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        dismiss();
      }
    };
    el.addEventListener("click", dismiss);
    el.addEventListener("keydown", onKey);
    el.tabIndex = 0;
    return () => {
      el.removeEventListener("click", dismiss);
      el.removeEventListener("keydown", onKey);
    };
  }, [skip, open]);

  const verseText = data?.verse.text ?? DEFAULT_VERSE.text;
  const verseRef = data ? `${data.verse.ref} · CEI 2008` : `${DEFAULT_VERSE.ref} · CEI 2008`;

  if (skip || !open) return null;

  return (
    <>
      <div className="faith-intro-copy faith-intro-head">
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-subtle">Albero della Fede</p>
        <h1 className="mt-2 min-h-8 font-display text-[1.85rem] leading-tight text-ink">{data?.groupName ?? "\u00a0"}</h1>
      </div>
      <div className="faith-tree-slot" aria-hidden="true">
        {view !== null ? <FaithTree members={view} /> : null}
      </div>
      <div className="faith-intro-copy faith-verse-slot">
        {reveal ? (
          <VerseRun text={verseText} className="mx-auto max-w-sm font-display text-[1.15rem] italic leading-snug text-verse" />
        ) : (
          <p className="mx-auto max-w-sm font-display text-[1.15rem] leading-snug">{"\u00a0"}</p>
        )}
        <p className="mt-2 min-h-4 text-xs font-medium tracking-wide text-muted">{reveal ? verseRef : "\u00a0"}</p>
        <p className="mt-5 min-h-5 text-sm text-muted">{reveal ? (data?.message ?? DEFAULT_MSG) : "\u00a0"}</p>
      </div>
      <p className="faith-intro-copy faith-intro-tap mt-0 text-xs text-subtle">Tocca per continuare</p>
    </>
  );
}
