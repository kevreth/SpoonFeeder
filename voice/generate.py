"""Generate a course voice pack with Qwen3-TTS (PRD-023).

Reads voice-packs/<course>/utterances.json and writes one MP3 per entry plus
manifest.json. Clips are named by a hash of model, narrator and spoken text, so
a rerun makes only what changed or is missing.
"""

import hashlib
import json
import sys
import time
from pathlib import Path

MODEL = "Qwen/Qwen3-TTS-12Hz-1.7B-Base"
NARRATOR = Path(__file__).parent / "narrators" / "us-female-adult"


def clip_name(say: str) -> str:
    key = f"{MODEL}\n{NARRATOR.name}\n{say}".encode()
    return hashlib.sha256(key).hexdigest()[:16] + ".mp3"


def main(course: str) -> None:
    pack = Path("voice-packs") / course
    entries = json.loads((pack / "utterances.json").read_text())
    clips = {e["text"]: clip_name(e["say"]) for e in entries}
    todo = [e for e in entries if not (pack / clips[e["text"]]).exists()]
    print(f"{len(entries)} clips, {len(todo)} to generate", flush=True)

    if todo:
        import soundfile as sf
        import torch
        from qwen_tts import Qwen3TTSModel

        model = Qwen3TTSModel.from_pretrained(MODEL, device_map="cpu", dtype=torch.float32)
        prompt = model.create_voice_clone_prompt(
            ref_audio=str(NARRATOR / "reference.wav"),
            ref_text=(NARRATOR / "reference.txt").read_text().strip(),
        )
        for i, entry in enumerate(todo, 1):
            start = time.time()
            torch.manual_seed(1)
            # Cap the length (12 tokens a second) so a runaway clip cannot take hours.
            wavs, rate = model.generate_voice_clone(
                text=entry["say"],
                language="English",
                voice_clone_prompt=prompt,
                max_new_tokens=100 + 2 * len(entry["say"]),
            )
            target = pack / clips[entry["text"]]
            part = target.with_suffix(".part")
            sf.write(part, wavs[0], rate, format="MP3")
            part.rename(target)
            seconds = len(wavs[0]) / rate
            print(f"{i}/{len(todo)} {seconds:.1f}s audio in {time.time() - start:.0f}s: {entry['say'][:60]}", flush=True)

    done = {text: name for text, name in clips.items() if (pack / name).exists()}
    for old in pack.glob("*.mp3"):
        if old.name not in clips.values():
            old.unlink()
    manifest = {"model": MODEL, "narrator": NARRATOR.name, "clips": done}
    (pack / "manifest.json").write_text(json.dumps(manifest, indent=1))


if __name__ == "__main__":
    main(sys.argv[1])
