import React, { useRef, useEffect, useId } from "react";
import { useFrame } from "@rendiv/core";

// ============================================================================
// 1. DETERMINISTIC MOTION MATH, SPRINGS & 116 BPM BEAT-SYNC
// ============================================================================

export const clamp = (v: number, min = 0, max = 1): number =>
  Math.max(min, Math.min(max, v));

export const lerp = (
  frame: number,
  inStart: number,
  inEnd: number,
  outStart: number,
  outEnd: number
): number => {
  if (inEnd === inStart) return outEnd;
  const t = clamp((frame - inStart) / (inEnd - inStart), 0, 1);
  return outStart + (outEnd - outStart) * t;
};

export const easeOutExpo = (
  frame: number,
  inStart: number,
  inEnd: number,
  outStart = 0,
  outEnd = 1
): number => {
  const t = clamp((frame - inStart) / Math.max(1, inEnd - inStart), 0, 1);
  const e = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
  return outStart + (outEnd - outStart) * e;
};

export const easeInOutCubic = (
  frame: number,
  inStart: number,
  inEnd: number,
  outStart = 0,
  outEnd = 1
): number => {
  const t = clamp((frame - inStart) / Math.max(1, inEnd - inStart), 0, 1);
  const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  return outStart + (outEnd - outStart) * e;
};

export const spring = (
  frame: number,
  delay = 0,
  stiffness = 190,
  damping = 19,
  fps = 30
): number => {
  const t = Math.max(0, (frame - delay) / fps);
  if (t <= 0) return 0;
  const omega = Math.sqrt(stiffness);
  const zeta = damping / (2 * omega);
  if (zeta < 1) {
    const wd = omega * Math.sqrt(1 - zeta * zeta);
    return 1 - Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + ((zeta * omega) / wd) * Math.sin(wd * t));
  }
  return 1 - Math.exp(-omega * t) * (1 + omega * t);
};

export const seededRandom = (seed: number): number => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
};

export const getBeatPulse = (frame: number, fps = 30, bpm = 116): number => {
  const sec = frame / fps;
  const beatsPerSec = bpm / 60;
  const phase = (sec * beatsPerSec) % 1;
  return Math.exp(-phase * 6.5);
};

// ============================================================================
// 2. CINEMA GLSL SHADER ENGINE (7 presets)
// ============================================================================

export type ShaderPreset =
  | "obsidian_void"
  | "liquid_mercury_glass"
  | "neural_nebula"
  | "aurora_sleep"
  | "amber_crt_phosphor"
  | "prism_refraction"
  | "holo_diamond";

const VERT_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision mediump float;
varying vec2 v_uv;
uniform float u_time;
uniform float u_beat;
uniform vec2 u_res;
uniform int u_mode;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = rot * p * 2.03; a *= 0.5; }
  return v;
}

float liquidHeight(vec2 p, float t) {
  vec2 q = vec2(fbm(p * 2.1 + vec2(t * 0.16, -t * 0.11)), fbm(p * 2.1 + vec2(5.2, 1.3) - t * 0.14));
  vec2 r = vec2(fbm(p * 2.8 + 2.8 * q + vec2(1.7, 9.2) + 0.15 * t),
                fbm(p * 2.8 + 2.8 * q + vec2(8.3, 2.8) - 0.13 * t));
  return fbm(p * 2.2 + 2.4 * r);
}

