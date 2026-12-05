import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BrandMark, GoogleMark, XMark } from "@/components/marks";
import { useMounted } from "@/components/use-mounted";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { GROK_PROVIDERS, authClient, signIn, signOut } from "@/lib/auth/client";
import { getAccess } from "@/lib/server/pv";
import { invitePath, readInvite, saveInvite } from "@/lib/invite";

export const Route = createFileRoute("/login")({
  validateSearch: (s: Record<string, unknown>) => {
    const next = typeof s.next === "string" ? s.next : undefined;
    return next ? { next } : {};
  },
  component: Login,
});

function Login() {
  const { user, isPending } = useCurrentUserState();
  const { next } = Route.useSearch();
  const mounted = useMounted();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (next?.startsWith("/gruppo")) {
    const code = new URL(next, "https://parola.viva").searchParams.get("codice");
    if (code) saveInvite(code);
  }
  const invite = readInvite();
  const dest = next ?? (invite ? invitePath(invite) : "/");

  if (mounted && !isPending && user) {
    if (dest.startsWith("/gruppo")) {
      const code = new URL(dest, "https://parola.viva").searchParams.get("codice") ?? undefined;
      return <Navigate to="/gruppo" search={code ? { codice: code } : { codice: undefined }} />;
    }
    if (dest.startsWith("/") && !dest.startsWith("//") && dest !== "/" && !dest.startsWith("/login")) {
      window.location.replace(dest);
      return null;
    }
    return <Navigate to="/" />;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      if (mode === "up") {
        const { error } = await authClient.signUp.email({
          email,
          password,
          name: name.trim() || email.split("@")[0] || "Pellegrino",
        });
        if (error) throw new Error(error.message);
      } else {
        const { error } = await authClient.signIn.email({ email, password });
        if (error) throw new Error(error.message);
      }
      const access = await getAccess();
      if (access.blocked) {
        await signOut().catch(() => undefined);
        throw new Error("Questo account è stato bloccato");
      }
      window.location.href = dest;
    } catch (ex) {
      const msg = ex instanceof Error ? ex.message : "Accesso non riuscito.";
      setErr(/bloccato/i.test(msg) ? "Questo account è stato bloccato" : msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <BrandMark className="size-12" />
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted">Bibbia CEI 2008</p>
          <h1 className="font-display text-3xl leading-none text-ink">Parola Viva</h1>
        </div>
      </div>
      <p className="text-[15px] text-muted">
        {next
          ? "Accedi per entrare nel gruppo a cui sei stato invitato."
          : "Accedi per salvare i progressi e condividere il cammino con il tuo gruppo."}
      </p>
      <div className="grid gap-2">
        {GROK_PROVIDERS.map((p) => (
          <Button
            key={p.providerId}
            type="button"
            variant="secondary"
            size="lg"
            onClick={() => {
              signIn(p.providerId, { callbackURL: dest }).catch((ex) => {
                const t = ex instanceof Error ? ex.message : "";
                setErr(/bloccato/i.test(t) ? "Questo account è stato bloccato" : t || "Accesso non riuscito.");
              });
            }}
          >
            {p.idp === "google" ? <GoogleMark /> : <XMark />}
            Continua con {p.label}
          </Button>
        ))}
      </div>
      <div className="flex items-center gap-3 text-xs uppercase tracking-widest text-subtle">
        <span className="h-px flex-1 bg-line" />
        oppure
        <span className="h-px flex-1 bg-line" />
      </div>
      <form onSubmit={onSubmit} className="grid gap-3">
        {mode === "up" ? (
          <Input placeholder="Il tuo nome" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        ) : null}
        <Input
          type="email"
          placeholder="Email"
          value={email}
          required
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />
        <Input
          type="password"
          placeholder="Password"
          value={password}
          required
          minLength={8}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={mode === "up" ? "new-password" : "current-password"}
        />
        {err ? <p className="text-sm text-danger">{err}</p> : null}
        <Button type="submit" size="lg" disabled={busy}>
          {busy ? "Un attimo…" : mode === "up" ? "Crea account" : "Entra"}
        </Button>
      </form>
      <button type="button" className="text-sm text-muted" onClick={() => setMode(mode === "up" ? "in" : "up")}>
        {mode === "up" ? "Hai già un account? Accedi" : "Prima volta? Crea un account"}
      </button>
      <Link to="/" className="text-center text-sm text-muted">
        Torna alla home
      </Link>
    </div>
  );
}
