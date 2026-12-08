import React, { useLayoutEffect, useRef } from "react";
import { useFrame } from "@rendiv/core";
import { getBeatPulse, seededRandom } from "./StarlightFX";

export type PlexusMode = "neural_plexus" | "dream_vortex" | "bokeh_dust";

interface Point3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
}

const PALETTES: Record<PlexusMode, string[]> = {
  neural_plexus: ["#00F0FF", "#A855F7", "#FF2E63", "#34D399", "#F59E0B"],
  dream_vortex: ["#FBBF24", "#E879F9", "#38BDF8", "#FFFFFF"],
  bokeh_dust: ["#00F0FF", "#C084FC", "#FFFFFF", "#38BDF8"],
};

export const PlexusCanvas: React.FC<{
  mode: PlexusMode;
  width?: number;
  height?: number;
  count?: number;
  progress?: number;
  opacity?: number;
  style?: React.CSSProperties;
}> = ({ mode, width = 1920, height = 1080, count = 64, progress = 0.5, opacity = 0.85, style, fps = 120 }) => {
  const frame = useFrame();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);
    const t = frame / fps;
    const beat = getBeatPulse(frame, fps);
    const palette = PALETTES[mode];

    if (mode === "bokeh_dust") {
      for (let i = 0; i < count; i++) {
        const bx = (seededRandom(i * 3.1 + 1) * width + t * (14 + (i % 5) * 7)) % width;
        const by = (seededRandom(i * 5.7 + 2) * height - t * (10 + (i % 4) * 5) + height * 10) % height;
        const depth = 0.3 + seededRandom(i * 7.3) * 0.9;
        const r = (2 + seededRandom(i * 9.1) * 7) * depth * (1 + beat * 0.18);
        const col = palette[i % palette.length];
        const alpha = (0.14 + 0.35 * Math.abs(Math.sin(t * 1.4 + i))) * depth;
        const grad = ctx.createRadialGradient(bx, by, 0, bx, by, r * 3.2);
        grad.addColorStop(0, col);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalAlpha = alpha;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(bx, by, r * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      return;
    }

    const cx = width * 0.5;
    const cy = height * 0.5;
    const projected: { x: number; y: number; scale: number; size: number; color: string }[] = [];

    if (mode === "dream_vortex") {
      const radiusOuter = Math.min(width, height) * 0.36;
      const radiusInner = Math.min(width, height) * 0.2;
      ctx.strokeStyle = "rgba(251, 191, 36, 0.20)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 8]);
      ctx.beginPath();
      ctx.arc(cx, cy, radiusOuter, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(232, 121, 249, 0.28)";
      ctx.beginPath();
      ctx.arc(cx, cy, radiusInner, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < count; i++) {
        const startX = width * (0.12 + seededRandom(i * 2.3 + 4) * 0.76);
        const startY = height * (0.12 + seededRandom(i * 4.1 + 9) * 0.76);
        const ringR = i % 2 === 0 ? radiusInner : radiusOuter;
        const angle = (i / count) * Math.PI * 2 + t * (i % 2 === 0 ? 0.45 : -0.3);
        const targetX = cx + Math.cos(angle) * ringR;
        const targetY = cy + Math.sin(angle) * ringR;
        const x = startX + (targetX - startX) * progress;
        const y = startY + (targetY - startY) * progress;
        const col = palette[i % palette.length];

        ctx.strokeStyle = col;
        ctx.globalAlpha = progress * 0.34;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x, y);
        ctx.stroke();

        ctx.globalAlpha = 0.92;
        ctx.fillStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(x, y, 4.5 + (i % 3) * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }

      const coreR = 26 + beat * 8;
      const sun = ctx.createRadialGradient(cx, cy, 4, cx, cy, coreR * 2.8);
      sun.addColorStop(0, "#FFFFFF");
      sun.addColorStop(0.35, "#FBBF24");
      sun.addColorStop(0.7, "rgba(232,121,249,0.35)");
      sun.addColorStop(1, "rgba(0,0,0,0)");
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
      ctx.fillStyle = sun;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR * 2.8, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    const rotY = t * 0.24;
    const rotX = Math.sin(t * 0.18) * 0.22;
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const cosX = Math.cos(rotX);
    const sinX = Math.sin(rotX);
    const spreadX = width * 0.36;
    const spreadY = height * 0.34;
    const spreadZ = 340;

    for (let i = 0; i < count; i++) {
      const pt: Point3D = {
        x: (seededRandom(i * 3 + 1) - 0.5) * 2 * spreadX,
        y: (seededRandom(i * 3 + 2) - 0.5) * 2 * spreadY,
        z: (seededRandom(i * 3 + 3) - 0.5) * 2 * spreadZ,
        vx: Math.sin(t * 0.8 + i) * 14,
        vy: Math.cos(t * 0.7 + i * 1.3) * 12,
        vz: Math.sin(t * 0.6 + i * 0.7) * 16,
        size: i % 8 === 0 ? 7.5 : 3.2 + seededRandom(i * 7) * 2.8,
        color: palette[i % palette.length],
      };
      const x0 = pt.x + pt.vx;
      const y0 = pt.y + pt.vy;
      const z0 = pt.z + pt.vz;
      const x1 = x0 * cosY - z0 * sinY;
      const z1 = x0 * sinY + z0 * cosY;
      const y2 = y0 * cosX - z1 * sinX;
      const z2 = y0 * sinX + z1 * cosX;
      const fov = 780;
      const scale = fov / (fov + z2 + 420);
      projected.push({ x: cx + x1 * scale, y: cy + y2 * scale, scale, size: pt.size * scale, color: pt.color });
    }

    const maxDist = Math.min(width, height) * 0.23;
    ctx.shadowBlur = 0;
    for (let i = 0; i < projected.length; i++) {
      const a = projected[i];
      for (let j = i + 1; j < projected.length; j++) {
        const b = projected[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < maxDist) {
          const alpha = (1 - dist / maxDist) * 0.38 * Math.min(a.scale, b.scale);
          ctx.strokeStyle = a.color;
          ctx.globalAlpha = alpha;
          ctx.lineWidth = 1.2 * Math.min(a.scale, b.scale);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
          if ((i + j) % 11 === 0) {
            const p = (t * 0.85 + (i * 0.13 + j * 0.07)) % 1;
            const px = a.x + (b.x - a.x) * p;
            const py = a.y + (b.y - a.y) * p;
            ctx.globalAlpha = 0.92;
            ctx.fillStyle = "#FFFFFF";
            ctx.beginPath();
            ctx.arc(px, py, 2.3 * a.scale, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    projected.sort((a, b) => a.scale - b.scale);
    for (const node of projected) {
      ctx.globalAlpha = Math.min(1, 0.45 + node.scale * 0.65);
      ctx.fillStyle = node.color;
      ctx.shadowColor = node.color;
      ctx.shadowBlur = 12 * node.scale * (1 + beat * 0.4);
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.size * (1 + beat * 0.14), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }, [frame, mode, width, height, count, progress, fps]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity, pointerEvents: "none", ...style }}
    />
  );
};