void main() {
  vec2 uv = v_uv;
  vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y;
  float t = u_time;
  float beat = u_beat;
  vec3 col = vec3(0.015, 0.02, 0.04);

  if (u_mode == 0) {
    float horizon = p.y + 0.14;
    float floorMask = smoothstep(0.02, -0.06, horizon);
    vec2 gp = vec2(p.x / max(0.08, -horizon), 0.75 / max(0.08, -horizon) + t * 1.4);
    vec2 grid = abs(fract(gp * 1.2 - 0.5) - 0.5) / (0.04 + 0.06 * abs(horizon));
    float line = 1.0 - min(min(grid.x, grid.y), 1.0);
    float fade = exp(-abs(gp.y - t * 1.4) * 0.22);
    float mist = fbm(p * 3.0 + vec2(t * 0.15, -t * 0.08));
    vec3 sky = vec3(0.018, 0.022, 0.045)
      + vec3(0.0, 0.92, 1.0) * exp(-abs(p.y + 0.12) * 7.0) * (0.16 + 0.12 * beat)
      + vec3(1.0, 0.16, 0.38) * smoothstep(0.45, 0.9, mist) * 0.14 * smoothstep(-0.2, 0.6, p.x);
    vec3 gridCol = mix(vec3(0.0, 0.94, 1.0), vec3(1.0, 0.18, 0.40), smoothstep(-0.5, 0.5, p.x));
    col = sky + floorMask * line * fade * gridCol * (0.42 + 0.25 * beat);
  } else if (u_mode == 1) {
    float eps = 0.008;
    float hC = liquidHeight(p, t);
    float hX = liquidHeight(p + vec2(eps, 0.0), t);
    float hY = liquidHeight(p + vec2(0.0, eps), t);
    vec3 normal = normalize(vec3((hC - hX) * 6.5, (hC - hY) * 6.5, 0.45));
    vec3 lightDir1 = normalize(vec3(sin(t * 0.5) * 0.8, 0.65, 0.75));
    vec3 lightDir2 = normalize(vec3(-0.7, -0.5, 0.6));
    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    float spec1 = pow(max(dot(reflect(-lightDir1, normal), viewDir), 0.0), 26.0);
    float spec2 = pow(max(dot(reflect(-lightDir2, normal), viewDir), 0.0), 18.0);
    float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.0);
    vec3 deep = vec3(0.02, 0.06, 0.15);
    vec3 teal = vec3(0.04, 0.56, 0.82);
    vec3 violet = vec3(0.46, 0.22, 0.90);
    vec3 base = mix(deep, teal, smoothstep(0.25, 0.78, hC));
    base = mix(base, violet, smoothstep(0.45, 0.92, normal.x * 0.5 + 0.5) * 0.55);
    col = base * 0.72 + vec3(0.68, 0.95, 1.0) * spec1 * (0.65 + 0.25 * beat)
      + vec3(0.85, 0.55, 1.0) * spec2 * 0.42 + vec3(0.20, 0.92, 0.85) * fresnel * 0.35;
  } else if (u_mode == 2) {
    float n1 = fbm(p * 2.5 + vec2(t * 0.1, -t * 0.07));
    float n2 = fbm(p * 4.2 + n1 * 1.8 - vec2(t * 0.14, t * 0.09));
    float filament = pow(1.0 - abs(n2 - 0.5) * 2.0, 5.0);
    col = vec3(0.015, 0.022, 0.05)
      + vec3(0.55, 0.20, 0.98) * smoothstep(0.3, 0.85, n1) * 0.24
      + vec3(0.0, 0.92, 1.0) * filament * (0.45 + 0.22 * beat);
  } else if (u_mode == 3) {
    vec3 sky = mix(vec3(0.02, 0.01, 0.055), vec3(0.07, 0.03, 0.14), clamp(uv.y, 0.0, 1.0));
    vec3 aurora = vec3(0.0);
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float xWarp = p.x * (2.2 + fi * 0.6) + t * (0.45 - fi * 0.12);
      float curve = sin(xWarp + fbm(vec2(p.x * 1.8, t * 0.18 + fi)) * 3.2) * 0.22;
      float dist = abs(p.y - (curve + (fi - 1.0) * 0.14));
      float curtain = exp(-dist * (5.5 - fi * 0.7)) * (0.65 + 0.35 * sin(p.x * 14.0 + t * 2.0 + fi * 2.0));
      vec3 tint = i == 0 ? vec3(0.76, 0.26, 0.98) : (i == 1 ? vec3(0.98, 0.68, 0.16) : vec3(0.18, 0.86, 0.94));
      aurora += tint * curtain * (0.42 + 0.18 * beat);
    }
    col = sky + aurora;
  } else if (u_mode == 4) {
    vec2 centered = uv * 2.0 - 1.0;
    float r2 = dot(centered, centered);
    vec2 curved = centered * (1.0 + r2 * 0.085);
    vec2 cuv = curved * 0.5 + 0.5;
    float mask = step(0.0, cuv.x) * step(cuv.x, 1.0) * step(0.0, cuv.y) * step(cuv.y, 1.0);
    float scan = 0.80 + 0.20 * sin(cuv.y * u_res.y * 1.45);
    float beam = exp(-abs(fract(cuv.y - t * 0.35) - 0.5) * 18.0) * 0.14;
    float n = fbm(cuv * 6.0 + vec2(0.0, t * 0.4));
    vec2 pix = floor(mod(gl_FragCoord.xy, 2.0));
    float dither = (pix.x * 0.5 + pix.y * 0.25) * 0.06;
    vec3 amber = vec3(1.0, 0.66, 0.05);
    float glow = (0.14 + 0.12 * n + beam + 0.06 * beat) * (1.0 - r2 * 0.42);
    col = amber * max(0.0, glow + dither) * scan * mask;
  } else if (u_mode == 5) {
    float rad = length(p);
    float ang = atan(p.y, p.x);
    float rWave = 0.5 + 0.5 * sin(ang * 4.0 - t * 1.05 + fbm(p * 2.4 + 0.03) * 3.0);
    float gWave = 0.5 + 0.5 * sin(ang * 4.0 - t * 1.05 + fbm(p * 2.4) * 3.0 + 0.35);
    float bWave = 0.5 + 0.5 * sin(ang * 4.0 - t * 1.05 + fbm(p * 2.4 - 0.03) * 3.0 + 0.70);
    vec3 dispersed = vec3(rWave, gWave, bWave);
    float falloff = exp(-rad * 1.15);
    col = vec3(0.02, 0.03, 0.08) + dispersed * falloff * (0.48 + 0.20 * beat);
  } else {
    vec2 wp = p + 0.20 * vec2(sin(p.y * 3.2 + t * 0.7), cos(p.x * 2.8 - t * 0.6));
    float f1 = fbm(wp * 2.2 + t * 0.14);
    float f2 = fbm(wp * 3.1 - t * 0.12 + vec2(3.4, 1.9));
    vec3 midnight = vec3(0.024, 0.032, 0.082);
    vec3 electricCyan = vec3(0.02, 0.72, 0.96);
    vec3 royalViolet = vec3(0.52, 0.22, 0.96);
    vec3 rosePink = vec3(0.95, 0.20, 0.52);
    vec3 silk = mix(midnight, royalViolet, smoothstep(0.28, 0.82, f1) * 0.62);
    silk = mix(silk, electricCyan, smoothstep(0.42, 0.90, f2) * 0.48);
    silk += rosePink * smoothstep(0.55, 0.95, f1 * f2 * 1.8) * 0.42;
    float shimmer = pow(smoothstep(0.52, 0.95, f1), 3.0);
    col = silk + vec3(0.85, 0.95, 1.0) * shimmer * (0.18 + 0.12 * beat);
  }

  if (u_mode != 4) {
    float vig = 1.0 - dot(p * 0.68, p * 0.68);
    col *= clamp(vig, 0.35, 1.05);
  }
  gl_FragColor = vec4(col, 1.0);
}
`;

const PRESET_INDEX: Record<ShaderPreset, number> = {
  obsidian_void: 0,
  liquid_mercury_glass: 1,
  neural_nebula: 2,
  aurora_sleep: 3,
  amber_crt_phosphor: 4,
  prism_refraction: 5,
  holo_diamond: 6,
};

const FALLBACK_BG: Record<ShaderPreset, string> = {
  obsidian_void: "radial-gradient(circle at 50% 45%, #111827 0%, #05070D 62%, #020306 100%)",
  liquid_mercury_glass: "linear-gradient(135deg, #06172E 0%, #0D2D52 45%, #1E1340 100%)",
  neural_nebula: "radial-gradient(circle at 40% 45%, #151436 0%, #05070E 65%, #020308 100%)",
  aurora_sleep: "radial-gradient(circle at 50% 40%, #2B124C 0%, #0E071F 55%, #05030B 100%)",
  amber_crt_phosphor: "radial-gradient(circle at 50% 50%, #241604 0%, #0B0601 68%, #030200 100%)",
  prism_refraction: "linear-gradient(135deg, #081224 0%, #190D33 50%, #250B24 100%)",
  holo_diamond: "radial-gradient(circle at 50% 40%, #171B44 0%, #080B1A 62%, #03050C 100%)",
};

export const WebGLShaderBackdrop: React.FC<{
  preset: ShaderPreset;
  speed?: number;
  fps?: number;
  bpm?: number;
  opacity?: number;
}> = ({ preset, speed = 1.0, fps = 30, bpm = 116, opacity = 1 }) => {
  const frame = useFrame();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const glRef = useRef<{
    gl: WebGLRenderingContext;
    uTime: WebGLUniformLocation | null;
    uBeat: WebGLUniformLocation | null;
    uRes: WebGLUniformLocation | null;
    uMode: WebGLUniformLocation | null;
  } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { preserveDrawingBuffer: true, antialias: true, alpha: false, powerPreference: "high-performance" });
    if (!gl) return;
    const compile = (type: number, src: string): WebGLShader | null => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;
    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    glRef.current = {
      gl,
      uTime: gl.getUniformLocation(prog, "u_time"),
      uBeat: gl.getUniformLocation(prog, "u_beat"),
      uRes: gl.getUniformLocation(prog, "u_res"),
      uMode: gl.getUniformLocation(prog, "u_mode"),
    };
    return () => {
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buf);
      glRef.current = null;
    };
  }, []);

  useEffect(() => {
    const st = glRef.current;
    const canvas = canvasRef.current;
    if (!st || !canvas) return;
    const { gl, uTime, uBeat, uRes, uMode } = st;
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (uTime) gl.uniform1f(uTime, (frame / fps) * speed);
    if (uBeat) gl.uniform1f(uBeat, getBeatPulse(frame, fps, bpm));
    if (uRes) gl.uniform2f(uRes, canvas.width, canvas.height);
    if (uMode) gl.uniform1i(uMode, PRESET_INDEX[preset]);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }, [frame, fps, bpm, speed, preset]);

  return (
    <div style={{ position: "absolute", inset: 0, background: FALLBACK_BG[preset], opacity, overflow: "hidden" }}>
      <canvas ref={canvasRef} width={1280} height={720} style={{ width: "100%", height: "100%", display: "block", objectFit: "cover" }} />
    </div>
  );
};

// ============================================================================
// 3. TRUE 3D PARALLAX CAMERA RIG
// ============================================================================

export const ParallaxStage3D: React.FC<{
  backdrop?: React.ReactNode;
  children: React.ReactNode;
  duration: number;
  fps?: number;
  zoomFrom?: number;
  zoomTo?: number;
  orbitYFrom?: number;
  orbitYTo?: number;
  orbitXFrom?: number;
  orbitXTo?: number;
  beatKick?: boolean;
}> = ({ backdrop, children, duration, fps = 120, zoomFrom = 1.0, zoomTo = 1.035, orbitYFrom = -1.6, orbitYTo = 1.6, orbitXFrom = 0.8, orbitXTo = -0.6, beatKick = true }) => {
  const f = useFrame();
  const beat = beatKick ? getBeatPulse(f, fps) * 0.006 : 0;
  const entryPunch = easeOutExpo(f, 0, 56, 1.05, 1.0);
  const zoom = lerp(f, 0, duration, zoomFrom, zoomTo) * entryPunch + beat;
  const ry = easeInOutCubic(f, 0, duration, orbitYFrom, orbitYTo);
  const rx = easeInOutCubic(f, 0, duration, orbitXFrom, orbitXTo);
  const driftX = Math.sin(f * 0.0095) * 4;
  const driftY = Math.cos(f * 0.0078) * 3;

  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#04060B" }}>
      {backdrop && (
        <div style={{ position: "absolute", inset: 0, transform: `scale(${1.02 + beat * 1.5})` }}>{backdrop}</div>
      )}
      <div style={{ position: "absolute", inset: 0, perspective: 1800 }}>
        <div style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d", transform: `translate3d(${driftX}px, ${driftY}px, 0) scale(${zoom}) rotateX(${rx}deg) rotateY(${ry}deg)`, willChange: "transform" }}>
          {children}
        </div>
      </div>
    </div>
  );
};

export const ParallaxLayer: React.FC<{
  children: React.ReactNode;
  depth?: number;
  style?: React.CSSProperties;
}> = ({ children, depth = 0, style }) => (
  <div style={{ position: "absolute", inset: 0, width: "100%", height: "100%", transform: `translateZ(${depth}px)`, transformStyle: "preserve-3d", ...style }}>
    {children}
  </div>
);

// ============================================================================
// 4. OPTICAL LIQUID GLASS CARD (Rotating Conic Border + Double Specular Rim)
// ============================================================================

export const RefractiveGlassPanel: React.FC<{
  children: React.ReactNode;
  accent?: string;
  secondaryAccent?: string;
  delay?: number;
  radius?: number;
  padding?: number;
  style?: React.CSSProperties;
}> = ({ children, accent = "#00F0FF", secondaryAccent = "#A855F7", delay = 0, radius = 26, padding = 28, style }) => {
  const f = useFrame();
  const s = spring(f, delay, 185, 21);
  const beat = getBeatPulse(f, 120);
  const conicAngle = (f * 0.55 + delay * 14) % 360;
  const sheenX = lerp((f + delay * 6) % 560, 0, 560, -55, 165);

  const maskedRimStyle = {
    position: "absolute",
    inset: 0,
    borderRadius: radius,
    padding: "1.5px",
    background: `conic-gradient(from ${conicAngle}deg at 50% 50%, rgba(255,255,255,0.14) 0deg, ${accent}EE 75deg, rgba(255,255,255,0.75) 115deg, ${secondaryAccent}CC 175deg, rgba(255,255,255,0.10) 275deg, rgba(255,255,255,0.14) 360deg)`,
    WebkitMask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
    WebkitMaskComposite: "xor",
    mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
    maskComposite: "exclude",
    pointerEvents: "none",
    zIndex: 3,
  } as React.CSSProperties;

  return (
    <div style={{ position: "relative", boxSizing: "border-box", borderRadius: radius, padding, background: "linear-gradient(155deg, rgba(18, 26, 46, 0.72) 0%, rgba(8, 12, 24, 0.84) 100%)", backdropFilter: "blur(26px) saturate(160%)", WebkitBackdropFilter: "blur(26px) saturate(160%)", boxShadow: `0 24px 70px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.28), 0 0 ${28 + beat * 16}px ${accent}22`, transform: `translate3d(0, ${(1 - s) * 24}px, 0) scale(${0.94 + s * 0.06})`, opacity: clamp(s * 1.25, 0, 1), overflow: "hidden", ...style }}>
      <div style={maskedRimStyle} />
      <div style={{ position: "absolute", top: -120, bottom: -120, left: `${sheenX}%`, width: 150, background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.075), transparent)", transform: "rotate(20deg)", pointerEvents: "none", zIndex: 2 }} />
      <div style={{ position: "relative", zIndex: 1, width: "100%", height: "100%" }}>{children}</div>
    </div>
  );
};

// ============================================================================
// 5. CHROMATIC RGB GLITCH + TEAR SLICES
// ============================================================================

export const ChromaticGlitchFX: React.FC<{
  children: React.ReactNode;
  triggerFrames?: number[];
  intensity?: number;
}> = ({ children, triggerFrames = [0, 90], intensity = 14 }) => {
  const f = useFrame();
  let burst = 0;
  for (const tf of triggerFrames) {
    const d = f - tf;
    if (d >= 0 && d < 48) burst = Math.max(burst, (1 - d / 48) * intensity);
  }
  const active = burst > 0.35;
  const jx = active ? (seededRandom(f * 17.1) - 0.5) * burst * 1.5 : 0;
  const jy = active ? (seededRandom(f * 31.7) - 0.5) * burst * 0.55 : 0;

  return (
    <div style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          transform: `translate3d(${jx}px, ${jy}px, 0)`,
          filter: active ? `drop-shadow(${-burst}px 0 0 rgba(0,240,255,0.82)) drop-shadow(${burst}px 0 0 rgba(255,46,99,0.82)) contrast(1.16)` : "none",
        }}
      >
        {children}
      </div>
      {active && (
        <>
          <div style={{ position: "absolute", left: 0, right: 0, top: `${16 + seededRandom(f * 7) * 62}%`, height: 4 + seededRandom(f * 13) * 18, background: "rgba(0,240,255,0.24)", mixBlendMode: "screen", pointerEvents: "none" }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: `${12 + seededRandom(f * 23) * 68}%`, height: 3 + seededRandom(f * 29) * 12, background: "rgba(255,46,99,0.26)", mixBlendMode: "screen", pointerEvents: "none" }} />
        </>
      )}
    </div>
  );
};

// ============================================================================
// 6. CINEMA SCENE TRANSITIONS
// ============================================================================

export type TransitionStyle = "portal_zoom" | "luminous_wipe" | "crt_power" | "whip_flare" | "iris_bloom";

export const CinemaTransition: React.FC<{
  children: React.ReactNode;
  duration: number;
  inStyle?: TransitionStyle;
  outStyle?: TransitionStyle;
  accent?: string;
  frames?: number;
}> = ({ children, duration, inStyle = "whip_flare", outStyle = "whip_flare", accent = "#00F0FF", frames = 12 }) => {
  const f = useFrame();
  const inP = easeOutExpo(f, 0, frames, 0, 1);
  const outP = easeOutExpo(f, duration - frames, duration, 0, 1);

  let transform = "none";
  let filter = "none";
  let clipPath = "none";
  let opacity = 1;
  let flareOp = 0;

  if (f < frames) {
    if (inStyle === "portal_zoom") {
      transform = `scale(${0.86 + inP * 0.14})`;
      filter = `blur(${(1 - inP) * 16}px) brightness(${1.35 - inP * 0.35})`;
      opacity = Math.max(inP, 0.06);
    } else if (inStyle === "luminous_wipe") {
      clipPath = `inset(0 ${(1 - inP) * 100}% 0 0)`;
      flareOp = (1 - inP) * 0.65;
    } else if (inStyle === "crt_power") {
      const sy = clamp(inP * 1.15, 0.015, 1);
      const sx = clamp(inP * 2.2, 0.25, 1);
      transform = `scale(${sx}, ${sy})`;
      filter = `brightness(${2.2 - inP * 1.2})`;
    } else if (inStyle === "iris_bloom") {
      clipPath = `circle(${inP * 130}% at 50% 50%)`;
      filter = `brightness(${1.4 - inP * 0.4})`;
    } else {
      transform = `translate3d(${(1 - inP) * 110}px, 0, 0) scale(${1.05 - inP * 0.05})`;
      filter = `blur(${(1 - inP) * 14}px)`;
      opacity = Math.max(inP, 0.06);
      flareOp = (1 - inP) * 0.55;
    }
  }

  if (f > duration - frames) {
    if (outStyle === "portal_zoom") {
      transform = `scale(${1 + outP * 0.22})`;
      filter = `blur(${outP * 16}px) brightness(${1 + outP * 0.6})`;
      opacity = Math.max(1 - outP, 0.06);
    } else if (outStyle === "crt_power") {
      transform = `scale(1, ${clamp(1 - outP * 1.1, 0.015, 1)})`;
      filter = `brightness(${1 + outP * 1.4})`;
      opacity = Math.max(1 - outP * 0.85, 0.06);
    } else if (outStyle === "luminous_wipe") {
      clipPath = `inset(0 0 0 ${outP * 100}%)`;
    } else if (outStyle === "iris_bloom") {
      clipPath = `circle(${(1 - outP) * 130}% at 50% 50%)`;
    } else {
      transform = `translate3d(${-outP * 100}px, 0, 0) scale(${1 - outP * 0.04})`;
      filter = `blur(${outP * 12}px)`;
      opacity = Math.max(1 - outP, 0.06);
    }
  }

  return (
    <div style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, transform, filter, clipPath, opacity, willChange: "transform, filter, opacity" }}>
        {children}
      </div>
      {flareOp > 0.02 && (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: "49%",
            height: 6,
            background: `linear-gradient(90deg, transparent, ${accent}, #FFFFFF, ${accent}, transparent)`,
            boxShadow: `0 0 42px 12px ${accent}`,
            opacity: flareOp,
            pointerEvents: "none",
          }}
        />
      )}
    </div>
  );
};

