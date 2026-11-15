from __future__ import annotations

import os
import subprocess
import wave
from pathlib import Path
from typing import Optional

from google import genai
from google.genai import types

from .schema import RepoMetadata, VideoScript


SCRIPT_MODELS = ("gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash")


def _get_client() -> genai.Client:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY is not set. Add it to .env before running.")
    return genai.Client(api_key=api_key, http_options=types.HttpOptions(timeout=30000))


def _generate_script_with_fallback(prompt: str) -> VideoScript:
    """Try primary and fallback Gemini Flash models to handle transient 503/429s."""
    client = _get_client()
    last_err: Exception | None = None
    for model_name in SCRIPT_MODELS:
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=VideoScript,
                    temperature=0.4,
                ),
            )
            return VideoScript.model_validate_json(response.text)
        except Exception as exc:
            last_err = exc
    raise RuntimeError(f"All Gemini models failed: {last_err}")


def generate_repo_script(repo: RepoMetadata, readme_excerpt: str) -> VideoScript:
    """Generate a structured 35-50s Instagram Reel script for a GitHub repository."""
    client = _get_client()
    prompt = f"""
You are a senior software engineer creating a high-retention 35-50 second Instagram Reel about a niche, useful GitHub repository.
Target audience: software engineers. Tone: direct, technical, zero hype, no emojis.

Repository: {repo.full_name}
Stars: {repo.stars}
Language: {repo.language}
License: {repo.license}
Description: {repo.description}

README excerpt:
{readme_excerpt[:4000]}

Requirements:
- mode must be "repo".
- hook: 1 punchy sentence (<12 words) stating the engineering problem this repo solves.
- Create 4 to 5 scenes:
  1. hook_card: Opening problem statement.
  2. repo_card: Introduce {repo.full_name} with 2-3 concise bullet_points of what it actually does.
  3. terminal_demo OR code_block: Concrete installation/usage command or minimal code snippet from the README (keep lines short for 9:16 mobile).
  4. architecture_diagram: How it works under the hood (3-5 nodes, clear edges, highlight the core component).
  5. code_block OR terminal_demo: One practical takeaway or production caveat.
- Keep each scene's narration concise (12-22 words) so the total video stays under 50 seconds.
- Include a concise Instagram caption and 5-8 relevant tech hashtags.
"""
    script = _generate_script_with_fallback(prompt)
    script.repo = repo
    return script


def generate_system_design_script(topic: str) -> VideoScript:
    """Generate a structured 35-50s Instagram Reel script for a system design topic."""
    client = _get_client()
    prompt = f"""
You are a senior staff engineer creating a high-retention 35-50 second Instagram Reel explaining a system design concept.
Target audience: software engineers. Tone: direct, technical, zero hype, no emojis.

Topic: {topic}

Requirements:
- mode must be "system_design".
- hook: 1 punchy sentence (<12 words) framing the real-world scaling or reliability problem.
- Create 4 to 5 scenes:
  1. hook_card: The problem / bottleneck.
  2. architecture_diagram: Initial or core architecture (3-5 nodes with labels/sublabels and directed edges, highlight the key component).
  3. code_block OR terminal_demo: Concrete algorithm, config, or pseudocode (short lines for 9:16 vertical screen).
  4. architecture_diagram: Trade-off, failure mode, or production optimization (highlight the bottleneck/solution node).
  5. hook_card: Concise engineering takeaway (bullet_points).
- Keep each scene's narration concise (12-22 words) so the total video stays under 50 seconds.
- Include a concise Instagram caption and 5-8 relevant system design hashtags.
"""
    return _generate_script_with_fallback(prompt)


def synthesize_tts(text: str, out_wav: Path, voice_name: str = "en-US-AndrewNeural") -> float:
    """Synthesize speech using edge-tts (free neural TTS) and return duration in seconds."""
    import asyncio
    import time
    import edge_tts

    out_wav.parent.mkdir(parents=True, exist_ok=True)
    tmp_mp3 = out_wav.with_suffix(".tmp.mp3")
    clean_text = " ".join(text.replace("`", "").split())

    async def _save() -> None:
        communicate = edge_tts.Communicate(clean_text, voice_name, rate="+5%")
        await communicate.save(str(tmp_mp3))

    for attempt in range(3):
        try:
            asyncio.run(_save())
            break
        except Exception:
            time.sleep(1.5 * (attempt + 1))
    else:
        from gtts import gTTS

        gTTS(text=clean_text, lang="en").save(str(tmp_mp3))

    subprocess.run(
        ["ffmpeg", "-y", "-i", str(tmp_mp3), "-ar", "24000", "-ac", "1", str(out_wav)],
        check=True,
        capture_output=True,
    )
    tmp_mp3.unlink(missing_ok=True)
    return probe_audio_duration(out_wav)


def probe_audio_duration(audio_path: Path) -> float:
    """Return duration of an audio file in seconds using ffprobe."""
    res = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(audio_path),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    return float(res.stdout.strip())


def concat_and_normalize_audio(scene_wavs: list[Path], out_mp3: Path) -> float:
    """Concatenate scene WAVs and normalize loudness to -14 LUFS."""
    concat_list = out_mp3.parent / "concat.txt"
    concat_list.write_text(
        "\n".join(f"file '{p.resolve()}'" for p in scene_wavs),
        encoding="utf-8",
    )
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            str(concat_list),
            "-af",
            "loudnorm=I=-14:TP=-1.5:LRA=11",
            "-c:a",
            "libmp3lame",
            "-b:a",
            "192k",
            str(out_mp3),
        ],
        check=True,
        capture_output=True,
    )
    concat_list.unlink(missing_ok=True)
    return probe_audio_duration(out_mp3)
