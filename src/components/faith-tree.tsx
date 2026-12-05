import { useId, useMemo } from "react";

export type FaithTreeMember = { userId: string; color: string; correct: number; amboneDone?: boolean };

type Pt = { x: number; y: number };
type Sample = Pt & { w: number };
type Taper = { d: string; line: string; w: number; delay: number; color: string };
type Stroke = { d: string; w: number; delay: number; color: string; opacity?: number };
type Leaf = { ax: number; ay: number; rot: number; len: number; w: number; stem: number; delay: number; color: string };
type Fruit = { twig: string; outline: string; x: number; y: number; rx: number; ry: number; tilt: number; delay: number; color: string; behind: boolean };
type Spot = { x: number; y: number; ang: number };

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function rng(seed: number) {
  let t = seed || 1;
  return () => {
    t = (Math.imul(t, 1664525) + 1013904223) >>> 0;
    return t / 4294967296;
  };
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function polar(cx: number, cy: number, r: number, deg: number): Pt {
  const a = ((deg - 90) * Math.PI) / 180;
  return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
}

function hexRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  if (h.length !== 6) return [144, 120, 96];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function rgbHex(r: number, g: number, b: number) {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

function mixHex(a: string, b: string, t: number) {
  const [ar, ag, ab] = hexRgb(a);
  const [br, bg, bb] = hexRgb(b);
  return rgbHex(lerp(ar, br, t), lerp(ag, bg, t), lerp(ab, bb, t));
}

function woodTone(rand: () => number) {
  return rand() > 0.5 ? "#a07850" : "#b08968";
}

function leafTone(color: string, rand: () => number) {
  return mixHex(color, "#f4efe6", 0.02 + rand() * 0.04);
}

const FRUIT_TONES = ["#b15c48", "#c47a52", "#9a4f44", "#c9925c", "#a65d3c"];

function growth(correct: number) {
  return correct <= 0 ? 0 : 0.08 + 0.92 * (1 - Math.exp(-(correct - 1) / 240));
}

/** Forma del ramo: soprattutto il gruppo, un poco la persona. Così nessuno sbilancia la chioma. */
function structureGrowth(own: number, groupG: number) {
  return Math.min(1, growth(own) * 0.28 + groupG * 0.72);
}

function limbGirth(own: number, structureG: number) {
  const steps = Math.min(4, Math.floor(Math.max(0, own) / 140));
  return 1 + structureG * 0.2 + steps * 0.05;
}

function groupGrowth(total: number) {
  return total <= 0 ? 0 : 1 - Math.exp(-total / 300);
}

function sampleCubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, w0: number, w1: number, n: number) {
  const samples: Sample[] = [];
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    const u = 1 - t;
    const uu = u * u;
    const tt = t * t;
    samples.push({
      x: uu * u * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + tt * t * p3.x,
      y: uu * u * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + tt * t * p3.y,
      w: lerp(w0, w1, t * t),
    });
  }
  return samples;
}

function carpinusCurve(p0: Pt, angle: number, len: number, depth: number, rand: () => number) {
  const zig = depth >= 2 ? 1 : depth >= 1 ? 0.72 : 0.48;
  const amp = len * (0.065 + zig * 0.08) * (0.8 + rand() * 0.45);
  const sign = rand() > 0.5 ? 1 : -1;
  const tipWobble = (rand() - 0.5) * (5 + depth * 8);
  const p3 = polar(p0.x, p0.y, len, angle + tipWobble);
  const a1 = polar(p0.x, p0.y, len * (0.24 + rand() * 0.08), angle + tipWobble * 0.15);
  const a2 = polar(p0.x, p0.y, len * (0.6 + rand() * 0.08), angle + tipWobble * 0.55);
  return {
    p1: polar(a1.x, a1.y, amp, angle + sign * 90),
    p2: polar(a2.x, a2.y, amp * (0.5 + rand() * 0.35), angle - sign * 90 + tipWobble * 0.25),
    p3,
    tipAngle: angle + tipWobble,
    sign,
  };
}

function sampleQuad(p0: Pt, p1: Pt, p2: Pt, w0: number, w1: number, n: number) {
  const samples: Sample[] = [];
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    const u = 1 - t;
    samples.push({
      x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
      y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
      w: lerp(w0, w1, t * t),
    });
  }
  return samples;
}