// ============================================================================
// 7. PRO KINETIC TYPOGRAPHY + GLITCH DECODE
// ============================================================================

export const KineticHeadline: React.FC<{
  text: string;
  delay?: number;
  stagger?: number;
  fontSize?: number;
  gradient?: string;
  align?: "left" | "center" | "right";
}> = ({ text, delay = 4, stagger = 4, fontSize = 86, gradient = "linear-gradient(90deg, #FFFFFF 0%, #7DD3FC 50%, #C084FC 100%)", align = "left" }) => {
  const f = useFrame();
  const words = text.split(" ");
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: align === "center" ? "center" : align === "right" ? "flex-end" : "flex-start",
        gap: "0 20px",
        fontSize,
        fontWeight: 900,
        letterSpacing: -2.4,
        lineHeight: 1.05,
        perspective: 800,
      }}
    >
      {words.map((word, idx) => {
        const s = spring(f, delay + idx * stagger, 220, 20);
        const blur = clamp((1 - s) * 10, 0, 10);
        return (
          <span key={`${word}-${idx}`} style={{ overflow: "hidden", display: "inline-block" }}>
            <span
              style={{
                display: "inline-block",
                background: gradient,
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                transform: `translateY(${(1 - s) * 105}%) rotateX(${(1 - s) * 42}deg)`,
                transformOrigin: "50% 100%",
                opacity: clamp(s * 1.25, 0, 1),
                filter: blur > 0.2 ? `blur(${blur}px)` : "none",
              }}
            >
              {word}
            </span>
          </span>
        );
      })}
    </div>
  );
};

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/:#*+";

