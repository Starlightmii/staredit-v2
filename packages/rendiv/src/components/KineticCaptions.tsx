import React, { useMemo } from 'react';

export interface CaptionWord {
  word: string;
  startSec: number;
  endSec: number;
}

export interface KineticCaptionsProps {
  words: CaptionWord[];
  currentFrame: number;
  fps?: number;
  fontSize?: number;
  activeColor?: string;
  inactiveColor?: string;
  align?: 'center' | 'bottom';
  padding?: number;
  emojis?: boolean;
}

const EMOJI_MAP: Record<string, string> = {
  love: '❤️',
  heart: '💗',
  heartbeat: '💓',
  signal: '📡',
  code: '💻',
  world: '🌍',
  forever: '∞',
  static: '📻',
  frequency: '📶',
  universe: '🌌',
  data: '🗄️',
  line: '📝',
  story: '📖',
};

/** Split text into word timings proportional to length */
export function wordsFromText(text: string, totalSec: number): CaptionWord[] {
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

/**
 * Kinetic captions — words light up sequentially as the playhead crosses
 * their timing window, with a subtle pop scale animation.
 */
export function KineticCaptions({
  words,
  currentFrame,
  fps = 30,
  fontSize = 44,
  activeColor = '#00FFFF',
  inactiveColor = 'rgba(255,255,255,0.85)',
  align = 'center',
  padding = 90,
  emojis = false,
}: KineticCaptionsProps): React.ReactElement {
  const currentTime = currentFrame / fps;

  const activeIndex = useMemo(() => {
    const i = words.findIndex(
      (w) => currentTime >= w.startSec && currentTime < w.endSec,
    );
    return i;
  }, [words, currentTime]);

  const containerStyle: React.CSSProperties = {
    position: 'absolute',
    left: '5%',
    right: '5%',
    textAlign: 'center',
    lineHeight: 1.5,
    zIndex: 30,
    pointerEvents: 'none',
    ...(align === 'bottom'
      ? { bottom: padding, alignItems: 'flex-end' }
      : { top: '38%' }),
  };

  return (
    <div style={containerStyle}>
      {words.map((w, i) => {
        const active = i === activeIndex;
        const word = w.word.toLowerCase();
        const emoji = emojis && EMOJI_MAP[word] ? ` ${EMOJI_MAP[word]}` : '';
        return (
          <span
            key={`${i}-${w.word}`}
            style={{
              fontWeight: 800,
              display: 'inline-block',
              marginRight: '0.22em',
              transition: 'all 0.1s ease-out',
              transform: active ? 'scale(1.18)' : 'scale(1)',
              color: active ? activeColor : inactiveColor,
              textShadow: active ? `0 0 24px ${activeColor}` : 'none',
            }}
          >
            {w.word}
            {emoji}
          </span>
        );
      })}
    </div>
  );
}

KineticCaptions.displayName = 'KineticCaptions';
