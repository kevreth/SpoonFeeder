"""Add word timings to a voice pack's manifest (PRD-023).

Each clip is force-aligned with its spoken text, and the times are mapped back
to the words as written on screen. manifest["words"][text] is a list of
[from, to, start, end]: character offsets into the text and seconds into the clip.
"""

import difflib
import json
import re
import sys
from pathlib import Path

ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()


def number_words(n: int) -> str:
    if n < 20:
        return ONES[n]
    if n < 100:
        return TENS[n // 10] + (" " + ONES[n % 10] if n % 10 else "")
    for size, name in ((10**9, "billion"), (10**6, "million"), (1000, "thousand"), (100, "hundred")):
        if n >= size:
            rest = n % size
            return f"{number_words(n // size)} {name}" + (f" {number_words(rest)}" if rest else "")
    return str(n)


def letters(token: str) -> str:
    """The token as the aligner can hear it: capital letters and apostrophes."""

    def spell(match: re.Match) -> str:
        whole, _, decimals = match.group().replace(",", "").partition(".")
        words = number_words(int(whole))
        if decimals:
            words += " point " + " ".join(ONES[int(d)] for d in decimals)
        return f" {words} "

    token = re.sub(r"\d[\d,]*(\.\d+)?", spell, token)
    return re.sub(r"[^A-Z']", "", token.upper())


def tokens(text: str) -> list[tuple[str, int, int]]:
    return [(m.group(), m.start(), m.end()) for m in re.finditer(r"\S+", text)]


def written_times(written: str, spoken: str, times: list[tuple[float, float] | None]) -> list[list]:
    """Give each written word the time of the spoken word(s) it became."""
    a = tokens(written)
    b = tokens(spoken)
    key = lambda items: [re.sub(r"\W", "", t[0]).lower() for t in items]
    out = []
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(a=key(a), b=key(b), autojunk=False).get_opcodes():
        if tag == "equal":
            groups = [([a[i1 + k]], [times[j1 + k]]) for k in range(i2 - i1)]
        else:
            # "13.8 Ga" became "13.8 billion years ago": mark the written run as one.
            groups = [(a[i1:i2], times[j1:j2])]
        for words, spans in groups:
            heard = [s for s in spans if s]
            if words and heard:
                out.append([words[0][1], words[-1][2], round(heard[0][0], 3), round(heard[-1][1], 3)])
    return out


def main(course: str) -> None:
    import soundfile as sf
    import torch
    import torchaudio

    pack = Path("voice-packs") / course
    manifest = json.loads((pack / "manifest.json").read_text())
    say = {e["text"]: e["say"] for e in json.loads((pack / "utterances.json").read_text())}
    bundle = torchaudio.pipelines.WAV2VEC2_ASR_BASE_960H
    model = bundle.get_model()
    index = {label: i for i, label in enumerate(bundle.get_labels())}

    words = {}
    for text, name in manifest["clips"].items():
        wave, rate = sf.read(pack / name, dtype="float32")
        audio = torchaudio.functional.resample(torch.from_numpy(wave).unsqueeze(0), rate, bundle.sample_rate)
        with torch.inference_mode():
            emission = torch.log_softmax(model(audio)[0], dim=-1)
        spoken = [letters(t[0]) for t in tokens(say[text])]
        target = [index[c] for c in "".join(spoken)]
        if not target or len(target) > emission.shape[1]:
            continue
        path, scores = torchaudio.functional.forced_align(emission, torch.tensor([target]), blank=0)
        spans = torchaudio.functional.merge_tokens(path[0], scores[0].exp())
        seconds = audio.shape[1] / bundle.sample_rate / emission.shape[1]
        times, at = [], 0
        for word in spoken:
            part = spans[at : at + len(word)]
            at += len(word)
            times.append((part[0].start * seconds, part[-1].end * seconds) if part else None)
        words[text] = written_times(text, say[text], times)
        score = sum(s.score for s in spans) / len(spans)
        if score < 0.5:
            print(f"low confidence {score:.2f}: {say[text][:70]}")

    manifest["words"] = words
    (pack / "manifest.json").write_text(json.dumps(manifest, indent=1))
    print(f"word timings for {len(words)} of {len(manifest['clips'])} clips")


if __name__ == "__main__":
    main(sys.argv[1])
