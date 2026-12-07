/** The cosmological era, including the reversal of counting direction (PRD-013). */
import type { Scalars, StageModule, StageView } from '../../ts/main/stage/types';
import { dot, formatAge, labeller, line, rect } from '../../ts/main/stage/helpers';

/** Years since the Big Bang; the course text for this lesson says 13.7 Ga. */
const NOW = 13.7e9;
const S0 = 1e3;
const as = (s: number) => Math.asinh(s / S0);
const sh = (f: number) => Math.sinh(f) * S0;
const cam = (from: number, to: number): Scalars => ({ fa: as(from), fb: as(to) });
const WIDE = cam(-0.6e9, 14.3e9);
const COSMO = cam(-0.5e9, 9.8e9);
const NEAR = cam(-0.15e6, 0.95e6);

const ERAS = [
  { name: 'cosmological era', a: 0, b: 9.1e9, fill: '#5646b8', ink: '#ffffff' },
  { name: 'solar era', a: 9.1e9, b: 13.1e9, fill: '#e8b923', ink: '#1a1405' },
  { name: 'animal era', a: 13.1e9, b: NOW - 1.2e5, fill: '#a2602f', ink: '#ffffff' },
  { name: 'human era', a: NOW - 1.2e5, b: NOW, fill: '#f28c28', ink: '#1a1405' },
];

const SUB = [
  { name: 'primordial', a: 0, b: 380e3, fill: '#e0527a', starts: 'from the Big Bang', lane: 64 },
  { name: 'atomic', a: 380e3, b: 200e6, fill: '#f2a23c', starts: '380 ka', lane: 88 },
  { name: 'stellar', a: 200e6, b: 1e9, fill: '#e6d84a', starts: '200 Ma', lane: 112 },
  { name: 'galactic', a: 1e9, b: 9.1e9, fill: '#3cc2c2', starts: '1 Ga', lane: 136 },
];

