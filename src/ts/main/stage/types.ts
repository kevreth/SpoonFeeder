/** Info stage contract (PRD-013). Framework-agnostic and code only. */
export type Scalars = Record<string, number>;

export interface StageView {
  /** Real canvas size in CSS pixels. */
  w: number;
  h: number;
  orientation: 'portrait' | 'landscape';
  /** Smallest legible text size in CSS pixels. */
  minText: number;
}

export interface EnterApi {
  cur: Scalars;
  tgt: Scalars;
  later(ms: number, fn: () => void): void;
}

export interface StageState {
  /** Scalar targets; omitted scalars return to `def`. */
  targets: Scalars;
  enter?(api: EnterApi): void;
}

export interface StageModule {
  /** Supported width/height range; outside it the stage is not shown. */
  aspect: { min: number; max: number };
  /** Narrowest canvas the scene can be read on, in CSS pixels. */
  minWidth?: number;
  def: Scalars;
  rate?: Scalars;
  lin?: Scalars;
  states: Record<string, StageState>;
  draw(c: CanvasRenderingContext2D, k: Scalars, state: string, t: number, view: StageView): void;
}
