import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { ackNovita, getNovitaSeen } from "@/lib/server/pv";
import { UPDATES, latestNovitaId } from "@/data/novita";
import { useMounted } from "./use-mounted";
import { ModalSheet } from "./modal-sheet";

const SEEN_KEY = "pv.novita.seen";
const CLOSED_KEY = "pv.novita.closed";
const TREE_KEY = "pv.faith-tree.session";
const COOKIE = "pv_novita";
const CAP = 8;

function latestId() {
  return latestNovitaId();
}

function cookieGet() {
  if (typeof document === "undefined") return null;
  const m = document.cookie.match(/(?:^|; )pv_novita=([^;]*)/);
  return m ? decodeURIComponent(m[1]) : null;
}

function cookieSet(id: string) {
  try {
    document.cookie = `${COOKIE}=${encodeURIComponent(id)};path=/;max-age=31536000;SameSite=Lax`;
  } catch {
    /* ignore */
  }
}

function storeGet(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storeSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
  try {
    sessionStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

function readSeen() {
  try {
    return sessionStorage.getItem(SEEN_KEY) ?? storeGet(SEEN_KEY) ?? cookieGet();
  } catch {
    return storeGet(SEEN_KEY) ?? cookieGet();
  }
}

function writeSeen() {
  const id = latestId();
  storeSet(SEEN_KEY, id);
  storeSet(CLOSED_KEY, "1");
  cookieSet(id);
}

function closedThisSession() {
  try {
    return sessionStorage.getItem(CLOSED_KEY) === "1";
  } catch {
    return false;
  }
}

function treeSeen() {
  try {
    return sessionStorage.getItem(TREE_KEY) === "1";
  } catch {
    return true;
  }
}

function unseen(from: string | null) {
  const latest = latestId();
  if (!UPDATES.length) return { groups: [] as { when: string; items: string[] }[], extra: 0, latest };
  let slice: (typeof UPDATES)[number][];
  if (!from) slice = [UPDATES[UPDATES.length - 1]!];
  else {
    const i = UPDATES.findIndex((u) => u.id === from);
    slice = i === -1 ? [...UPDATES] : UPDATES.slice(i + 1);
  }
  const reversed = [...slice].reverse();
  const groups: { when: string; items: string[] }[] = [];
  let used = 0;
  let extra = 0;
  for (const u of reversed) {
    const room = CAP - used;
    if (room <= 0) {
      extra += u.items.length;
      continue;
    }
    const items = u.items.slice(0, room);
    extra += u.items.length - items.length;
    if (items.length) {
      const last = groups[groups.length - 1];
      if (last && last.when === u.when) last.items.push(...items);
      else groups.push({ when: u.when, items: [...items] });
      used += items.length;
    }
  }
  return { groups, extra, latest };
}

async function reloadApp() {
  try {
    const regs = await navigator.serviceWorker?.getRegistrations();
    if (regs?.length) await Promise.all(regs.map((r) => r.update().catch(() => undefined)));
  } catch {
    /* ignore */
  }
  window.location.reload();
}

export function Novita() {
  const mounted = useMounted();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user, isPending } = useCurrentUserState();
  const skip = pathname === "/login" || pathname === "/admin";
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [remoteId, setRemoteId] = useState<string | null | undefined>(undefined);
  const pack = unseen(readSeen());
  const many = pack.groups.length > 1 || pack.extra > 0;
  const already =
    readSeen() === latestId() || closedThisSession() || (remoteId != null && remoteId === latestId());

  useEffect(() => {
    if (!mounted || skip || !user || isPending) {
      if (!user && !isPending) setRemoteId(null);
      return;
    }
    let live = true;
    void getNovitaSeen()
      .then((r) => {
        if (!live) return;
        const id = r.id ?? null;
        setRemoteId(id);
        if (id === latestId()) writeSeen();
      })
      .catch(() => {
        if (live) setRemoteId(null);
      });
    return () => {
      live = false;
    };
  }, [mounted, skip, user?.id, isPending]);

  useEffect(() => {
    if (!mounted || skip || already || pack.groups.length === 0) return;
    if (user && remoteId === undefined) return;
    function maybeOpen() {
      if (readSeen() === latestId() || closedThisSession()) return;
      setOpen(true);
    }
    if (treeSeen()) {
      maybeOpen();
      return;
    }
    const onDone = () => window.setTimeout(maybeOpen, 700);
    window.addEventListener("pv-tree-done", onDone);
    return () => window.removeEventListener("pv-tree-done", onDone);
  }, [mounted, skip, already, pack.groups.length, user, remoteId]);

  if (!mounted) return null;

  function close() {
    writeSeen();
    setOpen(false);
    if (user) void ackNovita({ data: { id: latestId() } }).catch(() => undefined);
  }

  function refresh() {
    if (busy) return;
    setBusy(true);
    writeSeen();
    const go = () => void reloadApp();
    if (user) {
      void ackNovita({ data: { id: latestId() } })
        .catch(() => undefined)
        .finally(go);
      return;
    }
    go();
  }

  return (
    <ModalSheet open={open && !skip && pack.groups.length > 0} onClose={close} labelledBy="novita-title">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
        {many ? "Mentre eri via" : "Aggiornamento"}
      </p>
      <h2 id="novita-title" className="mt-1 font-display text-2xl leading-tight">
        {many ? "Cosa è cambiato" : "Novità"}
      </h2>
      <div className="mt-3 max-h-[min(22rem,52vh)] overflow-y-auto">
        {pack.groups.map((g) => (
          <section key={g.when} className="mb-3 last:mb-0">
            {many ? (
              <p className="mb-1.5 text-xs font-medium uppercase tracking-[0.14em] text-muted">{g.when}</p>
            ) : null}
            <ul className="grid gap-2 text-[15px] leading-relaxed text-ink/90">
              {g.items.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-scheda/70" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {pack.extra > 0 ? <p className="mt-2 text-sm text-muted">E altro, già nell'app.</p> : null}
      </div>
      <Button size="lg" className="mt-5 w-full" disabled={busy} onClick={refresh}>
        {busy ? "Aggiorno…" : "Aggiorna app"}
      </Button>
      <button type="button" className="mt-2 w-full py-2 text-sm text-muted" onClick={close}>
        Più tardi
      </button>
    </ModalSheet>
  );
}
