import React, { useEffect, useMemo, useRef } from 'react';
import { Audio, Fill, interpolate, Sequence, useFrame } from '@rendiv/core';

const MONO = "'JetBrains Mono', ui-monospace, monospace";
const SANS = "'Trebuchet MS', system-ui, sans-serif";
const PINK = '#ff2d78';

const seeded = (a: number, b: number): number => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/* ── layered background: dark + pink bloom + drifting hearts ── */
const Backdrop: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = 1920;
    const H = 1080;

    const hearts = Array.from({ length: 18 }, (_, i) => ({
      x: seeded(i, 0) * W,
      phase: seeded(i, 1) * Math.PI * 2,
      speed: 26 + seeded(i, 2) * 50,
      size: 8 + seeded(i, 3) * 20,
      sway: 16 + seeded(i, 4) * 30,
    }));

    const grain = document.createElement('canvas');
    grain.width = 480;
    grain.height = 270;
    const gctx = grain.getContext('2d');
    if (gctx) {
      const gimg = gctx.createImageData(480, 270);
      for (let i = 0; i < gimg.data.length; i += 4) {
        const v = Math.floor(Math.random() * 255);
        gimg.data[i] = v;
        gimg.data[i + 1] = Math.floor(v * 0.82);
        gimg.data[i + 2] = Math.floor(v * 0.92);
        gimg.data[i + 3] = 255;
      }
      gctx.putImageData(gimg, 0, 0);
    }

    const heart = (hx: number, hy: number, hs: number) => {
      ctx.beginPath();
      ctx.moveTo(hx, hy + hs * 0.4);
      ctx.bezierCurveTo(hx - hs, hy, hx - hs * 0.7, hy - hs * 0.9, hx, hy - hs * 0.35);
      ctx.bezierCurveTo(hx + hs * 0.7, hy - hs * 0.9, hx + hs, hy, hx, hy + hs * 0.4);
      ctx.fill();
    };

    let raf = 0;
    const draw = () => {
      const t = frameRef.current / 30;
      ctx.clearRect(0, 0, W, H);

      const glow = ctx.createRadialGradient(960, 430, 60, 960, 430, 1000);
      glow.addColorStop(0, 'rgba(255, 45, 120, 0.16)');
      glow.addColorStop(0.5, 'rgba(120, 20, 60, 0.08)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      for (const h of hearts) {
        const rise = ((t * h.speed + h.phase * 300) % (H + 200)) - 100;
        const hy = H - rise;
        const hx = h.x + Math.sin(t * 1.5 + h.phase) * h.sway;
        ctx.fillStyle = 'rgba(255, 60, 140, 0.14)';
        heart(hx, hy, h.size * (1 + 0.15 * Math.sin(t * 3 + h.phase)));
      }

      const gx = -((frameRef.current * 7) % 120);
      ctx.globalAlpha = 0.05;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(grain, gx, 0, W + 120, H);
      ctx.drawImage(grain, gx - 120, 0, W + 120, H);
      ctx.globalAlpha = 1;

      const vig = ctx.createRadialGradient(960, 540, 500, 960, 540, 1250);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.55)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  const frameRef = useRef(0);
  frameRef.current = useFrame();

  return (
    <canvas
      ref={canvasRef}
      width={1920}
      height={1080}
      style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', display: 'block' }}
    />
  );
};

/* ── dark glass panel ── */
const Glass: React.FC<{ style?: React.CSSProperties; children: React.ReactNode }> = ({ style, children }) => (
  <div
    style={{
      background: 'rgba(255, 255, 255, 0.05)',
      border: '1px solid rgba(255, 255, 255, 0.14)',
      borderRadius: 20,
      backdropFilter: 'blur(16px)',
      WebkitBackdropFilter: 'blur(16px)',
      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.12), 0 18px 50px rgba(0,0,0,0.5)',
      ...style,
    }}
  >
    {children}
  </div>
);

const Cursor: React.FC<{ active: boolean }> = ({ active }) => {
  const frame = useFrame();
  const on = active && Math.floor(frame / 18) % 2 === 0;
  return (
    <span style={{ color: PINK, opacity: on ? 1 : 0.25 }}>▊</span>
  );
};

const MonoLabel: React.FC<{ text: string; color?: string }> = ({ text, color = 'rgba(255,255,255,0.55)' }) => (
  <div style={{ fontFamily: MONO, fontSize: 18, letterSpacing: '0.28em', color, textTransform: 'uppercase' }}>
    {text}
  </div>
);

