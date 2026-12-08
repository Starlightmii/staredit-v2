import React, { useEffect, useRef } from 'react';
import { Audio, Fill, Sequence, useFrame } from '@rendiv/core';
import {
  AnimatedText,
  fadeIn,
  slideUp,
  scaleIn,
  bounce,
  typewriter,
  scramble,
  blurIn,
  rotateIn,
} from '@rendiv/text';

const Center: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div
    style={{
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'column',
    }}
  >
    {children}
  </div>
);

const RAINBOW = ['#ff0000', '#ff8800', '#ffee00', '#00cc44', '#0088ff', '#8800ff'];

const rainbowAt = (frame: number, delay = 0): string =>
  RAINBOW[Math.floor((frame - delay) / 8) % RAINBOW.length];

const CAT_FACES = [
  '(^•ﻌ•^)',
  '(=^･ω･^=)',
  '(｡◕‿◕｡)',
  '(≧◡≦)',
  '(¬‿¬)',
  '(◕ᴗ◕✿)',
  '(=ↀωↀ=)',
  '(^･ᴗ･^)',
  '(♥‿♥)',
  '(◠‿◠)',
  '(^‿^)',
  '(•ᴗ•)',
];

const seeded = (cell: number, cycle: number): number => {
  const x = Math.sin(cell * 127.1 + cycle * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const CatAsciiBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const COLS = 12;
    const ROWS = 30;
    const TILE_W = 1920 / COLS;
    const TILE_H = 1080 / ROWS;
    const SWITCH_MS = 400;

    let raf = 0;
    const draw = (time: number) => {
      const cycle = Math.floor(time / SWITCH_MS);
      const hueBase = (time / 60) % 360;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = '22px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
          const cell = row * COLS + col;
          const face = CAT_FACES[Math.floor(seeded(cell, cycle) * CAT_FACES.length)];
          const hue = (hueBase + seeded(cell, cycle + 2) * 360) % 360;
          ctx.fillStyle = `hsl(${hue}, 35%, 72%)`;
          ctx.fillText(face, col * TILE_W + TILE_W / 2, row * TILE_H + TILE_H / 2);
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={1920}
      height={1080}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        display: 'block',
        opacity: 0.9,
      }}
    />
  );
};

const bigText = (color: string) => ({
  color,
  fontSize: 200,
  fontWeight: 900,
  fontFamily: 'system-ui, sans-serif',
  letterSpacing: '0.02em',
});

const subText = (color: string) => ({
  color,
  fontSize: 30,
  fontWeight: 600,
  fontFamily: 'system-ui, sans-serif',
  letterSpacing: '0.35em',
  textTransform: 'uppercase' as const,
});

/* Scene 1 — rainbow reveal */
const RainbowIntro: React.FC = () => {
  const frame = useFrame();
  const color = frame < 45 ? '#000000' : rainbowAt(frame);
  return (
    <Center>
      <AnimatedText
        text="Rijia"
        splitBy="character"
        animation={fadeIn({ durationInFrames: 24 })}
        stagger={4}
        style={bigText(color)}
      />
    </Center>
  );
};

/* Scene 2 — typewriter + tagline */
const TypewriterScene: React.FC = () => (
  <Center>
    <AnimatedText
      text="Rijia"
      splitBy="character"
      animation={typewriter({ durationInFrames: 6 })}
      stagger={6}
      style={{ ...bigText('#111111'), fontFamily: 'ui-monospace, monospace' }}
    />
    <div style={{ marginTop: 32 }}>
      <AnimatedText
        text="typing it out"
        splitBy="word"
        animation={slideUp({ durationInFrames: 18 })}
        stagger={8}
        style={subText('#666666')}
      />
    </div>
  </Center>
);

/* Scene 3 — scramble decode */
const ScrambleScene: React.FC = () => (
  <Center>
    <AnimatedText
      text="RIJIA"
      splitBy="character"
      animation={scramble({ durationInFrames: 24 })}
      stagger={5}
      style={{ ...bigText('#111111'), letterSpacing: '0.1em' }}
    />
  </Center>
);

/* Scene 4 — bouncing rainbow letters */
const BounceScene: React.FC = () => {
  const frame = useFrame();
  return (
    <Center>
      <AnimatedText
        text="Rijia"
        splitBy="character"
        animation={bounce({ durationInFrames: 14 })}
        stagger={9}
        style={bigText(rainbowAt(frame, 30))}
      />
    </Center>
  );
};

/* Scene 5 — blur in, rotate subtitle */
const BlurRotateScene: React.FC = () => (
  <Center>
    <AnimatedText
      text="Rijia"
      splitBy="word"
      animation={blurIn({ durationInFrames: 20 })}
      style={{ ...bigText('#111111') }}
    />
    <div style={{ marginTop: 32 }}>
      <AnimatedText
        text="in focus"
        splitBy="word"
        animation={rotateIn({ durationInFrames: 24 })}
        stagger={10}
        style={subText('#888888')}
      />
    </div>
  </Center>
);

/* Scene 6 — scale in finale */
const ScaleFinale: React.FC = () => {
  const frame = useFrame();
  return (
    <Center>
      <AnimatedText
        text="Rijia ♥"
        splitBy="character"
        animation={scaleIn({ durationInFrames: 18 })}
        stagger={7}
        style={bigText(rainbowAt(frame, 20))}
      />
      <div style={{ marginTop: 32 }}>
        <AnimatedText
          text="the end"
          splitBy="word"
          animation={slideUp({ durationInFrames: 20 })}
          stagger={10}
          style={subText('#111111')}
        />
      </div>
    </Center>
  );
};

export const PankajNegative: React.FC = () => {
  return (
    <Fill style={{ background: '#ffffff', position: 'relative', overflow: 'hidden' }}>
      <CatAsciiBackground />
      <Sequence from={0} durationInFrames={160} name="Rainbow Intro" trackIndex={0}>
        <RainbowIntro />
      </Sequence>
      <Sequence from={0} durationInFrames={160} name="Compliment 1" trackIndex={1}>
        <Audio src="/compliments/rijia_1.wav" />
      </Sequence>
      <Sequence from={160} durationInFrames={150} name="Typewriter" trackIndex={0}>
        <TypewriterScene />
      </Sequence>
      <Sequence from={160} durationInFrames={150} name="Compliment 2" trackIndex={1}>
        <Audio src="/compliments/rijia_2.wav" />
      </Sequence>
      <Sequence from={310} durationInFrames={150} name="Scramble" trackIndex={0}>
        <ScrambleScene />
      </Sequence>
      <Sequence from={310} durationInFrames={150} name="Compliment 3" trackIndex={1}>
        <Audio src="/compliments/rijia_3.wav" />
      </Sequence>
      <Sequence from={460} durationInFrames={150} name="Bounce" trackIndex={0}>
        <BounceScene />
      </Sequence>
      <Sequence from={460} durationInFrames={150} name="Compliment 4" trackIndex={1}>
        <Audio src="/compliments/rijia_4.wav" />
      </Sequence>
      <Sequence from={610} durationInFrames={200} name="Scale Finale" trackIndex={0}>
        <ScaleFinale />
      </Sequence>
      <Sequence from={610} durationInFrames={200} name="Compliment 5" trackIndex={1}>
        <Audio src="/compliments/rijia_5.wav" />
      </Sequence>
    </Fill>
  );
};
