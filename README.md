# reelcraft

Type a GitHub repository or a system design topic; get back a finished 1080x1920 vertical video, roughly 35 to 50 seconds long, with narration, animated cards, diagrams, and code. `reelcraft` writes the script with Google Gemini, voices it with `edge-tts`, masters the audio with `ffmpeg`, and renders the video with Remotion.

```bash
.venv/bin/python -m src.generate --topic "Consistent Hashing"
```

## Pipeline

```text
--repo owner/name ──> github_fetcher.py   (repo metadata + README excerpt)
                                │
--topic "..." ─────────────────┤
                                ▼
                       gemini_client.py   script as a Pydantic VideoScript
                                │         (gemini-3.8-flash, falling back to 3.7 and 3.6)
                                ▼
                       per-scene TTS      edge-tts, gTTS on failure
                                │
                                ▼
                       ffmpeg mastering   padding, -14 LUFS, 192 kbps MP3
                                │
                                ▼
                       Remotion render    renderer/src/TechShort.tsx, 1080x1920 @ 30 fps
                                │
                                ▼
                       output/<slug>/
```

Each run leaves its artifacts in `output/<slug>/`: `script.json`, `voiceover.mp3`, the per-scene WAV files, and `<slug>.mp4`.

## Requirements

- Python 3.10+
- Node.js 18+
- `ffmpeg` and `ffprobe` on your `PATH`
- A Google Gemini API key

## Setup

```bash
git clone https://github.com/ind4x/reelcraft.git
cd reelcraft
python -m venv .venv
.venv/bin/pip install -r requirements.txt
(cd renderer && npm install)
cp .env.example .env        # then set GEMINI_API_KEY in .env
```

## Usage

Run from the repository root. `--repo` and `--topic` are mutually exclusive.

| Goal | Command |
| :--- | :--- |
| Explain a GitHub repository | `.venv/bin/python -m src.generate --repo charmbracelet/vhs` |
| Explain a system design concept | `.venv/bin/python -m src.generate --topic "Consistent Hashing"` |
| Stop after script and audio (no video) | `.venv/bin/python -m src.generate --topic "Token Bucket Rate Limiting" --skip-render` |
| Change the narrator | `.venv/bin/python -m src.generate --repo astral-sh/uv --voice en-US-GuyNeural` |

The default voice is `en-US-AndrewNeural`; any `edge-tts` voice name works. `--skip-render` is useful for reviewing `script.json` before spending time on a render.

For iterating on visuals, the renderer also exposes Remotion's own scripts: `npm run studio` and `npm run render` inside `renderer/`.

## Scene Vocabulary

Gemini must compose every video from these five scene types, enforced by `src/schema.py` and drawn by `renderer/src/TechShort.tsx`:

| Scene | On screen |
| :--- | :--- |
| `hook_card` | Opening problem statement or closing takeaway, with bullets |
| `repo_card` | Stars, language, license, and summary of a repository |
| `architecture_diagram` | Node-and-edge topology with highlighted core or bottleneck nodes |
| `code_block` | Code snippet sized for a phone screen |
| `terminal_demo` | Command and output for installation or usage |

## Content Calendar

`topics.json` holds a 30-day schedule that alternates between system design topics and developer tools, intended for automated daily runs.

## Source Files

| Path | Role |
| :--- | :--- |
| `src/generate.py` | CLI entry point; triggers the Remotion render |
| `src/schema.py` | `VideoScript`, `Scene`, and diagram node models |
| `src/github_fetcher.py` | GitHub REST API client |
| `src/gemini_client.py` | Script generation, speech synthesis, loudness normalization |
| `renderer/` | Remotion project (React, TypeScript) |

## License

No license file is included in this repository, so default copyright applies and no reuse rights are granted. Open an issue if you need permission to reuse the code.

## Author

Youssef Fellah ([ind4x](https://github.com/ind4x))

## Collaborators

None; reelcraft is a solo repository. Issues and pull requests are welcome.