function draw(c: CanvasRenderingContext2D, k: Scalars, _state: string, _t: number, view: StageView): void {
  const { w, h } = view;
  const u = h / 380;
  const label = labeller(c, view);
  const from = sh(k.fa!);
  const to = sh(k.fb!);
  const span = to - from;
  const X = (s: number) => (w * (s - from)) / span;
  const bandY = 168 * u;
  const bandH = 48 * u;
  const axisY = 236 * u;
  const fits = (text: string, x1: number, x2: number) => {
    c.font = '600 14px sans-serif';
    return Math.min(w, x2) - Math.max(0, x1) > c.measureText(text).width + 14;
  };
  const centre = (x1: number, x2: number) => (Math.max(0, x1) + Math.min(w, x2)) / 2;

  rect(c, 0, 0, w, h, '#0f1530');

  const markers = [
    { s: 0, before: 'Big Bang · 13.7 Ga ago', after: 'Big Bang · 0', align: 'left' as const },
    { s: 9.1e9, before: 'Solar System forms · 4.6 Ga ago', after: 'Solar System forms · 9.1 Ga', align: 'right' as const },
  ];
  for (const m of markers) {
    const x = X(m.s);
    if (k.marks! < 0.02 || x < -10 || x > w + 10) continue;
    line(c, x, 36 * u, x, axisY, '#c9d0ea', k.marks! * 0.5, 1);
    dot(c, x, axisY, 4.5, '#ffffff', k.marks);
    label(m.before, x, 28 * u, { weight: 600, alpha: k.marks! * (1 - k.flip!), align: m.align });
    label(m.after, x, 28 * u, { weight: 600, alpha: k.marks! * k.flip!, align: m.align });
  }

  ERAS.forEach((e, i) => {
    const o = k[`o${i}`]!;
    const x1 = X(e.a);
    const x2 = Math.max(X(e.b), x1 + 1.8);
    if (o < 0.02 || x2 < 0 || x1 > w) return;
    const alpha = o * (i === 0 ? 1 - 0.82 * k.sub! : 1 - 0.78 * k.dim!);
    rect(c, x1, bandY, x2 - x1, bandH, e.fill, alpha);
    if (i === 0 && k.sub! > 0.5) return;
    if (fits(e.name, x1, x2)) label(e.name, centre(x1, x2), bandY + bandH / 2 + 5, { weight: 600, color: e.ink, alpha });
    else label(e.name, centre(x1, x2), (i === 2 ? 100 : 130) * u, { weight: 600, color: e.fill, alpha, align: 'right' });
  });

  if (k.sub! > 0.02) {
    for (const e of SUB) {
      const x1 = X(e.a);
      const x2 = Math.max(X(e.b), x1 + 1.8);
      if (x2 < 0 || x1 > w) continue;
      rect(c, x1, bandY, x2 - x1, bandH, e.fill, k.sub);
      const text = `${e.name} · ${e.starts}`;
      if (fits(text, x1, x2)) label(text, centre(x1, x2), bandY + bandH / 2 + 5, { weight: 600, color: '#1a1405', alpha: k.sub });
      else {
        const x = Math.max(2, x1 + 1);
        line(c, x, e.lane * u + 6, x, bandY, e.fill, k.sub);
        label(text, x + 6, e.lane * u + 4, { weight: 600, color: e.fill, alpha: k.sub, align: 'left' });
      }
    }
  }

  line(c, 0, axisY, w, axisY, '#8e97b3');
  // Two tick label sets: counting back from now, then forward from the Big Bang.
  for (const [forward, alpha] of [[false, 1 - k.flip!], [true, k.flip!]] as const) {
    if (alpha < 0.02) continue;
    const t = Math.log10(span / 6);
    const step = Math.pow(10, Math.floor(t));
    const fine = Math.pow(1 - (t - Math.floor(t)), 1.5);
    const low = forward ? Math.max(from, 0) : Math.max(NOW - to, 0);
    const high = forward ? Math.min(to, NOW) : NOW - Math.max(from, 0);
    const first = Math.ceil(low / step);
    for (let i = first; i <= Math.floor(high / step) && i - first < 400; i++) {
      const v = i * step;
      const a = (i % 10 === 0 ? 1 : fine) * alpha;
      if (a < 0.03) continue;
      const x = X(forward ? v : NOW - v);
      line(c, x, axisY, x, axisY + 7, '#8e97b3', a, 1);
      label(formatAge(v, forward ? '0' : 'now'), x, 262 * u, { size: 13, color: '#aab2cc', alpha: a });
    }
  }

  if (k.ruler! > 0.02) {
    label('now = 0', X(NOW), 300 * u, { weight: 700, color: '#f2c14e', alpha: k.ruler! * (1 - k.flip!) });
    label('Big Bang = 0', X(0), 300 * u, { weight: 700, color: '#f2c14e', alpha: k.ruler! * k.flip! });
    label('← counting back from now', w / 2, 340 * u, { color: '#aab2cc', alpha: k.ruler! * (1 - k.flip!) });
    label('counting forward from the Big Bang →', w / 2, 340 * u, { color: '#aab2cc', alpha: k.ruler! * k.flip! });
  }
  label('← going back in time, events come faster', w / 2, h - 8, { weight: 700, color: '#f2c14e', alpha: k.faster });
}

const OUTER = { o0: 1, o1: 1, o2: 1, o3: 1 };

const stage: StageModule = {
  aspect: { min: 1.7, max: 4 },
  minWidth: 560,
  def: { ...WIDE, sub: 0, dim: 0, flip: 0, marks: 0, faster: 0, ruler: 0, o0: 0, o1: 0, o2: 0, o3: 0 },
  rate: { fa: 1.5, fb: 1.5, flip: 1.3 },
  states: {
    recall: {
      targets: { ...OUTER },
      enter({ cur, tgt, later }) {
        ['o0', 'o1', 'o2', 'o3'].forEach((key, i) => {
          tgt[key] = cur[key] ?? 0;
          later(300 + i * 600, () => (tgt[key] = 1));
        });
      },
    },
    cosmological: { targets: { ...OUTER, ...COSMO, dim: 1, marks: 1, ruler: 1 } },
    'sub-eras': { targets: { ...OUTER, ...COSMO, dim: 1, sub: 1, marks: 1, ruler: 1 } },
    reverse: { targets: { ...OUTER, ...COSMO, dim: 1, sub: 1, marks: 1, ruler: 1, flip: 1 } },
    faster: { targets: { ...OUTER, ...NEAR, dim: 1, sub: 1, flip: 1, ruler: 1, faster: 1 } },
  },
  draw,
};

export default stage;
