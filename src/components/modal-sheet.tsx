import { useEffect } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { usePresence } from "./use-presence";

export function ModalSheet({
  open,
  onClose,
  labelledBy,
  className,
  children,
}: {
  open: boolean;
  onClose: () => void;
  labelledBy?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const { present, shown } = usePresence(open);

  useEffect(() => {
    if (!present) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [present, onClose]);

  if (!present || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:items-center sm:pb-0">
      <button
        type="button"
        aria-label="Chiudi"
        className={cn("pv-veil absolute inset-0 bg-ink/15", shown && "is-open")}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={cn(
          "pv-sheet relative z-[1] w-full max-w-sm rounded-2xl border border-line bg-surface p-5 shadow-card",
          shown ? "is-open" : "pointer-events-none",
          className,
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
