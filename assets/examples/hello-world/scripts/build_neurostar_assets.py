#!/usr/bin/env python3
"""
Builds tight <=60s Moonlight & Zero Two voice clips + transition SFX
and computes exact 30fps timings for the 7-style NeurostarShowcase.
NEVER overwrites any BGM file (bgm_cyber_ambient.wav / user mp3s preserved).
"""
import json
import math
import struct
import urllib.request
import wave
from pathlib import Path

APP_DIR = Path(__file__).resolve().parent.parent
OUT_AUDIO_DIR = APP_DIR / "public" / "neurostar"
OUT_TIMINGS_JSON = APP_DIR / "src" / "neurostar-timings.json"
OUT_AUDIO_DIR.mkdir(parents=True, exist_ok=True)

FPS = 30
MAX_FRAMES = 1800  # Hard 60.0s cap
SAMPLE_RATE = 44100

# 7 Visual Styles (~8 seconds each, total ~54-59s, strictly <= 60s)
LINES = [
    {
        "id": "v2_01_obsidian_zerotwo",
        "scene": "obsidian",
        "styleLabel": "01 // DARK OBSIDIAN",
        "voice": "zero_two",
        "speaker": "ZERO TWO",
        "pad_after_sec": 0.35,
        "text": "Most AI agents forget you when you close the terminal. Mine dream."
    },
    {
        "id": "v2_02_glass_moonlight",
        "scene": "liquid_glass",
        "styleLabel": "02 // LIQUID GLASS",
        "voice": "moonlight",
        "speaker": "MOONLIGHT",
        "pad_after_sec": 0.30,
        "text": "It starts with Starlight Memories — a git-synced markdown vault, no bloated database, strict linking rules."
    },
    {
        "id": "v2_03_cockpit_moonlight",
        "scene": "neural_cockpit",
        "styleLabel": "03 // NEURAL COCKPIT",
        "voice": "moonlight",
        "speaker": "MOONLIGHT",
        "pad_after_sec": 0.30,
        "text": "Above it runs Neurostar on port 3800 — three thousand linked concepts behind fifteen live MCP tools."
    },
    {
        "id": "v2_04_aurora_zerotwo",
        "scene": "aurora_dream",
        "styleLabel": "04 // AURORA SHADER",
        "voice": "zero_two",
        "speaker": "ZERO TWO",
        "pad_after_sec": 0.35,
        "text": "Every six hours it dreams, darling — an autonomous loop that heals broken links while you sleep."
    },
    {
        "id": "v2_05_crt_zerotwo",
        "scene": "amber_crt",
        "styleLabel": "05 // AMBER CRT DITHER",
        "voice": "zero_two",
        "speaker": "ZERO TWO",
        "pad_after_sec": 0.30,
        "text": "Plot twist? Zero Premiere, zero After Effects. This is pure React code inside StarEdit."
    },
    {
        "id": "v2_06_prism_moonlight",
        "scene": "prism_audio",
        "styleLabel": "06 // FROSTED PRISM",
        "voice": "moonlight",
        "speaker": "MOONLIGHT",
        "pad_after_sec": 0.30,
        "text": "And all these voices run one hundred percent local — bilingual, dual personas, on a single laptop GPU."
    },
    {
        "id": "v2_07a_holo_zerotwo",
        "scene": "holo_finale",
        "styleLabel": "07 // HOLOGRAPHIC GLASS",
        "voice": "zero_two",
        "speaker": "ZERO TWO",
        "pad_after_sec": 0.15,
        "text": "Local memory. Local voices. Video as code."
    },
    {
        "id": "v2_07b_holo_moonlight",
        "scene": "holo_finale_outro",
        "styleLabel": "07 // HOLOGRAPHIC GLASS",
        "voice": "moonlight",
        "speaker": "MOONLIGHT",
        "pad_after_sec": 0.90,
        "text": "All things to Starlight."
    }
]


def synthesize_tts(text: str, voice_alias: str, out_path: Path) -> None:
    """
    Verified local GSV-Lite :9880 endpoint (same route StarEdit's Voice tab
    proxy uses, vite-plugin-studio.ts): POST /synthesize with {text, voice}
    returns raw RIFF/WAV bytes, which we write straight to disk.
    """
    url = "http://127.0.0.1:9880/synthesize"
    payload = json.dumps({
        "text": text,
        "voice": voice_alias,
    }).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=180) as resp:
        data = resp.read()
    if not data or len(data) < 1000:
        raise RuntimeError(f"TTS returned invalid audio for {out_path.name}")
    out_path.write_bytes(data)


def write_wav(path: Path, samples: list, sample_rate: int = SAMPLE_RATE) -> None:
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        buf = bytearray()
        for s in samples:
            c = max(-0.98, min(0.98, s))
            buf.extend(struct.pack("<h", int(c * 32767)))
        wf.writeframes(bytes(buf))


def get_wav_duration(path: Path) -> float:
    with wave.open(str(path), "rb") as wf:
        return wf.getnframes() / float(wf.getframerate())


