import type { StageView } from './types';

export const SANS = 'system-ui,-apple-system,Segoe UI,sans-serif';

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export interface TextOptions {
  size?: number;
  weight?: number;
  color?: string;
  align?: 'left' | 'center' | 'right';
  alpha?: number;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/**
 * Draws a frame's labels. Text never goes below `view.minText`, stays on the
 * canvas, and a label that would collide with one already drawn is dropped, so
 * draw the most important labels first. Labels under half opacity are
 * cross-fading and do not claim space.
 */
export function labeller(c: CanvasRenderingContext2D, view: StageView) {
  const used: Box[] = [];
  return (text: string, x: number, y: number, o: TextOptions = {}): boolean => {
    const alpha = o.alpha ?? 1;
    if (alpha < 0.02) return false;
    const size = Math.max(view.minText, o.size ?? 14);
    c.font = `${o.weight ?? 400} ${size}px ${SANS}`;
    const width = c.measureText(text).width;
    if (width > view.w) return false;
    const left = o.align === 'right' ? x - width : o.align === 'left' ? x : x - width / 2;
    const box = { x: clamp(left, 2, Math.max(2, view.w - width - 2)), y: y - size, w: width, h: size * 1.2 };
    if (used.some((u) => overlaps(u, box))) return false;
    if (alpha >= 0.5) used.push(box);
    c.globalAlpha = alpha;
    c.fillStyle = o.color ?? '#e9ecf5';
    c.textBaseline = 'alphabetic';
    c.fillText(text, box.x, y);
    c.globalAlpha = 1;
    return true;
  };
}

export function rect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, alpha = 1): void {
  if (alpha < 0.02) return;
  c.globalAlpha = alpha;
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
  c.globalAlpha = 1;
}

export function roundedRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  if (typeof c.roundRect === 'function') c.roundRect(x, y, w, h, r);
  else c.rect(x, y, w, h);
}

export function line(
  c: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  alpha = 1,
  width = 1.5,
): void {
  if (alpha < 0.02) return;
  c.globalAlpha = alpha;
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
  c.globalAlpha = 1;
}

export function dot(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha = 1): void {
  if (alpha < 0.02) return;
  c.globalAlpha = alpha;
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  c.globalAlpha = 1;
}

/** Ages in years as the course writes them. */
export function formatAge(age: number, zero = 'now'): string {
  if (age <= 0) return zero;
  const p = (v: number) => String(parseFloat(v.toPrecision(3)));
  if (age >= 1e9) return `${p(age / 1e9)} Ga`;
  if (age >= 1e6) return `${p(age / 1e6)} Ma`;
  if (age >= 1e3) return `${p(age / 1e3)} ka`;
  return `${p(age)} yr`;
}