function taperD(samples: Sample[]) {
  if (samples.length < 2) return "";
  const left: string[] = [];
  const right: Pt[] = [];
  for (let i = 0; i < samples.length; i += 1) {
    const a = samples[Math.max(0, i - 1)];
    const b = samples[Math.min(samples.length - 1, i + 1)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const h = samples[i].w / 2;
    left.push(`${(samples[i].x + nx * h).toFixed(1)} ${(samples[i].y + ny * h).toFixed(1)}`);
    right.push({ x: samples[i].x - nx * h, y: samples[i].y - ny * h });
  }
  right.reverse();
  return `M ${left.join(" L ")} L ${right.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" L ")} Z`;
}

function depthOf(g: number) {
  if (g < 0.12) return 1;
  if (g < 0.32) return 2;
  if (g < 0.58) return 3;
  return 4;
}

type Bundle = {
  tapers: Taper[];
  twigs: Stroke[];
  leaves: Leaf[];
  fruits: Fruit[];
  fruitSpots: Spot[];
  leafN: number;
  leafMax: number;
};

type Shoot = {
  attach: Pt;
  ang: number;
  delay: number;
  tapers: Taper[];
  twigs: Stroke[];
  leaves: Leaf[];
  fruits: Fruit[];
};

function fruitOutline(cx: number, cy: number, rx: number, ry: number) {
  return `M ${cx.toFixed(1)} ${(cy - ry).toFixed(1)}
    C ${(cx + rx * 0.55).toFixed(1)} ${(cy - ry).toFixed(1)}, ${(cx + rx).toFixed(1)} ${(cy - ry * 0.45).toFixed(1)}, ${(cx + rx).toFixed(1)} ${cy.toFixed(1)}
    C ${(cx + rx).toFixed(1)} ${(cy + ry * 0.45).toFixed(1)}, ${(cx + rx * 0.55).toFixed(1)} ${(cy + ry).toFixed(1)}, ${cx.toFixed(1)} ${(cy + ry).toFixed(1)}
    C ${(cx - rx * 0.55).toFixed(1)} ${(cy + ry).toFixed(1)}, ${(cx - rx).toFixed(1)} ${(cy + ry * 0.45).toFixed(1)}, ${(cx - rx).toFixed(1)} ${cy.toFixed(1)}
    C ${(cx - rx).toFixed(1)} ${(cy - ry * 0.45).toFixed(1)}, ${(cx - rx * 0.55).toFixed(1)} ${(cy - ry).toFixed(1)}, ${cx.toFixed(1)} ${(cy - ry).toFixed(1)} Z`;
}

function leafMark(lf: Leaf) {
  const s = lf.stem;
  const tip = s + lf.len;
  const w = lf.w;
  return {
    petiole: `M 0 0 L ${s.toFixed(1)} 0`,
    blade: `M ${s.toFixed(1)} 0
      C ${(s + lf.len * 0.2).toFixed(1)} ${(-w).toFixed(1)}, ${(s + lf.len * 0.68).toFixed(1)} ${(-w * 0.42).toFixed(1)}, ${tip.toFixed(1)} 0
      C ${(s + lf.len * 0.64).toFixed(1)} ${(w * 0.48).toFixed(1)}, ${(s + lf.len * 0.18).toFixed(1)} ${(w * 0.95).toFixed(1)}, ${s.toFixed(1)} 0 Z`,
    vein: `M ${s.toFixed(1)} 0 Q ${(s + lf.len * 0.42).toFixed(1)} ${(w * 0.07).toFixed(1)} ${(tip - 0.9).toFixed(1)} 0`,
  };
}

function addLeaves(
  out: Bundle,
  along: Sample[],
  ang: number,
  rand: () => number,
  color: string,
  delay: number,
  cluster: number,
) {
  const n = along.length;
  if (n < 2 || out.leafN >= out.leafMax) return;
  for (let k = 0; k < cluster; k += 1) {
    if (out.leafN >= out.leafMax) return;
    const s = along[Math.floor(0.35 + rand() * 0.65 * (n - 1))];
    const big = rand() > 0.7;
    const tiny = rand() > 0.55;
    const len = big ? 11 + rand() * 5 : tiny ? 5.2 + rand() * 2.8 : 7.4 + rand() * 3.6;
    const w = len * (0.3 + rand() * 0.18);
    const side = rand() > 0.5 ? 1 : -1;
    out.leaves.push({
      ax: s.x,
      ay: s.y,
      rot: ang - 90 + side * (32 + rand() * 38),
      len,
      w,
      stem: 2.3 + rand() * 2.8,
      delay: delay + 0.24 + out.leafN * 0.024,
      color: leafTone(color, rand),
    });
    out.leafN += 1;
  }
}

function addShoot(
  out: Bundle,
  p0: Pt,
  angle: number,
  len: number,
  w0: number,
  w1: number,
  depth: number,
  maxDepth: number,
  g: number,
  rand: () => number,
  color: string,
  delay: number,
) {
  if (len < 7 || w0 < 0.42 || depth > maxDepth + 1) return;
  const curve = carpinusCurve(p0, angle, len, depth, rand);
  const samples = sampleCubic(p0, curve.p1, curve.p2, curve.p3, w0, Math.max(0.45, w1), depth === 0 ? 14 : 9);
  const wood = woodTone(rand);
  const line = `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} C ${curve.p1.x.toFixed(1)} ${curve.p1.y.toFixed(1)}, ${curve.p2.x.toFixed(1)} ${curve.p2.y.toFixed(1)}, ${curve.p3.x.toFixed(1)} ${curve.p3.y.toFixed(1)}`;
  if (w0 >= 0.72) {
    out.tapers.push({ d: taperD(samples), line, w: Math.max(3.2, w0 * 2.2), delay, color: wood });
  } else {
    out.twigs.push({
      d: line,
      w: Math.max(0.7, (w0 + w1) * 0.7),
      delay,
      color: mixHex(wood, "#d4c0a4", 0.28),
      opacity: 0.9,
    });
  }

  const s = samples[Math.floor(samples.length * (0.55 + rand() * 0.35))]!;
  if (depth >= 1) out.fruitSpots.push({ x: s.x, y: s.y, ang: angle });
  addLeaves(
    out,
    samples.slice(Math.floor(samples.length * (depth === 0 ? 0.42 : 0.22))),
    angle,
    rand,
    color,
    delay,
    (depth === 0 ? 3 : 3) + Math.floor(g * 5) + (depth >= maxDepth ? 2 : 0),
  );

  if (depth >= maxDepth) {
    addLeaves(out, samples.slice(-4), angle, rand, color, delay, 3 + Math.floor(rand() * 4));
    return;
  }

  const leader = samples[samples.length - 1]!;
  const side = samples[Math.max(2, Math.floor(samples.length * (0.52 + rand() * 0.18)))]!;
  const other = samples[Math.max(2, Math.floor(samples.length * (0.36 + rand() * 0.14)))]!;
  const open = 14 + rand() * 11 + depth * 3;
  const childLen = len * (0.4 + rand() * 0.1) * (0.82 + g * 0.1);
  const tip = curve.tipAngle;
  addShoot(out, leader, tip + curve.sign * (6 + rand() * 8), childLen, Math.max(0.7, leader.w * 0.78), Math.max(0.4, w1 * 0.42), depth + 1, maxDepth, g, rand, color, delay + 0.9);
  addShoot(
    out,
    side,
    tip - curve.sign * open,
    childLen * (0.72 + rand() * 0.2),
    Math.max(0.6, side.w * 0.62),
    Math.max(0.38, w1 * 0.32),
    depth + 1,
    maxDepth,
    g,
    rand,
    color,
    delay + 1.05,
  );
  if (depth <= 1) {
    addShoot(
      out,
      other,
      tip + curve.sign * (open * 0.72 + 10),
      childLen * (0.5 + rand() * 0.14),
      Math.max(0.52, other.w * 0.5),
      Math.max(0.36, w1 * 0.28),
      depth + 1,
      maxDepth,
      g,
      rand,
      color,
      delay + 1.12,
    );
  }
  if (depth <= 2 && rand() > 0.22) {
    const spurAt = samples[Math.floor(samples.length * (0.3 + rand() * 0.32))]!;
    addShoot(
      out,
      spurAt,
      angle + (rand() > 0.5 ? 1 : -1) * (24 + rand() * 22),
      len * (0.18 + rand() * 0.12),
      Math.max(0.48, spurAt.w * 0.38),
      0.38,
      depth + 2,
      maxDepth,
      g,
      rand,
      color,
      delay + 1.2,
    );
  }
  if (depth === 0 && rand() > 0.35) {
    const spur2 = samples[Math.floor(samples.length * (0.22 + rand() * 0.2))]!;
    addShoot(
      out,
      spur2,
      angle - curve.sign * (28 + rand() * 18),
      len * (0.14 + rand() * 0.1),
      Math.max(0.45, spur2.w * 0.34),
      0.36,
      depth + 2,
      maxDepth,
      g,
      rand,
      color,
      delay + 1.28,
    );
  }
}

function trunkHalfAt(y: number, originY: number, baseY: number, g: number) {
  const flare = 13 + g * 15;
  const mid = 8.5 + g * 5;
  const top = 6 + g * 3.4;
  const t = (baseY - y) / Math.max(1, baseY - originY);
  const u = Math.min(1, Math.max(0, t));
  if (u < 0.42) return lerp(flare, mid, u / 0.42);
  return lerp(mid, top, (u - 0.42) / 0.58);
}

const MAX_LIMBS = 8;

const LIMB_SLOTS = [
  { along: 0.09, sign: -1, ang: -20, span: 0.80 },
  { along: 0.11, sign: 1, ang: 22, span: 0.78 },
  { along: 0.24, sign: -1, ang: -36, span: 0.94 },
  { along: 0.26, sign: 1, ang: 38, span: 0.92 },
  { along: 0.40, sign: -1, ang: -50, span: 0.86 },
  { along: 0.43, sign: 1, ang: 52, span: 0.84 },
  { along: 0.55, sign: -1, ang: -60, span: 0.70 },
  { along: 0.58, sign: 1, ang: 62, span: 0.68 },
] as const;

type Blade = { d: string; w: number; delay: number; color: string; opacity: number };

function canopyLen(p0: Pt, ang: number, want: number) {
  const tip = polar(p0.x, p0.y, want, ang);
  let t = 1;
  if (tip.x < 30) t = Math.min(t, (p0.x - 30) / Math.max(1, p0.x - tip.x));
  if (tip.x > 330) t = Math.min(t, (330 - p0.x) / Math.max(1, tip.x - p0.x));
  if (tip.y < 40) t = Math.min(t, (p0.y - 40) / Math.max(1, p0.y - tip.y));
  if (tip.y > 418) t = Math.min(t, (418 - p0.y) / Math.max(1, tip.y - p0.y));
  return want * Math.max(0.42, Math.min(1, t));
}

function growersOf(members: FaithTreeMember[]) {
  const growers = members.filter((m) => m.correct > 0);
  return { limbs: growers.slice(0, MAX_LIMBS), grass: growers.slice(MAX_LIMBS) };
}

function slotFor(idx: number, n: number) {
  if (n === 1) return { along: 0.1, sign: 1 as const, ang: 7, span: 0.9 };
  return LIMB_SLOTS[idx];
}

function limbsOf(members: FaithTreeMember[], origin: Pt, baseY: number, trunkG: number) {
  const shoots: Shoot[] = [];
  const n = members.length;
  const perLimb = Math.max(40, Math.min(64, Math.floor(400 / Math.max(1, n))));
  members.forEach((m, idx) => {
    const slot = slotFor(idx, n);
    if (!slot) return;
    const sg = structureGrowth(m.correct, trunkG);
    const y = origin.y + slot.along * (baseY - origin.y);
    const half = trunkHalfAt(y, origin.y, baseY, trunkG);
    const attach = {
      x: origin.x + slot.sign * Math.max(1.2, half * 0.42),
      y,
    };
    const ang = slot.ang;
    const len = canopyLen(attach, ang, (80 + 40 * sg) * slot.span);
    const girth = limbGirth(m.correct, sg);
    const maxW = Math.max(2.3, half * (0.72 + slot.along * 0.5));
    const w0 = Math.min(maxW, (2.05 + sg * 2.6) * girth);
    const w1 = Math.max(0.55, (0.62 + sg * 0.9) * (1 + (girth - 1) * 0.35));
    const rand = rng(hash(m.userId + "limb"));
    const delay = 1.1 + idx * 0.16;
    const out: Bundle = {
      tapers: [],
      twigs: [],
      leaves: [],
      fruits: [],
      fruitSpots: [],
      leafN: 0,
      leafMax: perLimb + Math.round(sg * 14),
    };
    addShoot(out, attach, ang, len, w0, w1, 0, depthOf(sg), sg, rand, m.color, delay);
    const fruitN = Math.min(12, Math.floor(m.correct / 200));
    const spots = out.fruitSpots;
    for (let i = 0; i < fruitN; i += 1) {
      if (spots.length === 0) break;
      const spot = spots[i % spots.length]!;
      const side = i % 2 === 0 ? 1 : -1;
      const twigLen = 8 + rand() * 6;
      const extra = i >= spots.length ? 3 + (i % 3) : 0;
      const ctrl = polar(spot.x, spot.y, twigLen * 0.5, 155 + side * (18 + rand() * 16));
      const end = {
        x: ctrl.x + side * (1 + rand() * 2.5),
        y: spot.y + twigLen * 0.9 + extra,
      };
      const rx = (5.2 + rand() * 2.15) * 0.85;
      const ry = (6.7 + rand() * 2.5) * 0.85;
      const x = end.x;
      const y = end.y + ry * 0.4;
      out.fruits.push({
        twig: `M ${spot.x.toFixed(1)} ${spot.y.toFixed(1)} Q ${ctrl.x.toFixed(1)} ${ctrl.y.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`,
        outline: fruitOutline(x, y, rx, ry),
        x,
        y,
        rx,
        ry,
        tilt: side * (4 + rand() * 8),
        delay: delay + 1.8 + i * 0.12,
        color: FRUIT_TONES[i % FRUIT_TONES.length]!,
        behind: rand() > 0.4,
      });
    }
    shoots.push({ attach, ang, delay, tapers: out.tapers, twigs: out.twigs, leaves: out.leaves, fruits: out.fruits });
  });
  const canopy = [
    ...shoots.flatMap((s) => s.leaves.map((lf) => ({ y: lf.ay, x: lf.ax, leaf: lf, fruit: null as Fruit | null }))),
    ...shoots.flatMap((s) => s.fruits.map((fr) => ({ y: fr.y, x: fr.x, leaf: null as Leaf | null, fruit: fr }))),
  ].sort((a, b) => b.y - a.y || a.x - b.x);
  const step = 0.01;
  canopy.forEach((it, i) => {
    const d = 1.7 + Math.min(2.4, i * step);
    if (it.leaf) it.leaf.delay = d;
    if (it.fruit) it.fruit.delay = d;
  });
  return shoots;
}

function crownOf(origin: Pt, baseY: number, g: number): Shoot[] {
  const leaders = [
    { ang: -28, span: 0.7, dx: -2.4 },
    { ang: 8, span: 0.74, dx: 0.4 },
    { ang: 32, span: 0.68, dx: 2.6 },
  ] as const;
  const maxD = Math.min(3, Math.max(2, depthOf(g)));
  const half = trunkHalfAt(origin.y, origin.y, baseY, g);
  return leaders.map((slot, idx) => {
    const attach = { x: origin.x + slot.dx + g * 1.1, y: origin.y + 1.8 };
    const len = canopyLen(attach, slot.ang, (52 + 38 * g) * slot.span * (7 / 6) * (5 / 4));
    const w0 = Math.min(half * 0.78, 2.6 + g * 2.4);
    const w1 = Math.max(0.7, 0.7 + g * 0.8);
    const rand = rng(hash(`crown-arm-${idx}`));
    const delay = 2.72 + idx * 0.12;
    const out: Bundle = {
      tapers: [],
      twigs: [],
      leaves: [],
      fruits: [],
      fruitSpots: [],
      leafN: 0,
      leafMax: 28 + Math.round(g * 18),
    };
    addShoot(out, attach, slot.ang, len, w0, w1, 0, maxD, g, rand, "#7A9A78", delay);
    return { attach, ang: slot.ang, delay, tapers: out.tapers, twigs: out.twigs, leaves: out.leaves, fruits: out.fruits };
  });
}

function shootCanopy(sh: Shoot) {
  const items = [
    ...sh.leaves.map((leaf, i) => ({ kind: "leaf" as const, rank: 1, y: leaf.ay, x: leaf.ax, i, leaf })),
    ...sh.fruits.map((fruit, i) => ({
      kind: "fruit" as const,
      rank: fruit.behind ? 0 : 2,
      y: fruit.y,
      x: fruit.x,
      i,
      fruit,
    })),
  ];
  return items.sort((a, b) => a.rank - b.rank || b.y - a.y || a.x - b.x);
}

function grassOf(members: FaithTreeMember[], baseY: number) {
  const blades: Blade[] = [];
  members.forEach((m, i) => {
    const rand = rng(hash(m.userId + "grass"));
    const side = i % 2 === 0 ? -1 : 1;
    const ring = Math.floor(i / 2);
    const dist = 34 + (ring % 7) * 16 + rand() * 8;
    const gx = 180 + side * dist + (rand() - 0.5) * 6;
    const n = 3 + Math.floor(rand() * 3);
    const h0 = 6 + growth(m.correct) * 7;
    for (let k = 0; k < n; k += 1) {
      const x = gx + (k - (n - 1) / 2) * 2.6 + (rand() - 0.5) * 1.1;
      const h = h0 + 4 + rand() * 8;
      const lean = side * (6 + rand() * 12) + (k - 1) * 4 + (rand() - 0.5) * 6;
      const p1x = x + lean * 0.38;
      const p2x = x + lean;
      blades.push({
        d: `M ${x.toFixed(1)} ${(baseY + 5).toFixed(1)} Q ${p1x.toFixed(1)} ${(baseY + 5 - h * 0.52).toFixed(1)} ${p2x.toFixed(1)} ${(baseY + 5 - h).toFixed(1)}`,
        w: 0.65 + rand() * 0.5,
        delay: 1.6 + i * 0.07 + k * 0.035,
        color: mixHex("#6a8f5c", m.color, 0.18 + rand() * 0.22),
        opacity: 0.72 + rand() * 0.22,
      });
    }
  });
  return blades;
}

function clampPt(p0: Pt, p: Pt, maxY: number) {
  if (p.y <= maxY) return p;
  const t = (maxY - p0.y) / Math.max(0.001, p.y - p0.y);
  return { x: p0.x + (p.x - p0.x) * t, y: maxY };
}

function qThrough(pts: Pt[]) {
  if (pts.length < 2) return "";
  let d = `M ${pts[0]!.x.toFixed(1)} ${pts[0]!.y.toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i += 1) {
    const mx = (pts[i]!.x + pts[i + 1]!.x) / 2;
    const my = (pts[i]!.y + pts[i + 1]!.y) / 2;
    d += ` Q ${pts[i]!.x.toFixed(1)} ${pts[i]!.y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  const last = pts[pts.length - 1]!;
  d += ` T ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

function qContinue(pts: Pt[]) {
  if (pts.length < 2) return "";
  let d = "";
  for (let i = 1; i < pts.length - 1; i += 1) {
    const mx = (pts[i]!.x + pts[i + 1]!.x) / 2;
    const my = (pts[i]!.y + pts[i + 1]!.y) / 2;
    d += ` Q ${pts[i]!.x.toFixed(1)} ${pts[i]!.y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  const last = pts[pts.length - 1]!;
  d += ` T ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

function flute(t: number, k: number, phase: number) {
  return 0.15 * Math.sin(t * Math.PI * k + phase) + 0.05 * Math.sin(t * Math.PI * k * 2.15 + phase * 1.6);
}

function trunkOutline(origin: Pt, baseY: number, g: number) {
  const n = 18;
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    const y = lerp(baseY, origin.y, t);
    const half = trunkHalfAt(y, origin.y, baseY, g);
    const lean = g * 2.4 * t * t;
    const lf = 1 + flute(t, 3.15, 0.4) + 0.04 * Math.sin(t * Math.PI * 8.1);
    const rf = 1 + flute(t, 3.15, 2.1) + 0.035 * Math.sin(t * Math.PI * 7.3 + 1.2);
    left.push({ x: origin.x - half * lf + lean, y });
    right.push({ x: origin.x + half * rf + lean, y });
  }
  return { left, right };
}

function trunkD(origin: Pt, baseY: number, g: number) {
  const { left, right } = trunkOutline(origin, baseY, g);
  const down = [...right].reverse();
  const topR = right[right.length - 1]!;
  const crotch = { x: origin.x + g * 1.2, y: origin.y - 6 };
  return `${qThrough(left)} Q ${crotch.x.toFixed(1)} ${crotch.y.toFixed(1)} ${topR.x.toFixed(1)} ${topR.y.toFixed(1)}${qContinue(down)} Z`;
}

function bolePoint(origin: Pt, baseY: number, g: number, t: number, u: number): Pt {
  const y = lerp(baseY, origin.y, t);
  const half = trunkHalfAt(y, origin.y, baseY, g);
  const lean = g * 2.4 * t * t;
  const lf = 1 + flute(t, 3.15, 0.4) + 0.04 * Math.sin(t * Math.PI * 8.1);
  const rf = 1 + flute(t, 3.15, 2.1) + 0.035 * Math.sin(t * Math.PI * 7.3 + 1.2);
  const left = origin.x - half * lf + lean;
  const right = origin.x + half * rf + lean;
  return { x: lerp(left, right, u), y };
}

function trunkGrain(origin: Pt, baseY: number, g: number): Stroke[] {
  const rand = rng(hash("carpinus-grain"));
  const strokes: Stroke[] = [];

  function vein(u0: number, t0: number, t1: number, w: number, color: string, opacity: number, phase: number, samples = 12) {
    const pts: Pt[] = [];
    for (let i = 0; i <= samples; i += 1) {
      const s = i / samples;
      const t = lerp(t0, t1, s);
      const u = Math.min(
        0.87,
        Math.max(
          0.13,
          u0 + 0.06 * Math.sin(t * Math.PI * 2.5 + phase) + 0.03 * Math.sin(t * Math.PI * 7.1 + phase * 1.6) + (rand() - 0.5) * 0.01,
        ),
      );
      pts.push(bolePoint(origin, baseY, g, t, u));
    }
    strokes.push({ d: qThrough(pts), w, delay: 0.2, color, opacity });
  }

  const darks = ["#4a382c", "#5c4634", "#6e553e", "#7a6248"];
  const pales = ["#d4c0a4", "#cbb59a", "#e0d0b4"];

  for (let i = 0; i < 9; i += 1) {
    const u0 = 0.14 + (i + 0.15 * rand()) * 0.082;
    const t0 = rand() * 0.12;
    const t1 = 0.72 + rand() * 0.28;
    const phase = rand() * Math.PI * 2;
    const dark = darks[i % darks.length]!;
    vein(u0, t0, t1, 0.28 + rand() * 0.42, dark, 0.2 + rand() * 0.18, phase);
    if (rand() > 0.42) {
      vein(u0 + 0.028 + rand() * 0.02, t0 + 0.04, t1 - 0.08, 0.22 + rand() * 0.2, pales[i % pales.length]!, 0.12 + rand() * 0.1, phase + 0.4);
    }
    if (rand() > 0.55) {
      const forkU = u0 + (rand() > 0.5 ? 1 : -1) * (0.05 + rand() * 0.06);
      const forkT = 0.28 + rand() * 0.32;
      vein(forkU, forkT, Math.min(1, forkT + 0.22 + rand() * 0.28), 0.22 + rand() * 0.22, dark, 0.16 + rand() * 0.12, phase + 1.1, 8);
    }
  }

  for (let i = 0; i < 6; i += 1) {
    const u0 = 0.18 + rand() * 0.64;
    const t0 = 0.08 + rand() * 0.5;
    const t1 = Math.min(0.95, t0 + 0.18 + rand() * 0.28);
    vein(u0, t0, t1, 0.2 + rand() * 0.28, darks[Math.floor(rand() * darks.length)]!, 0.14 + rand() * 0.14, rand() * 6, 7);
  }

  return strokes;
}

function rootReach(total: number) {
  const steps = Math.min(8, Math.floor(Math.max(0, total) / 80));
  return {
    n: 5 + Math.min(4, steps),
    reach: 1 + steps * 0.1,
    girth: 1 + steps * 0.09,
  };
}

function rootsOf(total: number, base: Pt) {
  const g = groupGrowth(total);
  const tapers: Taper[] = [];
  const strokes: Stroke[] = [];
  if (g <= 0) return { tapers, strokes, g };
  const { n, reach, girth } = rootReach(total);
  const flare = 13 + g * 15;
  const floor = 468;
  for (let i = 0; i < n; i += 1) {
    const rand = rng(hash(`root-k-${i}`));
    const t = n === 1 ? 0.5 : i / (n - 1);
    const left = t < 0.5 || (t === 0.5 && i % 2 === 0);
    const side = left ? 1 : -1;
    const p0 = {
      x: base.x - flare + t * 2 * flare + (rand() - 0.5) * 1.6,
      y: base.y - 2 - rand() * 2.5,
    };
    const spread = 26 + Math.abs(t - 0.5) * 72 + rand() * 16;
    const ang = 180 + side * spread;
    const kind = rand();
    const w0 = (kind < 0.22 ? 2.8 + rand() * 2.2 : kind < 0.55 ? 1.4 + rand() * 1.4 : 0.65 + rand() * 0.9) * girth;
    const w1 = (0.22 + rand() * 0.35) * Math.sqrt(girth);
    const len = ((kind < 0.22 ? 11 : 9) + rand() * (kind < 0.22 ? 9 : 13)) * reach;
    const amp = len * (0.1 + rand() * 0.08);
    const tipW = (rand() - 0.5) * 16;
    const p3raw = polar(p0.x, p0.y, len, ang + tipW);
    const a1 = polar(p0.x, p0.y, len * (0.26 + rand() * 0.08), ang);
    const a2 = polar(p0.x, p0.y, len * (0.6 + rand() * 0.08), ang + tipW * 0.5);
    const p1raw = polar(a1.x, a1.y, amp, ang + side * 90);
    const p2raw = polar(a2.x, a2.y, amp * (0.55 + rand() * 0.3), ang - side * 90);
    const keepX = (x: number, from: number) => (left ? Math.min(from - 1.2, x) : Math.max(from + 1.2, x));
    const p1 = clampPt(p0, { x: keepX(p1raw.x, p0.x), y: Math.max(p0.y + 2, p1raw.y) }, floor);
    const p2 = clampPt(p0, { x: keepX(p2raw.x, p0.x), y: Math.max(p0.y + 3, p2raw.y) }, floor);
    const p3 = clampPt(p0, { x: keepX(p3raw.x, p0.x), y: Math.max(p0.y + 5, p3raw.y) }, floor);
    const samples = sampleCubic(p0, p1, p2, p3, w0, w1, 10);
    tapers.push({
      d: taperD(samples),
      line: `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} C ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}, ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}`,
      w: Math.max(3.2, w0 * 2.1),
      delay: 0.12 + i * 0.05,
      color: i % 2 ? "#a07850" : "#b08968",
    });
    if (rand() > 0.38) {
      const mid = samples[Math.max(2, Math.floor(samples.length * (0.4 + rand() * 0.35)))]!;
      const forkAng = ang + side * (14 + rand() * 24);
      const forkLen = len * (0.24 + rand() * 0.26);
      const f3raw = polar(mid.x, mid.y, forkLen, forkAng);
      const f1raw = polar(mid.x, mid.y, forkLen * 0.32, forkAng + side * (10 + rand() * 12));
      const f2raw = polar(mid.x, mid.y, forkLen * 0.68, forkAng - side * (8 + rand() * 10));
      const end = clampPt(mid, { x: keepX(f3raw.x, mid.x), y: Math.max(mid.y + 2, f3raw.y) }, floor);
      const c1 = clampPt(mid, { x: keepX(f1raw.x, mid.x), y: Math.max(mid.y + 1, f1raw.y) }, floor);
      const c2 = clampPt(mid, { x: keepX(f2raw.x, mid.x), y: Math.max(mid.y + 1.5, f2raw.y) }, floor);
      strokes.push({
        d: `M ${mid.x.toFixed(1)} ${mid.y.toFixed(1)} C ${c1.x.toFixed(1)} ${c1.y.toFixed(1)}, ${c2.x.toFixed(1)} ${c2.y.toFixed(1)}, ${end.x.toFixed(1)} ${end.y.toFixed(1)}`,
        w: Math.max(0.35, w0 * (0.12 + rand() * 0.14)),
        delay: 0.55 + i * 0.07,
        color: "#7a6248",
        opacity: 0.8,
      });
    }
  }
  return { tapers, strokes, g };
}

function readerMark(x: number, y: number, color: string, faceRight: boolean, delay: number) {
  const s = faceRight ? 1 : -1;
  return (
    <g className="faith-reader" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s * 2.15} 2.15)`} style={{ animationDelay: `${delay}s` }}>
      <ellipse cx="0.4" cy="0.2" rx="8.2" ry="1.7" fill="#6e5a44" opacity="0.18" />
      <path d="M-6.4 0.1 L6.6 0.1 L5.6-2.2 L-5.5-2.2 Z" fill="#7a6248" stroke="#5c4a38" strokeWidth="0.35" />
      <path d="M-4.8-2.2 L4.8-2.2 L4.1-11.6 L-4.1-11.6 Z" fill="#a07850" stroke="#6e553e" strokeWidth="0.4" />
      <path d="M-2.4-4.4 L2.3-4.4 L2.1-9.4 L-2.2-9.4 Z" fill="#7a6248" opacity="0.32" />
      <path d="M-5.4-11.4 L6.2-10.2 L6.8-13.8 L-4.8-15.1 Z" fill="#b08968" stroke="#6e553e" strokeWidth="0.4" />
      <path d="M-4.2-14.8 L-1.6-16.6 L2.4-16.4 L4.8-14.4 C5.2-13.2 4.6-12.4 3.2-12.2 L-3.4-13.4 C-4.4-13.6-4.6-14.2-4.2-14.8Z" fill={color} stroke="#6a5644" strokeWidth="0.4" />
      <circle cx="0.15" cy="-18.4" r="2.85" fill="#e4c8a6" stroke="#6a5644" strokeWidth="0.35" />
      <path d="M-2.5-18.6 C-2.2-21.2 2.8-21.2 2.6-18.2 C1.3-19.8-1.3-19.8-2.5-18.6Z" fill="#5a4636" opacity="0.8" />
      <path d="M-0.35-17.55 Q0.15-17.35 0.55-17.55" fill="none" stroke="#6a5644" strokeWidth="0.22" strokeLinecap="round" />
      <path d="M-3.2-14.4 Q-1.6-13.2 0.4-13.05" fill="none" stroke={color} strokeWidth="1.25" strokeLinecap="round" />
      <path d="M2.6-14.2 Q3.6-13.1 2.2-12.7" fill="none" stroke={color} strokeWidth="1.15" strokeLinecap="round" />
      <g transform="translate(1.1 -13.55) rotate(-16)">
        <rect x="-4.2" y="-1.7" width="8.4" height="4.2" rx="0.28" fill="#f6f1e6" stroke="#7a6248" strokeWidth="0.4" />
        <path d="M0-1.7 V2.5" stroke="#c4a35a" strokeWidth="0.45" />
        <path d="M-3.2-0.35 H-0.55 M0.55-0.35 H3.15 M-3.1 0.55 H-0.7 M0.7 0.55 H3" stroke="#b8a090" strokeWidth="0.22" opacity="0.75" />
      </g>
    </g>
  );
}

