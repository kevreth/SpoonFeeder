import { describe, expect, it } from 'vitest';
import { applySpokenForms } from '../../main/narration';

describe('applySpokenForms (PRD-017)', () => {
  const render = (html: string) => {
    const d = document.createElement('div');
    d.innerHTML = html;
    applySpokenForms(d);
    return d.querySelector('span') as HTMLElement;
  };
  it('names a formula with role math', () => {
    const el = render('<span data-say="x squared">$x^2$</span>');
    expect(el.getAttribute('role')).toBe('math');
    expect(el.getAttribute('aria-label')).toBe('x squared');
  });
  it('uses role img for other marked spans', () => {
    expect(render('<span data-say="not equal">!=</span>').getAttribute('role')).toBe('img');
  });
  it('leaves unmarked spans alone', () => {
    expect(render('<span>plain</span>').hasAttribute('role')).toBe(false);
  });
});
