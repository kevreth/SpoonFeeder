/**
 * Image-map overlay (PRD-010, ADR-028).
 *
 * An `imap` exercise shows an ordinary image with an invisible overlay of
 * clickable regions on top. The overlay is described by the slide's `map`
 * attribute, in either of two forms that are converted to the same
 * `Overlay` here:
 *
 * - SVG markup (inline in course.yml or loaded from a file). Every `rect`,
 *   `circle`, `ellipse`, `polygon` or `path` that has an `id` is a region.
 *   The overlay's own `viewBox` (or `width`/`height`) is the coordinate space
 *   and must match the image's.
 * - An array of HTML-image-map-style areas (`shape` plus `coords`), the
 *   format most online image-map generators produce. Coordinates are in the
 *   image's natural pixel size, so this form needs an image with an intrinsic
 *   size (any raster image; for an SVG image use an SVG overlay).
 *
 * This module is framework-agnostic and has no I/O except the injectable
 * `fetchText` used by `loadOverlay`.
 */

export interface ImapArea {
  id: string;
  shape: string;
  coords: number[] | string;
  name?: string;
}

export type OverlayMap = string | ImapArea[];

export type RegionTag = 'rect' | 'circle' | 'ellipse' | 'polygon' | 'path';

export interface OverlayRegion {
  id: string;
  /** Accessible name; falls back to the id. */
  name: string;
  tag: RegionTag;
  /** Geometry attributes only (never event handlers or styles). */
  attrs: Record<string, string>;
}

export interface Overlay {
  /** SVG viewBox from an SVG overlay, or null when it must come from the image size. */
  viewBox: string | null;
  regions: OverlayRegion[];
}

export class OverlayError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OverlayError';
  }
}

const REGION_TAGS: ReadonlySet<string> = new Set([
  'rect',
  'circle',
  'ellipse',
  'polygon',
  'path',
]);

// Geometry only. Anything else (style, class, on*, href, ...) is dropped so a
// course author's overlay can never inject behaviour into the page.
const GEOMETRY_ATTRS: readonly string[] = [
  'x',
  'y',
  'width',
  'height',
  'rx',
  'ry',
  'cx',
  'cy',
  'r',
  'points',
  'd',
];

/** True when `map` is inline SVG markup rather than a path to a file. */
export function isInlineSvg(map: string): boolean {
  return map.trimStart().startsWith('<');
}

