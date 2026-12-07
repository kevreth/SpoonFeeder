import type { Scalars, StageModule } from './types';

export const DEFAULT_RATE = 2.4;
const EPSILON = 0.002;

/** Timers and frames, injectable so the engine runs under Vitest. */
export interface Scheduler {
  frame(fn: (now: number) => void): number;
  cancelFrame(id: number): void;
  timeout(fn: () => void, ms: number): number;
  cancelTimeout(id: number): void;
  now(): number;
}

export const browserScheduler: Scheduler = {
  frame: (fn) => requestAnimationFrame(fn),
  cancelFrame: (id) => cancelAnimationFrame(id),
  timeout: (fn, ms) => window.setTimeout(fn, ms),
  cancelTimeout: (id) => window.clearTimeout(id),
  now: () => window.performance.now(),
};

/**
 * Moves scalars toward the current state's targets. Runs only while something
 * is moving or a timer is pending. `values` is shared with the caller so a
 * stage resumes from where it was left.
 */
export class StageEngine {
  readonly values: Scalars;
  private targets: Scalars;
  private timers = new Set<number>();
  private raf = 0;
  private last = 0;
  private stopped = false;
  state = '';

  constructor(
    private module: StageModule,
    private render: () => void,
    private scheduler: Scheduler = browserScheduler,
    private reducedMotion = false,
    values?: Scalars,
  ) {
    this.values = values ?? { ...module.def };
    for (const key of Object.keys(module.def)) this.values[key] ??= module.def[key] as number;
    this.targets = { ...this.values };
  }

  /** Move to a state. `immediate` draws it complete: no tween, no choreography. */
  show(name: string, immediate = false): void {
    const state = this.module.states[name];
    if (!state) throw new Error(`Unknown stage state "${name}"`);
    this.clearTimers();
    this.state = name;
    this.targets = { ...this.module.def, ...state.targets };
    if (immediate) {
      Object.assign(this.values, this.targets);
      this.render();
      return;
    }
    state.enter?.({
      cur: this.values,
      tgt: this.targets,
      later: (ms, fn) => this.later(ms, fn),
    });
    if (this.reducedMotion) Object.assign(this.values, this.targets);
    this.kick();
  }

  /** Advance scalars by `dt` seconds; returns true while any is still moving. */
  step(dt: number): boolean {
    let moving = false;
    for (const [key, target] of Object.entries(this.targets)) {
      const current = this.values[key] ?? 0;
      const delta = target - current;
      if (this.reducedMotion || Math.abs(delta) <= EPSILON) {
        this.values[key] = target;
        continue;
      }
      const speed = this.module.lin?.[key];
      this.values[key] = speed
        ? current + Math.sign(delta) * Math.min(Math.abs(delta), speed * dt)
        : current + delta * (1 - Math.exp(-dt * (this.module.rate?.[key] ?? DEFAULT_RATE)));
      moving = true;
    }
    return moving;
  }

  get running(): boolean {
    return this.raf !== 0;
  }

  redraw(): void {
    this.render();
  }

  stop(): void {
    this.stopped = true;
    this.clearTimers();
    if (this.raf) this.scheduler.cancelFrame(this.raf);
    this.raf = 0;
  }

  private later(ms: number, fn: () => void): void {
    if (this.reducedMotion) return fn();
    const id = this.scheduler.timeout(() => {
      this.timers.delete(id);
      fn();
      this.kick();
    }, ms);
    this.timers.add(id);
  }

  private clearTimers(): void {
    this.timers.forEach((id) => this.scheduler.cancelTimeout(id));
    this.timers.clear();
  }

  private kick(): void {
    if (this.raf || this.stopped) return;
    this.last = this.scheduler.now();
    this.raf = this.scheduler.frame((now) => this.tick(now));
  }

  private tick(now: number): void {
    this.raf = 0;
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    const moving = this.step(dt);
    this.render();
    // Pending timers kick the loop again when they fire.
    if (moving && !this.stopped) this.raf = this.scheduler.frame((n) => this.tick(n));
  }
}
