/** Server-only. Never import this from a client module — the address must not ship in the JS bundle. */
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();

export function isAdminEmail(email?: string | null) {
  const value = (email ?? "").trim().toLowerCase();
  return value.length > 0 && value === ADMIN_EMAIL;
}
