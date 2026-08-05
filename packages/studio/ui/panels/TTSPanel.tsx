import React, { useState, useCallback } from 'react';
import { colors, fonts } from '../styles';
import { copyTextToClipboard } from '../clipboard';

type Voice = 'qiqi' | 'mi' | 'zero_two';

const VOICES: { id: Voice; label: string }[] = [
  { id: 'qiqi', label: 'Moonlight (qiqi) — gentle, romantic' },
  { id: 'mi', label: 'Moonlight (mi) — bright, cheerful' },
  { id: 'zero_two', label: 'Zero Two (Darling) — playful' },
];

interface GeneratedClip {
  url: string;
  filename: string;
  text: string;
  durationSec: number;
  frames: number;
}

interface TTSPanelProps {
  fps: number;
}

export const TTSPanel: React.FC<TTSPanelProps> = ({ fps }) => {
  const [text, setText] = useState('');
  const [voice, setVoice] = useState<Voice>('qiqi');
  const [loading, setLoading] = useState(false);
  const [clip, setClip] = useState<GeneratedClip | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trimming, setTrimming] = useState(false);
  const [trimmedInfo, setTrimmedInfo] = useState<string | null>(null);

  const handleTrimSilence = useCallback(async () => {
    if (!clip) return;
    setTrimming(true);
    setError(null);
    setTrimmedInfo(null);
    try {
      const res = await fetch('/__rendiv_api__/audio/trim-silence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: clip.url, fps }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error((data as { error?: string }).error ?? `Trim failed: ${res.status}`);
      }
      const data = (await res.json()) as {
        ok: boolean;
        url: string;
        durationSec: number;
        durationFrames: number;
        regions: { startFrame: number; endFrame: number }[];
        originalDurationSec: number;
      };
      setClip({
        url: data.url,
        filename: data.url.split('/').pop() ?? 'trimmed.ogg',
        text: clip.text,
        durationSec: data.durationSec,
        frames: data.durationFrames,
      });
      const origFrames = Math.ceil(data.originalDurationSec * fps);
      const cutFrames = Math.max(0, origFrames - data.durationFrames);
      const regionDesc = data.regions.length > 0
        ? data.regions.map((r) => `${r.startFrame}-${r.endFrame}`).join(', ')
        : 'none (only leading/trailing trimmed)';
      setTrimmedInfo(`Removed ${cutFrames} frames (${data.regions.length} region${data.regions.length === 1 ? '' : 's'}: ${regionDesc})`);
      window.dispatchEvent(new CustomEvent('rendiv:assets-refresh'));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setTrimming(false);
    }
  }, [clip, fps]);

  const handleSynthesize = useCallback(async () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    setClip(null);

    try {
      const res = await fetch('/__rendiv_api__/tts/synthesize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed, voice }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error((data as { error?: string }).error ?? `Server error: ${res.status}`);
      }

      const data = (await res.json()) as {
        ok: boolean;
        url: string;
        filename: string;
        durationSec: number;
        durationFrames?: number;
        size: number;
        text: string;
        voice?: string;
      };

      const frames = data.durationFrames ?? Math.ceil(data.durationSec * fps);
      setClip({
        url: data.url,
        filename: data.filename,
        text: data.text,
        durationSec: data.durationSec,
        frames,
      });
      setText('');
      setCopied(false);
      // Notify AssetBrowser to refresh so the new file appears immediately
      window.dispatchEvent(new CustomEvent('rendiv:assets-refresh'));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [text, voice, fps]);

  const handleCopyCode = useCallback(() => {
    if (!clip) return;
    const snippet = `<Sequence from={0} durationInFrames={${clip.frames}} name="TTS: ${clip.text.slice(0, 20)}" trackIndex={2}>\n  <Audio src="${clip.url}" />\n</Sequence>`;
    copyTextToClipboard(snippet).then((ok) => {
      if (ok) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    });
  }, [clip]);

  const snippet = clip
    ? `<Sequence from={0} durationInFrames={${clip.frames}} name="TTS: ${clip.text.slice(0, 20)}" trackIndex={2}>\n  <Audio src="${clip.url}" />\n</Sequence>`
    : '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: 12, gap: 10, overflow: 'auto' }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: colors.textSecondary, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
        Moonlight TTS
      </div>

      {/* Voice selector */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <label style={{ fontSize: 10, color: colors.textMuted }}>Voice</label>
        <select
          value={voice}
          onChange={(e) => setVoice(e.target.value as Voice)}
          style={{
            padding: '6px 8px',
            fontSize: 12,
            fontFamily: fonts.sans,
            backgroundColor: colors.bg,
            color: colors.textPrimary,
            border: `1px solid ${colors.border}`,
            borderRadius: 4,
            outline: 'none',
          }}
        >
          {VOICES.map((v) => (
            <option key={v.id} value={v.id}>{v.label}</option>
          ))}
        </select>
      </div>

      {/* Text input */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
        <label style={{ fontSize: 10, color: colors.textMuted }}>Script</label>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type narration or dialogue..."
          rows={4}
          style={{
            flex: 1,
            padding: '6px 8px',
            fontSize: 12,
            fontFamily: fonts.sans,
            backgroundColor: colors.bg,
            color: colors.textPrimary,
            border: `1px solid ${colors.border}`,
            borderRadius: 4,
            outline: 'none',
            resize: 'vertical',
            minHeight: 60,
          }}
        />
      </div>

      {/* Generate button */}
      <button
        onClick={handleSynthesize}
        disabled={loading || !text.trim()}
        style={{
          padding: '8px 12px',
          fontSize: 12,
          fontWeight: 600,
          fontFamily: fonts.sans,
          border: 'none',
          borderRadius: 4,
          cursor: loading || !text.trim() ? 'not-allowed' : 'pointer',
          backgroundColor: loading ? colors.accentMuted : colors.accent,
          color: '#fff',
          opacity: loading || !text.trim() ? 0.6 : 1,
        }}
      >
        {loading ? 'Synthesizing...' : 'Generate & Save'}
      </button>

      {/* Error */}
      {error && (
        <div style={{ fontSize: 11, color: colors.error, padding: 6, backgroundColor: 'rgba(248,81,73,0.1)', borderRadius: 4 }}>
          {error}
        </div>
      )}

      {/* Result */}
      {clip && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 8, backgroundColor: colors.surface, borderRadius: 4, border: `1px solid ${colors.border}` }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#34d058' }}>
            {'\u2713'} Generated
          </div>
          <div style={{ fontSize: 11, color: colors.textSecondary, display: 'flex', gap: 12 }}>
            <span>{clip.filename}</span>
            <span>{clip.durationSec.toFixed(1)}s</span>
            <span>{clip.frames} frames</span>
          </div>

          {/* Audio preview player */}
          <audio
            key={clip.url}
            src={clip.url}
            controls
            preload="metadata"
            style={{ width: '100%', height: 32 }}
          />

          {/* Code snippet */}
          <pre style={{
            fontSize: 10,
            fontFamily: fonts.mono,
            color: colors.textPrimary,
            backgroundColor: colors.bg,
            padding: 8,
            borderRadius: 4,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-all',
            lineHeight: 1.5,
          }}>
            {snippet}
          </pre>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              onClick={handleTrimSilence}
              disabled={trimming}
              style={{
                flex: 1,
                padding: '6px 10px',
                fontSize: 11,
                fontWeight: 600,
                fontFamily: fonts.sans,
                border: 'none',
                borderRadius: 4,
                cursor: trimming ? 'wait' : 'pointer',
                backgroundColor: trimming ? colors.accentMuted : '#a08020',
                color: '#fff',
                opacity: trimming ? 0.7 : 1,
              }}
              title="Remove leading/trailing silence with ffmpeg silenceremove"
            >
              {trimming ? 'Trimming...' : '\u2702\uFE0F Trim Silence'}
            </button>
            <button
              onClick={handleCopyCode}
              style={{
                flex: 1,
                padding: '6px 10px',
                fontSize: 11,
                fontWeight: 600,
                fontFamily: fonts.sans,
                border: 'none',
                borderRadius: 4,
                cursor: 'pointer',
                backgroundColor: copied ? '#34d058' : colors.accentBg,
                color: copied ? '#fff' : colors.textPrimary,
              }}
            >
              {copied ? 'Copied!' : 'Copy Code Snippet'}
            </button>
            <button
              onClick={() => {
                window.dispatchEvent(new CustomEvent('rendiv:insert-asset', {
                  detail: {
                    path: clip.url,
                    name: `TTS: ${clip.text.slice(0, 30)}`,
                    type: 'audio',
                    durationFrames: clip.frames,
                  },
                }));
              }}
              style={{
                flex: 1,
                padding: '6px 10px',
                fontSize: 11,
                fontWeight: 600,
                fontFamily: fonts.sans,
                border: `1px solid ${colors.accent}`,
                borderRadius: 4,
                cursor: 'pointer',
                backgroundColor: copied ? '#34d058' : colors.accentBg,
                color: copied ? '#fff' : colors.accent,
              }}
            >
              {copied ? 'Copied!' : '+ Add to Timeline'}
            </button>
          </div>

          {trimmedInfo && (
            <div style={{
              fontSize: 10,
              color: '#34d058',
              padding: '4px 8px',
              backgroundColor: 'rgba(52,208,88,0.1)',
              borderRadius: 4,
            }}>
              {'\u2713'} {trimmedInfo}
            </div>
          )}

          <div style={{ fontSize: 10, color: colors.textMuted, fontStyle: 'italic' }}>
            Paste into your composition source, then save to see the block in the Timeline.
          </div>
        </div>
      )}
    </div>
  );
};