function num(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function parseCoords(coords: unknown, id: string): number[] {
  const parts: unknown[] = Array.isArray(coords)
    ? coords
    : typeof coords === 'string'
      ? coords.split(/[\s,]+/).filter((p) => p !== '')
      : [];
  const out: number[] = [];
  for (const part of parts) {
    const n = num(part);
    if (n === null) {
      throw new OverlayError(`Area "${id}": coords must be numbers`);
    }
    out.push(n);
  }
  return out;
}

function areaToRegion(area: ImapArea): OverlayRegion {
  if (typeof area !== 'object' || area === null) {
    throw new OverlayError('Each area must be an object with id, shape and coords');
  }
  const id = typeof area.id === 'string' ? area.id.trim() : '';
  if (id === '') throw new OverlayError('Every area needs a non-empty id');
  const shape = typeof area.shape === 'string' ? area.shape.trim().toLowerCase() : '';
  const c = parseCoords(area.coords, id);
  const name =
    typeof area.name === 'string' && area.name.trim() !== '' ? area.name.trim() : id;
  switch (shape) {
    case 'rect': {
      if (c.length !== 4) {
        throw new OverlayError(`Area "${id}": rect needs 4 coords (x1, y1, x2, y2)`);
      }
      const [x1, y1, x2, y2] = c as [number, number, number, number];
      const width = Math.abs(x2 - x1);
      const height = Math.abs(y2 - y1);
      if (width === 0 || height === 0) {
        throw new OverlayError(`Area "${id}": rect has no area`);
      }
      return {
        id,
        name,
        tag: 'rect',
        attrs: {
          x: String(Math.min(x1, x2)),
          y: String(Math.min(y1, y2)),
          width: String(width),
          height: String(height),
        },
      };
    }
    case 'circle': {
      if (c.length !== 3) {
        throw new OverlayError(`Area "${id}": circle needs 3 coords (cx, cy, r)`);
      }
      const [cx, cy, r] = c as [number, number, number];
      if (r <= 0) throw new OverlayError(`Area "${id}": circle radius must be positive`);
      return { id, name, tag: 'circle', attrs: { cx: String(cx), cy: String(cy), r: String(r) } };
    }
    case 'poly':
    case 'polygon': {
      if (c.length < 6 || c.length % 2 !== 0) {
        throw new OverlayError(
          `Area "${id}": poly needs an even number of coords, at least 3 points`
        );
      }
      const pts: string[] = [];
      for (let i = 0; i < c.length; i += 2) pts.push(`${c[i]},${c[i + 1]}`);
      return { id, name, tag: 'polygon', attrs: { points: pts.join(' ') } };
    }
    default:
      throw new OverlayError(
        `Area "${id}": unknown shape "${String(area.shape)}" (use rect, circle or poly)`
      );
  }
}

/** Convert an HTML-image-map-style area list to an overlay. */
export function areasToOverlay(areas: ImapArea[]): Overlay {
  if (!Array.isArray(areas) || areas.length === 0) {
    throw new OverlayError('The map must define at least one area');
  }
  const regions = areas.map(areaToRegion);
  const seen = new Set<string>();
  for (const r of regions) {
    if (seen.has(r.id)) throw new OverlayError(`Duplicate region id "${r.id}"`);
    seen.add(r.id);
  }
  return { viewBox: null, regions };
}

function textOf(el: Element): string {
  const title = Array.from(el.children).find((c) => c.localName === 'title');
  return title?.textContent?.trim() ?? '';
}

function ancestorTransform(el: Element): string {
  const chain: string[] = [];
  for (let n: Element | null = el; n !== null; n = n.parentElement) {
    const t = n.getAttribute('transform');
    if (t !== null && t.trim() !== '') chain.unshift(t.trim());
  }
  return chain.join(' ');
}

/** Parse SVG overlay markup into an overlay. */
export function parseSvgOverlay(markup: string): Overlay {
  const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
  const root = doc.documentElement;
  if (
    root === null ||
    doc.getElementsByTagName('parsererror').length > 0 ||
    root.localName !== 'svg'
  ) {
    throw new OverlayError('The map is not valid SVG markup');
  }

  let viewBox: string;
  const vb = root.getAttribute('viewBox');
  if (vb !== null && vb.trim() !== '') {
    const nums = vb.trim().split(/[\s,]+/).map(Number);
    if (nums.length !== 4 || nums.some((n) => !Number.isFinite(n)) || nums[2]! <= 0 || nums[3]! <= 0) {
      throw new OverlayError(`The overlay viewBox "${vb}" is not valid`);
    }
    viewBox = nums.join(' ');
  } else {
    const w = num(root.getAttribute('width'));
    const h = num(root.getAttribute('height'));
    if (w === null || h === null || w <= 0 || h <= 0) {
      throw new OverlayError('The overlay needs a viewBox, or numeric width and height');
    }
    viewBox = `0 0 ${w} ${h}`;
  }

  const regions: OverlayRegion[] = [];
  const seen = new Set<string>();
  const all = Array.from(root.getElementsByTagName('*'));
  for (const el of all) {
    if (!REGION_TAGS.has(el.localName)) continue;
    const id = (el.getAttribute('id') ?? '').trim();
    if (id === '') continue; // decoration, not a clickable region
    if (seen.has(id)) throw new OverlayError(`Duplicate region id "${id}"`);
    seen.add(id);
    const attrs: Record<string, string> = {};
    for (const a of GEOMETRY_ATTRS) {
      const v = el.getAttribute(a);
      if (v !== null) attrs[a] = v;
    }
    const transform = ancestorTransform(el);
    if (transform !== '') attrs['transform'] = transform;
    const name =
      (el.getAttribute('aria-label') ?? '').trim() || textOf(el) || id;
    regions.push({ id, name, tag: el.localName as RegionTag, attrs });
  }
  if (regions.length === 0) {
    throw new OverlayError('The overlay has no regions (shapes with an id)');
  }
  return { viewBox, regions };
}

/**
 * Parse a `map` that is already in hand: an area array or inline SVG markup.
 * A string that is not markup is a file path and must go through `loadOverlay`.
 */
export function parseOverlay(map: OverlayMap): Overlay {
  if (Array.isArray(map)) return areasToOverlay(map);
  if (typeof map === 'string' && isInlineSvg(map)) return parseSvgOverlay(map);
  throw new OverlayError('The map must be an area list or SVG markup');
}

export type FetchText = (url: string) => Promise<string>;

const defaultFetchText: FetchText = async (url) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new OverlayError(`Could not load the map "${url}" (HTTP ${response.status})`);
  }
  return response.text();
};

/** Resolve any form of `map` (area list, inline markup or file path) to an overlay. */
export async function loadOverlay(
  map: OverlayMap,
  fetchText: FetchText = defaultFetchText
): Promise<Overlay> {
  if (Array.isArray(map)) return areasToOverlay(map);
  if (typeof map !== 'string' || map.trim() === '') {
    throw new OverlayError('This exercise has no map');
  }
  if (isInlineSvg(map)) return parseSvgOverlay(map);
  let markup: string;
  try {
    markup = await fetchText(map.trim());
  } catch (e) {
    if (e instanceof OverlayError) throw e;
    throw new OverlayError(`Could not load the map "${map.trim()}"`);
  }
  return parseSvgOverlay(markup);
}

/** Check that the answer names a region that exists. */
export function validateOverlay(overlay: Overlay, ans: unknown): void {
  if (typeof ans !== 'string' || ans === '') {
    throw new OverlayError('The answer must be the id of a region');
  }
  if (!overlay.regions.some((r) => r.id === ans)) {
    throw new OverlayError(`The answer "${ans}" matches no region in the map`);
  }
}
