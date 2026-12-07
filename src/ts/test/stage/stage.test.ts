import { existsSync, readFileSync, readdirSync } from 'fs';
import { load } from 'js-yaml';
import { describe, expect, it } from 'vitest';
import { collectSlides } from '../../main/course/validate';
import {
  StageEngine,
  formatAge,
  labeller,
  loadStage,
  parseStageRef,
  roundedRect,
  stageFits,
  stageHeight,
  type Scheduler,
  type StageModule,
  type StageView,
} from '../../main/stage';

function fakeScheduler() {
  let id = 0;
  let now = 0;
  const frames = new Map<number, (n: number) => void>();
  const timers = new Map<number, () => void>();
  const s: Scheduler = {
    frame: (fn) => (frames.set(++id, fn), id),
    cancelFrame: (i) => void frames.delete(i),
    timeout: (fn) => (timers.set(++id, fn), id),
    cancelTimeout: (i) => void timers.delete(i),
    now: () => now,
  };
  const run = (max = 2000) => {
    for (let n = 0; n < max && frames.size; n++) {
      const [key, fn] = [...frames][0]!;
      frames.delete(key);
      now += 16;
      fn(now);
    }
  };
  const fire = () => [...timers].forEach(([k, fn]) => (timers.delete(k), fn()));
  return { s, run, fire, frames, timers };
}

const scene: StageModule = {
  aspect: { min: 1, max: 3 },
  def: { a: 0, typed: 0 },
  lin: { typed: 10 },
  states: {
    one: { targets: { a: 1, typed: 5 } },
    staged: { targets: { a: 1 }, enter: ({ tgt, later }) => ((tgt.a = 0), later(500, () => (tgt.a = 1))) },
  },
  draw: () => undefined,
};

describe('StageEngine', () => {
  it('eases and steps linearly, then snaps and goes idle', () => {
    const f = fakeScheduler();
    let draws = 0;
    const e = new StageEngine(scene, () => draws++, f.s);
    e.show('one');
    e.step(0.1);
    expect(e.values.typed).toBeCloseTo(1);
    expect(e.values.a).toBeGreaterThan(0);
    expect(e.values.a).toBeLessThan(1);
    f.run();
    expect(e.values).toEqual({ a: 1, typed: 5 });
    expect(e.running).toBe(false);
    expect(draws).toBeGreaterThan(1);
  });
  it('runs enter timers and cancels them on a new state', () => {
    const f = fakeScheduler();
    const e = new StageEngine(scene, () => undefined, f.s);
    e.show('staged');
    f.run();
    expect(e.values.a).toBe(0);
    f.fire();
    f.run();
    expect(e.values.a).toBe(1);
    e.show('staged');
    expect(f.timers.size).toBe(1);
    e.show('one');
    expect(f.timers.size).toBe(0);
  });
  it('snaps under reduced motion and draws immediately when restored', () => {
    const f = fakeScheduler();
    const reduced = new StageEngine(scene, () => undefined, f.s, true);
    reduced.show('staged');
    expect(reduced.values.a).toBe(1);
    const restored = new StageEngine(scene, () => undefined, f.s);
    restored.show('staged', true);
    expect(restored.values.a).toBe(1);
    expect(f.timers.size).toBe(0);
  });
  it('resumes from kept values, rejects unknown states and stops', () => {
    const f = fakeScheduler();
    const kept = { a: 0.5 };
    const e = new StageEngine(scene, () => undefined, f.s, false, kept);
    expect(e.values).toBe(kept);
    expect(() => e.show('nope')).toThrow(/nope/);
    e.show('one');
    e.stop();
    expect(f.frames.size).toBe(0);
    e.show('one');
    expect(f.frames.size).toBe(0);
  });
});

describe('helpers and loading', () => {
  it('parses a reference on the first slash', () => {
    expect(parseStageRef('timeline/a/b')).toEqual({ id: 'timeline', state: 'a/b' });
    for (const bad of ['x', '/x', 'x/']) expect(parseStageRef(bad)).toBeNull();
  });
  it('sizes and fits the canvas box', () => {
    expect(stageHeight(360, 360, 640)).toBe(216);
    expect(stageHeight(640, 640, 360)).toBe(0);
    expect(stageFits(scene, 300, 150)).toBe(true);
    expect(stageFits(scene, 300, 0)).toBe(false);
    expect(stageFits({ ...scene, minWidth: 560 }, 300, 150)).toBe(false);
  });
  it('formats ages, and falls back without roundRect', () => {
    expect([0, 12, 380e3, 65e6, 13.8e9].map((a) => formatAge(a))).toEqual(['now', '12 yr', '380 ka', '65 Ma', '13.8 Ga']);
    const calls: string[] = [];
    roundedRect({ beginPath: () => undefined, rect: () => calls.push('rect') } as never, 0, 0, 1, 1, 1);
    expect(calls).toEqual(['rect']);
  });
  it('loads a course stage module, or nothing', async () => {
    expect((await loadStage('history', 'stage.timeline.ts'))?.states.eras).toBeDefined();
    expect(await loadStage('history', 'stage.none.ts')).toBeNull();
  });
  it('clamps text to the minimum, drops collisions and over-wide labels', () => {
    const c = fakeContext();
    const label = labeller(c.ctx, view(300, 150));
    expect(label('one', 100, 50, { size: 6 })).toBe(true);
    expect(label('two', 100, 52)).toBe(false);
    expect(label('x'.repeat(200), 100, 100)).toBe(false);
    expect(label('faded', 10, 10, { alpha: 0 })).toBe(false);
    expect(c.sizes[0]).toBe(12);
  });
});

