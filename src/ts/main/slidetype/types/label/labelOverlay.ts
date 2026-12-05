import type { Overlay, OverlayRegion } from '../imap/imapOverlay';
import { OverlayError } from '../imap/imapOverlay';

/**
 * Label-exercise rules on top of the shared overlay (PRD-011, ADR-029):
 * blanks are the overlay regions, numbered 1..N, and `ans[k-1]` answers
 * region `k`. A blank is drawn as an HTML box over the region's bounding box,
 * so regions must be a simple shape with an axis-aligned transform.
 */

export interface Bounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

type Matrix = [number, number, number, number, number, number]; // a b c d e f

const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

function multiply(m: Matrix, n: Matrix): Matrix {
  return [
    m[0] * n[0] + m[2] * n[1],
    m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4],
    m[1] * n[4] + m[3] * n[5] + m[5],
  ];
}

function args(text: string): number[] {
  return text
    .split(/[\s,]+/)
    .filter((p) => p !== '')
    .map(Number);
}

/** Parse a transform list of translate/scale/matrix. Anything else is rejected. */
export function parseTransform(transform: string | undefined): Matrix {
  if (transform === undefined || transform.trim() === '') return IDENTITY;
  let m: Matrix = IDENTITY;
  const re = /([a-zA-Z]+)\s*\(([^)]*)\)/g;
  let consumed = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(transform)) !== null) {
    consumed += match[0].length;
    const a = args(match[2] ?? '');
    if (a.some((n) => !Number.isFinite(n))) {
      throw new OverlayError(`Unsupported transform "${transform}"`);
    }
    let t: Matrix;
    switch (match[1]) {
      case 'translate':
        if (a.length < 1 || a.length > 2) throw new OverlayError(`Unsupported transform "${transform}"`);
        t = [1, 0, 0, 1, a[0]!, a[1] ?? 0];
        break;
      case 'scale':
        if (a.length < 1 || a.length > 2) throw new OverlayError(`Unsupported transform "${transform}"`);
        t = [a[0]!, 0, 0, a[1] ?? a[0]!, 0, 0];
        break;
      case 'matrix':
        if (a.length !== 6) throw new OverlayError(`Unsupported transform "${transform}"`);
        t = a as Matrix;
        break;
      default:
        throw new OverlayError(
          `Label blanks support translate, scale and matrix transforms, not "${match[1]}"`
        );
    }
    m = multiply(m, t);
  }
  if (consumed === 0 || transform.replace(re, '').trim() !== '') {
    throw new OverlayError(`Unsupported transform "${transform}"`);
  }
  // Rotation or skew would make the bounding box a poor stand-in for the shape.
  if (Math.abs(m[1]) > 1e-9 || Math.abs(m[2]) > 1e-9) {
    throw new OverlayError('Label blanks cannot be rotated or skewed');
  }
  return m;
}

function numAttr(region: OverlayRegion, name: string): number {
  const n = Number(region.attrs[name] ?? 0);
  if (!Number.isFinite(n)) {
    throw new OverlayError(`Region "${region.id}": ${name} is not a number`);
  }
  return n;
}

function rawBounds(region: OverlayRegion): Bounds {
  switch (region.tag) {
    case 'rect':
      return { x: numAttr(region, 'x'), y: numAttr(region, 'y'), w: numAttr(region, 'width'), h: numAttr(region, 'height') };
    case 'circle': {
      const r = numAttr(region, 'r');
      return { x: numAttr(region, 'cx') - r, y: numAttr(region, 'cy') - r, w: 2 * r, h: 2 * r };
    }
    case 'ellipse': {
      const rx = numAttr(region, 'rx');
      const ry = numAttr(region, 'ry');
      return { x: numAttr(region, 'cx') - rx, y: numAttr(region, 'cy') - ry, w: 2 * rx, h: 2 * ry };
    }
    case 'polygon': {
      const nums = (region.attrs['points'] ?? '').split(/[\s,]+/).filter((p) => p !== '').map(Number);
      if (nums.length < 6 || nums.length % 2 !== 0 || nums.some((n) => !Number.isFinite(n))) {
        throw new OverlayError(`Region "${region.id}": invalid polygon points`);
      }
      const xs = nums.filter((_, i) => i % 2 === 0);
      const ys = nums.filter((_, i) => i % 2 === 1);
      const x = Math.min(...xs);
      const y = Math.min(...ys);
      return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
    }
    default:
      throw new OverlayError(
        `Region "${region.id}": label blanks must be a rect, circle, ellipse or polygon, not a ${region.tag}`
      );
  }
}

/** Bounding box of a region in overlay coordinates, with its transform applied. */
export function regionBounds(region: OverlayRegion): Bounds {
  const b = rawBounds(region);
  const m = parseTransform(region.attrs['transform']);
  const x1 = m[0] * b.x + m[4];
  const x2 = m[0] * (b.x + b.w) + m[4];
  const y1 = m[3] * b.y + m[5];
  const y2 = m[3] * (b.y + b.h) + m[5];
  const out = { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) };
  if (!(out.w > 0 && out.h > 0)) {
    throw new OverlayError(`Region "${region.id}" has no area`);
  }
  return out;
}

/**
 * Validate a label slide against its overlay: region ids are exactly 1..N with
 * N = ans.length, every region has usable geometry, and no distractor equals a
 * correct label.
 */
export function validateLabel(overlay: Overlay, ans: unknown, distractors: unknown): void {
  if (!Array.isArray(ans) || ans.length === 0 || ans.some((a) => typeof a !== 'string' || a === '')) {
    throw new OverlayError('ans must be a list of label texts, one per blank');
  }
  const n = ans.length;
  if (overlay.regions.length !== n) {
    throw new OverlayError(
      `The map has ${overlay.regions.length} regions but ans has ${n} labels`
    );
  }
  const ids = new Set(overlay.regions.map((r) => r.id));
  for (let k = 1; k <= n; k++) {
    if (!ids.has(String(k))) {
      throw new OverlayError(`Region ids must be exactly 1 to ${n}; "${k}" is missing`);
    }
  }
  overlay.regions.forEach((r) => regionBounds(r));
  if (distractors !== undefined) {
    if (!Array.isArray(distractors) || distractors.some((d) => typeof d !== 'string' || d === '')) {
      throw new OverlayError('distractors must be a list of label texts');
    }
    const clash = (distractors as string[]).find((d) => (ans as string[]).includes(d));
    if (clash !== undefined) {
      throw new OverlayError(`Distractor "${clash}" is also a correct label`);
    }
  }
}

/** Regions in blank order: region "1" first. Call only after validateLabel. */
export function orderedRegions(overlay: Overlay): OverlayRegion[] {
  return [...overlay.regions].sort((a, b) => Number(a.id) - Number(b.id));
}
