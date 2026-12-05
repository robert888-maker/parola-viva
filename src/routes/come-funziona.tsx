import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/come-funziona")({
  component: ComeFunziona,
  head: () => ({ meta: [{ title: "Come funziona — Parola Viva" }] }),
});

function ComeFunziona() {
  return (
    <article className="flex flex-col gap-4 text-[15px] leading-relaxed">
      <h1 className="font-display text-3xl">Come funziona</h1>
      <p>Una domanda alla volta. Quattro risposte. Non è una gara: è un ascolto.</p>
      <p>
        Accedi, scegli un quiz o un libro, rispondi. Dopo ogni risposta compare il versetto intero: leggilo ad alta voce,
        poi continua.
      </p>
      <p>
        In gruppo si cammina insieme, senza classifica. Chiunque può creare un gruppo proprio, in fondo alla scheda Gruppo,
        e invitare con un link. Lasciare o cambiare gruppo non toglie i progressi: restano sul tuo account. Il versetto
        che custodisci è tuo: gli altri membri non lo ricevono.
      </p>
      <p>C'è anche All'ambone: formazione per chi proclama nel rito ambrosiano.</p>
      <p className="flex items-start gap-2 text-sm text-muted">
        Ogni risposta giusta apre un versetto. Non è una gara contro nessuno: è un ascolto.
      </p>
      <div className="flex flex-col gap-2 pt-2">
        <Link to="/login" className="font-medium text-accent">
          Accedi
        </Link>
        <Link to="/" className="text-sm text-muted">
          Torna alla home
        </Link>
      </div>
    </article>
  );
}
