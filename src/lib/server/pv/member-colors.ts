/** Otto tinte a 45°: su un pallino piccolo due vicini non si distinguono. */
export const COLORS = [
  "#1F66AD",
  "#AD661F",
  "#1FAD1F",
  "#AD1FAD",
  "#1FAD8A",
  "#AD1F42",
  "#421FAD",
  "#8AAD1F",
];

const COLOR_MAP: Record<string, string> = {
  "#2c4a6e": COLORS[0]!,
  "#3b6ea8": COLORS[0]!,
  "#2a6f9c": COLORS[0]!,
  "#4a5fa8": COLORS[6]!,
  "#9ab0c0": COLORS[0]!,
  "#4a6e8a": COLORS[4]!,
  "#9c2f2a": COLORS[1]!,
  "#c45a42": COLORS[1]!,
  "#a65d32": COLORS[1]!,
  "#b44a2a": COLORS[1]!,
  "#c4a09a": COLORS[1]!,
  "#2d6a4f": COLORS[2]!,
  "#2e8b57": COLORS[2]!,
  "#2f5d4a": COLORS[2]!,
  "#3a7a3a": COLORS[2]!,
  "#8eaa96": COLORS[2]!,
  "#3f8c14": COLORS[7]!,
  "#6b7c2a": COLORS[7]!,
  "#9a7b3a": COLORS[7]!,
  "#c4921a": COLORS[7]!,
  "#8a6a12": COLORS[7]!,
  "#c4b48a": COLORS[7]!,
  "#d46b1a": COLORS[1]!,
  "#7a4a9e": COLORS[6]!,
  "#5a3d6e": COLORS[6]!,
  "#6a3a8a": COLORS[6]!,
  "#4a2e8a": COLORS[6]!,
  "#b0a0b8": COLORS[3]!,
  "#1a8a84": COLORS[4]!,
  "#1e7a6a": COLORS[4]!,
  "#3d6a6e": COLORS[4]!,
  "#96b0ac": COLORS[4]!,
  "#b83a5a": COLORS[5]!,
  "#c45a78": COLORS[5]!,
  "#8b3a62": COLORS[5]!,
  "#b01786": COLORS[3]!,
  "#7a5348": COLORS[1]!,
  "#b8a090": COLORS[1]!,
};

function hslHex(h: number, s: number, l: number) {
  const sat = s / 100;
  const light = l / 100;
  const a = sat * Math.min(light, 1 - light);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  const to = (x: number) => Math.round(255 * x).toString(16).padStart(2, "0");
  return `#${to(f(0))}${to(f(8))}${to(f(4))}`.toUpperCase();
}

function hexHue(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16);
  if (!Number.isFinite(n)) return { h: 0, s: 0, l: 0 };
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d < 1e-6) return { h: 0, s: 0, l };
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return { h, s, l };
}

function hueDist(a: number, b: number) {
  const d = Math.abs(a - b) % 360;
  return Math.min(d, 360 - d);
}

function rgbOf(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16);
  if (!Number.isFinite(n)) return { r: 0, g: 0, b: 0 };
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function redmean(a: string, b: string) {
  const A = rgbOf(a);
  const B = rgbOf(b);
  const rmean = (A.r + B.r) / 2;
  const dr = A.r - B.r;
  const dg = A.g - B.g;
  const db = A.b - B.b;
  return Math.sqrt((2 + rmean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rmean) / 256) * db * db);
}

function tooClose(a: string, b: string) {
  if (a.toLowerCase() === b.toLowerCase()) return true;
  if (redmean(a, b) < 120) return true;
  const A = hexHue(a);
  const B = hexHue(b);
  return hueDist(A.h, B.h) < 38;
}

export function memberColor(raw?: string | null) {
  const hex = (raw ?? "").trim().toLowerCase();
  if (COLOR_MAP[hex]) return COLOR_MAP[hex]!;
  const hit = COLORS.find((c) => c.toLowerCase() === hex);
  if (hit) return hit;
  if (/^#[0-9a-f]{6}$/.test(hex)) return `#${hex.slice(1).toUpperCase()}`;
  return COLORS[0]!;
}

export function nextFreeColor(used: readonly string[]): string {
  const mapped = used.map((c) => memberColor(c));
  const free = COLORS.find((c) => !mapped.some((u) => tooClose(u, c)));
  if (free) return free;
  for (let i = mapped.length; i < mapped.length + 90; i += 1) {
    const cand = hslHex((i * 137.508) % 360, 64, 40);
    if (!mapped.some((u) => tooClose(u, cand))) return cand;
  }
  return hslHex((mapped.length * 137.508) % 360, 64, 32);
}

export function uniquifyMemberColors(raw: readonly (string | null | undefined)[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    let color = memberColor(raw[i]);
    if (out.some((c) => tooClose(c, color))) {
      const slot = COLORS[i % COLORS.length]!;
      color = out.some((c) => tooClose(c, slot)) ? nextFreeColor(out) : slot;
    }
    out.push(color);
  }
  return out;
}
