<div align="center">

# ⭐ StarEdit

**A personalized video editor for AI** — a fully customized fork of the Rendiv code-first video framework.

[![TypeScript](https://img.shields.io/badge/TypeScript-5%2B-blue)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18%2B-61dafb)](https://react.dev/)
[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)

Create videos programmatically with **React and TypeScript** — designed for AI agents and automated video production. Pure code. No drag-and-drop. Fully open source.

</div>

---

## What is StarEdit?

StarEdit is a **code-first video editor** where every video is a pure function of time — a React component that renders a frame given a frame number. This makes video creation fully deterministic, versionable, and trivially automatable.

StarEdit is a customized build of the `rendiv` framework with **new custom features built in**:

- 🎙️ **Voice / TTS generator panel** — synthesize speech clips directly in Studio (Moonlight qiqi, mi, Zero Two voices), transcode to browser-safe OGG, and drop into the timeline
- 🎬 **Assets browser** — browse project media, copy `staticFile()` paths with one click
- 📐 **Aspect presets + Safe Zones** — 16:9 / 9:16 / 1:1 / 4:5 canvas ratios
- 🔊 **Web Audio engine** — playback via `AudioBufferSourceNode` (no HTML5 `<audio>`), eliminating Firefox `NS_ERROR_DOM_MEDIA_METADATA_ERR`
- ⚡ **Range-request middleware** for reliable audio streaming
- ✂️ **trim-silence** audio tool
- 💻 **Integrated opencode terminal** — launch an agent from inside the Studio

---

## StarEdit Demo Compositions

The example project ships with **27 compositions** across 8 folders:

| Folder | Compositions |
|--------|--------------|
| **Characters** | `PankajNegative`, `MeowNegative`, `AakashRun`, `RainbowMicro`, `ZeroTwoIntro` |
| **Love** | `ILoveU`, `LoveProposal`, `PankajMoonlightLoveStory`, `Monography3DLoveStory` |
| **Demos** | `SceneDemo`, `ShowcaseDemo`, `SeriesDemo`, `HelloWorld` |
| **Effects** | `EffectsDemo`, `CaptionsDemo`, `FontsDemo`, `MotionBlurDemo`, `VideoSequencesDemo` |
| **Shapes** | `ShapesDemo`, `NoiseDemo` |
| **Transitions** | `TransitionsDemo` |
| **Media** | `GifDemo`, `LottieDemo`, `ThreeDemo`, `OffthreadVideoDemo` |

Highlights:

- **ZeroTwoIntro** (900f / 30s) — anime-style Zero Two intro with glassmorphism, kinetic typography, FlashCut transitions, neon grid + star tunnel scenes, film grain, and a warm 2026 color grade.
- **AakashRun** — procedural neon running figure chased by a glowing arrow.
- **PankajNegative / MeowNegative** — negative-text comps with animated ASCII cat grids and aura particles.
- **Love series** — PankajMoonlightLoveStory (matrix-green ASCII + cyberpunk captions) and Monography3DLoveStory (B&W + crimson kinetic monospace).

Custom visual primitives live in `@rendiv/core`: `AsciiDitherEffect`, `KineticCaptions`, `StyleProvider`, `Monography3DLove`.

## Quick Start

Prereq: [Node.js](https://nodejs.org) 18+ and `pnpm`.

```bash
# Install + build the monorepo
pnpm install
pnpm build

# Open the StarEdit Studio — live preview at http://localhost:3000
cd examples/hello-world
node ../../packages/cli/dist/cli.js studio src/index.tsx
```

### Render to MP4

```bash
node ../../packages/cli/dist/cli.js render src/index.tsx ZeroTwoIntro out/zerotwo.mp4
```

## The Studio

StarEdit Studio is a local dev environment that launches in your browser:

- **Voice tab** — Moonlight TTS synthesis (qi / mi / Zero Two), Generate & Save to `/audio/`
- **Assets tab** — browse media; click to copy a `staticFile()` path
- **Compositions sidebar** — folder navigation across all registered comps
- **Interactive timeline editor** — drag to reposition/resize sequences, multi-track z-ordering, persistent `timeline-overrides.json`
- **Playback controls + frame scrubbing + speed multiples**
- **Canvas aspect presets** + Safe Zones toggle
- **Integrated opencode terminal** (right-panel Agent tab)
- Server-side render queue, hot reload on every save

## CLI Reference

| Command | Description |
|---------|-------------|
| `rendiv studio <entry>` | Start the Studio preview server |
| `rendiv render <entry> <id> <output>` | Render a composition to video |
| `rendiv still <entry> <id> <output>` | Export a single frame as PNG/JPEG |
| `rendiv compositions <entry>` | List all registered compositions |

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Core runtime | React 18, TypeScript 5 |
| Bundler | Vite |
| Headless browser | Playwright (Chromium) |
| Frame stitching | FFmpeg |
| Monorepo | pnpm workspaces + Turborepo |
| Testing | Vitest + jsdom |
| Audio | Web Audio API (`AudioBufferSourceNode`) |
| TTS | Moonlight (GPT-SoVITS) via studio proxy |

## License

Apache 2.0