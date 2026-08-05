import React from 'react';
import { useFrame, Fill, spring, interpolate, useCompositionConfig, Series } from '@rendiv/core';

/* ── Scene 1: Fade-in title ── */
const TitleScene: React.FC = () => {
  const frame = useFrame();
  const opacity = interpolate(frame, [0, 20], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <Fill style={{ background: '#0a0a23', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <span style={{ color: 'white', fontSize: 72, fontFamily: 'system-ui, sans-serif', fontWeight: 700, opacity }}>
        Rendiv Studio
      </span>
    </Fill>
  );
};

/* ── Scene 2: Animated list ── */
const ListScene: React.FC = () => {
  const frame = useFrame();
  const items = ['Code-first', 'React components', 'AI-ready', 'MP4 output'];
  return (
    <Fill style={{ background: '#12122a', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
      {items.map((item, i) => {
        const delay = i * 8;
        const s = spring({ frame: Math.max(0, frame - delay), fps: 30, config: { damping: 12 } });
        return (
          <div key={i} style={{ transform: `translateX(${(1 - s) * 80}px) scale(${s})`, opacity: s }}>
            <span style={{ color: '#aabbff', fontSize: 36, fontFamily: 'system-ui, sans-serif', fontWeight: 400 }}>
              → {item}
            </span>
          </div>
        );
      })}
    </Fill>
  );
};

/* ── Scene 3: Progress bar ── */
const ProgressScene: React.FC = () => {
  const frame = useFrame();
  const pct = interpolate(frame, [0, 60], [0, 100], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <Fill style={{ background: '#0a0a23', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 30 }}>
      <span style={{ color: '#fff', fontSize: 28, fontFamily: 'system-ui, sans-serif', opacity: 0.7 }}>
        Rendering progress
      </span>
      <div style={{ width: 600, height: 12, background: '#222', borderRadius: 6, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: 'linear-gradient(90deg, #6bcb77, #4d96ff)', borderRadius: 6, transition: 'width 0.1s linear' }} />
      </div>
      <span style={{ color: '#4d96ff', fontSize: 48, fontFamily: 'monospace', fontWeight: 700 }}>
        {Math.floor(pct)}%
      </span>
    </Fill>
  );
};

/* ── Scene 4: Kinetic captions demo (word-by-word highlight + emojis) ── */
const CaptionWords: { word: string; startSec: number; endSec: number; emoji?: string }[] = [
  { word: 'Code-first', startSec: 0.0, endSec: 0.7 },
  { word: 'React', startSec: 0.7, endSec: 1.1, emoji: '⚛️' },
  { word: 'components,', startSec: 1.1, endSec: 1.9 },
  { word: 'AI-ready,', startSec: 1.9, endSec: 2.6, emoji: '🤖' },
  { word: 'and', startSec: 2.6, endSec: 2.9 },
  { word: 'MP4', startSec: 2.9, endSec: 3.4 },
  { word: 'output.', startSec: 3.4, endSec: 4.0 },
];

const CaptionScene: React.FC = () => {
  const frame = useFrame();
  return (
    <Fill style={{ background: '#0a0a23', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <span style={{ color: '#aabbff', fontSize: 28, fontFamily: 'system-ui, sans-serif', opacity: 0.6, position: 'absolute', top: 24 }}>
        Kinetic Captions — live word highlight + emoji engine
      </span>
      <KineticCaptions
        words={CaptionWords}
        currentFrame={frame}
        fps={30}
        fontSize={56}
        align="center"
        emojis
      />
    </Fill>
  );
};

/* ── Scene 5: Style Preset Engine demo (ANIME_FX) ── */
const StyleScene: React.FC = () => {
  const frame = useFrame();
  const pulse = 1 + Math.sin(frame * 0.1) * 0.04;
  return (
    <Fill style={{ background: '#1a0a2e', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <StyleProvider preset="ANIME_FX">
        <span
          style={{
            fontSize: 64,
            fontWeight: 900,
            fontFamily: '"Arial Black", sans-serif',
            color: '#fff',
            textShadow: '0 0 24px rgba(255,80,200,0.9), 3px 3px 0 #ff0055',
            transform: `scale(${pulse})`,
            display: 'block',
            textAlign: 'center',
            lineHeight: 1.1,
          }}
        >
          ANIME
          <br />
          MODE
        </span>
      </StyleProvider>
    </Fill>
  );
};

/* ── Master composition using Sequence ── */
export const SceneDemo: React.FC = () => {
  const { fps } = useCompositionConfig();
  return (
    <Series>
      <Series.Sequence durationInFrames={60}>
        <TitleScene />
      </Series.Sequence>
      <Series.Sequence durationInFrames={60}>
        <ListScene />
      </Series.Sequence>
      <Series.Sequence durationInFrames={60}>
        <ProgressScene />
      </Series.Sequence>
      <Series.Sequence durationInFrames={120}>
        <CaptionScene />
      </Series.Sequence>
    </Series>
  );
};
