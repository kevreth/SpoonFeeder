/** The four eras on one linear time axis; each slide moves the camera (PRD-013). */
import type { Scalars, StageModule, StageView } from '../../ts/main/stage/types';
import { dot, formatAge, labeller, line, rect } from '../../ts/main/stage/helpers';

const S0 = 1e3;
const as = (age: number) => Math.asinh(age / S0);
const sh = (f: number) => Math.sinh(f) * S0;
/** Camera as the ages at the left and right edges. */
const cam = (left: number, right: number): Scalars => ({ fa: as(left), fb: as(right) });
const WIDE = cam(14.6e9, -0.6e9);

const ERAS = [
  { name: 'cosmological era', a: 13.8e9, b: 4.6e9, fill: '#5646b8', ink: '#ffffff' },
  { name: 'solar era', a: 4.6e9, b: 6e8, fill: '#e8b923', ink: '#1a1405' },
  { name: 'animal era', a: 6e8, b: 1.2e5, fill: '#a2602f', ink: '#ffffff' },
  { name: 'human era', a: 1.2e5, b: 0, fill: '#f28c28', ink: '#1a1405' },
];

const EVENTS = [
  { key: 'bb', age: 13.8e9, name: 'Big Bang · 13.8 Ga', lane: 112 },
  { key: 'sol', age: 4.6e9, name: 'Solar System forms · 4.6 Ga', lane: 112 },
  { key: 'earth', age: 4.5e9, name: 'Earth forms', lane: 84 },
  { key: 'trex', age: 65e6, name: 'Tyrannosaurus rex · 65 Ma', lane: 112 },
  { key: 'now', age: 0, name: 'Present', lane: 84 },
];

const ALL_ERAS = { e0: 1, e1: 1, e2: 1, e3: 1 };

function draw(c: CanvasRenderingContext2D, k: Scalars, _state: string, _t: number, view: StageView): void {
  const { w, h } = view;
  const u = h / 380;
  const label = labeller(c, view);
  const left = sh(k.fa!);
  const right = sh(k.fb!);
  const span = left - right;
  const X = (age: number) => (w * (left - age)) / span;
  const axisY = 214 * u;
  const bandY = 150 * u;
  const bandH = 48 * u;

  rect(c, 0, 0, w, h, '#0f1530');
  if (k.sweep! > 0.02) rect(c, X(13.8e9), axisY - 2, X(13.8e9 * (1 - k.sweep!)) - X(13.8e9), 5, '#f2c14e', k.sweep);

  for (const e of EVENTS) {
    const a = k[e.key]!;
    const x = X(e.age);
    if (a < 0.02 || x < -20 || x > w + 20) continue;
    line(c, x, e.lane * u + 6, x, axisY, '#c9d0ea', a * 0.55, 1);
    dot(c, x, axisY, 4, '#ffffff', a);
    label(e.name, x, e.lane * u, { size: 13, weight: 600, alpha: a, align: x > w * 0.7 ? 'right' : x < w * 0.3 ? 'left' : 'center' });
  }

  ERAS.forEach((e, i) => {
    const r = k[`e${i}`]!;
    if (r < 0.01) return;
    const x1 = X(e.a);
    const x2 = Math.max(x1 + (X(e.b) - x1) * r, x1 + 1.6);
    if (x2 < 0 || x1 > w) return;
    const alpha = 1 - 0.78 * k.focus! * (i === 0 ? 0 : 1);
    rect(c, x1, bandY, x2 - x1, bandH, e.fill, alpha);
    const from = Math.max(0, x1);
    const to = Math.min(w, x2);
    c.font = '600 13px sans-serif';
    if (r > 0.9 && to - from > c.measureText(e.name).width + 14)
      label(e.name, (from + to) / 2, bandY + bandH / 2 + 5, { size: 13, weight: 600, color: e.ink, alpha });
    // The human era is too thin to hold its label until the camera reaches it.
    else if (i === 3 && k.hcall! > 0.02)
      label('human era · 120 ka', (from + to) / 2, bandY - 8, { size: 13, weight: 600, color: e.fill, alpha: k.hcall! * r, align: 'right' });
  });

  line(c, 0, axisY, w, axisY, '#8e97b3');
  // Tick labels cross-fade between powers of ten so zooming never pops.
  const t = Math.log10(span / 6);
  const step = Math.pow(10, Math.floor(t));
  const fine = Math.pow(1 - (t - Math.floor(t)), 1.5);
  const first = Math.max(0, Math.ceil(Math.max(right, 0) / step));
  const last = Math.floor(left / step);
  for (const major of [true, false]) {
    for (let i = first; i <= last && i - first < 400; i++) {
      if ((i % 10 === 0) !== major) continue;
      const alpha = major ? 1 : fine;
      if (alpha < 0.03) continue;
      const x = X(i * step);
      line(c, x, axisY, x, axisY + (major ? 9 : 5), '#8e97b3', alpha, 1);
      label(formatAge(i * step), x, axisY + 26, { size: 12, color: '#aab2cc', alpha });
    }
  }

  if (k.nature! > 0.02) {
    const x1 = X(13.8e9);
    const x2 = X(1.2e5);
    const y = 58 * u;
    line(c, x1, y, x2, y, '#7c6cf0', k.nature, 2);
    line(c, x1, y, x1, y + 8, '#7c6cf0', k.nature, 2);
    line(c, x2, y, x2, y + 8, '#7c6cf0', k.nature, 2);
    label('Most of history was caused by nature', (x1 + x2) / 2, y - 10, { weight: 600, color: '#cfc8ff', alpha: k.nature });
  }
  if (k.detail! > 0.02) {
    const x = X(0);
    rect(c, x - 2, 92 * u, 3, axisY - 92 * u, '#f2c14e', k.detail);
    label('Details are left to ordinary courses', x - 10, 50 * u, { size: 13, weight: 600, color: '#f2c14e', alpha: k.detail, align: 'right' });
  }
  if (k.units! > 0.02) {
    const unit = span >= 1e9 ? 'Ga' : span >= 1e6 ? 'Ma' : 'ka';
    ['Ga', 'Ma', 'ka'].forEach((name, i) => {
      const x = 12 + i * 44;
      const on = name === unit;
      rect(c, x, 10, 38, 24, on ? '#f2c14e' : '#1d2547', k.units);
      label(name, x + 19, 27, { size: 13, weight: 700, color: on ? '#1a1405' : '#aab2cc', alpha: k.units });
    });
  }
  if (k.mini! > 0.02) overview(c, k.mini!, view, left, right);
}

