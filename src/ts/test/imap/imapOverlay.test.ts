import { describe, it, expect, vi } from 'vitest';
import {
  areasToOverlay,
  isInlineSvg,
  loadOverlay,
  OverlayError,
  parseOverlay,
  parseSvgOverlay,
  validateOverlay,
} from '../../main/slidetype/types/imap/imapOverlay';

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50">
  <rect id="blue" x="0" y="0" width="50" height="50"/>
  <rect id="yellow" x="50" y="0" width="50" height="50"/>
</svg>`;

describe('isInlineSvg', () => {
  it('recognises markup, including leading whitespace, and rejects paths', () => {
    expect(isInlineSvg('<svg/>')).toBe(true);
    expect(isInlineSvg('\n  <svg/>')).toBe(true);
    expect(isInlineSvg('src/courses/test/imap.map.svg')).toBe(false);
  });
});

describe('parseSvgOverlay', () => {
  it('reads regions and the viewBox', () => {
    const o = parseSvgOverlay(SVG);
    expect(o.viewBox).toBe('0 0 100 50');
    expect(o.regions.map((r) => r.id)).toEqual(['blue', 'yellow']);
    expect(o.regions[0]).toEqual({
      id: 'blue',
      name: 'blue',
      tag: 'rect',
      attrs: { x: '0', y: '0', width: '50', height: '50' },
    });
  });

  it('falls back to width and height when there is no viewBox', () => {
    const o = parseSvgOverlay(
      '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="80"><circle id="a" cx="1" cy="2" r="3"/></svg>'
    );
    expect(o.viewBox).toBe('0 0 200 80');
  });

  it('supports rect, circle, ellipse, polygon and path', () => {
    const o = parseSvgOverlay(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">
      <rect id="r" x="1" y="1" width="2" height="2" rx="1"/>
      <circle id="c" cx="5" cy="5" r="2"/>
      <ellipse id="e" cx="5" cy="5" rx="2" ry="1"/>
      <polygon id="p" points="0,0 5,0 5,5"/>
      <path id="d" d="M0 0 L5 5 L0 5 Z"/>
    </svg>`);
    expect(o.regions.map((r) => r.tag)).toEqual(['rect', 'circle', 'ellipse', 'polygon', 'path']);
    expect(o.regions[3]!.attrs).toEqual({ points: '0,0 5,0 5,5' });
    expect(o.regions[4]!.attrs).toEqual({ d: 'M0 0 L5 5 L0 5 Z' });
  });

  it('ignores shapes without an id (decoration)', () => {
    const o = parseSvgOverlay(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">
      <rect x="0" y="0" width="10" height="10"/>
      <rect id="hit" x="0" y="0" width="5" height="5"/>
    </svg>`);
    expect(o.regions.map((r) => r.id)).toEqual(['hit']);
  });

  it('composes ancestor transforms, outermost first', () => {
    const o = parseSvgOverlay(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">
      <g transform="translate(5 5)"><g transform="scale(2)">
        <rect id="a" x="0" y="0" width="1" height="1" transform="rotate(10)"/>
      </g></g>
    </svg>`);
    expect(o.regions[0]!.attrs['transform']).toBe('translate(5 5) scale(2) rotate(10)');
  });

  it('names a region from aria-label, then <title>, then its id', () => {
    const o = parseSvgOverlay(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">
      <rect id="a" aria-label="Alpha" x="0" y="0" width="1" height="1"/>
      <rect id="b" x="0" y="0" width="1" height="1"><title>Bravo</title></rect>
      <rect id="c" x="0" y="0" width="1" height="1"/>
    </svg>`);
    expect(o.regions.map((r) => r.name)).toEqual(['Alpha', 'Bravo', 'c']);
  });

  it('drops attributes that are not geometry (style, handlers, links)', () => {
    const o = parseSvgOverlay(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">
      <rect id="a" x="0" y="0" width="1" height="1" style="fill:red" class="x" onclick="alert(1)" fill="red"/>
    </svg>`);
    expect(Object.keys(o.regions[0]!.attrs).sort()).toEqual(['height', 'width', 'x', 'y']);
  });

  it('rejects duplicate ids', () => {
    expect(() =>
      parseSvgOverlay(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1">
        <rect id="a" x="0" y="0" width="1" height="1"/><rect id="a" x="0" y="0" width="1" height="1"/></svg>`)
    ).toThrow(/Duplicate region id "a"/);
  });

  it('rejects an overlay with no regions', () => {
    expect(() =>
      parseSvgOverlay('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect x="0" y="0" width="1" height="1"/></svg>')
    ).toThrow(/no regions/);
  });

  it('rejects invalid markup and non-SVG documents', () => {
    expect(() => parseSvgOverlay('<svg><rect></svg>')).toThrow(OverlayError);
    expect(() => parseSvgOverlay('<html xmlns="http://www.w3.org/1999/xhtml"/>')).toThrow(OverlayError);
  });

  it('requires a usable coordinate space', () => {
    const body = '<rect id="a" x="0" y="0" width="1" height="1"/>';
    expect(() => parseSvgOverlay(`<svg xmlns="http://www.w3.org/2000/svg">${body}</svg>`)).toThrow(
      /viewBox/
    );
    expect(() =>
      parseSvgOverlay(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 0 10">${body}</svg>`)
    ).toThrow(/not valid/);
    expect(() =>
      parseSvgOverlay(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="a b c d">${body}</svg>`)
    ).toThrow(/not valid/);
  });
});

describe('areasToOverlay', () => {
  it('converts a rect, normalising reversed corners', () => {
    const o = areasToOverlay([{ id: 'a', shape: 'rect', coords: [50, 40, 10, 20] }]);
    expect(o.viewBox).toBeNull();
    expect(o.regions[0]).toEqual({
      id: 'a',
      name: 'a',
      tag: 'rect',
      attrs: { x: '10', y: '20', width: '40', height: '20' },
    });
  });

  it('converts a circle', () => {
    const o = areasToOverlay([{ id: 'a', shape: 'circle', coords: [10, 20, 5] }]);
    expect(o.regions[0]).toMatchObject({ tag: 'circle', attrs: { cx: '10', cy: '20', r: '5' } });
  });

  it('converts a poly, accepting poly and polygon', () => {
    const a = areasToOverlay([{ id: 'a', shape: 'poly', coords: [0, 0, 10, 0, 10, 10] }]);
    const b = areasToOverlay([{ id: 'a', shape: 'POLYGON', coords: [0, 0, 10, 0, 10, 10] }]);
    expect(a.regions[0]!.attrs).toEqual({ points: '0,0 10,0 10,10' });
    expect(b.regions[0]!.tag).toBe('polygon');
  });

  it('accepts HTML-style comma-separated coords and a custom name', () => {
    const o = areasToOverlay([{ id: 'a', shape: 'rect', coords: '0, 0, 10, 20', name: 'Top left' }]);
    expect(o.regions[0]).toMatchObject({ name: 'Top left', attrs: { width: '10', height: '20' } });
  });

  it.each([
    ['unknown shape', [{ id: 'a', shape: 'star', coords: [1, 2, 3] }], /unknown shape/],
    ['rect with the wrong count', [{ id: 'a', shape: 'rect', coords: [1, 2, 3] }], /4 coords/],
    ['zero-size rect', [{ id: 'a', shape: 'rect', coords: [1, 1, 1, 5] }], /no area/],
    ['circle with the wrong count', [{ id: 'a', shape: 'circle', coords: [1, 2] }], /3 coords/],
    ['circle with a non-positive radius', [{ id: 'a', shape: 'circle', coords: [1, 2, 0] }], /positive/],
    ['poly with too few points', [{ id: 'a', shape: 'poly', coords: [1, 2, 3, 4] }], /at least 3 points/],
    ['poly with an odd count', [{ id: 'a', shape: 'poly', coords: [1, 2, 3, 4, 5, 6, 7] }], /even number/],
    ['non-numeric coords', [{ id: 'a', shape: 'rect', coords: [1, 2, 'x', 4] as unknown as number[] }], /must be numbers/],
    ['coords of the wrong type', [{ id: 'a', shape: 'rect', coords: 5 as unknown as number[] }], /4 coords/],
    ['missing id', [{ id: '', shape: 'rect', coords: [0, 0, 1, 1] }], /non-empty id/],
    ['a non-object area', [null as unknown as never], /must be an object/],
    ['duplicate ids', [
      { id: 'a', shape: 'rect', coords: [0, 0, 1, 1] },
      { id: 'a', shape: 'rect', coords: [2, 2, 3, 3] },
    ], /Duplicate region id/],
  ])('rejects %s', (_label, areas, message) => {
    expect(() => areasToOverlay(areas as never)).toThrow(message);
  });

  it('rejects an empty list', () => {
    expect(() => areasToOverlay([])).toThrow(/at least one area/);
  });
});

describe('parseOverlay', () => {
  it('handles areas and inline markup', () => {
    expect(parseOverlay([{ id: 'a', shape: 'rect', coords: [0, 0, 1, 1] }]).regions).toHaveLength(1);
    expect(parseOverlay(SVG).regions).toHaveLength(2);
  });

  it('rejects a file path, which needs loadOverlay', () => {
    expect(() => parseOverlay('some/file.svg')).toThrow(/area list or SVG markup/);
  });
});

describe('loadOverlay', () => {
  it('returns an area list without fetching', async () => {
    const fetchText = vi.fn();
    const o = await loadOverlay([{ id: 'a', shape: 'rect', coords: [0, 0, 1, 1] }], fetchText);
    expect(o.regions).toHaveLength(1);
    expect(fetchText).not.toHaveBeenCalled();
  });

  it('parses inline markup without fetching', async () => {
    const fetchText = vi.fn();
    expect((await loadOverlay(SVG, fetchText)).regions).toHaveLength(2);
    expect(fetchText).not.toHaveBeenCalled();
  });

  it('fetches a file path (trimmed) and parses it', async () => {
    const fetchText = vi.fn().mockResolvedValue(SVG);
    const o = await loadOverlay('  src/courses/test/imap.map.svg ', fetchText);
    expect(fetchText).toHaveBeenCalledWith('src/courses/test/imap.map.svg');
    expect(o.regions.map((r) => r.id)).toEqual(['blue', 'yellow']);
  });

  it('turns a failed fetch into an OverlayError that names the file', async () => {
    const fetchText = vi.fn().mockRejectedValue(new Error('network'));
    await expect(loadOverlay('missing.svg', fetchText)).rejects.toThrow(/Could not load the map "missing.svg"/);
  });

  it('passes an OverlayError from the fetcher through unchanged', async () => {
    const fetchText = vi.fn().mockRejectedValue(new OverlayError('HTTP 404'));
    await expect(loadOverlay('missing.svg', fetchText)).rejects.toThrow('HTTP 404');
  });

  it('rejects a missing or empty map', async () => {
    await expect(loadOverlay('')).rejects.toThrow(/no map/);
    await expect(loadOverlay(undefined as unknown as string)).rejects.toThrow(/no map/);
  });

  it('uses the global fetch by default, and reports an HTTP error', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('nope', { status: 404 }))
      .mockResolvedValueOnce(new Response(SVG, { status: 200 }));
    await expect(loadOverlay('a.svg')).rejects.toThrow(/HTTP 404/);
    expect((await loadOverlay('b.svg')).regions).toHaveLength(2);
    fetchSpy.mockRestore();
  });
});

describe('validateOverlay', () => {
  const overlay = parseSvgOverlay(SVG);

  it('accepts an answer that names a region', () => {
    expect(() => validateOverlay(overlay, 'blue')).not.toThrow();
  });

  it('rejects an answer that matches no region', () => {
    expect(() => validateOverlay(overlay, 'green')).toThrow(/matches no region/);
  });

  it('rejects an empty or non-string answer', () => {
    expect(() => validateOverlay(overlay, '')).toThrow(/id of a region/);
    expect(() => validateOverlay(overlay, ['blue'])).toThrow(/id of a region/);
  });
});
