/**
 * Give each `data-say` span the same words for screen readers that the app
 * narrator speaks (PRD-017). `role` makes `aria-label` reliable and stops the
 * visible text being read as well: `math` for formulas, `img` for the rest.
 */
export function applySpokenForms(root: ParentNode): void {
  root.querySelectorAll<HTMLElement>('[data-say]').forEach((el) => {
    const isMath = el.matches('.math, .arithmatex, .stem') || /\$|\\\(|\\\[/.test(el.textContent ?? '');
    el.setAttribute('role', isMath ? 'math' : 'img');
    el.setAttribute('aria-label', el.getAttribute('data-say') ?? '');
  });
}
