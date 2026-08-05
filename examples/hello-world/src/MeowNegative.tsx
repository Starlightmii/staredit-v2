import React, { useEffect, useMemo, useRef } from 'react';
import { Audio, Fill, interpolate, Sequence, useFrame } from '@rendiv/core';
import { AnimatedText, blurIn, bounce, fadeIn, rotateIn, scaleIn, scramble, slideUp, typewriter } from '@rendiv/text';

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

      const zoom = 1 + 0.03 * Math.sin(time / 4200);
      ctx.save();
      ctx.translate(960, 540);
      ctx.scale(zoom, zoom);
      ctx.translate(-960, -540);

      ctx.font = '22px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const waveX = (col: number, row: number) =>
        Math.sin(time / 850 + col * 0.7 + row * 0.3) * 18 +
        Math.cos(time / 1300 + col * 0.35) * 9;
      const waveY = (col: number, row: number) =>
        Math.sin(time / 1000 + col * 0.4 + row * 0.6) * 13;

      for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
          const cell = row * COLS + col;
          const face = CAT_FACES[Math.floor(seeded(cell, cycle) * CAT_FACES.length)];
          const hue = (hueBase + seeded(cell, cycle + 2) * 360) % 360;
          const bright =
            56 + 12 * Math.sin(time / 1800 + col * 0.5) + 8 * Math.sin(time / 2200 + row * 0.7);
          const alpha =
            0.35 + 0.35 * Math.abs(Math.sin(time / 1100 + cell * 0.09)) +
            0.1 * Math.sin(time / 700 + cell * 0.04);
          ctx.fillStyle = `hsla(${hue}, 55%, ${bright}%, ${Math.min(0.85, Math.max(0.18, alpha))})`;
          const fx = col * TILE_W + TILE_W / 2 + waveX(col, row);
          const fy = row * TILE_H + TILE_H / 2 + waveY(col, row);
          ctx.fillText(face, fx, fy);
        }
      }
      ctx.restore();

      const vignette = ctx.createRadialGradient(960, 540, 420, 960, 540, 1250);
      vignette.addColorStop(0, 'rgba(0,0,0,0)');
      vignette.addColorStop(1, 'rgba(0,0,0,0.6)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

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
  fontSize: 170,
  fontWeight: 900,
  fontFamily: "'Trebuchet MS', system-ui, sans-serif",
  letterSpacing: '0.02em',
});

const subText = (color: string) => ({
  color,
  fontSize: 26,
  fontWeight: 600,
  fontFamily: "'Trebuchet MS', system-ui, sans-serif",
  letterSpacing: '0.35em',
  textTransform: 'uppercase' as const,
});

const COMPLIMENTS: { text: string; durationSec: number }[] = [
  { text: 'Meow, you are the best brother anyone could ask for.', durationSec: 5.16 },
  { text: 'Hey Meow, your jokes always make my day.', durationSec: 4.88 },
  { text: 'Meow, you are my favorite person to hang out with.', durationSec: 4.84 },
  { text: 'Meow, thanks for always having my back.', durationSec: 4.8 },
  { text: 'Good night Meow, sweet dreams, you awesome brother.', durationSec: 6.42 },
];

const FPS = 30;

const easeOutBack = (t: number): number => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = t - 1;
  return 1 + c3 * x * x * x + c1 * x * x;
};

const smoothstep = (t: number): number => t * t * (3 - 2 * t);

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

type CaptionToken = { word: string; startSec: number; endSec: number; emoji?: string };

const buildWords = (text: string, durationSec: number): CaptionToken[] => {
  const raw = text.split(' ').filter(Boolean);
  const weights = raw.map((w) => w.length + 2);
  const total = weights.reduce((a, b) => a + b, 0);
  let t = 0.15;
  return raw.map((w, i) => {
    const span = (weights[i] / total) * durationSec;
    const token: CaptionToken = { word: w, startSec: t, endSec: t + span };
    if (w.replace(/[^a-zA-Z]/g, '').toLowerCase() === 'meow') {
      token.emoji = '🐱';
    }
    t += span;
    return token;
  });
};

