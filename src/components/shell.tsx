import { useEffect, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { ChevronRight, House } from "lucide-react";
import { SignedIn, SignedOut } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { signOut } from "@/lib/auth/client";
import { useAccess } from "@/lib/access";
import { readInvite } from "@/lib/invite";
import { cn } from "@/lib/utils";
import { InstallChip } from "./install-chip";
import { Novita } from "./novita";
import { BookMark, BrandMark, LampMark, ProgressMark, StarMark, PeopleMark, FootprintsMark } from "./marks";
import { usePresence } from "./use-presence";
import { PageFade } from "./page-fade";
import { openQuizPicker } from "@/lib/open-quiz";

const camminoItems = [
  { to: "/quiz", label: "Quiz", hint: "Argomenti e tutta la Bibbia", icon: StarMark },
  { to: "/libri", label: "Libri", hint: "I 73 libri, schede", icon: BookMark },
  { to: "/progressi", label: "Progressi", hint: "Tappe e da rileggere", icon: ProgressMark },
  { to: "/lettori", label: "All'ambone", hint: "Formazione, rito ambrosiano", icon: LampMark },
] as const;

function camminoActive(path: string) {
  return (
    path.startsWith("/quiz") ||
    path.startsWith("/libri") ||
    path.startsWith("/progressi") ||
    path.startsWith("/rivedere") ||
    path.startsWith("/lettori")
  );
}

function EsciButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => {
        setBusy(true);
        void signOut().catch(() => setBusy(false));
      }}
      className="rounded-full px-3 py-1.5 text-sm font-medium text-muted hover:bg-paper-deep hover:text-ink disabled:opacity-60"
    >
      {busy ? "Uscita…" : "Esci"}
    </button>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const { user, isPending } = useCurrentUserState();
  const { admin } = useAccess();
  const hideNav = pathname === "/login" || pathname === "/admin" || !user;
  const onLogin = pathname === "/login";
  const sessionPending = isPending;
  const [open, setOpen] = useState(false);
  const cammino = usePresence(open);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (!user || sessionPending || pathname === "/login" || pathname.startsWith("/gruppo") || pathname === "/admin") return;
    const code = readInvite();
    if (code) void navigate({ to: "/gruppo", search: { codice: code } });
  }, [user, sessionPending, pathname, navigate]);

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <header className="sticky top-0 z-20 border-b border-line/70 bg-paper/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2 text-ink">
            <BrandMark className="size-8" />
            <span className="font-display text-lg tracking-tight">Parola Viva</span>
          </Link>
          <div className="flex items-center gap-2">
            {sessionPending ? (
              <span className="h-8 w-14 rounded-full bg-transparent" />
            ) : (
              <>
                <InstallChip />
                <SignedOut>
                  {onLogin ? null : (
                    <Link to="/login" className="px-2 py-1.5 text-sm font-medium text-muted">
                      Accedi
                    </Link>
                  )}
                </SignedOut>
                <SignedIn>
                  {admin ? (
                    <Link
                      to="/admin"
                      className={cn(
                        "rounded-full px-3 py-1.5 text-sm font-medium",
                        pathname === "/admin" ? "bg-accent text-accent-fg" : "text-muted hover:bg-paper-deep hover:text-ink",
                      )}
                    >
                      Admin
                    </Link>
                  ) : null}
                  <EsciButton />
                </SignedIn>
              </>
            )}
          </div>
        </div>
      </header>
      <Novita />
      <main className={cn("mx-auto w-full max-w-3xl px-4 pt-5", hideNav ? "pb-10" : "pb-36")}>
        <PageFade pathname={pathname}>{children}</PageFade>
      </main>
      {!hideNav && (
        <>
          {cammino.present ? (
            <button
              type="button"
              aria-label="Chiudi il menu"
              className={cn("pv-veil fixed inset-x-0 top-0 z-[35] bg-ink/10", cammino.shown && "is-open")}
              style={{ bottom: "calc(4.5rem + env(safe-area-inset-bottom))" }}
              onClick={() => setOpen(false)}
            />
          ) : null}
          {cammino.present ? (
            <div
              className={cn(
                "pv-sheet pointer-events-none fixed inset-x-0 z-40 mx-auto w-full max-w-3xl px-3",
                cammino.shown && "is-open",
              )}
              style={{ bottom: "calc(4.55rem + env(safe-area-inset-bottom))" }}
            >
              <ul
                className={cn(
                  "overflow-hidden rounded-2xl border border-line bg-surface shadow-card",
                  cammino.shown ? "pointer-events-auto" : "pointer-events-none",
                )}
              >
                {camminoItems.map((item) => {
                  const Icon = item.icon;
                  const active = item.to === "/quiz" ? pathname.startsWith("/quiz") : pathname.startsWith(item.to);
                  return (
                    <li key={item.to} className="border-b border-line last:border-b-0">
                      {item.to === "/quiz" ? (
                        <button
                          type="button"
                          onClick={() => {
                            setOpen(false);
                            void openQuizPicker((opts) => navigate(opts));
                          }}
                          className="flex w-full items-center gap-3 px-4 py-3.5 text-left"
                        >
                          <Icon className={cn("size-5", active ? "text-scheda" : "text-muted")} />
                          <span className="min-w-0 flex-1 text-left">
                            <span className="block text-[15px] font-medium">{item.label}</span>
                            <span className="block text-xs text-muted">{item.hint}</span>
                          </span>
                          <ChevronRight className="size-4 text-subtle" />
                        </button>
                      ) : (
                        <Link
                          to={item.to}
                          onClick={() => setOpen(false)}
                          className="flex items-center gap-3 px-4 py-3.5"
                        >
                          <Icon className={cn("size-5", active ? "text-scheda" : "text-muted")} />
                          <span className="min-w-0 flex-1 text-left">
                            <span className="block text-[15px] font-medium">{item.label}</span>
                            <span className="block text-xs text-muted">{item.hint}</span>
                          </span>
                          <ChevronRight className="size-4 text-subtle" />
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
          <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line/80 bg-paper/90 backdrop-blur-xl">
            <ul className="mx-auto grid max-w-3xl grid-cols-3 px-1 pb-[env(safe-area-inset-bottom)]">
              <li>
                <Link
                  to="/"
                  aria-current={pathname === "/" ? "page" : undefined}
                  className="flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-medium"
                >
                  <House
                    className={cn("pv-tone size-5", pathname === "/" ? "text-scheda" : "text-muted")}
                    strokeWidth={pathname === "/" ? 2.2 : 1.7}
                  />
                  <span className={cn("pv-tone", pathname === "/" ? "text-ink" : "text-muted")}>Home</span>
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-haspopup="menu"
                  onClick={() => setOpen((v) => !v)}
                  className="flex w-full flex-col items-center gap-0.5 py-2.5 text-[10px] font-medium"
                >
                  <FootprintsMark className={cn("pv-tone size-5", open || camminoActive(pathname) ? "text-scheda" : "text-muted")} />
                  <span className={cn("pv-tone", open || camminoActive(pathname) ? "text-ink" : "text-muted")}>Cammino</span>
                </button>
              </li>
              <li>
                <Link
                  to="/gruppo"
                  aria-current={pathname.startsWith("/gruppo") ? "page" : undefined}
                  className="flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-medium"
                >
                  <PeopleMark className={cn("pv-tone size-5", pathname.startsWith("/gruppo") ? "text-scheda" : "text-muted")} />
                  <span className={cn("pv-tone", pathname.startsWith("/gruppo") ? "text-ink" : "text-muted")}>Gruppo</span>
                </Link>
              </li>
            </ul>
          </nav>
        </>
      )}
    </div>
  );
}