/* ── scene transition: flash-cut at boundaries (2026 jump-cut trend) ── */
const FlashCut: React.FC<{ at: number; color: string }> = ({ at, color }) => {
  const frame = useFrame();
  const t = clamp((frame - at) / 8, -1, 1);
  const flash = interpolate(t, [-0.25, 0, 0.5, 1], [0, 0.55, 0.1, 0], { extrapolateRight: 'clamp', extrapolateLeft: 'clamp' });
  if (flash <= 0.001) return <></>;
  return (
    <div
      aria-hidden
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 50,
        background: `radial-gradient(circle at 50% 50%, ${color} 0%, transparent 70%)`,
        opacity: flash,
        filter: 'blur(4px)',
      }}
    />
  );
};

/* ── scene effects: glitch / neon grid / star tunnel ── */
const GlitchBurst: React.FC<{ frame: number; local: number; intensity: number }> = ({ frame, local, intensity }) => {
  const g = frame;
  const glitch = 0.45 + 0.35 * Math.sin(g * 27) * Math.cos(g * 37);
  const slices = [
    { color: '#ff2e84', off: Math.sin(g * 23) * 1.5 },
    { color: '#06d6a8', off: Math.cos(g * 31) * 1.5 },
    { color: '#9b5de4', off: Math.sin(g * 29) * -1.5 },
  ];
  if (intensity <= 0) return null;
  const op = clamp(intensity * glitch * 0.6, 0, 0.35);
  const z = clamp(intensity * (0.3 + 0.7 * Math.sin(g * 41)), 0, 1);
  return (
    <div
      aria-hidden
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        opacity: op,
        zIndex: 0,
        filter: `blur(${z * 2}px)`,
        transform: `translate(${Math.sin(g * 31) * z * 4}px, ${Math.cos(g * 27) * z * 4}px)`,
      }}
    >
      {slices.map((s, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            top: `${(i / 3) * 100}%`,
            left: s.off,
            right: -s.off,
            height: '33%',
            background: s.color,
            mixBlendMode: 'screen',
            opacity: clamp(intensity * 0.25, 0, 0.22),
            transform: `translateX(${s.off}px) scaleX(${1 + Math.sin(g * 50 + i) * 0.03})`,
          }}
        />
      ))}
    </div>
  );
};

const NeonGrid: React.FC = () => {
  const frame = useFrame();
  const t = frame / 60;
  return (
    <div
      aria-hidden
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
        background:
          'repeating-conic-gradient(from 0deg at 50% 50%, rgba(255,45,120,0.04) 0 2deg, transparent 2deg 12deg)',
        transform: `rotate(${t}rad) scale(${1.05 + 0.03 * Math.sin(t * 1.3)})`,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(to bottom, transparent 49.5%, rgba(255,255,255,0.03) 50%, transparent 50.5%), linear-gradient(to right, transparent 49.5%, rgba(255,60,140,0.03) 50%, transparent 50.5%)',
          backgroundSize: '60px 60px',
          transform: `translate(${Math.sin(t * 0.9) * 6}px, ${Math.cos(t * 0.7) * 4}px)`,
        }}
      />
    </div>
  );
};

const StarTunnel: React.FC = () => {
  const frame = useFrame();
  const t = (frame - 560) / 260;
  const rings = Array.from({ length: 11 }, (_, i) => i);
  return (
    <div
      aria-hidden
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    >
      {rings.map((r) => {
        const phase = (r / 11) * Math.PI * 2;
        const s = interpolate(t, [0, 1], [0.6 + 0.2 * (r / 11), 2.4 + 1.2 * (r / 11)]);
        return (
          <div
            key={r}
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: 100 + 60 * r,
              height: 100 + 60 * r,
              marginLeft: -(50 + 30 * r),
              marginTop: -(50 + 30 * r),
              borderRadius: '50%',
              border: `1px solid rgba(255,255,255,${0.05 + 0.12 * (t - r / 11) * s})`,
              transform: `scale(${s}) rotate(${t * 30 + phase}deg)`,
              opacity: clamp(0.15 + 0.85 * (t - r / 13), 0, 0.95),
            }}
          />
        );
      })}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(circle at 50% 40%, transparent 55%, rgba(11,15,22,0.85) 100%)',
        }}
      />
    </div>
  );
};

