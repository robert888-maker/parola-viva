import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { ModalSheet } from "./modal-sheet";

export function ReplayConfirm({
  open = true,
  label,
  busy,
  onContinue,
  onCancel,
}: {
  open?: boolean;
  label: string;
  busy?: boolean;
  onContinue: () => void;
  onCancel: () => void;
}) {
  const held = useRef(label);
  useEffect(() => {
    if (open && label) held.current = label;
  }, [open, label]);
  const text = open && label ? label : held.current;

  return (
    <ModalSheet open={open} onClose={onCancel} labelledBy="replay-title">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Già ascoltato</p>
      <h2 id="replay-title" className="mt-1 font-display text-2xl leading-tight">
        Lo riascolti
      </h2>
      <p className="mt-3 text-[15px] leading-relaxed text-ink/90">
        Hai già portato a termine {text}. Puoi rifarlo: le domande tornano, in un ordine nuovo.
      </p>
      <Button size="lg" className="mt-5 w-full" disabled={busy} onClick={onContinue}>
        Continua
      </Button>
      <button type="button" className="mt-2 w-full py-2 text-sm text-muted" onClick={onCancel}>
        Non ora
      </button>
    </ModalSheet>
  );
}
