# insta-tech-vid

`insta-tech-vid` is a command-line pipeline that generates 1080x1920 (9:16)
vertical tech Reels from GitHub repositories or system design topics. It
combines structured script generation via Google Gemini, neural text-to-speech
normalization via `edge-tts` and `ffmpeg`, and programmatic video rendering with
Remotion.

## Core features

The pipeline automates scriptwriting, audio mastering, and motion graphics in a
single command:

- **Dual content modes**: Generate 35–50 second explainers for any public
  GitHub repository (`--repo`) or system design concept (`--topic`).
- **Structured script generation**: Uses Gemini Flash (`gemini-3.8-flash` with
  automatic fallback to `gemini-3.7-flash` and `gemini-3.6-flash`) and Pydantic
  schemas to enforce scene types, narration length, and visual payloads.
- **Automated voiceover and mastering**: Synthesizes per-scene narration with
  `edge-tts` (falling back to `gTTS` on failure), pads each segment, and
  normalizes loudness to `-14 LUFS` at `192 kbps` MP3 using `ffmpeg`.
- **Programmatic 9:16 rendering**: Renders 1080x1920 @ 30fps videos in Remotion
  with spring-animated cards, architecture topologies, syntax-styled code
  blocks, and terminal views.
- **30-day topic calendar**: Includes `topics.json` with a pre-planned schedule
  alternating between system design topics and developer tools.

## Project structure

The repository separates Python orchestration and AI/audio processing from the
TypeScript Remotion renderer:

| Path | Purpose |
| :--- | :--- |
| `src/generate.py` | End-to-end CLI entrypoint and Remotion render trigger |
| `src/schema.py` | Pydantic models for `VideoScript`, `Scene`, and diagram nodes |
| `src/github_fetcher.py` | GitHub REST API client for repository metadata and README excerpts |
| `src/gemini_client.py` | Gemini script generation, `edge-tts` synthesis, and `ffmpeg` normalization |
| `renderer/` | Remotion React project (`1080x1920` @ `30fps`) |
| `topics.json` | 30-day content schedule for automated runs |

## Installation

You need Python 3.10+, Node.js 18+, `ffmpeg`, and `ffprobe` installed on your
system.

### 1. Clone and set up Python

Create a virtual environment and install the Python dependencies:

```bash
git clone https://github.com/ind4x/insta-tech-vid.git
cd insta-tech-vid
python -m venv .venv
.venv/bin/pip install -r requirements.txt
```

### 2. Install renderer dependencies

Install the Node packages required by Remotion:

```bash
cd renderer
npm install
cd ..
```

### 3. Configure environment variables

Copy `.env.example` to `.env` and add your Gemini API key:

```bash
cp .env.example .env
```

Set `GEMINI_API_KEY` inside `.env`:

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

## Quick start

Run all commands from the repository root. Generated artifacts are saved under
`output/<slug>/` (`script.json`, `voiceover.mp3`, per-scene WAV files, and
`<slug>.mp4`).

### Generate a GitHub repository Reel

Fetch repository metadata and its README, then generate and render the video:

```bash
.venv/bin/python -m src.generate --repo charmbracelet/vhs
```

### Generate a system design Reel

Generate an architecture breakdown and code walkthrough for a system design
topic:

```bash
.venv/bin/python -m src.generate --topic "Consistent Hashing"
```

### Generate script and audio only

Skip the Remotion video render to inspect `script.json` and `voiceover.mp3`
first:

```bash
.venv/bin/python -m src.generate --topic "Token Bucket Rate Limiting" --skip-render
```

### Customize the TTS voice

Pass `--voice` to select any `edge-tts` voice (defaults to
`en-US-AndrewNeural`):

```bash
.venv/bin/python -m src.generate --repo astral-sh/uv --voice en-US-GuyNeural
```

## Supported scene types

The Pydantic schema (`src/schema.py`) and Remotion composition
(`renderer/src/TechShort.tsx`) support five visual scene types:

| Visual type | Description |
| :--- | :--- |
| `hook_card` | Opening problem statement or closing engineering takeaway with bullet points |
| `repo_card` | Repository metadata card displaying stars, language, license, and summary |
| `architecture_diagram` | Directed node-and-edge topology with highlighted bottleneck or core nodes |
| `code_block` | Formatted code snippet sized for vertical mobile readability |
| `terminal_demo` | Terminal command and output block for CLI installation and usage |

## Author

- **Author:** Youssef Fellah ([ind4x_](https://github.com/ind4x))