const MoonGlow: React.FC = () => {
  const frame = useFrame();
  const pulse = 0.55 + 0.25 * Math.sin(frame / 16);
  return (
    <div
      aria-hidden
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        background: `radial-gradient(circle at 50% 42%, rgba(255,45,120,${pulse * 0.16}) 0%, transparent 60%)`,
      }}
    />
  );
};

/* ── hero kinetic title ── */
const HeroTitle: React.FC = () => {
  const frame = useFrame();
  const words = [
    { chars: 'ZERO'.split(''), pink: false },
    { chars: 'TWO'.split(''), pink: true },
  ];
  let idx = 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 34 }}>
      {words.map((word, wi) => (
        <div key={wi} style={{ display: 'flex', overflow: 'hidden' }}>
          {word.chars.map((c, ci) => {
            const order = wi * 4 + ci;
            const start = 8 + order * 5;
            const t = interpolate(frame, [start, start + 26], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            const rise = springSettle(t);
            const pop = 0.97 + 0.1 * springSettle(t);
            const shimmer = 0.6 + 0.4 * Math.sin(frame / 10 + order * 0.8);
            return (
              <span
                key={ci}
                style={{
                  display: 'inline-block',
                  transform: `translateY(${(1 - rise) * 130}%) skewX(${(1 - rise) * 8}deg) scale(${pop})`,
                  opacity: 0.15 + rise * 0.85,
                  fontFamily: MONO,
                  fontSize: 184,
                  fontWeight: 800,
                  letterSpacing: '0.02em',
                  color: word.pink
                    ? `rgba(255, 60, 130, ${0.75 + shimmer * 0.25})`
                    : `rgba(255, 255, 255, ${0.82 + shimmer * 0.18})`,
                  textShadow: word.pink ? '0 0 42px rgba(255, 45, 120, 0.55)' : '0 0 24px rgba(255,255,255,0.18)',
                  marginRight: word.chars.length - 1 === ci ? 0 : 2,
                  willChange: 'transform, opacity',
                }}
              >
                {c}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t: number): number => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = t - 1;
  return 1 + c3 * x * x * x + c1 * x * x;
};
const smoothstep = (t: number): number => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/* ── professional easing library (graph-editor style curves) ── */
const clamp01 = (v: number): number => clamp(v, 0, 1);
const easeOutQuart = (t: number): number => 1 - Math.pow(1 - t, 4);
const easeOutQuint = (t: number): number => 1 - Math.pow(1 - t, 5);
const easeInQuart = (t: number): number => t * t * t * t;
const easeInOutQuint = (t: number): number =>
  t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;
const easeOutExpo = (t: number): number => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const easeInOutExpo = (t: number): number =>
  t === 0 || t === 1
    ? t
    : t < 0.5
      ? Math.pow(2, 20 * t - 10) / 2
      : (2 - Math.pow(2, -20 * t + 10)) / 2;

/* cubic bezier solver — same math as AE/Chrome easing graphs */
const bezier = (x1: number, y1: number, x2: number, y2: number) => {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const solveX = (x: number): number => {
    let t = x;
    for (let i = 0; i < 8; i++) {
      const x0 = ((ax * t + bx) * t + cx) * t;
      const err = x0 - x;
      if (Math.abs(err) < 1e-5) return t;
      const dx = (3 * ax * t + 2 * bx) * t + cx;
      if (Math.abs(dx) < 1e-5) break;
      t -= err / dx;
    }
    return t;
  };
  return (t: number): number => {
    const p = clamp01(t);
    const s = solveX(p);
    return ((ay * s + by) * s + cy) * s;
  };
};
const easeInOutStandard = bezier(0.42, 0, 0.58, 1);
const easeOutAnticipate = bezier(0.34, 1.56, 0.64, 1); // overshoot settle — the AE "graph handles up"
const easeInBack2 = (t: number): number => {
  const c1 = 2.2;
  const c3 = c1 + 1;
  return c3 * t * t * t - c1 * t * t;
};

/* spring settle — position overshoots ~12% then returns to rest with 1 wobble */
const springSettle = (t: number): number => {
  const p = clamp01(t);
  const decay = Math.exp(-3.6 * p);
  const bounce = Math.sin(p * Math.PI * 3.2 + 0.35);
  return 1 - decay * (0.14 * bounce + 0.06 * Math.sin(p * Math.PI * 6.4));
};

/* ── word captions (pink kinetic) ── */
type CaptionToken = { word: string; startSec: number; endSec: number; emoji?: string };

/* word-level timestamps extracted from the actual TTS WAVs via silence-gap
   detection (see scripts/word_timing.py) — professional karaoke-grade sync */
const WORD_TIMES: Record<string, [number, number][]> = {
  'line_1.wav': [[0.095, 1.238], [1.238, 2.042], [2.042, 2.325], [2.325, 2.978], [2.978, 3.975], [3.975, 4.365]],
  'line_2.wav': [[0.095, 0.233], [0.233, 0.738], [0.738, 0.893], [0.893, 1.198], [1.198, 1.382], [1.382, 1.502], [1.46, 2.025]],
  'line_3.wav': [[0.07, 0.593], [0.593, 0.987], [0.987, 1.292], [1.292, 1.512], [1.512, 1.962], [1.962, 2.522], [2.522, 2.732], [2.732, 3.26]],
  'line_4.wav': [[0.06, 0.165], [0.165, 0.535], [0.535, 0.873], [0.873, 1.01], [1.01, 1.485]],
  'dialog_1.wav': [[0.19, 0.562], [0.562, 1.265], [1.265, 1.373], [1.373, 1.507], [1.507, 1.657], [1.657, 1.768], [1.768, 2.34]],
  'dialog_2.wav': [[0.16, 0.378], [0.378, 0.497], [0.417, 0.833], [0.833, 1.317], [1.317, 1.408], [1.408, 2.243], [2.243, 2.772], [2.772, 3.6]],
  'dialog_3.wav': [[0.155, 0.375], [0.375, 1.592], [1.592, 2.8], [2.8, 3.495], [3.495, 3.76]],
};

const buildWords = (text: string, durationSec: number, file?: string): CaptionToken[] => {
  const raw = text.split(' ').filter(Boolean);
  const times = (file && WORD_TIMES[file]) || null;
  return raw.map((w, i) => {
    let startSec: number;
    let endSec: number;
    if (times && times[i]) {
      startSec = times[i][0];
      endSec = times[i][1];
    } else {
      const weights = raw.map((x) => x.length + 2);
      const total = weights.reduce((a, b) => a + b, 0);
      const span = (weights[i] / total) * durationSec;
      const t0 = raw.slice(0, i).reduce((a, _, j) => a + (weights[j] / total) * durationSec, 0.15);
      startSec = t0;
      endSec = t0 + span;
    }
    const token: CaptionToken = { word: w, startSec, endSec };
    if (w.toLowerCase().includes('darling')) token.emoji = '💘';
    if (w.toLowerCase() === 'zero' || w.toLowerCase() === 'two') token.emoji = '🩷';
    return token;
  });
};

const FPS = 30;

const SmoothWord: React.FC<{ token: CaptionToken; localFrame: number; index: number }> = ({ token, localFrame, index }) => {
  const stagger = index * 3;
  const startF = token.startSec * FPS;
  const endF = token.endSec * FPS;
  // smoothed envelope: slow fade in, brief full-brightness hold mid-word, gentle fade out
  const tIn = interpolate(localFrame, [startF - 30 + stagger, startF + 12 + stagger], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const tOut = interpolate(localFrame, [endF - 8 + stagger, endF + 24 + stagger], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fadeIn = easeInOutQuint(tIn);
  const fadeOut = easeInOutQuint(tOut);
  const active = fadeIn * fadeOut;
  // karaoke-style "speaking" highlight: strongest right when the word is heard
  const speakPulse = Math.sin(Math.PI * clamp01((localFrame - startF) / Math.max(1, endF - startF)));
  const highlight = active * (0.75 + 0.25 * speakPulse);
  // Keep long single words from blowing out of the caption box
  const clampedSize = Math.min(44, Math.max(28, 320 / Math.max(1, token.word.length * 0.72)));

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        fontFamily: SANS,
        fontSize: clampedSize,
        fontWeight: 600,
        letterSpacing: '0.01em',
        color: `rgb(${Math.round(lerp(238, 255, highlight))}, ${Math.round(lerp(230, 70, highlight))}, ${Math.round(lerp(240, 130, highlight))})`,
        opacity: active,
        transform: `translateY(${-6 * fadeIn * fadeOut}px)`,
        textShadow: `0 0 ${10 + 30 * highlight}px rgba(255, 60, 150, ${0.35 + 0.5 * highlight}), 0 2px 8px rgba(0,0,0,0.7)`,
        margin: '0 8px',
        whiteSpace: 'nowrap',
        willChange: 'transform, opacity, color',
      }}
    >
      {token.word}
      {token.emoji ? (
        <span
          style={{
            fontSize: clampedSize * 0.82,
            opacity: active,
            willChange: 'transform, opacity',
            lineHeight: 1,
          }}
          aria-hidden="true"
        >
          {token.emoji}
        </span>
      ) : null}
    </span>
  );
};

const SmoothCaption: React.FC<{ words: CaptionToken[]; localFrame: number }> = ({ words, localFrame }) => (
  <div
    style={{
      display: 'flex',
      flexWrap: 'wrap',
      justifyContent: 'center',
      alignItems: 'center',
      gap: '2px',
      maxWidth: 1500,
      margin: '0 auto',
      lineHeight: 1.45,
      textAlign: 'center',
    }}
  >
    {words.map((w, i) => (
      <SmoothWord key={i} token={w} localFrame={localFrame} />
    ))}
  </div>
);

/* ── per-scene data ── */
const LINES: { text: string; durationSec: number; file: string; spec: string; speaker: string }[] = [
  { text: 'Hi darling! I am Zero Two.', durationSec: 4.82, file: 'line_1.wav', spec: 'ID: 002', speaker: 'ZERO_TWO' },
  { text: 'The one and only partner for you.', durationSec: 2.42, file: 'line_2.wav', spec: 'CODE: DARLING', speaker: 'ZERO_TWO' },
  { text: 'Let us fly away together, into the stars.', durationSec: 3.68, file: 'line_3.wav', spec: 'MODE: PARTNER', speaker: 'ZERO_TWO' },
  { text: 'Because you are my darling.', durationSec: 1.9, file: 'line_4.wav', spec: 'STATUS: YOURS', speaker: 'ZERO_TWO' },
  { text: 'You are the reason I keep fighting.', durationSec: 2.74, file: 'dialog_1.wav', spec: 'ANIME: ECHO', speaker: 'MOONLIGHT' },
  { text: 'Even if the world ends, I choose you.', durationSec: 4.04, file: 'dialog_2.wav', spec: 'ANIME: VOW', speaker: 'MOONLIGHT' },
  { text: 'Hold my hand, darling. Forever.', durationSec: 4.18, file: 'dialog_3.wav', spec: 'ANIME: TIES', speaker: 'MOONLIGHT' },
];

/* beat structure: intro(30) + 7 lines + outro(80) = 900 @ 30fps */
const SCENE_LENGTHS = [145, 90, 125, 75, 90, 130, 135];
const STARTS = [30, 175, 265, 390, 465, 555, 685];

/* ── UI chrome: bento glass cards ── */
const Chrome: React.FC<{ index: number }> = ({ index }) => {
  const local = useFrame();
  const op = easeOutQuart(interpolate(local, [0, 10], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));

  return (
    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: op, pointerEvents: 'none' }}>
      <Glass style={{ position: 'absolute', top: 44, left: 48, padding: '18px 26px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              background: PINK,
              boxShadow: `0 0 14px ${PINK}`,
            }}
          />
          <div style={{ fontFamily: MONO, fontSize: 20, letterSpacing: '0.3em', color: 'rgba(255,255,255,0.9)' }}>
            UNIT_02
          </div>
        </div>
        <div style={{ marginTop: 8 }}>
          <MonoLabel text="ZERO TWO // 002" color="rgba(255,255,255,0.4)" />
        </div>
      </Glass>

      <Glass style={{ position: 'absolute', top: 44, right: 48, padding: '18px 26px', minWidth: 250 }}>
        {LINES.slice(0, index + 1).map((l, i) => {
          const s = interpolate(local, [i * 18, i * 18 + 16], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, opacity: s, transform: `translateX(${(1 - s) * 14}px)` }}>
              <span style={{ color: PINK, fontFamily: MONO, fontSize: 16 }}>▸</span>
              <MonoLabel text={l.spec} />
            </div>
          );
        })}
        <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
          <MonoLabel text="OUTPUT" color="rgba(255,255,255,0.35)" />
          <Cursor active={index > 0} />
        </div>
      </Glass>

      <Glass style={{ position: 'absolute', left: 48, bottom: 40, padding: '14px 22px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontFamily: MONO, fontSize: 18, color: 'rgba(255,255,255,0.35)' }}>
            {String(index + 1).padStart(2, '0')} / 07
          </span>
          <span style={{ fontFamily: MONO, fontSize: 18, color: PINK }}>{'◆'.repeat(index + 1)}</span>
        </div>
      </Glass>
    </div>
  );
};

/* ── scene ── */
const Scene: React.FC<{ index: number }> = ({ index }) => {
  const local = useFrame();
  const line = LINES[index];
  const words = useMemo(() => buildWords(line.text, line.durationSec, line.file), [index]);
  const fadeInRaw = interpolate(local, [0, 22], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const fadeIn = easeInOutQuint(fadeInRaw);
  const fadeOut = easeInOutQuint(
    interpolate(local, [SCENE_LENGTHS[index] - 24, SCENE_LENGTHS[index]], [1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  );
  const opacity = fadeIn * fadeOut;

  return (
    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity }}>
      {index === 1 && <NeonGrid />}
      {index === 2 && <GlitchBurst frame={local} local={local} intensity={opacity} />}
      {index === 3 && <StarTunnel />}
      {(index === 4 || index === 5 || index === 6) && <MoonGlow />}
      <div
        style={{
          position: 'absolute',
          top: 86,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'min(1480px, 92%)',
        }}
      >
        <Glass
          style={{
            padding: '30px 40px 26px',
            background: 'rgba(10, 10, 16, 0.55)',
            transform: `translateY(${(1 - fadeIn) * -14}px)`,
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <HeroTitle />
            <div
              style={{
                marginTop: 16,
                fontFamily: MONO,
                fontSize: 18,
                letterSpacing: '0.3em',
                color: 'rgba(255, 170, 210, 0.65)',
                textTransform: 'uppercase',
                opacity: interpolate(local, [30, 46], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
                textShadow: '0 2px 10px rgba(0,0,0,0.7)',
              }}
            >
              — darling in the franxx —
            </div>
          </div>
        </Glass>
      </div>

       <div
        style={{
          position: 'absolute',
          top: 620,
          left: '50%',
          transform: `translateX(-50%) translateY(${(1 - fadeIn) * 26}px)`,
          width: 'min(1560px, 88%)',
        }}
      >
        <Glass style={{ padding: '64px 40px 22px', background: 'rgba(10,10,18,0.72)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <MonoLabel text={`[ VOICE: ${line.speaker} ]`} color="rgba(255,255,255,0.35)" />
            <span style={{ fontFamily: MONO, fontSize: 16, color: PINK }}>●</span>
            <Cursor active />
          </div>
          <SmoothCaption words={words} localFrame={local} />
        </Glass>
      </div>

      <Chrome index={index} />
    </div>
  );
};

/* ── parallax + camera micro-move wrapper (2026 "alive" framing) ── */
const ParallaxWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useFrame();
  const mx = Math.sin(frame / 90) * 8;
  const my = Math.cos(frame / 130) * 6;
  const zoom = 1 + 0.004 * Math.sin(frame / 180);
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        transform: `translate(${mx}px, ${my}px) scale(${zoom})`,
        willChange: 'transform',
      }}
    >
      {children}
    </div>
  );
};

/* ── intro beat: system boot hook (frames 0–30) ── */
const IntroBoot: React.FC = () => {
  const frame = useFrame();
  const t = clamp(frame / 24, 0, 1);
  const lineT = easeOutExpo(clamp(t / 0.7, 0, 1));
  const scan = clamp((frame - 10) / 10, 0, 1);
  const glintX = interpolate(easeInOutExpo(scan), [0, 1], [-80, 360]);
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 18,
        opacity: easeOutQuart(t),
      }}
    >
      <div style={{ fontFamily: MONO, fontSize: 34, letterSpacing: '0.28em', color: 'rgba(255,255,255,0.9)', textTransform: 'uppercase' }}>ID: 002</div>
      <div style={{ fontFamily: MONO, fontSize: 18, letterSpacing: '0.28em', color: 'rgba(255,255,255,0.45)', overflow: 'hidden', height: 20 }}>
        <div
          style={{
            width: `${lineT * 260}px`,
            height: 2,
            background: PINK,
            boxShadow: `0 0 12px ${PINK}`,
            transform: `translateX(${glintX}px)`,
          }}
        />
      </div>
      <div style={{ fontFamily: MONO, fontSize: 16, letterSpacing: '0.2em', color: 'rgba(255,60,140,0.8)', textTransform: 'uppercase' }}>STATUS: INITIALIZING</div>
    </div>
  );
};

/* ── outro rest: full-screen title hold with gentle pulse (frames 820–900) ── */
const OutroRest: React.FC = () => {
  const frame = useFrame();
  const beat = (frame - 820) / 80;
  const pulse = 1 + 0.012 * Math.sin(beat * Math.PI * 2.4);
  const fadeOut = interpolate(beat, [0.7, 1], [1, 0], { extrapolateRight: 'clamp', extrapolateLeft: 'clamp' });
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: fadeOut,
        transform: `scale(${pulse})`,
        textAlign: 'center',
      }}
    >
      <HeroTitle />
      <div
        style={{
          marginTop: 36,
          fontFamily: SANS,
          fontSize: 26,
          fontWeight: 600,
          letterSpacing: '0.14em',
          color: 'rgba(255,255,255,0.55)',
          textTransform: 'uppercase',
          textShadow: '0 2px 12px rgba(0,0,0,0.8)',
        }}
      >
        — darling in the franxx —
      </div>
    </div>
  );
};

