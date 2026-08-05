import React from 'react';
import { useFrame, Fill, interpolate, spring, useCompositionConfig, Easing } from '@rendiv/core';
import { GlowEffect, GlitchEffect } from '@rendiv/effects';

const COLORS = {
  bg: '#0a0010',
  pink: '#ff4d7a',
  hotPink: '#ff1a5e',
  gold: '#ffd700',
  softPink: '#ff8fab',
  white: '#fff8f0',
};

const HEARTS = [
  { x: 10, y: 20, size: 12, delay: 0, drift: 30 },
  { x: 25, y: 40, size: 8, delay: 10, drift: -20 },
  { x: 75, y: 15, size: 14, delay: 20, drift: 25 },
  { x: 85, y: 50, size: 10, delay: 5, drift: -35 },
  { x: 50, y: 10, size: 6, delay: 15, drift: 40 },
  { x: 15, y: 70, size: 16, delay: 25, drift: -15 },
  { x: 90, y: 75, size: 9, delay: 8, drift: 20 },
  { x: 60, y: 85, size: 7, delay: 12, drift: -25 },
  { x: 40, y: 5, size: 11, delay: 18, drift: 15 },
  { x: 5, y: 50, size: 13, delay: 22, drift: -10 },
];

const FloatingHeart: React.FC<{ x: number; y: number; size: number; delay: number; drift: number }> = ({
  x, y, size, delay, drift,
}) => {
  const frame = useFrame();
  const t = Math.max(0, frame - delay);
  const rise = interpolate(t, [0, 60], [0, -80], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const sway = Math.sin((t / 60) * Math.PI * 2) * drift;
  const scale = interpolate(t, [0, 10, 50, 60], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const opacity = interpolate(t, [0, 10, 50, 60], [0, 0.6, 0.6, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <span
      style={{
        position: 'absolute',
        left: `${x}%`,
        top: `${y}%`,
        fontSize: size,
        transform: `translate(${sway}px, ${rise}px) scale(${scale})`,
        opacity,
        color: COLORS.pink,
        filter: `drop-shadow(0 0 ${size}px ${COLORS.pink}66)`,
        willChange: 'transform, opacity',
      }}
    >
      ♥
    </span>
  );
};

const ILetter: React.FC = () => {
  const frame = useFrame();
  const { fps } = useCompositionConfig();
  const s = spring({ frame, fps, config: { damping: 10, stiffness: 100, mass: 0.6 } });
  const x = (1 - s) * -200;
  const opacity = interpolate(frame, [0, 15], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <span
      style={{
        color: COLORS.white,
        fontSize: 140,
        fontFamily: 'Georgia, serif',
        fontWeight: 700,
        fontStyle: 'italic',
        transform: `translateX(${x}px)`,
        opacity,
        textShadow: `0 0 40px ${COLORS.pink}88, 0 0 80px ${COLORS.pink}44`,
        display: 'inline-block',
      }}
    >
      I
    </span>
  );
};

const HeartSymbol: React.FC = () => {
  const frame = useFrame();
  const { fps } = useCompositionConfig();
  const beat = spring({ frame: frame % 20, fps, config: { damping: 6, stiffness: 200, mass: 0.3 } });
  const scale = 1 + (1 - beat) * 0.4;
  const pulseOpacity = interpolate(frame % 20, [0, 10, 20], [1, 0.7, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const hue = (frame * 1.5) % 30 + 340;
  return (
    <span
      style={{
        fontSize: 140,
        display: 'inline-block',
        transform: `scale(${scale})`,
        opacity: pulseOpacity,
        color: `hsl(${hue}, 100%, 65%)`,
        filter: `drop-shadow(0 0 30px hsl(${hue}, 100%, 65%, 0.6)) drop-shadow(0 0 60px hsl(${hue}, 100%, 65%, 0.3))`,
        textShadow: `0 0 40px hsl(${hue}, 100%, 65%, 0.5)`,
        margin: '0 20px',
        willChange: 'transform, opacity',
      }}
    >
      ♥
    </span>
  );
};

const ULetter: React.FC = () => {
  const frame = useFrame();
  const { fps } = useCompositionConfig();
  const delay = 10;
  const s = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 10, stiffness: 100, mass: 0.6 } });
  const x = (1 - s) * 200;
  const opacity = interpolate(Math.max(0, frame - delay), [0, 15], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <span
      style={{
        color: COLORS.white,
        fontSize: 140,
        fontFamily: 'Georgia, serif',
        fontWeight: 700,
        fontStyle: 'italic',
        transform: `translateX(${x}px)`,
        opacity,
        textShadow: `0 0 40px ${COLORS.pink}88, 0 0 80px ${COLORS.pink}44`,
        display: 'inline-block',
      }}
    >
      U
    </span>
  );
};

const Subtitle: React.FC = () => {
  const frame = useFrame();
  const delay = 60;
  const t = Math.max(0, frame - delay);
  const opacity = interpolate(t, [0, 20], [0, 0.8], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const y = interpolate(t, [0, 20], [30, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <span
      style={{
        color: COLORS.softPink,
        fontSize: 28,
        fontFamily: 'Georgia, serif',
        fontStyle: 'italic',
        opacity,
        transform: `translateY(${y}px)`,
        position: 'absolute',
        bottom: '30%',
        letterSpacing: 6,
        textShadow: `0 0 20px ${COLORS.pink}44`,
      }}
    >
      forever & always
    </span>
  );
};

const Sparkle: React.FC<{ x: number; y: number; delay: number; size: number }> = ({ x, y, delay, size }) => {
  const frame = useFrame();
  const t = Math.max(0, frame - delay);
  const cycle = t % 40;
  const opacity = interpolate(cycle, [0, 10, 20, 30, 40], [0, 1, 0.3, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const s = interpolate(cycle, [0, 10, 20, 30, 40], [0, 1.2, 0.8, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <span
      style={{
        position: 'absolute',
        left: `${x}%`,
        top: `${y}%`,
        fontSize: size,
        opacity,
        transform: `scale(${s})`,
        color: COLORS.gold,
        filter: `drop-shadow(0 0 6px ${COLORS.gold}88)`,
        willChange: 'transform, opacity',
      }}
    >
      ✦
    </span>
  );
};

const SPARKLES = [
  { x: 20, y: 30, delay: 5, size: 10 },
  { x: 80, y: 25, delay: 15, size: 8 },
  { x: 35, y: 60, delay: 25, size: 12 },
  { x: 70, y: 65, delay: 10, size: 9 },
  { x: 50, y: 20, delay: 20, size: 7 },
];

export const ILoveU: React.FC = () => {
  const frame = useFrame();
  const bgHue = interpolate(frame, [0, 180], [290, 320], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const radialGlow = `radial-gradient(circle at 50% 50%, hsla(${bgHue + 20}, 80%, 20%, 0.4) 0%, transparent 70%)`;

  return (
    <Fill
      style={{
        background: `linear-gradient(135deg, hsl(${bgHue}, 60%, 4%) 0%, hsl(${bgHue + 30}, 50%, 8%) 50%, hsl(${bgHue}, 60%, 4%) 100%)`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: radialGlow,
          pointerEvents: 'none',
        }}
      />

      {HEARTS.map((h, i) => (
        <FloatingHeart key={i} {...h} />
      ))}

      {SPARKLES.map((s, i) => (
        <Sparkle key={i} {...s} />
      ))}

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1,
          marginTop: -40,
        }}
      >
        <ILetter />
        <HeartSymbol />
        <ULetter />
      </div>

      <Subtitle />

      <span
        style={{
          position: 'absolute',
          bottom: '15%',
          fontSize: 12,
          color: `${COLORS.softPink}44`,
          fontFamily: 'Georgia, serif',
          fontStyle: 'italic',
          letterSpacing: 3,
        }}
      >
        made with ♥
      </span>
    </Fill>
  );
};
