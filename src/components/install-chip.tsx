import { useEffect, useState } from "react";
import { ModalSheet } from "./modal-sheet";

type PromptEvent = Event & { prompt: () => Promise<void> };

function isStandalone() {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return Boolean(nav.standalone) || window.matchMedia("(display-mode: standalone)").matches;
}

function kindOf() {
  if (typeof navigator === "undefined") return "other" as const;
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) {
    return "ios" as const;
  }
  if (/Android/i.test(ua)) return "android" as const;
  return "other" as const;
}

export function InstallChip() {
  const [prompt, setPrompt] = useState<PromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [guide, setGuide] = useState(false);
  const kind = kindOf();

  useEffect(() => {
    if (isStandalone()) return;
    setVisible(true);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as PromptEvent);
    };
    const onInstalled = () => {
      setVisible(false);
      setGuide(false);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!visible) return null;

  return (
    <>
      <button
        type="button"
        className="install-chip px-2 py-1.5 text-sm font-medium text-muted"
        onClick={() => {
          if (prompt) {
            void prompt
              .prompt()
              .catch(() => setGuide(true))
              .finally(() => setPrompt(null));
            return;
          }
          setGuide(true);
        }}
      >
        Installa
      </button>
      <ModalSheet open={guide} onClose={() => setGuide(false)} labelledBy="install-title">
        <p id="install-title" className="font-display text-lg leading-snug">
          Parola Viva sulla schermata Home
        </p>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Resta qui. Non è l’app Grok: è Parola Viva.
        </p>
        {kind === "android" ? (
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-ink">
            <li>Tocca i tre puntini in alto a destra nel browser.</li>
            <li>
              Scegli <span className="font-medium">Installa app</span> o{" "}
              <span className="font-medium">Aggiungi a schermata Home</span>.
            </li>
            <li>Conferma. L’icona sarà Parola Viva, tra le altre app.</li>
          </ol>
        ) : kind === "ios" ? (
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-ink">
            <li>
              Tocca <span className="font-medium">Condividi</span> (il quadrato con la freccia) in basso.
            </li>
            <li>
              Scorri e tocca <span className="font-medium">Aggiungi alla schermata Home</span>.
            </li>
            <li>Conferma. L’icona sarà Parola Viva.</li>
          </ol>
        ) : (
          <p className="mt-3 text-sm leading-relaxed text-ink">
            Dal menu del browser scegli Installa Parola Viva oppure Aggiungi a schermata Home.
          </p>
        )}
        <button type="button" className="mt-4 w-full py-2 text-sm text-muted" onClick={() => setGuide(false)}>
          Ho capito
        </button>
      </ModalSheet>
    </>
  );
}
