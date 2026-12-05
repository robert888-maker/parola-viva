import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function GuestNeedAccount({ why, next }: { why: string; next?: string }) {
  return (
    <div className="flex flex-col gap-4 py-8">
      <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">Account</p>
      <h1 className="font-display text-3xl leading-tight">Serve un accesso</h1>
      <p className="max-w-[36ch] text-[15px] leading-relaxed text-muted">{why}</p>
      <Button asChild size="lg" className="w-full">
        <Link to="/login" search={next ? { next } : undefined}>
          Accedi
        </Link>
      </Button>
      <Link to="/" className="text-center text-sm text-muted underline-offset-2 hover:underline">
        Torna alla home
      </Link>
    </div>
  );
}