/* ── subtle animated film scanlines + chroma drift (2026 analog-digital hybrid) ── */
const Scanlines: React.FC = () => {
  const frame = useFrame();
  const drift = (frame % 120) / 120;
  const op = 0.18 + 0.06 * Math.sin(frame / 22);
  return (
    <div
      aria-hidden
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        opacity: op,
        background:
          'repeating-linear-gradient(0deg, rgba(255,255,255,0.18) 0 1px, transparent 1px 4px), ' +
          'repeating-linear-gradient(90deg, rgba(255,45,120,0.06) 0 1px, transparent 1px 6px)',
        backgroundSize: '100% 100%',
        transform: `translateX(${drift * 60 - 30}px)`,
        willChange: 'transform, opacity',
      }}
    />
  );
};

export const ZeroTwoIntro: React.FC = () => {
  return (
    <Fill style={{ background: '#0a0a0e', position: 'relative', overflow: 'hidden' }}>
      <Backdrop />
      <Sequence from={0} durationInFrames={30} name="Intro Boot" trackIndex={0}>
        <IntroBoot />
      </Sequence>
      <ParallaxWrapper>
        {STARTS.map((from, i) => (
          <Sequence key={i} from={from} durationInFrames={SCENE_LENGTHS[i]} name={`Line ${i + 1}`} trackIndex={0}>
            <Scene index={i} />
          </Sequence>
        ))}
        {STARTS.map((from, i) => (
          <Sequence key={i} from={from} durationInFrames={SCENE_LENGTHS[i]} name={`Audio ${i + 1}`} trackIndex={1}>
            <Audio src={`/zero_two/${LINES[i].file}`} volume={0.9} />
          </Sequence>
        ))}
      </ParallaxWrapper>
      <Sequence from={820} durationInFrames={80} name="Outro" trackIndex={0}>
        <OutroRest />
      </Sequence>
      {/* music bed — meaningful love (instrumental), starting at 0:05 in the track */}
      <Sequence from={0} durationInFrames={900} name="Music Bed" trackIndex={2}>
        <Audio src="/audio/meaningful_love_instrumental.mp3" startFrom={150} volume={0.35} />
      </Sequence>

      {/* 2026 film-style warm color grade + soft light leaks (static, analog texture) */}
      <div
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background:
            'radial-gradient(ellipse at 50% 30%, rgba(255,255,255,0.06) 0%, transparent 55%),' +
            'radial-gradient(circle at 88% 22%, rgba(6,214,188,0.05) 0%, transparent 45%),' +
            'radial-gradient(circle at 12% 18%, rgba(255,45,120,0.04) 0%, transparent 45%),' +
            'radial-gradient(ellipse at 50% 50%, rgba(255,255,255,0.03) 0%, transparent 70%)',
        }}
      />
      <Scanlines />
      <FlashCut at={30} color="#ff2e84" />
      <FlashCut at={175} color="#ffffff" />
      <FlashCut at={265} color="#06d6a8" />
      <FlashCut at={390} color="#9b5de4" />
      <FlashCut at={465} color="#ffd166" />
      <FlashCut at={555} color="#06d6a8" />
      <FlashCut at={685} color="#ffffff" />
    </Fill>
  );
};
