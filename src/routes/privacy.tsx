import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/privacy")({
  component: Privacy,
  head: () => ({ meta: [{ title: "Privacy — Parola Viva" }] }),
});

function Privacy() {
  return (
    <article className="flex flex-col gap-4 text-[15px] leading-relaxed text-ink">
      <h1 className="font-display text-3xl">Privacy</h1>
      <p className="text-muted">Parola Viva tratta i dati con misura, per il cammino e per nulla di più.</p>
      <p>
        L'accesso (email o provider) serve a salvare progressi, gruppo e corso lettori sul tuo profilo. Non vendiamo dati,
        non facciamo pubblicità, non costruiamo classifiche pubbliche.
      </p>
      <p>
        Il gruppo vede un progresso aggregato e un segno discreto su di te, non una gara e non i versetti che custodisci.
        Quelli restano sul tuo profilo, fino a sera. Fuori dall'app si può inviare solo l'invito al gruppo (link e codice),
        non la Scrittura.
      </p>
      <p>
        Puoi uscire e lasciare il gruppo in qualsiasi momento. Per richieste sul trattamento, contatta chi amministra
        l'istanza su cui usi l'app.
      </p>
      <p className="text-sm text-muted">Bibbia citata: CEI 2008. Aggiornato ad agosto 2026.</p>
      <Link to="/" className="text-sm font-medium text-accent">
        Torna alla home
      </Link>
    </article>
  );
}
