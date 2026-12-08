import React from 'react';
import { Fill, interpolate, Sequence, useFrame, useCompositionConfig } from '@rendiv/core';

const C = {
  bg: '#0b0f16',
  sun: '#ffd166',
  beam: '#fff7b2',
  water: '#3a9cff',
  text: '#e8f0ff',
  hi: '#06d6a8',
  accent: '#ff6b6b',
  pink: '#ff2e84',
  violet: '#9b5de4',
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/* ── sun with pulsing glow ── */
const Sun: React.FC<{ frame: number }> = ({ frame }) => {
  const pulse = 1 + 0.06 * Math.sin(frame / 14);
  return (
    <div
      aria-hidden
      style={{
        position: 'absolute',
        left: 540,
        top: 170,
        width: 130,
        height: 130,
        marginLeft: -65,
        marginTop: -65,
        borderRadius: '50%',
        background: `radial-gradient(circle, ${C.sun} 0%, ${C.sun} 60%, transparent 70%)`,
        transform: `scale(${pulse})`,
        filter: `drop-shadow(0 0 40px ${C.sun})`,
      }}
    />
  );
};

/* ── animated white-light beam that travels down-right ── */
const Beam: React.FC<{ frame: number }> = ({ frame }) => {
  const t = clamp(frame / 18, 0, 1);
  const x1 = interpolate(t, [0, 1], [540, 820]);
  const y1 = interpolate(t, [0, 1], [170, 420]);
  const x2 = interpolate(t, [0, 1], [540, 980]);
  const y2 = interpolate(t, [0, 1], [170, 560]);
  const wid = interpolate(t, [0, 0.3, 1], [0, 8, 2]);
  return (
    <div
      aria-hidden
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: 1920,
        height: 1080,
        pointerEvents: 'none',
        background:
          t < 0.03 ? 'transparent' :
          `linear-gradient(120deg, ${C.beam} 0%, transparent ${wid}%)`,
        transform: `rotate(${interpolate(t, [0, 1], [0, 28])}deg)`,
        opacity: clamp(t, 0, 0.4) - clamp(t - 0.35, 0, 0.7),
        filter: `blur(${interpolate(t, [0, 1], [0, 3])}px)`,
      } as React.CSSProperties}
    />
  );
};

/* ── a single big water droplet (the "prism") ── */
const Droplet: React.FC<{ frame: number }> = ({ frame }) => {
  const t = clamp((frame - 60) / 24, 0, 1);
  const s = interpolate(t, [0, 0.7, 1], [0, 1.02, 1]);
  const rise = interpolate(t, [0, 1], [80, 0]);
  return (
    <div
      aria-hidden
      style={{
        position: 'absolute',
        left: 660,
        top: 490,
        width: 90,
        height: 120,
        marginLeft: -45,
        borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%',
        background: 'linear-gradient(180deg, #8ec5ff 0%, #3a9cff 60%, #224477 100%)',
        transform: `translateY(${rise}px) scaleY(${Math.min(s, 1)})`,
        opacity: t,
        filter: 'drop-shadow(0 0 18px rgba(58,156,255,0.55))',
      }}
    />
  );
};

/* ── spectrum fan that bursts from the droplet ── */
const Spectrum: React.FC<{ frame: number }> = ({ frame }) => {
  const t = clamp((frame - 90) / 28, 0, 1);
  const open = interpolate(t, [0, 1], [0, 120]);
  const op = interpolate(t, [0, 0.1, 1], [0, 1, 0.85]);
  return (
    <div
      aria-hidden
      style={{
        position: 'absolute',
        left: 705,
        top: 520,
        width: 700,
        height: 320,
        marginLeft: -65,
        overflow: 'hidden',
        transform: `rotate(${open}deg)`,
        opacity: op,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'conic-gradient(from -60deg, #ff2e84, #9b5de4, #06d6a8, #ffd166, #3a9cff, #ff2e84)',
          filter: 'blur(1px)',
        }}
      />
    </div>
  );
};

