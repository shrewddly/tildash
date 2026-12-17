"""Пакетный синтез крымскотатарских аудиозаписей моделью Piper (crh_sevil).

Вспомогательный скрипт для разработчика: запускается из scripts/generate-audio.mjs.
Требует пакет piper-tts и ffmpeg в PATH. На вход получает JSON со списком
{"key": "...", "text": "..."} и раскладывает mp3 в каталог out_dir.
"""

import json
import os
import shutil
import subprocess
import sys
import tempfile
import wave

from piper_tts import PiperVoice


def main() -> int:
    if len(sys.argv) < 4:
        print("usage: piper_batch.py MODEL JOBS_JSON OUT_DIR", file=sys.stderr)
        return 2
    model_path, jobs_path, out_dir = sys.argv[1:4]
    ffmpeg = os.environ.get("FFMPEG", "ffmpeg")

    with open(jobs_path, encoding="utf-8") as f:
        jobs = json.load(f)
    os.makedirs(out_dir, exist_ok=True)

    voice = PiperVoice.load(model_path)
    # Снимаем тишину в начале и конце, выравниваем громкость и кодируем в mp3.
    audio_filter = (
        "silenceremove=start_periods=1:start_duration=0:start_threshold=-50dB,"
        "areverse,"
        "silenceremove=start_periods=1:start_duration=0:start_threshold=-50dB,"
        "areverse,"
        "loudnorm=I=-16:TP=-1.5:LRA=11,"
        "apad=pad_dur=0.05"
    )

    tmp = tempfile.mkdtemp(prefix="tildash-tts-")
    try:
        for i, job in enumerate(jobs):
            wav = os.path.join(tmp, f"{i}.wav")
            with wave.open(wav, "wb") as wf:
                voice.synthesize_wav(job["text"], wf)
            mp3 = os.path.join(out_dir, f"{job['key']}.mp3")
            subprocess.run(
                [
                    ffmpeg,
                    "-y",
                    "-hide_banner",
                    "-loglevel",
                    "error",
                    "-i",
                    wav,
                    "-af",
                    audio_filter,
                    "-ar",
                    "22050",
                    "-ac",
                    "1",
                    "-codec:a",
                    "libmp3lame",
                    "-b:a",
                    "32k",
                    "-map_metadata",
                    "-1",
                    mp3,
                ],
                check=True,
            )
            os.remove(wav)
            if (i + 1) % 100 == 0 or i + 1 == len(jobs):
                print(f"  синтезировано {i + 1} из {len(jobs)}", flush=True)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
