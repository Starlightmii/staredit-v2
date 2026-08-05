import React from 'react';
import { useFrame, Sequence, Fill, Audio, interpolate, spring } from '@rendiv/core';

/* ─── Star field background ─── */
const StarField: React.FC = () => {
  const stars = React.useMemo(() =>
    Array.from({ length: 60 }, () => ({
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 2.5 + 0.5,
      delay: Math.random() * 300,
    })), []);
  const frame = useFrame();
  return (
    <>
      {stars.map((s, i) => {
        const twinkle = Math.sin((frame + s.delay) * 0.08) * 0.5 + 0.5;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: s.size,
              height: s.size,
              borderRadius: '50%',
              backgroundColor: `rgba(255,255,255,${twinkle * 0.7 + 0.3})`,
              boxShadow: `0 0 ${s.size * 3}px rgba(255,255,255,${twinkle * 0.4})`,
            }}
          />
        );
      })}
    </>
  );
};

/* ─── Floating hearts ─── */
const FloatingHearts: React.FC = () => {
  const frame = useFrame();
  const hearts = React.useMemo(() =>
    Array.from({ length: 8 }, (_, i) => ({
      x: 15 + Math.random() * 70,
      startY: 80 + Math.random() * 20,
      delay: i * 25 + Math.random() * 20,
      speed: 0.15 + Math.random() * 0.15,
      size: 12 + Math.random() * 20,
      opacity: 0.3 + Math.random() * 0.4,
    })), []);
  return (
    <>
      {hearts.map((h, i) => {
        const t = Math.max(0, frame - h.delay) * h.speed;
        const y = h.startY - t;
        const opacity = interpolate(t, [0, 40, 100], [h.opacity, h.opacity, 0], {
          extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
        });
        const scale = interpolate(t, [0, 30], [0.5, 1.2], {
          extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
        });
        return (
          <span
            key={i}
            style={{
              position: 'absolute',
              left: `${h.x}%`,
              top: `${y}%`,
              fontSize: h.size,
              opacity,
              transform: `scale(${scale})`,
              filter: `drop-shadow(0 0 6px rgba(255,100,150,${opacity * 0.5}))`,
              pointerEvents: 'none',
            }}
          >
            ♥
          </span>
        );
      })}
    </>
  );
};

/* ─── Large glowing heart (phase 3 climax) ─── */
const ClimaxHeart: React.FC = () => {
  const frame = useFrame();
  const pulse = Math.sin(frame * 0.15) * 0.08 + 1;
  const glow = Math.sin(frame * 0.12) * 0.3 + 0.7;
  return (
    <span
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        transform: `translate(-50%, -50%) scale(${pulse})`,
        fontSize: 200,
        color: '#ff3366',
        opacity: 0.25,
        filter: `blur(4px) drop-shadow(0 0 40px rgba(255,51,102,${glow}))`,
        pointerEvents: 'none',
      }}
    >
      ♥
    </span>
  );
};

/* ─── Text with glow and bounce ─── */
interface GlowTextProps {
  text: string;
  from: number;
  duration: number;
  delay?: number;
  fontSize?: number;
  color?: string;
  glowColor?: string;
  y?: number;
}

const GlowText: React.FC<GlowTextProps> = ({
  text, from, duration, delay = 0,
  fontSize = 48, color = '#fff', glowColor = '#ff6b9d',
  y = 0,
}) => {
  const frame = useFrame();
  const t = Math.max(0, frame - delay);
  const progress = t / 30;
  const s = spring({
    frame: t,
    fps: 30,
    config: { damping: 14, stiffness: 100, mass: 0.6 },
  });
  const opacity = interpolate(t, [0, 10], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const translateY = (1 - s) * y * -1 + (frame < from + duration / 2 ? 0 : 0);
  const glowIntensity = interpolate(t % 40, [0, 20, 40], [0.6, 1, 0.6], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
  });

  return (
    <span
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        transform: `translate(-50%, calc(-50% + ${translateY}px))`,
        fontSize,
        fontWeight: 800,
        fontFamily: 'Georgia, serif',
        color,
        opacity,
        textShadow: `0 0 20px ${glowColor}, 0 0 60px ${glowColor}${Math.round(glowIntensity * 50).toString(16)}`,
        letterSpacing: '0.05em',
        whiteSpace: 'nowrap',
        textAlign: 'center',
      }}
    >
      {text}
    </span>
  );
};

