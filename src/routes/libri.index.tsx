import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { bookById, bookGroups } from "@/lib/catalog";
import { useCurrentUser } from "@/lib/auth/use-current-user";

export const Route = createFileRoute("/libri/")({
  component: LibriIndex,
  head: () => ({ meta: [{ title: "Libri — Parola Viva" }] }),
});

function LibriIndex() {
  const user = useCurrentUser();
  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="font-display text-3xl leading-tight">Libri</h1>
        <p className="mt-1 text-sm text-muted">Tocca un titolo: si apre la scheda. Autore, motivo, versetto chiave.</p>
      </header>
      {bookGroups.map((group) => (
        <section key={group.id} id={group.id} className="flex flex-col gap-2">
          <h2 className="font-display text-xl">{group.name}</h2>
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {group.books.map((id) => {
              const book = bookById[id];
              if (!book) return null;
              return (
                <li key={id}>
                  <Link
                    to="/libri/$id"
                    params={{ id }}
                    className="flex w-full items-center justify-between px-4 py-3 text-left"
                  >
                    <span className="text-[15px] font-medium">{book.name}</span>
                    <ChevronRight className="size-4 shrink-0 text-subtle" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {user ? null : (
        <div className="grid gap-2">
          <p className="text-sm text-muted">I quiz si fanno dopo l’accesso.</p>
          <Button asChild size="lg">
            <Link to="/login">Accedi</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