function view(w: number, h: number): StageView {
  return { w, h, orientation: w < h ? 'portrait' : 'landscape', minText: 12 };
}

function fakeContext() {
  const sizes: number[] = [];
  const labels: Array<{ x: number; y: number; w: number; h: number; a: number }> = [];
  const bad: number[] = [];
  const state: Record<string, unknown> = { font: '10px x', globalAlpha: 1 };
  const px = () => Number(/(\d+(?:\.\d+)?)px/.exec(String(state.font))?.[1] ?? 0);
  const fns: Record<string, unknown> = {
    measureText: (t: string) => ({ width: t.length * px() * 0.55 }),
    fillText: (t: string, x: number, y: number) => {
      sizes.push(px());
      labels.push({ x, y: y - px(), w: t.length * px() * 0.55, h: px() * 1.2, a: Number(state.globalAlpha) });
    },
  };
  const check = (...args: unknown[]) => args.forEach((a) => typeof a === 'number' && !Number.isFinite(a) && bad.push(a));
  const ctx = new Proxy(state, {
    get: (o, k: string) => fns[k] ?? (k in o ? o[k] : check),
    set: (o, k: string, v) => ((o[k] = v), true),
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, sizes, labels, bad };
}

const VIEWPORTS = [
  [360, 640],
  [640, 360],
  [768, 1024],
  [1280, 800],
] as const;

const stageCourses = readdirSync('src/courses').filter(
  (n) => existsSync(`src/courses/${n}/course.yml`) && readdirSync(`src/courses/${n}`).some((f) => /^stage\..*\.ts$/.test(f)),
);

describe.each(stageCourses)('stage modules of %s', (course) => {
  const data = load(readFileSync(`src/courses/${course}/course.yml`, 'utf8')) as { stages: Record<string, string> };

  it('every referenced state exists', async () => {
    for (const { slide } of collectSlides(data)) {
      if (!slide.stage) continue;
      const ref = parseStageRef(String(slide.stage))!;
      const module = await loadStage(course, data.stages[ref.id]!);
      expect(Object.keys(module?.states ?? {}), String(slide.stage)).toContain(ref.state);
    }
  });

  it('every state draws legibly at each viewport it supports', async () => {
    let drawn = 0;
    for (const file of Object.values(data.stages)) {
      const module = (await loadStage(course, file))!;
      for (const [vw, vh] of VIEWPORTS) {
        const h = stageHeight(vw, vw, vh);
        if (!stageFits(module, vw, h)) continue;
        for (const [name, s] of Object.entries(module.states)) {
          const target = { ...module.def, ...s.targets };
          const half = Object.fromEntries(
            Object.entries(target).map(([k, v]) => [k, (v + (module.def[k] ?? 0)) / 2]),
          );
          for (const k of [target, half]) {
            const c = fakeContext();
            module.draw(c.ctx, k, name, 0, view(vw, h));
            drawn++;
            expect(c.bad, `${file} ${name}`).toEqual([]);
            expect(c.sizes.every((n) => n >= 12)).toBe(true);
            const solid = c.labels.filter((l) => l.a >= 0.5);
            const clash = solid.some((a, i) =>
              solid.slice(i + 1).some((b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h),
            );
            expect(clash, `${file} ${name} ${vw}x${vh}`).toBe(false);
          }
        }
      }
    }
    expect(drawn).toBeGreaterThan(0);
  });
});

describe('code only (PRD-013)', () => {
  it('engine and stage modules import no binary assets', () => {
    const files = [
      ...readdirSync('src/ts/main/stage').map((f) => `src/ts/main/stage/${f}`),
      ...stageCourses.flatMap((c) =>
        readdirSync(`src/courses/${c}`)
          .filter((f) => /^stage\..*\.ts$/.test(f))
          .map((f) => `src/courses/${c}/${f}`),
      ),
    ];
    const assets = /(?:from|import)\s*\(?\s*['"][^'"]+\.(png|jpe?g|gif|webp|svg|mp[34]|webm|ogg|wav|woff2?|ttf|wasm|json|lottie)['"]/i;
    for (const f of files) expect(readFileSync(f, 'utf8'), f).not.toMatch(assets);
  });
});
