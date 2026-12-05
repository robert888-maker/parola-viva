# Parola Viva

Parola Viva è un'app web in italiano per conoscere e pregare la Bibbia (testo CEI 2008).

Funzioni principali:
- **Quiz biblico**: domande su tutti i libri, per testamento, per libro o per tema.
- **Discernimento**: domande sui temi della fede.
- **Libri**: una scheda per ogni libro della Bibbia (autore, epoca, temi, versetto chiave).
- **All'ambone**: un corso in moduli per chi proclama le letture nella liturgia, con attenzione al rito ambrosiano.
- **Progressi, Rivedere e Gruppo**: i progressi personali, il ripasso delle risposte sbagliate e un gruppo per camminare insieme.

## Versione di questo codice

Questo repository contiene una **versione precedente** dell'app, del **settembre 2026**.
L'app live ha funzioni aggiunte dopo, che qui non ci sono: **Dialoghi**, **Guida / Cammino** ed **Esame**.

Per rispetto della privacy e dei contenuti:
- il banco domande è ridotto a **10 domande di esempio** (8 del quiz e 2 di Discernimento);
- il corso **All'ambone** contiene solo i moduli del primo ciclo, con 2 domande di esempio per modulo;
- non ci sono dati di utenti, gruppi reali, indirizzi email o chiavi: le impostazioni si leggono da variabili d'ambiente (vedi `.env.example`).

## Come avviarla

Serve Node.js 22 o più recente.

```bash
npm install
VITE_AUTH_ENABLED=false npm run dev   # prova senza account: http://localhost:8080
```

Le impostazioni si passano come variabili d'ambiente: l'elenco completo, con valori vuoti, è in `.env.example`.
Senza `DATABASE_URL` l'app usa un database locale PGlite. Per l'accesso con account servono le variabili `GROK_AUTH_*` e `BETTER_AUTH_*`; l'email dell'amministratore si imposta con `ADMIN_EMAIL` (solo lato server).

Altri comandi:

```bash
npm run build          # build di produzione
npm test               # test
npm run check:content  # controllo dei contenuti (domande e moduli)
```

L'app è nata con Grok (grok.com) ed è costruita con React, TanStack Start, Vite, Tailwind CSS e Better Auth.

## Test

`npm test` esegue molti controlli. In questa versione pubblica **non tutti i test della cartella `scripts/` passano**:
- 6 test si aspettano il banco completo di domande (qui è ridotto a 10 domande di esempio);
- 17 test cercano file della piattaforma Grok (cartella `.grok/`, `AGENTS.md`) che non sono inclusi.

I test della cartella `src/` (58) passano tutti, come `npm run check:content`.

## Licenza

Nessuna licenza è indicata: tutti i diritti riservati. Le citazioni bibliche sono dal testo CEI 2008.
