import { describe, it, expect, beforeEach, vi } from 'vitest';
import React from 'react';
import { render } from '@testing-library/react';
import { Audio } from '../components/Audio';
import { TimelineContext } from '../context/TimelineContext';
import { CompositionContext, type CompositionConfig } from '../context/CompositionContext';
import { RendivEnvironmentContext } from '../context/RendivEnvironmentContext';

const compositionConfig: CompositionConfig = {
  id: 'test',
  width: 1920,
  height: 1080,
  fps: 30,
  durationInFrames: 150,
  defaultProps: {},
};

function renderAudioInContext(
  ui: React.ReactElement,
  options?: { frame?: number; environment?: 'player' | 'rendering' | 'studio' },
) {
  const { frame = 0, environment = 'player' } = options ?? {};
  return render(
    <CompositionContext.Provider value={compositionConfig}>
      <RendivEnvironmentContext.Provider value={{ environment }}>
        <TimelineContext.Provider
          value={{
            frame,
            playing: false,
            playingRef: { current: false },
          }}
        >
          {ui}
        </TimelineContext.Provider>
      </RendivEnvironmentContext.Provider>
    </CompositionContext.Provider>,
  );
}

describe('Audio', () => {
  beforeEach(() => {
    // Reset the audio-source registry used by the FFmpeg stitch path
    (globalThis as Record<string, unknown>).__RENDIV_AUDIO_SOURCES__ = new Map();
  });

  it('does NOT render a DOM <audio> element in player mode (Web Audio engine)', () => {
    const { container } = renderAudioInContext(
      <Audio src="/test.mp3" />,
      { environment: 'player' },
    );
    expect(container.querySelector('audio')).toBeNull();
  });

  it('registers source metadata for the FFmpeg stitch path', () => {
    (globalThis as Record<string, unknown>).window = globalThis;
    const win = globalThis as unknown as Record<string, unknown>;
    win.__RENDIV_AUDIO_SOURCES__ = new Map<string, unknown>();
    renderAudioInContext(<Audio src="/test.mp3" />, { environment: 'player' });
    const sources = win.__RENDIV_AUDIO_SOURCES__ as Map<string, unknown>;
    let found = false;
    for (const v of Array.from(sources.values()) as Array<{ src?: string }>) {
      if (v && typeof v === 'object' && (v as { src?: string }).src === '/test.mp3') {
        found = true;
      }
    }
    expect(found).toBe(true);
  });

  it('renders null in rendering mode (audio not captured in screenshots)', () => {
    const { container } = renderAudioInContext(
      <Audio src="/test.mp3" />,
      { environment: 'rendering' },
    );
    expect(container.querySelector('audio')).toBeNull();
  });

  it('does NOT render a DOM <audio> element in studio mode either', () => {
    const { container } = renderAudioInContext(
      <Audio src="/test.mp3" />,
      { environment: 'studio' },
    );
    expect(container.querySelector('audio')).toBeNull();
  });
});