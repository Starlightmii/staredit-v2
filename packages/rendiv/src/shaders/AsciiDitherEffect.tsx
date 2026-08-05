import React, { useRef, useEffect } from 'react';
import { useFrame } from '../hooks/use-frame';
import { holdRender, releaseRender } from '../delay-render';

/**
 * ASCII dither shader — renders an animated ASCII character field.
 * Modes:
 * - matrix_green: RGB(0,255,0) glyphs on black (Matrix rain)
 * - gameboy: 4-tone green palette (classic Game Boy)
 * - atkinson: 1-bit black/white Atkinson dithering
 */
const CHARS = ' .:-=+*#%@';

export interface AsciiDitherEffectProps {
  mode?: 'matrix_green' | 'gameboy' | 'atkinson';
  cellSize?: number;
  width?: number;
  height?: number;
  fps?: number;
}

export function AsciiDitherEffect({
  mode = 'matrix_green',
  cellSize = 10,
  width = 540,
  height = 960,
  fps = 30,
}: AsciiDitherEffectProps): React.ReactElement {
  const frame = useFrame();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const getGameboyColor = (val: number): [number, number, number] => {
    const v = Math.min(1, Math.max(0, val));
    const t = [0, 85, 170, 255];
    const i = Math.floor(v * 3);
    return [t[i], t[i], t[i]];
  };

  const renderFrame = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cols = Math.ceil(width / cellSize);
    const rows = Math.ceil(height / cellSize);
    const drift = Math.floor((frame / fps) * 3); // slow vertical rain

    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);
    ctx.font = `${cellSize}px monospace`;
    ctx.textBaseline = 'top';

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // pseudo-noise from position + frame
        const n = Math.sin(c * 12.9898 + r * 78.233 + frame * 0.05) * 43758.5453;
        const val = n - Math.floor(n); // 0..1
        const char = CHARS[Math.floor(val * CHARS.length)];

        // matrix rain: brighter near the head of the column
        const colHead = ((frame / fps) * 2 + r) % rows;
        const intensity = val;

        if (mode === 'matrix_green') {
          const g = 120 + Math.floor(intensity * 135);
          ctx.fillStyle = `rgb(0,${g},0)`;
        } else if (mode === 'gameboy') {
          const [gr, gg, gb] = getGameboyColor(intensity);
          ctx.fillStyle = `rgb(${gr},${gg},${gb})`;
        } else {
          // atkinson: 1-bit threshold
          ctx.fillStyle = intensity > 0.5 ? '#fff' : '#000';
        }

        ctx.fillText(char, c * cellSize, ((r + colHead) % rows) * cellSize);
      }
    }
  };

  useEffect(() => {
    const handle = holdRender('AsciiDitherEffect');
    renderFrame();
    return () => releaseRender(handle);
  }, []);

  useEffect(() => {
    renderFrame();
  }, [frame]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{ width: '100%', height: '100%', display: 'block' }}
    />
  );
}

AsciiDitherEffect.displayName = 'AsciiDitherEffect';