def generate_sfx_only() -> None:
    """Generates ONLY crisp UI transition SFX. Leaves all BGM completely untouched."""
    # 1. Glass Shimmer Swell (0.45s)
    dur = 0.45
    n = int(dur * SAMPLE_RATE)
    glass = []
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.exp(-t * 7.5) * min(1.0, t / 0.01)
        s = (
            math.sin(2 * math.pi * 1046.5 * t) * 0.45
            + math.sin(2 * math.pi * 1567.98 * t) * 0.35
            + math.sin(2 * math.pi * 2093.0 * t) * 0.20
        )
        glass.append(s * env * 0.22)
    write_wav(OUT_AUDIO_DIR / "sfx_glass.wav", glass)

    # 2. Sub-Whoosh Transition (0.42s)
    dur = 0.42
    n = int(dur * SAMPLE_RATE)
    whoosh = []
    seed = 9876543
    lp = 0.0
    for i in range(n):
        u = i / n
        seed = (1103515245 * seed + 12345) & 0x7FFFFFFF
        noise = (seed / 0x7FFFFFFF) * 2.0 - 1.0
        cutoff = 0.03 + 0.20 * math.sin(math.pi * u) ** 2
        lp += cutoff * (noise - lp)
        env = math.sin(math.pi * u) ** 1.5
        sub = math.sin(2 * math.pi * (80 + 160 * u) * (i / SAMPLE_RATE)) * 0.30
        whoosh.append((lp * 0.8 + sub) * env * 0.25)
    write_wav(OUT_AUDIO_DIR / "sfx_whoosh.wav", whoosh)

    # 3. Aurora Dream Swell (0.95s)
    dur = 0.95
    n = int(dur * SAMPLE_RATE)
    dream = []
    freqs = [220.0, 277.18, 329.63, 440.0, 659.25]
    for i in range(n):
        t = i / SAMPLE_RATE
        u = i / n
        env = math.sin(math.pi * u) ** 1.4
        val = sum(math.sin(2 * math.pi * f * t) for f in freqs) / len(freqs)
        dream.append(val * env * 0.20)
    write_wav(OUT_AUDIO_DIR / "sfx_dream.wav", dream)

    # 4. CRT Power-On Static Zap (0.30s)
    dur = 0.30
    n = int(dur * SAMPLE_RATE)
    crt = []
    for i in range(n):
        t = i / SAMPLE_RATE
        u = i / n
        gate = 1.0 if ((i // 520) % 2 == 0 or u < 0.22) else 0.2
        freq = 1200 * (1 - u * 0.72)
        sq = 1.0 if math.sin(2 * math.pi * freq * t) > 0 else -1.0
        env = math.exp(-u * 5.0)
        crt.append(sq * gate * env * 0.20)
    write_wav(OUT_AUDIO_DIR / "sfx_crt_zap.wav", crt)


def resolve_bgm() -> str:
    """Pick the active user BGM without touching any file. Prefer newest user pick."""
    for name, label in (("bgm_midnight_parallel.mp3", "Midnight Parallel"),
                        ("bgm_the_glass_horizon.mp3", "The Glass Horizon")):
        if (OUT_AUDIO_DIR / name).exists():
            return f"/neurostar/{name}"
    return "/neurostar/bgm_cyber_ambient.wav"


def main() -> None:
    raw = []
    for item in LINES:
        wav_path = OUT_AUDIO_DIR / f"{item['id']}.wav"
        print(f"[TTS] Synthesizing {item['id']} ({item['voice']})...")
        synthesize_tts(item["text"], item["voice"], wav_path)
        dur_sec = get_wav_duration(wav_path)
        raw.append((item, dur_sec))

    def build_timeline(pad_scale: float, lead_frames: int) -> tuple[list[dict], int]:
        cursor = lead_frames
        segs = []
        for item, dur_sec in raw:
            audio_frames = math.ceil(dur_sec * FPS)
            pad_frames = max(3, math.ceil(item["pad_after_sec"] * pad_scale * FPS))
            scene_frames = audio_frames + pad_frames
            segs.append({
                "id": item["id"],
                "scene": item["scene"],
                "styleLabel": item["styleLabel"],
                "voice": item["voice"],
                "speaker": item["speaker"],
                "text": item["text"],
                "audioFile": f"/neurostar/{item['id']}.wav",
                "startFrame": cursor,
                "audioDurationInFrames": audio_frames,
                "durationInFrames": scene_frames,
                "durationSec": round(dur_sec, 3),
            })
            cursor += scene_frames
        return segs, cursor + 8

    timeline, total_frames = build_timeline(1.0, 10)
    if total_frames > MAX_FRAMES:
        timeline, total_frames = build_timeline(0.35, 4)
    if total_frames > MAX_FRAMES:
        print(f"[WARN] Raw TTS audio is {total_frames / FPS:.2f}s (>60s). Clamping totalFrames to {MAX_FRAMES}.")
        total_frames = MAX_FRAMES

    generate_sfx_only()

    output = {
        "fps": FPS,
        "width": 1920,
        "height": 1080,
        "totalFrames": total_frames,
        "totalSeconds": round(total_frames / FPS, 2),
        "bgmFile": resolve_bgm(),
        "sfx": {
            "whoosh": "/neurostar/sfx_whoosh.wav",
            "glass": "/neurostar/sfx_glass.wav",
            "dream": "/neurostar/sfx_dream.wav",
            "crt": "/neurostar/sfx_crt_zap.wav",
            "impact": "/neurostar/sfx_impact.wav",
            "ui": "/neurostar/sfx_ui.wav",
        },
        "segments": timeline,
    }
    OUT_TIMINGS_JSON.write_text(json.dumps(output, indent=2), encoding="utf-8")
    print(f"[OK] Wrote {OUT_TIMINGS_JSON} -> {total_frames} frames ({total_frames / FPS:.2f}s) | BGM preserved untouched ({output['bgmFile']}).")


if __name__ == "__main__":
    main()