/* ─── Subtitle text (smaller, secondary) ─── */
const SubText: React.FC<{
  text: string; from: number; delay?: number;
}> = ({ text, from, delay = 0 }) => {
  const frame = useFrame();
  const t = Math.max(0, frame - delay);
  const opacity = interpolate(t, [0, 15], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const y = interpolate(t, [0, 15], [30, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <span
      style={{
        position: 'absolute',
        left: '50%',
        top: 'calc(50% + 50px)',
        transform: `translate(-50%, ${y}px)`,
        fontSize: 22,
        fontWeight: 300,
        fontFamily: 'Georgia, serif',
        fontStyle: 'italic',
        color: 'rgba(255,255,255,0.7)',
        opacity,
        letterSpacing: '0.08em',
        whiteSpace: 'nowrap',
      }}
    >
      {text}
    </span>
  );
};

/* ─── Sparkle burst (phase 3) ─── */
const SparkleBurst: React.FC<{ from: number }> = ({ from }) => {
  const frame = useFrame();
  const particles = React.useMemo(() =>
    Array.from({ length: 20 }, (_, i) => ({
      angle: (i / 20) * 360,
      speed: 50 + Math.random() * 100,
      size: 2 + Math.random() * 4,
      delay: Math.random() * 5,
    })), []);
  return (
    <>
      {particles.map((p, i) => {
        const t = Math.max(0, frame - from - p.delay);
        const r = p.speed * (t / 30);
        const x = Math.cos((p.angle * Math.PI) / 180) * r;
        const y = Math.sin((p.angle * Math.PI) / 180) * r;
        const opacity = interpolate(t, [0, 10, 25], [1, 1, 0], {
          extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
        });
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: p.size,
              height: p.size,
              borderRadius: '50%',
              backgroundColor: '#ffd700',
              transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`,
              opacity,
              boxShadow: `0 0 ${p.size * 2}px #ffd700`,
              pointerEvents: 'none',
            }}
          />
        );
      })}
    </>
  );
};

/* ─── Main composition ─── */
export const LoveProposal: React.FC = () => {
  return (
    <Fill
      style={{
        background: 'linear-gradient(135deg, #0a0015 0%, #1a0025 30%, #2d0035 60%, #1a0010 100%)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Background layers (full duration) */}
      <Sequence from={0} durationInFrames={300} name="Stars" trackIndex={0}>
        <StarField />
      </Sequence>
      <Sequence from={0} durationInFrames={300} name="Hearts" trackIndex={1}>
        <FloatingHearts />
      </Sequence>

      {/* Phase 1 audio — independent draggable block */}
      <Sequence from={0} durationInFrames={122} name="Audio: Calm" trackIndex={2}>
        <Audio src="/audio/proposal-1.ogg" />
      </Sequence>

      {/* Phase 1 text */}
      <Sequence from={0} durationInFrames={130} name="Text: Calm" trackIndex={3}>
        <GlowText
          text="In a world full of chaos,"
          from={0}
          duration={130}
          delay={0}
          fontSize={56}
          color="#fff"
          glowColor="#ff6b9d"
          y={20}
        />
        <SubText text="you were my calm." from={0} delay={25} />
      </Sequence>

      {/* Phase 2 audio — independent draggable block */}
      <Sequence from={120} durationInFrames={109} name="Audio: Dream" trackIndex={2}>
        <Audio src="/audio/proposal-2.ogg" />
      </Sequence>

      {/* Phase 2 text */}
      <Sequence from={120} durationInFrames={120} name="Text: Dream" trackIndex={3}>
        <GlowText
          text="Every moment with you"
          from={0}
          duration={120}
          delay={0}
          fontSize={50}
          color="#ffe0f0"
          glowColor="#a855f7"
          y={20}
        />
        <SubText text="has been a beautiful dream." from={0} delay={25} />
      </Sequence>

      {/* Phase 3 audio — independent draggable block */}
      <Sequence from={230} durationInFrames={46} name="Audio: Proposal" trackIndex={2}>
        <Audio src="/audio/proposal-3.ogg" />
      </Sequence>

      {/* Phase 3 visual layers */}
      <Sequence from={230} durationInFrames={70} name="Big Heart" trackIndex={4}>
        <ClimaxHeart />
      </Sequence>
      <Sequence from={230} durationInFrames={70} name="Sparkles" trackIndex={5}>
        <SparkleBurst from={0} />
      </Sequence>
      <Sequence from={230} durationInFrames={70} name="Text: Proposal" trackIndex={3}>
        <GlowText
          text="Will you marry me?"
          from={0}
          duration={70}
          delay={5}
          fontSize={72}
          color="#fff"
          glowColor="#ff3366"
          y={15}
        />
      </Sequence>
    </Fill>
  );
};
