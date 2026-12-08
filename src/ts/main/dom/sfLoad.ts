/**
 * Framework-free replacement for the jQuery `$(selector).load(url)` pattern
 * used by course content (PRD-002).
 *
 * Course YAML and generated `html=<file>` slides embed
 * `<script>sfLoad('#id', 'path.html')</script>`; the boot file
 * `src/boot/sfLoad.ts` exposes this function as `window.sfLoad`.
 *
 * Behaviour matches jQuery's `.load()`: nothing is injected if the request
 * fails or returns a non-2xx status, a missing target element is a no-op, and
 * `<script>` elements in the loaded fragment are executed.
 */

/** `v-html` and `innerHTML` do not run scripts; re-create each so it runs. */
export function activateScripts(root: HTMLElement): void {
  root.querySelectorAll('script').forEach((old) => {
    const script = document.createElement('script');
    for (const attr of Array.from(old.attributes))
      script.setAttribute(attr.name, attr.value);
    script.textContent = old.textContent;
    old.replaceWith(script);
  });
}

/**
 * Fetch an HTML fragment and place it in the first element matching
 * `selector`. Resolves once the fragment is in the DOM (or immediately if
 * nothing could be loaded), so callers may chain `.then(callback)`. Never
 * rejects: failures are swallowed, as with jQuery's `.load()`.
 */
export function sfLoad(selector: string, url: string): Promise<void> {
  return fetch(url)
    .then((response) => (response.ok ? response.text() : null))
    .then((html) => {
      if (html === null) return;
      const el = document.querySelector<HTMLElement>(selector);
      if (!el) return;
      el.innerHTML = html;
      activateScripts(el);
    })
    .catch(() => undefined);
}
