import React, { useContext, useEffect, useRef } from 'react';
import { TimelineContext } from '../context/TimelineContext';
import { SequenceContext } from '../context/SequenceContext';
import { CompositionContext } from '../context/CompositionContext';
import { RendivEnvironmentContext } from '../context/RendivEnvironmentContext';
import { computeLoopStartFrames } from '../compute-loop-offsets';
import { audioEngine, type AudioClipState } from '../audio/AudioEngine';

export interface AudioProps {
  src: string;
  /** Frame offset into the audio to start from. Default: 0 */
  startFrom?: number;
  /** Frame at which to stop the audio (relative to the audio timeline). */
  endAt?: number;
  /** Volume from 0 to 1. Default: 1 */
  volume?: number;
  /** Playback speed multiplier. Default: 1 */
  playbackRate?: number;
  muted?: boolean;
}

export function Audio({
  src,
  startFrom = 0,
  endAt,
  volume = 1,
  playbackRate = 1,
  muted = false,
}: AudioProps): React.ReactElement | null {
  const timeline = useContext(TimelineContext);
  const sequence = useContext(SequenceContext);
  const composition = useContext(CompositionContext);
  const { environment } = useContext(RendivEnvironmentContext);

  const isRendering = environment === 'rendering';
  const fps = composition?.fps ?? 30;

  const localFrame = timeline.frame - sequence.accumulatedOffset;
  const audioFrame = localFrame + startFrom;
  const currentTime = audioFrame / fps;

  // Compute effective playback rate
  const effectiveRate = playbackRate * sequence.accumulatedPlaybackRate;

  // Compute effective duration
  const effectiveDuration = endAt !== undefined
    ? Math.min(sequence.durationInFrames, endAt - startFrom)
    : sequence.durationInFrames;

  const compositionDuration = composition?.durationInFrames ?? Infinity;

  // Unique clip ID for this audio instance
  const clipIdRef = useRef<string>(`audio-${src}-${sequence.id}`);
  const clipId = clipIdRef.current;

  // Pre-load audio buffer on mount
  useEffect(() => {
    if (muted || volume === 0) return;
    audioEngine.loadAudio(src).catch((err) => {
      console.warn('[Rendiv Audio] Failed to preload:', src, err?.message ?? err);
    });
  }, [src, muted, volume]);

  // Track last playback state to detect start/pause/seek transitions.
  // During a normal continuous frame advance we MUST NOT stop+restart the
  // clip (that produced per-frame restarts => crackling, buffering gaps, and
  // dropped dialogue). We only (re)start on an actual transition.
  const lastPlayRef = useRef<{ playing: boolean; frame: number; sig: string }>({
    playing: false,
    frame: -1,
    sig: '',
  });

  // Sync playback: play/pause/seek on transitions only
  useEffect(() => {
    if (isRendering) return;
    const st = lastPlayRef.current;

    const stop = () => {
      audioEngine.stopClip(clipId);
      lastPlayRef.current = { playing: false, frame: timeline.frame, sig: '' };
    };

    if (muted || volume === 0 || !timeline.playing) {
      stop();
      return;
    }

    const startFrames = computeLoopStartFrames(sequence.accumulatedOffset, sequence.loopStack, compositionDuration);

    // Check if playhead is within any loop iteration of this clip
    let shouldPlay = false;
    let targetStartFrame = 0;

    for (const startFrame of startFrames) {
      const clipStartAtFrame = startFrame + startFrom;
      const clipEndFrame = clipStartAtFrame + effectiveDuration;
      // Gate in ABSOLUTE timeline frames (matching the engine's absolute
      // startAtFrame). Using the local audioFrame here doubled the offset,
      // so later clips only became audible at 2x their start frame or never.
      if (timeline.frame >= clipStartAtFrame && timeline.frame < clipEndFrame) {
        shouldPlay = true;
        targetStartFrame = clipStartAtFrame;
        break;
      }
    }

    if (!shouldPlay) {
      stop();
      return;
    }

    const clipState: AudioClipState = {
      src,
      volume: muted ? 0 : volume,
      playbackRate: effectiveRate,
      startAtFrame: targetStartFrame,
      durationInFrames: effectiveDuration,
      mediaOffsetFrame: startFrom,
    };
    const sig = `${clipId}|${targetStartFrame}|${effectiveDuration}|${effectiveRate}`;
    const currentlyPlaying = audioEngine.isPlaying(clipId);

    const isContinuous =
      currentlyPlaying &&
      st.sig === sig &&
      Math.abs(timeline.frame - st.frame) === 1;

    if (isContinuous) {
      // Normal continuous advance — keep the existing source alive, just track volume.
      audioEngine.setClipVolume(clipId, clipState.volume);
    } else {
      // Start, resume after pause, seek, or param change. If the buffer is
      // still decoding, playClip queues a retry; isPlaying stays false until
      // it actually starts, so the next frame retries instead of dropping the line.
      audioEngine.playClip(clipId, clipState, timeline.frame, fps);
    }

    lastPlayRef.current = { playing: audioEngine.isPlaying(clipId), frame: timeline.frame, sig };
  }, [
    timeline.frame,
    timeline.playing,
    isRendering,
    audioFrame,
    effectiveDuration,
    effectiveRate,
    volume,
    muted,
    src,
    sequence.id,
    sequence.accumulatedOffset,
    sequence.loopStack,
    startFrom,
    fps,
    compositionDuration,
    clipId,
  ]);

  // Stop on unmount only (deps fixed => cleanup runs just on unmount).
  useEffect(() => () => {
    audioEngine.stopClip(clipId);
  }, [clipId]);

  // Register media info for Studio timeline visualization
  useEffect(() => {
    if (isRendering) return;
    if (typeof window === 'undefined') return;
    const seqId = sequence.id;
    if (!seqId) return;
    const w = window as unknown as Record<string, unknown>;
    if (!w.__RENDIV_MEDIA_INFO__) {
      w.__RENDIV_MEDIA_INFO__ = new Map<string, { type: string; src: string }>();
    }
    const mediaMap = w.__RENDIV_MEDIA_INFO__ as Map<string, { type: string; src: string }>;
    mediaMap.set(seqId, { type: 'audio', src });
    document.dispatchEvent(new CustomEvent('rendiv:media-sync'));
    return () => {
      mediaMap.delete(seqId);
      document.dispatchEvent(new CustomEvent('rendiv:media-sync'));
    };
  }, [src, sequence.id, isRendering]);

  // Register audio source metadata for the renderer to collect.
  // Uses a content-based key and no cleanup so entries persist across
  // the entire rendering session (Audio may unmount between frames).
  useEffect(() => {
    if (muted || volume === 0) return;
    if (typeof window === 'undefined') return;
    const w = window as unknown as Record<string, unknown>;
    if (!w.__RENDIV_AUDIO_SOURCES__) {
      w.__RENDIV_AUDIO_SOURCES__ = new Map<string, unknown>();
    }
    const sources = w.__RENDIV_AUDIO_SOURCES__ as Map<string, unknown>;
    const startFrames = computeLoopStartFrames(sequence.accumulatedOffset, sequence.loopStack, compositionDuration);
    for (const startFrame of startFrames) {
      const key = `audio|${src}|${startFrame}|${effectiveDuration}|${startFrom}|${volume}|${effectiveRate}`;
      sources.set(key, {
        type: 'audio' as const,
        src,
        startAtFrame: startFrame,
        durationInFrames: effectiveDuration,
        startFrom,
        volume,
        playbackRate: effectiveRate,
      });
    }
    // No cleanup — entries persist so the renderer can collect after all frames
  }, [src, sequence.accumulatedOffset, sequence.loopStack, compositionDuration, effectiveDuration, startFrom, volume, effectiveRate, muted]);

  // In rendering mode, audio is not captured via screenshots
  if (isRendering) return null;

  // No DOM element needed — Web Audio Engine handles playback entirely in memory
  return null;
}

Audio.displayName = 'Audio';