/* ── the full rainbow arc, built from concentric bands ── */
const Rainbow: React.FC<{ frame: number }> = ({ frame }) => {
  const t = clamp((frame - 130) / 26, 0, 1);
  const build = interpolate(t, [0, 1], [0, 1]);
  const bands = [
    { c: C.pink, r: 420 },
    { c: C.violet, r: 370 },
    { c: '#06d6a8', r: 320 },
    { c: '#ffd162', r: 270 },
    { c: '#3a9cff', r: 220 },
    { c: '#ff6b6b', r: 170 },
  ];
  return (
    <div
      aria-hidden
      style={{
        position: 'absolute',
        left: 640,
        top: 560,
        width: 900,
        height: 520,
        marginLeft: -450,
        pointerEvents: 'none',
      }}
    >
      {bands.map((b, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 0,
            marginLeft: -b.r,
            width: b.r * 2,
            height: b.r,
            borderRadius: `${b.r}px ${b.r}px 0 0`,
            background: b.c,
            transform: `scaleY(${interpolate(build, [i / bands.length, 1], [0, 1])})`,
            opacity: interpolate(build, [i / bands.length, 1], [0, 0.85]),
            filter: 'blur(0)',
          }}
        />
      ))}
    </div>
  );
};

/* ── kinetic caption line ── */
const Line: React.FC<{ frame: number; inFrame: number; text: string; color?: string; size?: number; pos: 'top' | 'mid' | 'low' }> = ({
  frame, inFrame, text, color = C.text, size = 38, pos,
}) => {
  const t = clamp((frame - inFrame) / 18, 0, 1);
  const ease = 1 - Math.pow(1 - t, 3);
  const y = interpolate(ease, [0, 1], [40, 0]);
  const op = interpolate(t, [0, 0.05, 1], [0, 1, 1]);
  let top: number;
  if (pos === 'top') top = 120;
  else if (pos === 'mid') top = 920;
  else top = 760;
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top,
        width: '100%',
        textAlign: 'center',
        color,
        fontSize: size,
        fontWeight: 700,
        fontFamily: "'JetBrains Mono', ui-monospace, monospace",
        letterSpacing: '0.03em',
        textTransform: 'uppercase',
        transform: `translateY(${y}px)`,
        opacity: op,
        textShadow: `0 0 24px ${color}66, 0 2px 10px #000`,
        willChange: 'transform, opacity',
      }}
    >
      {text}
    </div>
  );
};

export const RainbowMicro: React.FC = () => {
  const { fps } = useCompositionConfig();
  const frame = useFrame();
  return (
    <Fill style={{ background: C.bg, overflow: 'hidden' }}>
      {/* stars backdrop */}
      <div
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at center, #121823 0%, #0b0f16 70%)',
        }}
      />
      <Sun frame={frame} />
      <Beam frame={frame} />
      <Droplet frame={frame} />
      <Spectrum frame={frame} />
      <Rainbow frame={frame} />

      {/* kinetic text beats */}
      <Sequence from={0} durationInFrames={18}>
        <Line frame={frame} inFrame={0} text="How does a rainbow form?" pos="top" size={44} color={C.hi} />
      </Sequence>
      <Sequence from={18} durationInFrames={18}>
        <Line frame={frame} inFrame={18} text="Sunlight + rain = separation" pos="mid" size={40} color={C.text} />
      </Sequence>
      <Sequence from={36} durationInFrames={24}>
        <Line frame={frame} inFrame={36} text="Light slows, bends, reflects" pos="mid" size={42} color={C.accent} />
      </Sequence>
      <Sequence from={60} durationInFrames={40}>
        <Line frame={frame} inFrame={60} text="Each colour takes its own angle" pos="mid" size={42} color={C.pink} />
      </Sequence>
      <Sequence from={100} durationInFrames={22}>
        <Line frame={frame} inFrame={100} text="And we see the spectrum" pos="low" size={44} color={C.violet} />
      </Sequence>
      <Sequence from={122} durationInFrames={20}>
        <Line frame={frame} inFrame={122} text="Save 🌈 for more 30s science hacks" pos="low" size={38} color={C.hi} />
      </Sequence>

      <div
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background:
            'radial-gradient(ellipse at 50% 30%, rgba(255,255,255,0.04), transparent 55%)',
        }}
      />
      <div style={{ position: 'absolute', bottom: 14, left: 0, width: '100%', textAlign: 'center', color: 'rgba(232,240,255,0.35)', fontSize: 18, fontFamily: 'monospace' }}>{`${Math.round(frame / fps)}s / 30`}</div>
    </Fill>
  );
};

void C;