export const GlitchDecodeText: React.FC<{
  text: string;
  delay?: number;
  duration?: number;
  style?: React.CSSProperties;
}> = ({ text, delay = 0, duration = 24, style }) => {
  const f = useFrame();
  const p = clamp((f - delay) / Math.max(1, duration), 0, 1);
  const locked = Math.floor(p * text.length);
  let out = "";
  for (let i = 0; i < text.length; i++) {
    if (text[i] === " ") {
      out += " ";
    } else if (i < locked) {
      out += text[i];
    } else if (f >= delay) {
      out += GLYPHS[Math.floor(seededRandom(f * 3.1 + i * 19.7) * GLYPHS.length)];
    }
  }
  return <span style={{ fontVariantNumeric: "tabular-nums", ...style }}>{out}</span>;
};

// ============================================================================
// 8. CINEMA FILM GRAIN + VIEWFINDER HUD + TELEMETRY
// ============================================================================

export const CinemaPostHUD: React.FC<{
  totalFrames: number;
  fps?: number;
  styleLabels: { startFrame: number; endFrame: number; label: string; accent: string }[];
}> = ({ totalFrames, fps = 120, styleLabels }) => {
  const f = useFrame();
  const uid = useId().replace(/:/g, "");
  const active = styleLabels.find((s) => f >= s.startFrame && f < s.endFrame) ?? styleLabels[0];
  const progressPct = clamp((f / Math.max(1, totalFrames)) * 100, 0, 100);
  const grainSeed = 7; // static grain — stable filter id, zero flicker
  const beat = getBeatPulse(f, fps);
  const sec = Math.floor(f / fps);
  const rem = f % fps;
  const tc = `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", fontFamily: "'JetBrains Mono', ui-monospace, monospace" }}>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: 0.04, mixBlendMode: "overlay" }}>
        <filter id={`grain-${uid}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves={2} seed={grainSeed} />
        </filter>
        <rect width="100%" height="100%" filter={`url(#grain-${uid})`} />
      </svg>

      {[
        { top: 22, left: 22, borderTop: "2px solid", borderLeft: "2px solid" },
        { top: 22, right: 22, borderTop: "2px solid", borderRight: "2px solid" },
        { bottom: 22, left: 22, borderBottom: "2px solid", borderLeft: "2px solid" },
        { bottom: 22, right: 22, borderBottom: "2px solid", borderRight: "2px solid" },
      ].map((pos, i) => (
        <div key={i} style={{ position: "absolute", width: 24, height: 24, borderColor: `${active.accent}99`, ...pos }} />
      ))}

      <div style={{ position: "absolute", top: 26, left: 58, right: 58, display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 16px", borderRadius: 999, background: "rgba(4,7,14,0.72)", backdropFilter: "blur(16px)", border: `1px solid ${active.accent}88`, color: active.accent, fontWeight: 700, letterSpacing: 2, boxShadow: `0 0 ${14 + beat * 12}px ${active.accent}33` }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: active.accent, boxShadow: `0 0 10px ${active.accent}` }} />
          {active.label}
        </div>
        <div style={{ padding: "7px 16px", borderRadius: 999, background: "rgba(4,7,14,0.72)", backdropFilter: "blur(16px)", border: "1px solid rgba(255,255,255,0.16)", color: "#E2E8F0" }}>
          <span style={{ color: "#FF2E63" }}>●</span> {tc} • STAREDIT 1080P
        </div>
      </div>

      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 4, background: "rgba(255,255,255,0.08)" }}>
        <div style={{ width: `${progressPct}%`, height: "100%", background: `linear-gradient(90deg, #00F0FF, ${active.accent}, #FF2E63)`, boxShadow: `0 0 16px ${active.accent}` }} />
      </div>
    </div>
  );
};