/** The whole timeline, Big Bang to present, marking the part on screen. */
function overview(c: CanvasRenderingContext2D, alpha: number, view: StageView, left: number, right: number): void {
  const { w, h } = view;
  const label = labeller(c, view);
  const m = 16;
  const mw = w - 2 * m;
  const y = h - 38;
  const bar = 18;
  const start = ERAS[0]!.a;
  const mx = (age: number) => m + mw * Math.min(1, Math.max(0, (start - age) / start));
  for (const e of ERAS) rect(c, mx(e.a), y, Math.max(mx(e.b) - mx(e.a), 1.5), bar, e.fill, alpha);
  // The first two eras are wide enough to name inside; the last two are slivers.
  for (const e of ERAS.slice(0, 2))
    label(e.name, (mx(e.a) + mx(e.b)) / 2, y + 13, { size: 12, weight: 600, color: e.ink, alpha });
  label('animal and human eras', m + mw, y - 8, { size: 12, weight: 600, color: ERAS[3]!.fill, alpha, align: 'right' });
  const a = Math.min(mx(left), m + mw - 3);
  const b = Math.max(mx(right), a + 3);
  line(c, a, y - 4, a, y + bar + 4, '#ffffff', alpha, 2);
  line(c, b, y - 4, b, y + bar + 4, '#ffffff', alpha, 2);
  label('Whole timeline', m, y - 8, { size: 12, color: '#aab2cc', alpha, align: 'left' });
  label('Big Bang · 13.8 Ga', m, y + bar + 15, { size: 12, color: '#aab2cc', alpha, align: 'left' });
  label('Present', m + mw, y + bar + 15, { size: 12, color: '#aab2cc', alpha, align: 'right' });
}

const stage: StageModule = {
  aspect: { min: 1.7, max: 4 },
  minWidth: 560,
  def: { ...WIDE, sweep: 0, nature: 0, detail: 0, units: 0, mini: 0, bb: 0, sol: 0, earth: 0, trex: 0, now: 0, e0: 0, e1: 0, e2: 0, e3: 0, hcall: 0, focus: 0 },
  rate: { fa: 1.5, fb: 1.5, sweep: 0.9 },
  states: {
    intro: { targets: { sweep: 1, bb: 1, now: 1 } },
    nature: { targets: { sweep: 0.3, nature: 1, earth: 1, bb: 1, now: 1 } },
    detail: { targets: { sweep: 0.3, detail: 1, bb: 1, now: 1 } },
    units: { targets: { units: 1, mini: 1, now: 1, bb: 1 } },
    trex: { targets: { ...cam(102e6, -4e6), units: 1, mini: 1, trex: 1, now: 1 } },
    eras: {
      targets: { units: 1, mini: 1, now: 1, ...ALL_ERAS, hcall: 1 },
      // The four eras arrive one after another while the learner reads.
      enter({ cur, tgt, later }) {
        ['e0', 'e1', 'e2', 'e3'].forEach((key, i) => {
          tgt[key] = cur[key] ?? 0;
          later(500 + i * 600, () => (tgt[key] = 1));
        });
      },
    },
    cosmological: { targets: { ...cam(14.6e9, 3.6e9), units: 1, mini: 1, bb: 1, sol: 1, ...ALL_ERAS, focus: 1 } },
    pattern: { targets: { ...cam(1.6e5, -6e3), units: 1, mini: 1, now: 1, ...ALL_ERAS, hcall: 1 } },
  },
  draw,
};

export default stage;
