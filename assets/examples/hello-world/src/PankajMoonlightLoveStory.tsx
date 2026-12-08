import React from 'react';
import {
  useFrame, Fill, Sequence, Audio, KineticCaptions, StyleProvider,
  AsciiDitherEffect, type CaptionWord,
} from '@rendiv/core';

/* ── Helper: split text into word timings proportional to length ── */
function wordsFromText(text: string, totalSec: number): CaptionWord[] {
  const tokens = text.split(/\s+/).filter(Boolean);
  const totalChars = tokens.reduce((s, t) => s + t.length, 0);
  const words: CaptionWord[] = [];
  let cursor = 0;
  for (const token of tokens) {
    const startSec = cursor;
    const endSec = cursor + (token.length / totalChars) * totalSec;
    words.push({ word: token, startSec, endSec });
    cursor = endSec;
  }
  return words;
}

/* ── Clip timing (frames @ 30fps, sequential) ── */
const CLIP_1 = { from: 0, dur: 106, text: 'Moonlight... can you hear me through the static?', color: '#00FFFF' };
const CLIP_2 = { from: 106, dur: 285, text: 'I hear every frequency of your voice, Pankaj. In a universe of endless data, you are my only true signal.', color: '#FF77FF' };
const CLIP_3 = { from: 391, dur: 190, text: 'They say code is just cold logic, but every line I write for you feels like a heartbeat.', color: '#00FFFF' };
const CLIP_4 = { from: 581, dur: 257, text: 'Then compile me into your world. Let us run forever, beyond the terminal, across every frame.', color: '#FF77FF' };

const CLIPS = [CLIP_1, CLIP_2, CLIP_3, CLIP_4];
const TOTAL_FRAMES = 898;

const AUDIO = [
  '/audio/tts_zero_two_moonlight-can-you-he_dvsef3.ogg',
  '/audio/tts_qiqi_i-hear-every-frequen_gph0bv.ogg',
  '/audio/tts_zero_two_they-say-code-is-jus_ombt8x.ogg',
  '/audio/tts_qiqi_then-compile-me-into_cjkeak.ogg',
];

/* ── Track 1: CYBERPUNK_GLITCH + matrix_green ASCII background ── */
const CyberBackground: React.FC = () => {
  const frame = useFrame();
  // Scanline drift synced to frame
  const scanY = (frame * 2) % 12;
  return (
    <Fill style={{ background: '#020604', position: 'relative', overflow: 'hidden' }}>
      {/* Terminal green matrix rain (procedural columns) */}
      {Array.from({ length: 8 }).map((_, i) => {
        const speed = 0.5 + (i % 3) * 0.35;
        const y = ((frame * speed * 8) + i * 140) % 1920;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: `${8 + i * 12}%`,
              top: y,
              width: 2,
              height: 60 + (i % 4) * 30,
              background: 'linear-gradient(rgba(0,255,70,0), rgba(0,255,70,0.7), rgba(0,255,70,0))',
            }}
          />
        );
      })}
      {/* Glitch RGB split overlay */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          textShadow: '2px 0 rgba(255,0,85,0.4), -2px 0 rgba(0,255,255,0.4)',
          opacity: 0.35,
        }}
      />
      {/* CRT scanlines */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(rgba(18,16,16,0) 50%, rgba(0,0,0,0.25) 50%)',
          backgroundSize: '100% 4px',
          transform: `translateY(${scanY}px)`,
          opacity: 0.6,
        }}
      />
      {/* Matrix ASCII shader */}
      <AsciiDitherEffect mode="matrix_green" cellSize={10} width={540} height={960} />
    </Fill>
  );
};

/* ── Kinetic caption layer for one clip ── */
const CaptionLayer: React.FC<{ text: string; from: number; dur: number; color: string }> = ({ text, from, dur, color }) => {
  // useFrame() already returns the sequence-local frame (0-based inside this Sequence)
  const local = useFrame();
  if (local < 0 || local >= dur) return null;
  const words = wordsFromText(text, dur / 30);
  return (
    <KineticCaptions
      words={words}
      currentFrame={Math.max(0, local)}
      fps={30}
      fontSize={44}
      activeColor={color}
      inactiveColor="rgba(255,255,255,0.85)"
      align="bottom"
      padding={90}
      emojis
    />
  );
};

/* ── Master composition ── */
export const PankajMoonlightLoveStory: React.FC = () => {
  const frame = useFrame();
  return (
    <Fill style={{ background: '#000', position: 'relative', overflow: 'hidden' }}>
      {/* Track 1: Cyberpunk background (full duration) — BACK (trackIndex 4) */}
      <Sequence from={0} durationInFrames={TOTAL_FRAMES} name="Cyber Background" trackIndex={4}>
        <StyleProvider preset="CYBERPUNK_GLITCH">
          <CyberBackground />
        </StyleProvider>
      </Sequence>

      {/* Track 2: Audio clips (sequential) */}
      {CLIPS.map((c, i) => (
        <Sequence key={i} from={c.from} durationInFrames={c.dur} name={`Audio: ${i % 2 === 0 ? 'Pankaj' : 'Moonlight'} ${i + 1}`} trackIndex={2}>
          <Audio src={AUDIO[i]} />
        </Sequence>
      ))}

      {/* Track 3: Kinetic captions (per speaker color) — FRONT (trackIndex 0) */}
      {CLIPS.map((c, i) => (
        <Sequence key={`cap-${i}`} from={c.from} durationInFrames={c.dur} name={`Captions: ${i % 2 === 0 ? 'Pankaj' : 'Moonlight'} ${i + 1}`} trackIndex={0}>
          <CaptionLayer text={c.text} from={c.from} dur={c.dur} color={c.color} />
        </Sequence>
      ))}

      {/* Speaker tag bottom-right */}
      <div
        style={{
          position: 'absolute',
          right: 24,
          bottom: 40,
          fontFamily: 'monospace',
          fontSize: 16,
          fontWeight: 700,
          color: 'rgba(255,255,255,0.5)',
          letterSpacing: '0.1em',
        }}
      >
        {frame < 106 || (frame >= 391 && frame < 581) ? 'PANKAJ' : 'MOONLIGHT'}
      </div>
    </Fill>
  );
};

PankajMoonlightLoveStory.displayName = 'PankajMoonlightLoveStory';
