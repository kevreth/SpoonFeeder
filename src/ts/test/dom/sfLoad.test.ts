import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { sfLoad } from '../../main/dom/sfLoad';

function mockFetch(body: string, ok = true) {
  const fn = vi.fn().mockResolvedValue({ ok, text: async () => body });
  vi.stubGlobal('fetch', fn);
  return fn;
}

beforeEach(() => {
  document.body.innerHTML = '<div id="t"></div>';
});
afterEach(() => {
  vi.unstubAllGlobals();
});

it('injects the fetched fragment into the target element', async () => {
  const fetchFn = mockFetch('<table><tr><td>x</td></tr></table>');
  await sfLoad('#t', 'src/courses/c/x.html');
  expect(fetchFn).toHaveBeenCalledWith('src/courses/c/x.html');
  expect(document.querySelector('#t td')?.textContent).toBe('x');
});

it('is a no-op when the target element is missing', async () => {
  mockFetch('<p>hi</p>');
  await expect(sfLoad('#absent', 'x.html')).resolves.toBeUndefined();
  expect(document.body.innerHTML).toBe('<div id="t"></div>');
});

it('injects nothing on a non-2xx response', async () => {
  mockFetch('<h1>404</h1>', false);
  await sfLoad('#t', 'x.html');
  expect(document.querySelector('#t')?.innerHTML).toBe('');
});

it('does not reject when the request fails', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
  await expect(sfLoad('#t', 'x.html')).resolves.toBeUndefined();
  expect(document.querySelector('#t')?.innerHTML).toBe('');
});

it('re-creates scripts in the fragment so the browser executes them', async () => {
  // innerHTML-inserted scripts are inert; jsdom does not run scripts either, so
  // assert on the re-created element (attributes and text preserved).
  mockFetch('<p></p><script type="text/x-test" data-k="v">var a = 1;</script>');
  const create = vi.spyOn(document, 'createElement');
  await sfLoad('#t', 'x.html');
  expect(create).toHaveBeenCalledWith('script');
  const script = document.querySelector('#t script');
  expect(script?.textContent).toBe('var a = 1;');
  expect(script?.getAttribute('type')).toBe('text/x-test');
  expect(script?.getAttribute('data-k')).toBe('v');
  create.mockRestore();
});

it('lets callers chain a callback after the fragment is present', async () => {
  mockFetch('<span id="s">ok</span>');
  const seen: (string | null | undefined)[] = [];
  await sfLoad('#t', 'x.html').then(() =>
    seen.push(document.querySelector('#s')?.textContent),
  );
  expect(seen).toEqual(['ok']);
});