function readerPlaces(n: number) {
  if (n <= 0) return [];
  if (n === 1) return [48];
  const left = 42;
  const right = 318;
  const root = 96;
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    let x = left + t * (right - left);
    if (Math.abs(x - 180) < root) x += x >= 180 ? root : -root;
    return Math.min(right, Math.max(left, x));
  });
}

export function FaithTree({ members }: { members: FaithTreeMember[] }) {
  const uid = useId().replace(/:/g, "");
  const total = members.reduce((s, m) => s + m.correct, 0);
  const origin = { x: 180, y: 272 };
  const baseY = 446;
  const g = groupGrowth(total);
  const split = useMemo(
    () => growersOf(members),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [members.map((m) => `${m.userId}:${m.correct}`).join("|")],
  );
  const limbs = useMemo(
    () => limbsOf(split.limbs, origin, baseY, g),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [split.limbs.map((m) => `${m.userId}:${m.correct}:${m.color}:${m.amboneDone ? 1 : 0}`).join("|")],
  );
  const crown = useMemo(() => (g > 0 ? crownOf(origin, baseY, g) : []), [g]);
  const arms = [...crown, ...limbs];
  const grass = useMemo(
    () => grassOf(split.grass, baseY),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [split.grass.map((m) => `${m.userId}:${m.correct}:${m.color}`).join("|")],
  );
  const roots = useMemo(() => rootsOf(total, { x: 180, y: baseY }), [total]);
  const readers = members.filter((m) => m.amboneDone);
  const places = readerPlaces(readers.length);
  const bole = trunkD(origin, baseY, g);

  return (
    <svg viewBox="0 0 360 480" className="faith-tree" aria-hidden preserveAspectRatio="xMidYMax meet">
      <defs>
        <linearGradient id="ft-trunk" x1="0" y1="0" x2="1" y2="0.18">
          <stop offset="0%" stopColor="#5c4634" />
          <stop offset="16%" stopColor="#7a5c42" />
          <stop offset="40%" stopColor="#a07850" />
          <stop offset="62%" stopColor="#c4a07a" />
          <stop offset="82%" stopColor="#d4c0a4" />
          <stop offset="100%" stopColor="#8a7058" />
        </linearGradient>
        <linearGradient id="ft-root" x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0%" stopColor="#4a382c" />
          <stop offset="36%" stopColor="#6e553e" />
          <stop offset="72%" stopColor="#a07850" />
          <stop offset="100%" stopColor="#5c4a38" />
        </linearGradient>
        <radialGradient id="ft-ground" cx="50%" cy="50%" fx="46%" fy="42%" r="50%">
          <stop offset="0%" stopColor="#3d2a1c" stopOpacity="0.32" />
          <stop offset="48%" stopColor="#3d2a1c" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#3d2a1c" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${uid}bole`}>
          <path d={bole} />
        </clipPath>
      </defs>
      <g className="faith-tree-sway">
        {total <= 0 ? (
          <g className="faith-layer-seed">
            <path
              d="M 180 444 C 178 428 185 418 181 406"
              fill="none"
              stroke="#8d7354"
              strokeWidth="1.4"
              strokeLinecap="butt"
              pathLength="1"
              className="faith-draw"
            />
            <ellipse cx="185" cy="404" rx="6.2" ry="3.5" fill="#8CAF8A" opacity="0.7" transform="rotate(-26 185 404)" />
            <ellipse cx="176" cy="408" rx="4.2" ry="2.4" fill="#7A9A78" opacity="0.7" transform="rotate(32 176 408)" />
          </g>
        ) : (
          <>
            <ellipse cx="180" cy={baseY + 7} rx={44 + g * 30} ry={8.5 + g * 4.5} fill="url(#ft-ground)" />
            <g className="faith-layer-roots">
              {roots.tapers.map((r, i) => (
                <g key={`rt${i}`}>
                  <path d={r.d} fill="url(#ft-root)" className="faith-limb-fill" style={{ animationDelay: `${r.delay + 0.45}s`, animationDuration: "1.1s" }} />
                  <path
                    d={r.line}
                    fill="none"
                    stroke={r.color}
                    strokeWidth={Math.max(0.9, r.w * 0.16)}
                    strokeLinecap="butt"
                    pathLength="1"
                    className="faith-draw"
                    style={{ animationDelay: `${r.delay}s` }}
                    opacity="0.75"
                  />
                </g>
              ))}
              {roots.strokes.map((r, i) => (
                <path
                  key={`rs${i}`}
                  d={r.d}
                  fill="none"
                  stroke={r.color}
                  strokeWidth={r.w}
                  strokeLinecap="butt"
                  pathLength="1"
                  className="faith-draw"
                  style={{ animationDelay: `${r.delay}s` }}
                  opacity={r.opacity ?? 0.8}
                />
              ))}
            </g>
            <g className="faith-layer-trunk" clipPath={`url(#${uid}bole)`}>
              <path d={bole} fill="url(#ft-trunk)" className="faith-limb-fill" style={{ animationDelay: "0.15s", animationDuration: "2.2s" }} />
              <path d={bole} fill="none" stroke="#7a6248" strokeWidth="0.55" className="faith-limb-fill" style={{ animationDelay: "0.15s", animationDuration: "2.2s" }} />
              {trunkGrain(origin, baseY, g).map((f, i) => (
                <path
                  key={`fl${i}`}
                  d={f.d}
                  fill="none"
                  stroke={f.color}
                  strokeWidth={f.w}
                  strokeLinecap="butt"
                  strokeLinejoin="round"
                  opacity={f.opacity ?? 0.28}
                  className="faith-limb-fill"
                  style={{ animationDelay: "0.9s", animationDuration: "1.4s" }}
                />
              ))}
            </g>
            <g className="faith-layer-limbs">
              {arms.map((sh, i) => (
                <g
                  key={`sh${i}`}
                  className={i % 2 ? "faith-limb-sway is-rev" : "faith-limb-sway"}
                  style={{
                    transformOrigin: `${sh.attach.x.toFixed(1)}px ${sh.attach.y.toFixed(1)}px`,
                    animationDuration: `${5.1 + (i % 4) * 0.55}s`,
                    animationDelay: `${7.4 + (i % 5) * 0.2}s`,
                  }}
                >
                  {sh.tapers.map((t, j) => (
                    <g key={`lt${j}`}>
                      <path
                        d={t.d}
                        fill="url(#ft-trunk)"
                        className="faith-limb-fill"
                        style={{ animationDelay: `${t.delay + 0.85}s`, animationDuration: "1.2s" }}
                      />
                      <path
                        d={t.line}
                        fill="none"
                        stroke="#7a6248"
                        strokeWidth={Math.max(0.55, t.w * 0.14)}
                        strokeLinecap="butt"
                        pathLength="1"
                        className="faith-draw"
                        style={{ animationDelay: `${t.delay}s` }}
                        opacity="0.85"
                      />
                    </g>
                  ))}
                  {sh.twigs.map((tw, j) => (
                    <path
                      key={`tw${j}`}
                      d={tw.d}
                      fill="none"
                      stroke="#8a7058"
                      strokeWidth={tw.w}
                      strokeLinecap="butt"
                      pathLength="1"
                      className="faith-draw"
                      style={{ animationDelay: `${tw.delay}s` }}
                      opacity={tw.opacity ?? 0.72}
                    />
                  ))}
                  <g>
                    {shootCanopy(sh).map((item) => {
                      if (item.kind === "leaf") {
                        const lf = item.leaf;
                        const mark = leafMark(lf);
                        return (
                          <g key={`l${item.i}`} transform={`translate(${lf.ax.toFixed(1)} ${lf.ay.toFixed(1)}) rotate(${lf.rot.toFixed(1)})`}>
                            <g className="faith-leaf" style={{ animationDelay: `${lf.delay}s` }}>
                              <g
                                className="faith-leaf-flutter"
                                style={{
                                  animationDuration: `${3.1 + (item.i % 5) * 0.38}s`,
                                  animationDelay: `${lf.delay + 0.9 + (item.i % 7) * 0.09}s`,
                                }}
                              >
                                <path d={mark.petiole} fill="none" stroke="#8a7058" strokeWidth="0.75" strokeLinecap="round" />
                                <path d={mark.blade} fill={lf.color} />
                                <path d={mark.vein} fill="none" stroke="#6e5a44" strokeWidth="0.4" opacity="0.38" strokeLinecap="round" />
                              </g>
                            </g>
                          </g>
                        );
                      }
                      const fr = item.fruit;
                      return (
                        <g key={`f${item.i}`}>
                          <path
                            d={fr.twig}
                            fill="none"
                            stroke="#8a7058"
                            strokeWidth="1.1"
                            strokeLinecap="butt"
                            pathLength="1"
                            className="faith-draw"
                            style={{ animationDelay: `${fr.delay}s` }}
                          />
                          <g transform={`rotate(${fr.tilt.toFixed(1)} ${fr.x.toFixed(1)} ${fr.y.toFixed(1)})`}>
                            <path
                              d={fr.outline}
                              fill="none"
                              stroke={fr.color}
                              strokeWidth="1.1"
                              strokeLinecap="butt"
                              pathLength="1"
                              className="faith-draw"
                              style={{ animationDelay: `${fr.delay + 0.7}s` }}
                            />
                            <path d={fr.outline} fill={fr.color} className="faith-leaf" style={{ animationDelay: `${fr.delay + 1.35}s` }} />
                            <ellipse
                              cx={fr.x - fr.rx * 0.28}
                              cy={fr.y - fr.ry * 0.3}
                              rx={fr.rx * 0.32}
                              ry={fr.ry * 0.26}
                              fill="#f0e4d4"
                              className="faith-leaf"
                              style={{ animationDelay: `${fr.delay + 1.5}s` }}
                            />
                          </g>
                        </g>
                      );
                    })}
                  </g>
                </g>
              ))}
            </g>
            {grass.length > 0 ? (
              <g className="faith-layer-grass">
                {grass.map((b, i) => (
                  <path
                    key={`g${i}`}
                    d={b.d}
                    fill="none"
                    stroke={b.color}
                    strokeWidth={b.w}
                    strokeLinecap="butt"
                    pathLength="1"
                    className="faith-draw"
                    style={{ animationDelay: `${b.delay}s` }}
                    opacity={b.opacity}
                  />
                ))}
              </g>
            ) : null}
          </>
        )}
      </g>
      {readers.map((m, i) => readerMark(places[i] ?? 48, 454, m.color, (places[i] ?? 48) < 180, 1.35 + i * 0.2))}
    </svg>
  );
}
