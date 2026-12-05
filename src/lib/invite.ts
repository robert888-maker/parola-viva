const KEY = "pv-invite";

export function saveInvite(code: string) {
  const n = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  if (n) {
    try {
      localStorage.setItem(KEY, n);
    } catch {
      /* ignore */
    }
  }
}

export function readInvite() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function clearInvite() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export function invitePath(code: string) {
  const t = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  return t ? `/gruppo?codice=${t}` : "/gruppo";
}

export function inviteUrl(code: string) {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return `${origin}${invitePath(code)}`;
}
