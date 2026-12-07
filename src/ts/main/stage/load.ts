import type { StageModule } from './types';

export { parseStageRef } from './ref';

// Each stage module is its own chunk, fetched only when its course shows it.
const modules = import.meta.glob<{ default: StageModule }>('../../../courses/*/stage.*.ts');

export async function loadStage(course: string, file: string): Promise<StageModule | null> {
  const load = modules[`../../../courses/${course}/${file}`];
  return load ? (await load()).default : null;
}

/** The stage fits when the canvas box is inside the module's declared range. */
export function stageFits(module: StageModule, w: number, h: number): boolean {
  if (w <= 0 || h <= 0 || w < (module.minWidth ?? 0)) return false;
  const aspect = w / h;
  return aspect >= module.aspect.min && aspect <= module.aspect.max;
}

/** Canvas box height: capped near 40% of a portrait viewport, wider than tall otherwise. */
export function stageHeight(width: number, viewportW: number, viewportH: number): number {
  const portrait = viewportH > viewportW;
  // Short landscape screens have no room above the card without pushing Continue off.
  if (!portrait && viewportH < 500) return 0;
  return Math.round(portrait ? Math.min(0.4 * viewportH, 0.6 * width) : Math.min(0.42 * width, 0.4 * viewportH, 340));
}
