import React, { useEffect, useRef } from 'react';
import { CanvasElement, Fill, useFrame } from '@rendiv/core';

// Sad romantic lines for introvert boys
const SAD_LINES = [
  'i keep your hoodie on my floor',
  'i never said i love you',
  'but i mean it every time',
  'you are my safe place',
  'the quiet kind of love',
  'for the boy who keeps it inside',
];

// Seeded random for consistent patterns
const seeded = (a: number, b: number): number => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// Rain drop system
type RainDrop = {
  x: number;
  y: number;
  speed: number;
  length: number;
  opacity: number;
  thick: number;
};

const useRaindrops = (count: number): RainDrop[] => {
  const drops = useRef<RainDrop[]>([]);
  useEffect(() => {
    const arr: RainDrop[] = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: (seeded(i, 0) * 0.6 + 0.2) * 100,
        y: (seeded(i, 1) * 0.7 + 0.1) * 100,
        speed: 2 + seeded(i, 2) * 5,
        length: 8 + seeded(i, 3) * 12,
        opacity: 0.3 + seeded(i, 4) * 0.4,
        thick: 1 + seeded(i, 5) * 2,
      });
    }
    drops.current = arr;
  }, []);
  return drops.current;
};

const RainDropUI: React.FC<{ drop: RainDrop }> = ({ drop }) => {
  const frame = useFrame();
  const t = frame / 30;
  return (
    <div
      style={{
        position: 'absolute',
        left: drop.x + '%',
        top: drop.y + '%',
        width: drop.length,
        height: drop.thick,
        background: `rgba(173, 216, 230, ${drop.opacity})`,
        borderRadius: 1,
        boxShadow: `0 0 2px rgba(173, 216, 230, ${drop.opacity * 0.5})`,
        transform: `translateY(${Math.sin(t * drop.speed + drop.y * 8) * 15}px)`,
        opacity: drop.opacity,
      }}
    />
  );
};

const useRainUI = (count: number) => {
  const drops = useRaindrops(count);
  return drops.map((drop, i) => <RainDropUI key={i} drop={drop} />);
};

// Fade-in text component
const FadeInText: React.FC<{ text: string; delay: number; progress: number }> = ({ text, delay, progress }) => {
  const visible = progress > delay ? 1 : 0;
  const opacity = visible * Math.min(1, (progress - delay) / (1 - delay));
  return (
    <div
      style={{
        position: 'absolute',
        left: 50,
        top: 40 + Math.floor(SAD_LINES.indexOf(text)) * 45,
        transform: 'translateX(-50%)',
        fontFamily: "'Trebuchet MS', system-ui, sans-serif",
        fontSize: 24,
        color: 'rgba(255, 255, 255, 0.8)',
        textShadow: '0 1px 2px rgba(0,0,0,0.5)',
        opacity,
        transition: 'opacity 1s ease-in-out',
        whiteSpace: 'pre-wrap',
      }}
    >
      {text}
    </div>
  );
};

const SadIntrovertBoy: React.FC = () => {
  const frame = useFrame();
  const t = frame / 30; // 30fps
  const progress = Math.min(t / 25, 1); // 25 seconds

  // Background: dark desaturated mood color that evolves
  const bgHue = 270 + progress * 10; // purple-ish to slightly redder
  const bgColor = `rgba(20, 10, 30, ${0.6 + progress * 0.2})`;

  return (
    <CanvasElement id="sad-boy" width={1080} height={1920}>
      <Fill color={bgColor} />

      {/* Rain effect - 120 drops */}
      <div style={{ position: 'relative', width: '100%', height: '100%' }}>
        {useRainUI(120).map((drop, i) => drop)}
      </div>

      {/* Sad romantic text lines, fading in progressively */}
      {SAD_LINES.map((line, i) => (
        <FadeInText key={i} text={line} delay={i * 0.15} progress={progress} />
      ))}

      {/* Subtle pulsing corner glow */}
      <div
        style={{
          position: 'absolute',
          width: '30%',
          height: '30%',
          left: 35,
          top: 35,
          border: '1px solid rgba(255, 105, 180, 0.4)',
          borderRadius: 20,
          opacity: 0.4 + Math.sin(t * 2) * 0.1,
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: '30%',
          height: '30%',
          right: 35,
          bottom: 35,
          border: '1px solid rgba(255, 105, 180, 0.4)',
          borderRadius: 20,
          opacity: 0.4 + Math.cos(t * 2) * 0.1,
          pointerEvents: 'none',
        }}
      />
    </CanvasElement>
  );
};

export default SadIntrovertBoy;