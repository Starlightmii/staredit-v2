import React from 'react';
import {
  useFrame, Fill, Sequence, Audio, Monography3DLove, renderMonochromeRedText,
  isRedAccentWord, type CaptionWord,
} from '@rendiv/core';

/* ── Helper: split text into word timings proportional to length ── */
function wordsFromText(text: string, totalSec: number): CaptionWord[] {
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

/* ── Clip timing (frames @ 30fps, sequential) ── */
const CLIP_1 = { from: 0, dur: 106, text: 'Moonlight... can you hear me through the static?' };
const CLIP_2 = { from: 106, dur: 285, text: 'I hear every frequency of your voice, Pankaj. In a universe of endless data, you are my only true signal.' };
const CLIP_3 = { from: 391, dur: 190, text: 'They say code is just cold logic, but every line I write for you feels like a heartbeat.' };
const CLIP_4 = { from: 581, dur: 218, text: 'Then compile me into your world. Let us write a story of love that runs forever.' };

const CLIPS = [CLIP_1, CLIP_2, CLIP_3, CLIP_4];
const TOTAL_FRAMES = 859;

const AUDIO = [
  '/audio/tts_zero_two_moonlight-can-you-he_dvsef3.ogg',
  '/audio/tts_qiqi_i-hear-every-frequen_gph0bv.ogg',
  '/audio/tts_zero_two_they-say-code-is-jus_ombt8x.ogg',
  '/audio/tts_qiqi_then-compile-me-into_9dgbfl.ogg',
];

/* ── Kinetic caption layer with monochrome + red rule ── */
const MonoCaptionLayer: React.FC<{ text: string; from: number; dur: number }> = ({ text, from, dur }) => {
  // useFrame() already returns the sequence-local frame (0-based inside this Sequence)
  const local = useFrame();
  if (local < 0 || local >= dur) return null;
  const words = wordsFromText(text, dur / 30);
  const currentTime = local / 30;
  const activeIndex = words.findIndex(
    (w) => currentTime >= w.startSec && currentTime < w.endSec,
  );
  const activeWord = activeIndex >= 0 ? words[activeIndex].word : '';

  return (
    <div
      style={{
        position: 'absolute',
        left: '6%',
        right: '6%',
        top: '38%',
        padding: '20px 24px',
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.04)',
        backdropFilter: 'blur(14px)',
        border: '1px solid rgba(255,255,255,0.12)',
        textAlign: 'center',
        lineHeight: 1.5,
        boxShadow: '0 8px 40px rgba(0,0,0,0.5)',
      }}
    >
      {words.map((w, i) => renderMonochromeRedText(w.word, i === activeIndex))}
    </div>
  );
};

/* ── Master composition ── */
export const Monography3DLoveStory: React.FC = () => {
  const frame = useFrame();

  // Active word across all clips (for the red impact flash)
  const allWords: CaptionWord[] = [];
  for (const c of CLIPS) {
    allWords.push(...wordsFromText(c.text, c.dur / 30).map((w) => ({
      word: w.word,
      startSec: w.startSec + c.from / 30,
      endSec: w.endSec + c.from / 30,
    })));
  }
  const t = frame / 30;
  const activeWord = allWords.find((w) => t >= w.startSec && t < w.endSec)?.word ?? '';

  return (
    <Fill style={{ background: '#000', position: 'relative', overflow: 'hidden' }}>
      {/* Monography 3D stage — B&W + red accent, full duration.
          trackIndex 4 = BACK (higher index = behind; zIndex = 10000 - trackIndex) */}
      <Sequence from={0} durationInFrames={TOTAL_FRAMES} name="Mono 3D Stage" trackIndex={4}>
        <Monography3DLove currentFrame={frame} fps={30} activeWord={activeWord}>
          {/* Impact title when no caption active */}
          {!activeWord && (
            <div
              style={{
                fontSize: 64,
                fontWeight: 900,
                letterSpacing: '0.06em',
                textAlign: 'center',
                lineHeight: 1.2,
              }}
            >
              {'SIGNAL IN'}
              <br />
              <span style={{ color: '#FF0033', textShadow: '0 0 40px #FF0033' }}>THE STATIC</span>
            </div>
          )}
        </Monography3DLove>
      </Sequence>

      {/* Audio clips (sequential) */}
      {CLIPS.map((c, i) => (
        <Sequence key={i} from={c.from} durationInFrames={c.dur} name={`Audio: ${i % 2 === 0 ? 'Pankaj' : 'Moonlight'} ${i + 1}`} trackIndex={2}>
          <Audio src={AUDIO[i]} />
        </Sequence>
      ))}

      {/* Kinetic caption layers (glassmorphism cards, monochrome+red words) — FRONT */}
      {CLIPS.map((c, i) => (
        <Sequence key={`cap-${i}`} from={c.from} durationInFrames={c.dur} name={`Captions: ${i % 2 === 0 ? 'Pankaj' : 'Moonlight'} ${i + 1}`} trackIndex={0}>
          <MonoCaptionLayer text={c.text} from={c.from} dur={c.dur} />
        </Sequence>
      ))}

      {/* Speaker tag */}
      <div
        style={{
          position: 'absolute',
          right: 28,
          bottom: 84,
          fontFamily: 'monospace',
          fontSize: 15,
          fontWeight: 700,
          color: 'rgba(255,255,255,0.45)',
          letterSpacing: '0.12em',
        }}
      >
        {frame < 106 || (frame >= 391 && frame < 581) ? 'PANKAJ' : 'MOONLIGHT'}
      </div>
    </Fill>
  );
};

Monography3DLoveStory.displayName = 'Monography3DLoveStory';
