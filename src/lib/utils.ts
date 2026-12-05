import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Tocco aptico breve (Android / PWA). Silenzioso se non c’è il motore. */
export function tap(ms = 12) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* no haptic */
  }
}
