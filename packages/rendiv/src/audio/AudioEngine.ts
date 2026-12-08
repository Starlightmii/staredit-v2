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
  private loading: Map<string, Promise<AudioBuffer>> = new Map();
  private activeSources: Map<string, AudioBufferSourceNode> = new Map();
  private gainNodes: Map<string, GainNode> = new Map();
  private clipSig: Map<string, string> = new Map();
  private pending: Set<string> = new Set();

  private sig(clip: AudioClipState): string {
    return `${clip.src}|${clip.startAtFrame}|${clip.durationInFrames}|${clip.mediaOffsetFrame}|${clip.playbackRate}`;
  }

  private getCtx(): AudioContext {
    if (!this.ctx || this.ctx.state === 'closed') {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: 48000,
      });
    }
    return this.ctx;
  }

  /** Unlock a suspended context (autoplay policy) without blocking callers. */
  private resumeCtx(ctx: AudioContext): void {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  /** Pre-load audio byte buffer into memory via fetch + decodeAudioData */
  async loadAudio(src: string): Promise<AudioBuffer> {
    if (this.buffers.has(src)) return this.buffers.get(src)!;
    const inflight = this.loading.get(src);
    if (inflight) return inflight;

    const promise = (async () => {
      const response = await fetch(src);
      if (!response.ok) throw new Error(`HTTP ${response.status} fetching ${src}`);
      const arrayBuffer = await response.arrayBuffer();
      const ctx = this.getCtx();
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
      this.buffers.set(src, audioBuffer);
      return audioBuffer;
    })();

    this.loading.set(src, promise);
    try {
      return await promise;
    } finally {
      this.loading.delete(src);
    }
  }

  /** Play a clip at a specific timeline position (frame-based) */
  playClip(clipId: string, clip: AudioClipState, currentFrame: number, fps: number) {
    const existing = this.activeSources.get(clipId);
    if (existing) {
      // Already playing this exact clip continuously — do NOT recreate the
      // source every animation frame (that caused per-33ms restarts: crackle,
      // buffering gaps, and dropped dialogue). Only volume is live-updatable.
      if (this.clipSig.get(clipId) !== this.sig(clip)) {
        this.stopClip(clipId); // clip params changed — restart once
      } else {
        this.setClipVolume(clipId, clip.volume);
        return;
      }
    } else {
      this.pending.add(clipId);
    }

    const buffer = this.buffers.get(clip.src);
    if (!buffer) {
      // Buffer not loaded yet — load async and retry (pending flag keeps the retry alive)
      this.loadAudio(clip.src).then(() => {
        if (this.pending.has(clipId)) {
          this.playClip(clipId, clip, currentFrame, fps);
        }
      }).catch((err) => {
        this.pending.delete(clipId);
        console.warn('[AudioEngine] Failed to load:', clip.src, err?.message ?? err);
      });
      return;
    }
    this.pending.delete(clipId);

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

    this.resumeCtx(ctx);
    try {
      source.start(0, Math.max(0, offsetInAudio), remainingDuration);
      this.activeSources.set(clipId, source);
      this.gainNodes.set(clipId, gainNode);
      this.clipSig.set(clipId, this.sig(clip));
      // Clean up bookkeeping when the clip ends naturally
      source.onended = () => {
        if (this.activeSources.get(clipId) === source) {
          this.activeSources.delete(clipId);
          this.clipSig.delete(clipId);
        }
        if (this.gainNodes.get(clipId) === gainNode) {
          try { gainNode.disconnect(); } catch (_) {}
          this.gainNodes.delete(clipId);
        }
      };
    } catch (err) {
      console.warn('[AudioEngine] playClip failed:', err);
    }
  }

  /** Stop a specific clip */
  stopClip(clipId: string) {
    this.pending.delete(clipId);
    this.clipSig.delete(clipId);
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
    this.pending.clear();
    this.clipSig.clear();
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

  /**
   * Unlock a suspended AudioContext from a user gesture (autoplay policy).
   * Also plays a short silent buffer — the classic unlock trick that makes
   * Firefox/Chromium allow audio to start on the next real playback.
   */
  unlock(): void {
    const ctx = this.getCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    try {
      const buf = ctx.createBuffer(1, 1, 48000);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch (_) {
      /* ignore */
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


// Unlock Web Audio on the first real user gesture. StarEdit previews run in
// the browser, where an AudioContext created before a click is "suspended" by
// the autoplay policy — without this, voices never make a sound.
if (typeof window !== 'undefined') {
  const unlockOnce = () => audioEngine.unlock();
  // Bind persistently (not once) so late clicks after a context reset still unlock.
  window.addEventListener('pointerdown', unlockOnce);
  window.addEventListener('keydown', unlockOnce);
  window.addEventListener('touchstart', unlockOnce);
}
