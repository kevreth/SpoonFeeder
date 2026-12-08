/**
 * What the voice is asked to say for a segment (PRD-023). Only generation uses
 * this; clips are looked up by the written segment text.
 */
const UNITS: Record<string, string> = { Ga: 'billion', Ma: 'million', ka: 'thousand' };
const NUMBERS = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

export function pronounce(text: string): string {
  const option = /^(\d+)\.$/.exec(text);
  if (option) return `${NUMBERS[Number(option[1]) - 1] ?? option[1]}.`;
  return text
    .replace(/(\d)\s*(Ga|Ma|ka)\b(\s+after\b)?/g, (_m, d: string, u: string, after?: string) =>
      `${d} ${UNITS[u]} years${after ?? ' ago'}`,
    )
    // A bare abbreviation (or the wrong-answer "8Ka") is read as letters.
    .replace(/(\d)\s*Ka\b/g, '$1 K a')
    .replace(/\b(ka|Ma|Ga)\b/g, (u) => `${u[0]?.toUpperCase()} a`)
    .replace(/\(\d+\)/g, 'blank')
    .replace(/:\./g, '.');
}
