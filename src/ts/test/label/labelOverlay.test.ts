import { describe, expect, it } from 'vitest';
import {
  OverlayError,
  areasToOverlay,
  parseSvgOverlay,
} from '../../main/slidetype/types/imap/imapOverlay';
import type { Overlay, OverlayRegion } from '../../main/slidetype/types/imap/imapOverlay';
import {
  orderedRegions,
  parseTransform,
  regionBounds,
  validateLabel,
} from '../../main/slidetype/types/label/labelOverlay';

const svg = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 100">${body}</svg>`;
const rect = (id: string, x = 0) => `<rect id="${id}" x="${x}" y="0" width="10" height="10"/>`;

function region(tag: OverlayRegion['tag'], attrs: Record<string, string>): OverlayRegion {
  return { id: 'r', name: 'r', tag, attrs };
}

describe('regionBounds', () => {
  it('rect', () => {
    expect(regionBounds(region('rect', { x: '10', y: '20', width: '30', height: '40' }))).toEqual({ x: 10, y: 20, w: 30, h: 40 });
  });
  it('circle and ellipse', () => {
    expect(regionBounds(region('circle', { cx: '10', cy: '10', r: '5' }))).toEqual({ x: 5, y: 5, w: 10, h: 10 });
    expect(regionBounds(region('ellipse', { cx: '10', cy: '10', rx: '4', ry: '2' }))).toEqual({ x: 6, y: 8, w: 8, h: 4 });
  });
  it('polygon', () => {
    expect(regionBounds(region('polygon', { points: '0,0 10,0 5,8' }))).toEqual({ x: 0, y: 0, w: 10, h: 8 });
  });
  it('applies translate and scale transforms', () => {
    const r = region('rect', { x: '1', y: '1', width: '2', height: '2', transform: 'translate(10 20) scale(2)' });
    expect(regionBounds(r)).toEqual({ x: 12, y: 22, w: 4, h: 4 });
  });
  it('applies a matrix transform', () => {
    const r = region('rect', { x: '0', y: '0', width: '2', height: '2', transform: 'matrix(3 0 0 3 5 5)' });
    expect(regionBounds(r)).toEqual({ x: 5, y: 5, w: 6, h: 6 });
  });
  it('normalises a negative scale', () => {
    const r = region('rect', { x: '1', y: '1', width: '2', height: '2', transform: 'scale(-1 1)' });
    expect(regionBounds(r)).toEqual({ x: -3, y: 1, w: 2, h: 2 });
  });
  it('rejects a path, a bad polygon and a zero-area shape', () => {
    expect(() => regionBounds(region('path', { d: 'M0 0' }))).toThrow(/not a path/);
    expect(() => regionBounds(region('polygon', { points: '0,0 1,1' }))).toThrow(/invalid polygon/);
    expect(() => regionBounds(region('rect', { x: '0', y: '0', width: '0', height: '5' }))).toThrow(/no area/);
    expect(() => regionBounds(region('rect', { x: 'a', y: '0', width: '1', height: '1' }))).toThrow(/not a number/);
  });
});

describe('parseTransform', () => {
  it('treats none as identity', () => {
    expect(parseTransform(undefined)).toEqual([1, 0, 0, 1, 0, 0]);
    expect(parseTransform('  ')).toEqual([1, 0, 0, 1, 0, 0]);
  });
  it('rejects rotate, skew, garbage and wrong argument counts', () => {
    expect(() => parseTransform('rotate(45)')).toThrow(/not "rotate"/);
    expect(() => parseTransform('matrix(1 0.5 0 1 0 0)')).toThrow(/rotated or skewed/);
    expect(() => parseTransform('nonsense')).toThrow(/Unsupported/);
    expect(() => parseTransform('translate()')).toThrow(/Unsupported/);
    expect(() => parseTransform('translate(1 2 3)')).toThrow(/Unsupported/);
    expect(() => parseTransform('scale(1 2 3)')).toThrow(/Unsupported/);
    expect(() => parseTransform('matrix(1 2)')).toThrow(/Unsupported/);
    expect(() => parseTransform('translate(a)')).toThrow(/Unsupported/);
    expect(() => parseTransform('translate(1) junk')).toThrow(/Unsupported/);
  });
});

describe('validateLabel', () => {
  const good: Overlay = parseSvgOverlay(svg(rect('1') + rect('2', 20) + rect('3', 40)));

  it('accepts ids 1..N matching ans, with or without distractors', () => {
    expect(() => validateLabel(good, ['a', 'b', 'c'], undefined)).not.toThrow();
    expect(() => validateLabel(good, ['a', 'b', 'c'], ['x', 'y'])).not.toThrow();
  });

  it('accepts regions in any document order (ids decide the key)', () => {
    const shuffled = parseSvgOverlay(svg(rect('3', 40) + rect('1') + rect('2', 20)));
    expect(() => validateLabel(shuffled, ['a', 'b', 'c'], [])).not.toThrow();
    expect(orderedRegions(shuffled).map((r) => r.id)).toEqual(['1', '2', '3']);
  });

  it('rejects a region count that differs from ans', () => {
    expect(() => validateLabel(good, ['a', 'b'], [])).toThrow(/3 regions but ans has 2/);
    expect(() => validateLabel(good, ['a', 'b', 'c', 'd'], [])).toThrow(/3 regions but ans has 4/);
  });

  it('rejects ids that are not exactly 1..N', () => {
    const odd = parseSvgOverlay(svg(rect('1') + rect('2', 20) + rect('5', 40)));
    expect(() => validateLabel(odd, ['a', 'b', 'c'], [])).toThrow(/"3" is missing/);
    const named = parseSvgOverlay(svg(rect('a') + rect('b', 20)));
    expect(() => validateLabel(named, ['a', 'b'], [])).toThrow(/"1" is missing/);
  });

  it('rejects a bad ans', () => {
    expect(() => validateLabel(good, 'text', [])).toThrow(/list of label texts/);
    expect(() => validateLabel(good, [], [])).toThrow(/list of label texts/);
    expect(() => validateLabel(good, ['a', '', 'c'], [])).toThrow(/list of label texts/);
    expect(() => validateLabel(good, ['a', 2, 'c'], [])).toThrow(/list of label texts/);
  });

  it('rejects a distractor equal to an ans entry', () => {
    expect(() => validateLabel(good, ['a', 'b', 'c'], ['x', 'b'])).toThrow(/Distractor "b"/);
  });

  it('rejects malformed distractors', () => {
    expect(() => validateLabel(good, ['a', 'b', 'c'], 'x')).toThrow(/distractors must be/);
    expect(() => validateLabel(good, ['a', 'b', 'c'], [''])).toThrow(/distractors must be/);
  });

  it('rejects a region that cannot be positioned', () => {
    const withPath = parseSvgOverlay(svg(rect('1') + '<path id="2" d="M0 0 L5 5 L0 5 Z"/>'));
    expect(() => validateLabel(withPath, ['a', 'b'], [])).toThrow(OverlayError);
  });

  it('works with an area list', () => {
    const o = areasToOverlay([
      { id: '1', shape: 'rect', coords: [0, 0, 5, 5] },
      { id: '2', shape: 'circle', coords: [20, 20, 5] },
    ]);
    expect(() => validateLabel(o, ['a', 'b'], [])).not.toThrow();
  });
});
