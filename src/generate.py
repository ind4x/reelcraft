from __future__ import annotations

import argparse
import json
import re
import subprocess
from pathlib import Path

from dotenv import load_dotenv

from .gemini_client import (
    concat_and_normalize_audio,
    generate_repo_script,
    generate_system_design_script,
    synthesize_tts,
)
from .github_fetcher import fetch_repo_context

ROOT_DIR = Path(__file__).resolve().parent.parent
OUTPUT_DIR = ROOT_DIR / "output"
RENDERER_DIR = ROOT_DIR / "renderer"
FPS = 30


def _slugify(text: str) -> str:
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", text.lower()).strip("-")
    return slug[:60] or "short"


def main() -> None:
    load_dotenv(ROOT_DIR / ".env")

    parser = argparse.ArgumentParser(
        description="Generate a 9:16 tech Reel from a GitHub repo or system design topic."
    )
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--repo", help="GitHub repo in owner/name format (e.g. charmbracelet/vhs)")
    group.add_argument("--topic", help='System design topic (e.g. "Consistent Hashing")')
    parser.add_argument("--voice", default="en-US-AndrewNeural", help="TTS voice name")
    parser.add_argument(
        "--skip-render",
        action="store_true",
        help="Only generate script.json and voiceover.mp3 without running Remotion.",
    )
    args = parser.parse_args()

    if args.repo:
        print(f"Fetching GitHub metadata for {args.repo}...")
        repo_meta, readme = fetch_repo_context(args.repo)
        script = generate_repo_script(repo_meta, readme)
        slug = _slugify(args.repo)
    else:
        print(f"Generating system design script for: {args.topic}...")
        script = generate_system_design_script(args.topic)
        slug = _slugify(args.topic)

    job_dir = OUTPUT_DIR / slug
    audio_dir = job_dir / "audio"
    audio_dir.mkdir(parents=True, exist_ok=True)

    scene_wavs: list[Path] = []
    for idx, scene in enumerate(script.scenes, start=1):
        wav_path = audio_dir / f"scene_{idx:02d}.wav"
        print(f"Synthesizing TTS for scene {idx}/{len(script.scenes)} ({scene.visual_type})...")
        duration = synthesize_tts(scene.narration, wav_path, voice_name=args.voice)
        scene.duration_sec = round(duration + 0.25, 2)
        scene_wavs.append(wav_path)

    voiceover_mp3 = job_dir / "voiceover.mp3"
    total_duration = concat_and_normalize_audio(scene_wavs, voiceover_mp3)

    # Copy voiceover into Remotion public/ so staticFile() can resolve it cleanly.
    public_audio_dir = RENDERER_DIR / "public" / slug
    public_audio_dir.mkdir(parents=True, exist_ok=True)
    (public_audio_dir / "voiceover.mp3").write_bytes(voiceover_mp3.read_bytes())

    script_path = job_dir / "script.json"
    props = {
        "script": script.model_dump(),
        "audioFile": f"{slug}/voiceover.mp3",
        "fps": FPS,
        "totalDurationSec": round(
            sum(s.duration_sec for s in script.scenes), 2
        ),
    }
    script_path.write_text(json.dumps(props, indent=2), encoding="utf-8")
    print(f"Saved script & audio ({total_duration:.1f}s) -> {job_dir}")

    if args.skip_render:
        return

    out_mp4 = job_dir / f"{slug}.mp4"
    print(f"Rendering 1080x1920 video -> {out_mp4}...")
    subprocess.run(
        [
            "npx",
            "remotion",
            "render",
            "src/index.ts",
            "TechShort",
            str(out_mp4),
            f"--props={script_path}",
        ],
        cwd=str(RENDERER_DIR),
        check=True,
    )
    print(f"Done: {out_mp4}")


if __name__ == "__main__":
    main()
