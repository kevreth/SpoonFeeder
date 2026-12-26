/** Finds text of ours that also appears in a source we may not copy (PRD-025). */
export interface CopiedRun {
  run: string;
  source: string;
}

const words = (text: string) => text.toLowerCase().match(/[a-z0-9]+/g) ?? [];

/** Every run of at least `length` words of ours found in a source. */
export function copiedRuns(texts: string[], sources: { name: string; text: string }[], length = 8): CopiedRun[] {
  const ours = texts.map(words);
  const gram = (list: string[], at: number) => list.slice(at, at + length).join(' ');
  const wanted = new Set<string>();
  for (const list of ours) for (let i = 0; i + length <= list.length; i++) wanted.add(gram(list, i));

  const found = new Map<string, string>();
  for (const source of sources) {
    const list = words(source.text);
    for (let i = 0; i + length <= list.length; i++) {
      const g = gram(list, i);
      if (wanted.has(g) && !found.has(g)) found.set(g, source.name);
    }
  }

  const runs: CopiedRun[] = [];
  for (const list of ours) {
    let i = 0;
    while (i + length <= list.length) {
      const source = found.get(gram(list, i));
      if (source === undefined) {
        i++;
        continue;
      }
      let end = i + 1;
      while (end + length <= list.length && found.has(gram(list, end))) end++;
      runs.push({ run: list.slice(i, end + length - 1).join(' '), source });
      i = end + length - 1;
    }
  }
  return runs;
}

export interface SimilarSentence {
  ours: string;
  theirs: string;
  source: string;
  /** Shared words as a share of both sentences, 0 to 1. */
  score: number;
}

const sentences = (text: string) =>
  text
    .split(/(?<=[.?!:;])\s+|\n+/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => words(s).length >= 5);

const wordSet = (text: string) => new Set(words(text).filter((w) => w.length > 2));

/**
 * For each sentence of ours, the source sentence sharing most of its words,
 * most alike first. The copy check finds runs of identical words; this finds
 * close paraphrase, which a person then reads (PRD-027).
 */
export function similarSentences(
  texts: string[],
  sources: { name: string; text: string }[],
  { top = 200, least = 0.5 }: { top?: number; least?: number } = {},
): SimilarSentence[] {
  const theirs = sources.flatMap((s) => sentences(s.text).map((text) => ({ text, source: s.name, words: wordSet(text) })));
  const index = new Map<string, number[]>();
  theirs.forEach((t, i) => t.words.forEach((w) => index.set(w, [...(index.get(w) ?? []), i])));
  // A word in a twentieth of the sentences says little about which one matches.
  const common = Math.max(50, theirs.length / 20);

  const found: SimilarSentence[] = [];
  for (const ours of texts.flatMap(sentences)) {
    const mine = wordSet(ours);
    const shared = new Map<number, number>();
    for (const w of mine) {
      const posting = index.get(w);
      if (posting && posting.length <= common) for (const i of posting) shared.set(i, (shared.get(i) ?? 0) + 1);
    }
    let best: SimilarSentence | undefined;
    for (const [i, n] of shared) {
      const score = (2 * n) / (mine.size + theirs[i].words.size);
      if (!best || score > best.score) best = { ours, theirs: theirs[i].text, source: theirs[i].source, score };
    }
    if (best && best.score >= least) found.push(best);
  }
  return found.sort((a, b) => b.score - a.score).slice(0, top);
}
