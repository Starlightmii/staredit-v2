import React, { type CSSProperties, type ReactNode } from 'react';

/** Words that pop in crimson red — everything else stays monochrome */
const RED_WORD_RE = /love|heartbeat|signal|heart/i;

export function isRedAccentWord(word: string): boolean {
  return RED_WORD_RE.test(word);
}

export interface Monography3DLoveProps {
  /** Current frame for camera motion + grid scroll */
  currentFrame: number;
  /** Frames per second */
  fps: number;
  /** Scene content (typography, captions, etc.) */
  children: ReactNode;
  /** Active caption token (for red flash on love/heartbeat) */
  activeWord?: string;
  /** Extra container styles */
  style?: CSSProperties;
}

/**
 * Monography 3D — stark black/white 3D perspective stage with selective
 * crimson (#FF0033) accent reserved strictly for love/heartbeat/signal words.
 */
export function Monography3DLove({
  currentFrame,
  fps,
  children,
  activeWord,
  style,
}: Monography3DLoveProps): React.ReactElement {
  const time = currentFrame / fps;

  // 3D oscillating camera movement
  const rotateX = Math.sin(time * 1.5) * 8;
  const rotateY = Math.cos(time * 1.2) * 12;
  const translateZ = Math.sin(time * 2) * 15;

  const isLoveKeyword = activeWord ? isRedAccentWord(activeWord) : false;

  const rootStyle: CSSProperties = {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    backgroundColor: '#000',
    color: '#fff',
    overflow: 'hidden',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    userSelect: 'none',
    ...style,
  };

  return (
    <div style={rootStyle}>
      {/* 1. Animated monochrome tech grid (perspective floor) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.2,
          pointerEvents: 'none',
          backgroundImage:
            'linear-gradient(to right, #333 1px, transparent 1px), linear-gradient(to bottom, #333 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          transform: `perspective(800px) rotateX(60deg) translateY(${(currentFrame * 2) % 40}px) scale(2)`,
        }}
      />

      {/* 2. HUD corner brackets */}
      <div
        style={{
          position: 'absolute',
          top: 24,
          left: 24,
          fontSize: 12,
          color: '#737373',
          borderLeft: '2px solid rgba(255,255,255,0.4)',
          borderTop: '2px solid rgba(255,255,255,0.4)',
          padding: '4px 0 0 8px',
          letterSpacing: '0.08em',
        }}
      >
        SYS.MONO // V3.2
      </div>
      <div
        style={{
          position: 'absolute',
          top: 24,
          right: 24,
          fontSize: 12,
          color: '#737373',
          borderRight: '2px solid rgba(255,255,255,0.4)',
          borderTop: '2px solid rgba(255,255,255,0.4)',
          padding: '4px 8px 0 0',
          letterSpacing: '0.08em',
        }}
      >
        [ 3D PERSPECTIVE ]
      </div>

      {/* 3. Selective red impact flash */}
      {isLoveKeyword && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: 'rgba(255,0,51,0.10)',
            pointerEvents: 'none',
            zIndex: 10,
            animation: 'rendiv-red-pulse 0.5s ease-in-out infinite alternate',
          }}
        />
      )}

      {/* 4. 3D dynamic content viewport */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 20,
          perspective: 1200,
        }}
      >
        <div
          style={{
            transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(${translateZ}px)`,
            transformStyle: 'preserve-3d',
            transition: 'transform 0.1s ease-out',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          {children}
        </div>
      </div>

      {/* 5. Bottom tech ticker */}
      <div
        style={{
          position: 'absolute',
          bottom: 24,
          left: 24,
          right: 24,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 10,
          color: '#a3a3a3',
          borderBottom: '1px solid rgba(255,255,255,0.2)',
          paddingBottom: 8,
        }}
      >
        <div style={{ display: 'flex', gap: 16 }}>
          <span>FREQ: 44.1kHz</span>
          <span>LATENCY: 0.02ms</span>
        </div>
        <div style={{ fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
          STATUS:{' '}
          <span style={{ color: isLoveKeyword ? '#FF0033' : '#fff' }}>CONNECTED</span>
        </div>
      </div>

      <style>{'@keyframes rendiv-red-pulse { from { opacity: 1; } to { opacity: 0.4; } }'}</style>
    </div>
  );
}

/**
 * Render a single caption token with the monochrome+red rule:
 * love/heartbeat/signal words are always crimson with a red glow;
 * everything else is white (active) or grey (inactive).
 */
export function renderMonochromeRedText(word: string, isActive: boolean): React.ReactElement {
  const isRedWord = isRedAccentWord(word);

  if (isRedWord) {
    return (
      <span
        key={word}
        style={{
          fontWeight: 900,
          color: '#FF0033',
          display: 'inline-block',
          transform: isActive ? 'scale(1.25)' : 'scale(1)',
          transition: 'transform 0.1s ease-out',
          textShadow: '0 0 20px #FF0033, 0 0 40px #FF0033',
          marginRight: '0.28em',
        }}
      >
        {word.toUpperCase()}
      </span>
    );
  }

  return (
    <span
      key={word}
      style={{
        fontWeight: 800,
        display: 'inline-block',
        marginRight: '0.28em',
        transition: 'all 0.1s ease-out',
        transform: isActive ? 'scale(1.1)' : 'scale(1)',
        color: isActive ? '#fff' : '#737373',
        textShadow: isActive ? '0 0 10px rgba(255,255,255,0.8)' : 'none',
      }}
    >
      {word}
    </span>
  );
}

Monography3DLove.displayName = 'Monography3DLove';
