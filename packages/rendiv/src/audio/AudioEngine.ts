/**
 * Web Audio Engine — high-performance audio playback via AudioBuffer scheduling.
 * Bypasses HTML5 <audio> element entirely, eliminating Firefox NS_ERROR_DOM_MEDIA_METADATA_ERR
 * and Range-request issues.
 */

export interface AudioClipState {
  src: string;
  volume: number;
  playbackRate: number;
  startAtFrame: number;
  durationInFrames: number;
  mediaOffsetFrame: number;
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private buffers: Map<string, AudioBuffer> = new Map();
  private activeSources: Map<string, AudioBufferSourceNode> = new Map();
  private gainNodes: Map<string, GainNode> = new Map();

  private getCtx(): AudioContext {
    if (!this.ctx || this.ctx.state === 'closed') {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return this.ctx;
  }

  /** Pre-load audio byte buffer into memory via fetch + decodeAudioData */
  async loadAudio(src: string): Promise<AudioBuffer> {
    if (this.buffers.has(src)) return this.buffers.get(src)!;

    const response = await fetch(src);
    if (!response.ok) throw new Error(`HTTP ${response.status} fetching ${src}`);
    const arrayBuffer = await response.arrayBuffer();
    const ctx = this.getCtx();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
    this.buffers.set(src, audioBuffer);
    return audioBuffer;
  }

  /** Play a clip at a specific timeline position (frame-based) */
  playClip(clipId: string, clip: AudioClipState, currentFrame: number, fps: number) {
    this.stopClip(clipId);
    const buffer = this.buffers.get(clip.src);
    if (!buffer) {
      // Buffer not loaded yet — load async and retry
      this.loadAudio(clip.src).then(() => {
        if (this.activeSources.has(clipId)) {
          this.playClip(clipId, clip, currentFrame, fps);
        }
      }).catch((err) => {
        console.warn('[AudioEngine] Failed to load:', clip.src, err?.message ?? err);
      });
      return;
    }

    const ctx = this.getCtx();
    const clipStartSec = clip.startAtFrame / fps;
    const currentSec = currentFrame / fps;
    const clipEndSec = (clip.startAtFrame + clip.durationInFrames) / fps;

    // Check if playhead is within clip bounds
    if (currentSec < clipStartSec || currentSec >= clipEndSec) return;

    const source = ctx.createBufferSource();
    const gainNode = ctx.createGain();

    source.buffer = buffer;
    source.playbackRate.value = clip.playbackRate;
    gainNode.gain.value = clip.volume;

    source.connect(gainNode);
    gainNode.connect(ctx.destination);

    // Calculate offset into the audio file
    const offsetInAudio = (currentSec - clipStartSec) + (clip.mediaOffsetFrame / fps);
    const remainingDuration = clipEndSec - currentSec;

    if (remainingDuration <= 0) return;

    try {
      source.start(0, Math.max(0, offsetInAudio), remainingDuration);
      this.activeSources.set(clipId, source);
      this.gainNodes.set(clipId, gainNode);
    } catch (err) {
      console.warn('[AudioEngine] playClip failed:', err);
    }
  }

  /** Stop a specific clip */
  stopClip(clipId: string) {
    const source = this.activeSources.get(clipId);
    if (source) {
      try { source.stop(); } catch (_) {}
      this.activeSources.delete(clipId);
    }
    const gain = this.gainNodes.get(clipId);
    if (gain) {
      try { gain.disconnect(); } catch (_) {}
      this.gainNodes.delete(clipId);
    }
  }

  /** Stop all active clips */
  stopAll() {
    this.activeSources.forEach((source) => {
      try { source.stop(); } catch (_) {}
    });
    this.activeSources.clear();
    this.gainNodes.forEach((gain) => {
      try { gain.disconnect(); } catch (_) {}
    });
    this.gainNodes.clear();
  }

  /** Update volume on a playing clip */
  setClipVolume(clipId: string, volume: number) {
    const gain = this.gainNodes.get(clipId);
    if (gain) {
      gain.gain.setValueAtTime(volume, this.getCtx().currentTime);
    }
  }

  /** Close the audio context */
  close() {
    this.stopAll();
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
    }
    this.buffers.clear();
  }

  /** Get current playback state */
  isPlaying(clipId: string): boolean {
    return this.activeSources.has(clipId);
  }
}

// Singleton instance
export const audioEngine = new AudioEngine();
