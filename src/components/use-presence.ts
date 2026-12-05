import { useEffect, useState } from "react";

export const SHEET_EXIT_MS = 280;

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function usePresence(open: boolean, exitMs = SHEET_EXIT_MS) {
  const [present, setPresent] = useState(open);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (open) {
      setPresent(true);
      if (reducedMotion()) {
        setShown(true);
        return;
      }
      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => setShown(true));
      });
      const t = window.setTimeout(() => setShown(true), 80);
      return () => {
        window.cancelAnimationFrame(raf1);
        window.cancelAnimationFrame(raf2);
        window.clearTimeout(t);
      };
    }
    setShown(false);
    const wait = reducedMotion() ? 0 : exitMs;
    const t = window.setTimeout(() => setPresent(false), wait);
    return () => window.clearTimeout(t);
  }, [open, exitMs]);

  return { present: open || present, shown };
}