const SmoothWord: React.FC<{ token: CaptionToken; localFrame: number }> = ({ token, localFrame }) => {
  const startF = token.startSec * FPS;
  const endF = token.endSec * FPS;
  const windowStart = startF - 8;
  const windowEnd = endF + 10;

  const tIn = interpolate(localFrame, [windowStart, startF + 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const tOut = interpolate(localFrame, [endF - 3, windowEnd], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const active = smoothstep(tIn) * tOut;

  const opacity = 0.35 + 0.65 * active;
  const scale = 1 + 0.34 * easeOutBack(tIn) * tOut;
  const lift = -9 * smoothstep(tIn) * tOut;
  const r = Math.round(lerp(238, 255, tIn));
  const g = Math.round(lerp(240, 230, tIn));
  const b = Math.round(lerp(245, 0, tIn));
  const glow = 18 * smoothstep(tIn) * tOut;

  return (
    <span
      style={{
        display: 'inline-block',
        fontFamily: "'Trebuchet MS', system-ui, sans-serif",
        fontSize: 54,
        fontWeight: 600,
        letterSpacing: '0.01em',
        color: `rgb(${r}, ${g}, ${b})`,
        opacity,
        transform: `translateY(${lift}px) scale(${scale})`,
        textShadow: `0 0 ${glow}px rgba(255, 225, 0, 0.85)`,
        margin: '0 12px',
        whiteSpace: 'nowrap',
        willChange: 'transform, opacity, color, text-shadow',
      }}
    >
      {token.word}
      {token.emoji ? (
        <span
          style={{
            position: 'absolute',
            top: -64,
            left: '50%',
            transform: `translateX(-50%) translateY(${(1 - tIn) * -22}px) rotate(${(1 - tIn) * -14}deg) scale(${scale})`,
            fontSize: 44,
            opacity,
            pointerEvents: 'none',
          }}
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
      maxWidth: 1600,
      margin: '0 auto',
      lineHeight: 1.7,
    }}
  >
    {words.map((w, i) => (
      <SmoothWord key={i} token={w} localFrame={localFrame} />
    ))}
  </div>
);

const SCENE_LENGTHS = [160, 150, 150, 150, 150, 160];

const SceneShell: React.FC<{ from: number; index: number; children: React.ReactNode }> = ({
  from,
  index,
  children,
}) => {
  const frame = useFrame();
  const local = frame - from;
  const fadeIn = interpolate(local, [0, 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fadeOut = interpolate(local, [SCENE_LENGTHS[index] - 20, SCENE_LENGTHS[index]], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <Center>
      <div style={{ opacity: fadeIn * fadeOut, width: '100%', height: '100%', position: 'relative' }}>
        {children}
      </div>
    </Center>
  );
};

const Captions: React.FC<{ from: number; compliment: number; top: number }> = ({ from, compliment, top }) => {
  const frame = useFrame();
  const { text, durationSec } = COMPLIMENTS[compliment];
  const words = useMemo(() => buildWords(text, durationSec), [text, durationSec]);
  return (
    <div
      style={{
        position: 'absolute',
        top,
        left: 0,
        right: 0,
        textAlign: 'center',
        padding: '0 100px',
      }}
    >
      <SmoothCaption words={words} localFrame={frame - from} />
    </div>
  );
};

const Counter: React.FC<{ index: number; opacity: number }> = ({ index, opacity }) => (
  <div
    style={{
      position: 'absolute',
      bottom: 36,
      right: 48,
      fontFamily: 'ui-monospace, monospace',
      fontSize: 22,
      letterSpacing: '0.3em',
      color: 'rgba(255,255,255,0.45)',
      opacity,
    }}
  >
    {String(index + 1).padStart(2, '0')} / 06
  </div>
);

/* Scene 1 — rainbow reveal + compliment 1 */
const RainbowIntro: React.FC<{ from: number }> = ({ from }) => {
  const frame = useFrame();
  const color = frame - from < 40 ? '#ffffff' : rainbowAt(frame - from);
  return (
    <SceneShell from={from} index={0}>
      <Center>
        <AnimatedText
          text="Meow"
          splitBy="character"
          animation={fadeIn({ durationInFrames: 22 })}
          stagger={4}
          style={bigText(color)}
        />
      </Center>
      <Captions from={from} compliment={0} top={640} />
      <Counter index={0} opacity={1} />
    </SceneShell>
  );
};

/* Scene 2 — typewriter + compliment 2 */
const TypewriterScene: React.FC<{ from: number }> = ({ from }) => (
  <SceneShell from={from} index={1}>
    <Center>
      <AnimatedText
        text="Meow"
        splitBy="character"
        animation={typewriter({ durationInFrames: 6 })}
        stagger={6}
        style={{ ...bigText('#ffffff'), fontFamily: 'ui-monospace, monospace' }}
      />
    </Center>
    <Captions from={from} compliment={1} top={640} />
    <Counter index={1} opacity={1} />
  </SceneShell>
);

/* Scene 3 — scramble + compliment 3 */
const ScrambleScene: React.FC<{ from: number }> = ({ from }) => (
  <SceneShell from={from} index={2}>
    <Center>
      <AnimatedText
        text="MEOW"
        splitBy="character"
        animation={scramble({ durationInFrames: 24 })}
        stagger={5}
        style={{ ...bigText('#ffffff'), letterSpacing: '0.12em' }}
      />
    </Center>
    <Captions from={from} compliment={2} top={640} />
    <Counter index={2} opacity={1} />
  </SceneShell>
);

/* Scene 4 — bounce + compliment 4 */
const BounceScene: React.FC<{ from: number }> = ({ from }) => {
  const frame = useFrame();
  return (
    <SceneShell from={from} index={3}>
      <Center>
        <AnimatedText
          text="Meow"
          splitBy="character"
          animation={bounce({ durationInFrames: 14 })}
          stagger={9}
          style={bigText(rainbowAt(frame - from, 30))}
        />
      </Center>
      <Captions from={from} compliment={3} top={640} />
      <Counter index={3} opacity={1} />
    </SceneShell>
  );
};

/* Scene 5 — blur + rotate + compliment 5 */
const BlurRotateScene: React.FC<{ from: number }> = ({ from }) => (
  <SceneShell from={from} index={4}>
    <Center>
      <AnimatedText
        text="Meow"
        splitBy="word"
        animation={blurIn({ durationInFrames: 20 })}
        style={{ ...bigText('#ffffff') }}
      />
      <div style={{ marginTop: 28 }}>
        <AnimatedText
          text="sweet dreams"
          splitBy="word"
          animation={rotateIn({ durationInFrames: 24 })}
          stagger={10}
          style={subText('#aaaaaa')}
        />
      </div>
    </Center>
    <Captions from={from} compliment={4} top={640} />
    <Counter index={4} opacity={1} />
  </SceneShell>
);

/* Scene 6 — scale finale + zzz */
const ScaleFinale: React.FC<{ from: number }> = ({ from }) => (
  <SceneShell from={from} index={5}>
    <ZzzOverlay />
    <Center>
      <AnimatedText
        text="Meow ♥"
        splitBy="character"
        animation={scaleIn({ durationInFrames: 18 })}
        stagger={7}
        style={bigText('#ffffff')}
      />
      <div style={{ marginTop: 28 }}>
        <AnimatedText
          text="the end"
          splitBy="word"
          animation={slideUp({ durationInFrames: 20 })}
          stagger={10}
          style={subText('#dddddd')}
        />
      </div>
    </Center>
    <Counter index={5} opacity={1} />
  </SceneShell>
);

const ZzzOverlay: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const zzz = Array.from({ length: 8 }, (_, i) => ({
      x: 700 + seeded(i, 0) * 520,
      y: 250 + seeded(i, 1) * 500,
      speed: 0.3 + seeded(i, 2) * 0.7,
      size: 18 + seeded(i, 3) * 26,
      phase: seeded(i, 4) * Math.PI * 2,
    }));
    const stars = Array.from({ length: 70 }, (_, i) => ({
      x: seeded(i, 5) * 1920,
      y: seeded(i, 6) * 400,
      size: 1 + seeded(i, 7) * 2.4,
      tw: seeded(i, 8) * Math.PI * 2,
    }));

    let raf = 0;
    const draw = (time: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const s of stars) {
        const tw = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(time / 900 + s.tw));
        ctx.fillStyle = `rgba(255, 245, 210, ${tw})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const z of zzz) {
        z.y -= z.speed * 1.6;
        if (z.y < 140) {
          z.y = 780;
          z.x = 700 + seeded(Math.floor(time / 9000) + z.phase, 0) * 520;
        }
        const wobble = Math.sin(time / 700 + z.phase) * 14;
        ctx.fillStyle = 'rgba(210, 190, 255, 0.8)';
        ctx.font = `${Math.round(z.size)}px ui-monospace, monospace`;
        ctx.fillText('z', z.x + wobble, z.y);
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
      }}
    />
  );
};

export const MeowNegative: React.FC = () => {
  return (
    <Fill style={{ background: '#000000', position: 'relative', overflow: 'hidden' }}>
      <CatAsciiBackground />
      <Sequence from={0} durationInFrames={160} name="Rainbow Intro" trackIndex={0}>
        <RainbowIntro from={0} />
      </Sequence>
      <Sequence from={0} durationInFrames={160} name="Audio 1" trackIndex={1}>
        <Audio src="/compliments/meow_1.wav" />
      </Sequence>
      <Sequence from={160} durationInFrames={150} name="Typewriter" trackIndex={0}>
        <TypewriterScene from={160} />
      </Sequence>
      <Sequence from={160} durationInFrames={150} name="Audio 2" trackIndex={1}>
        <Audio src="/compliments/meow_2.wav" />
      </Sequence>
      <Sequence from={310} durationInFrames={150} name="Scramble" trackIndex={0}>
        <ScrambleScene from={310} />
      </Sequence>
      <Sequence from={310} durationInFrames={150} name="Audio 3" trackIndex={1}>
        <Audio src="/compliments/meow_3.wav" />
      </Sequence>
      <Sequence from={460} durationInFrames={150} name="Bounce" trackIndex={0}>
        <BounceScene from={460} />
      </Sequence>
      <Sequence from={460} durationInFrames={150} name="Audio 4" trackIndex={1}>
        <Audio src="/compliments/meow_4.wav" />
      </Sequence>
      <Sequence from={610} durationInFrames={150} name="Blur + Rotate" trackIndex={0}>
        <BlurRotateScene from={610} />
      </Sequence>
      <Sequence from={610} durationInFrames={150} name="Audio 5" trackIndex={1}>
        <Audio src="/compliments/meow_5.wav" />
      </Sequence>
      <Sequence from={760} durationInFrames={160} name="Scale Finale" trackIndex={0}>
        <ScaleFinale from={760} />
      </Sequence>
    </Fill>
  );
};
