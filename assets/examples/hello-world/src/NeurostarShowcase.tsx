import React, { useRef } from "react";
import { Sequence, Audio, staticFile, useFrame } from "@rendiv/core";
import timings from "./neurostar-timings.json";
import {
  clamp,
  lerp,
  easeOutExpo,
  getBeatPulse,
  WebGLShaderBackdrop,
  ParallaxStage3D,
  ParallaxLayer,
  RefractiveGlassPanel,
  ChromaticGlitchFX,
  CinemaTransition,
  KineticHeadline,
  GlitchDecodeText,
  CinemaPostHUD,
} from "./effects/StarlightFX";
import { PlexusCanvas } from "./effects/PlexusCanvas";

const asset = (p: string) => staticFile(p);
const FONT_MONO = "'JetBrains Mono', 'Fira Code', ui-monospace, monospace";
const C = {
  cyan: "#00F0FF",
  purple: "#A855F7",
  rose: "#FF2E63",
  amber: "#FFB000",
  emerald: "#34D399",
  text: "#F8FAFC",
  muted: "#94A3B8",
};

const centerFlex: React.CSSProperties = {
  position: "absolute",
  inset: 0,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  textAlign: "center",
};

// ========== AUTO-DUCKED BGM (preserved) ==========
const DuckedBGM: React.FC = () => {
  // Constant BGM volume (no up/down ducking on dialogue), raised to full.
  return (
    <Sequence from={0} durationInFrames={timings.totalFrames} name="BGM · Midnight Parallel">
      <Audio src={asset(timings.bgmFile)} volume={1.0} />
    </Sequence>
  );
};

const MasterFade: React.FC = () => {
  const f = useFrame();
  const fadeDur = 88;
  const opacity = Math.max(clamp(1 - f / fadeDur, 0, 1), clamp((timings.totalFrames - f) / fadeDur, 0, 1));
  if (opacity <= 0) return null;
  return <div style={{ position: "absolute", inset: 0, background: "#000", opacity, pointerEvents: "none", zIndex: 60 }} />;
};

// ========== SCENE 1: OBSIDIAN VOID + CHROMATIC GLITCH SLAM ==========
const SceneObsidian: React.FC<{ duration: number }> = ({ duration }) => {
  const f = useFrame();
  const slamAt = Math.round(duration * 0.52);
  const post = clamp((f - slamAt) / 32, 0, 1);
  const ringT = clamp((f - slamAt) / 104, 0, 1);
  const ringOp = ringT > 0 ? (1 - ringT) * 0.5 : 0;
  const tagOp = easeOutExpo(f, slamAt + 32, slamAt + 96, 0, 1);

  return (
    <CinemaTransition duration={duration} inStyle="portal_zoom" outStyle="whip_flare" accent="#FF2E63">
      <ParallaxStage3D duration={duration} zoomFrom={1} zoomTo={1.06} orbitYFrom={-2} orbitYTo={2} backdrop={<WebGLShaderBackdrop preset="obsidian_void" speed={1.15} fps={120} />}>
        <ParallaxLayer depth={-30}><PlexusCanvas mode="bokeh_dust" count={42} opacity={0.65} /></ParallaxLayer>
        <ParallaxLayer depth={45}>
          <div style={{ position: "absolute", inset: "88px 88px 156px 88px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
            <ChromaticGlitchFX triggerFrames={[0, slamAt]} intensity={15}>
              <GlitchDecodeText
                text="STARLIGHT ECOSYSTEM // LOCAL AI ARCHITECTURE"
                delay={4}
                style={{ fontFamily: FONT_MONO, fontSize: 20, letterSpacing: 6, color: C.rose, marginBottom: 30, display: "block" }}
              />
              <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center" }}>
                {ringT > 0 && ringOp > 0 && (
                  <div style={{ position: "absolute", top: "50%", left: "50%", width: 720, height: 720, marginLeft: -360, marginTop: -360, border: `2px solid ${C.rose}`, borderRadius: "50%", transform: `scale(${0.3 + ringT * 1.5})`, opacity: ringOp, pointerEvents: "none" }} />
                )}
                <div style={{ opacity: clamp(1 - post * 0.72, 0, 1), transform: `translateY(${-post * 16}px) scale(${1 - post * 0.05})`, filter: post > 0.02 ? `blur(${post * 3.5}px)` : "none", textDecoration: post > 0.04 ? "line-through" : "none", textDecorationColor: C.rose, textDecorationThickness: 6 }}>
                  <KineticHeadline text="AI AGENTS FORGET." align="center" fontSize={110} delay={3} />
                </div>
                <div style={{ height: 26 }} />
                <div style={{ transform: `scale(${0.86 + post * 0.14})`, filter: `drop-shadow(0 0 ${18 + post * 30}px rgba(255,46,99,0.5))` }}>
                  <KineticHeadline text="MINE DREAM." align="center" fontSize={134} delay={slamAt} gradient="linear-gradient(90deg, #FFFFFF, #00F0FF, #FF2E63)" />
                </div>
              </div>
              <div style={{ marginTop: 34, fontFamily: FONT_MONO, fontSize: 18, letterSpacing: 6, color: C.cyan, opacity: tagOp }}>
                PERSISTENT MEMORY • LOCAL VOICES • VIDEO AS CODE
              </div>
            </ChromaticGlitchFX>
          </div>
        </ParallaxLayer>
      </ParallaxStage3D>
    </CinemaTransition>
  );
};

// ========== SCENE 2: SPECULAR LIQUID MERCURY GLASS VAULT ==========
const SceneLiquidGlass: React.FC<{ duration: number }> = ({ duration }) => {
  const f = useFrame();
  const folders = [
    { name: "Raw/", badge: "IMMUTABLE", color: "#94A3B8" },
    { name: "Wiki/Concepts/", badge: "COMPILED", color: "#38BDF8" },
    { name: "Wiki/Topics/", badge: "HUBS", color: "#C084FC" },
    { name: "imports/", badge: "715 SESSIONS", color: "#FBBF24" },
    { name: "AGENTS.md", badge: "OKF RULES", color: "#34D399" },
  ];
  const cardStyle: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    minHeight: 620,
  };
  return (
    <CinemaTransition duration={duration} inStyle="luminous_wipe" outStyle="portal_zoom" accent="#38BDF8">
      <ParallaxStage3D duration={duration} zoomFrom={1.01} zoomTo={1.05} orbitYFrom={2.4} orbitYTo={-1.6} backdrop={<WebGLShaderBackdrop preset="liquid_mercury_glass" speed={1.0} fps={120} />}>
        <ParallaxLayer depth={-30}><PlexusCanvas mode="bokeh_dust" count={36} opacity={0.5} /></ParallaxLayer>
        <ParallaxLayer depth={35}>
          <div style={{ position: "absolute", inset: "88px 92px 168px 92px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 30, height: "100%" }}>
            <RefractiveGlassPanel accent="#00F0FF" secondaryAccent="#A855F7" delay={4} style={cardStyle}>
              <div>
                <div style={{ fontFamily: FONT_MONO, fontSize: 15, letterSpacing: 4, color: "#7DD3FC" }}>LAYER 01 // CANONICAL VAULT</div>
                <KineticHeadline text="Starlight Memories" fontSize={54} delay={6} />
                <div style={{ fontSize: 20, color: "rgba(241,245,249,0.85)", marginTop: 8 }}>Pure Git-synced Markdown. Zero bloated databases.</div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 20 }}>
                {folders.map((item, idx) => (
                  <div key={item.name} style={{ opacity: easeOutExpo(f, 32 + idx * 28, 88 + idx * 28), display: "flex", justifyContent: "space-between", alignItems: "center", padding: "15px 20px", borderRadius: 16, background: "rgba(255,255,255,0.09)", border: "1px solid rgba(255,255,255,0.20)" }}>
                    <span style={{ fontFamily: FONT_MONO, fontSize: 21, fontWeight: 700, color: "#FFFFFF" }}>{item.name}</span>
                    <span style={{ fontFamily: FONT_MONO, fontSize: 13, fontWeight: 800, color: item.color, padding: "6px 13px", borderRadius: 999, background: "rgba(6,10,20,0.45)", border: `1px solid ${item.color}88` }}>{item.badge}</span>
                  </div>
                ))}
              </div>
            </RefractiveGlassPanel>

            <RefractiveGlassPanel accent="#C084FC" secondaryAccent="#00F0FF" delay={12} style={cardStyle}>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                  <span style={{ fontFamily: FONT_MONO, fontSize: 17, color: "#E0F2FE" }}>Wiki/Concepts/neurostar.md</span>
                  <span style={{ fontFamily: FONT_MONO, fontSize: 13, fontWeight: 800, padding: "6px 13px", borderRadius: 999, background: "rgba(52,211,153,0.22)", border: "1px solid #34D399", color: "#6EE7B7" }}>OKF LINT PASS ✓</span>
                </div>
                <pre style={{ margin: 0, padding: 22, borderRadius: 18, background: "rgba(4,8,18,0.52)", border: "1px solid rgba(255,255,255,0.14)", fontFamily: FONT_MONO, fontSize: 19, lineHeight: 1.7, color: "#F1F5F9", whiteSpace: "pre-wrap" }}>
                  <span style={{ color: "#94A3B8" }}>{"---\n"}</span>
                  <span style={{ color: "#38BDF8" }}>sources:</span>{" [Raw/session-715.md]\n"}
                  <span style={{ color: "#38BDF8" }}>links:</span>{" [[Neurostar]], [[Dreamer]]\n"}
                  <span style={{ color: "#38BDF8" }}>audit:</span>{" audit_public.py PASS\n"}
                  <span style={{ color: "#94A3B8" }}>{"---\n\n"}</span>
                  {"• Search Wiki/catalog.jsonl first\n"}
                  {"• Cite immutable Raw/ sources\n"}
                  {"• Enforce ≥2 bidirectional links"}
                </pre>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <div style={{ padding: "16px 20px", borderRadius: 18, background: "rgba(255,255,255,0.10)", border: "1px solid rgba(255,255,255,0.22)" }}>
                  <div style={{ fontFamily: FONT_MONO, fontSize: 12, color: "#BAE6FD" }}>STORAGE ENGINE</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: "#FFFFFF", marginTop: 4 }}>Git + Markdown</div>
                </div>
                <div style={{ padding: "16px 20px", borderRadius: 18, background: "rgba(255,255,255,0.10)", border: "1px solid rgba(255,255,255,0.22)" }}>
                  <div style={{ fontFamily: FONT_MONO, fontSize: 12, color: "#BAE6FD" }}>SESSION BOOT</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: "#FFFFFF", marginTop: 4 }}>SEED.md Bridge</div>
                </div>
              </div>
            </RefractiveGlassPanel>
          </div>
        </ParallaxLayer>
      </ParallaxStage3D>
    </CinemaTransition>
  );
};

// ========== SCENE 3: TRUE 3D PLEXUS NEURAL GRAPH + MCP TOOLS ==========
const SceneNeuralCockpit: React.FC<{ duration: number }> = ({ duration }) => {
  const f = useFrame();
  const tools = [
    "memory_query", "memory_search", "memory_read", "memory_batch_read", "memory_write",
    "memory_add", "memory_update", "memory_link", "memory_links", "memory_health",
    "memory_status", "memory_maintain", "memory_jobs", "memory_init", "memory_backup",
  ];
  const activeIdx = Math.floor(f / 40) % tools.length;
  const concepts = Math.round(easeOutExpo(f, 16, 208, 0, 3010));
  const links = Math.round(easeOutExpo(f, 32, 232, 0, 2094));

  return (
    <CinemaTransition duration={duration} inStyle="portal_zoom" outStyle="iris_bloom" accent="#A855F7">
      <ParallaxStage3D duration={duration} zoomFrom={1} zoomTo={1.04} orbitYFrom={-1.8} orbitYTo={1.8} backdrop={<WebGLShaderBackdrop preset="neural_nebula" speed={0.95} fps={120} />}>
        <div style={{ position: "absolute", inset: "82px 84px 162px 84px", display: "grid", gridTemplateColumns: "1.18fr 0.82fr", gap: 28 }}>
          <div style={{ background: "#060810", borderRadius: 24, border: "1px solid rgba(168,85,247,0.45)", boxShadow: "0 0 65px rgba(168,85,247,0.16)", position: "relative", overflow: "hidden" }}>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "14px 22px", borderBottom: "1px solid rgba(148,163,184,0.15)", fontFamily: FONT_MONO }}>
              <span style={{ color: C.cyan, fontWeight: 800, fontSize: 19 }}>✦ NEUROSTAR :3800</span>
              <span style={{ color: "#10B981", fontSize: 14 }}>● LIVE 3D PLEXUS</span>
            </div>
            <div style={{ position: "absolute", top: 52, left: 0, right: 0, bottom: 0, minHeight: 580, overflow: "hidden" }}>
              <PlexusCanvas mode="neural_plexus" width={980} height={560} count={58} opacity={0.95} />
            </div>
            <div style={{ position: "absolute", bottom: 16, left: 20, right: 20, display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, fontFamily: FONT_MONO }}>
              {[
                { k: "CONCEPTS", v: concepts.toLocaleString(), c: C.cyan },
                { k: "WIKILINKS", v: links.toLocaleString(), c: C.purple },
                { k: "AGENTS", v: "pi • opencode • hermes", c: "#F59E0B" },
              ].map((stat) => (
                <div key={stat.k} style={{ padding: "10px 14px", borderRadius: 12, background: "rgba(5,7,14,0.88)", border: `1px solid ${stat.c}55` }}>
                  <div style={{ fontSize: 11, color: C.muted }}>{stat.k}</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: stat.c, marginTop: 2 }}>{stat.v}</div>
                </div>
              ))}
            </div>
          </div>

          <RefractiveGlassPanel accent="#A855F7" secondaryAccent="#00F0FF" padding={24} delay={8} style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 14, color: C.purple, letterSpacing: 3 }}>LAYER 02 // SHARED AGENT BRAIN</div>
              <div style={{ fontSize: 40, fontWeight: 900, color: C.text, marginTop: 6 }}>15 Live MCP Tools</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9, marginTop: 18 }}>
                {tools.map((tool, i) => {
                  const active = i === activeIdx;
                  return (
                    <div key={tool} style={{ fontFamily: FONT_MONO, fontSize: 15, padding: "10px 13px", borderRadius: 9, border: `1px solid ${active ? C.cyan : "rgba(148,163,184,0.16)"}`, background: active ? "rgba(0,240,255,0.18)" : "rgba(255,255,255,0.025)", color: active ? C.cyan : "#CBD5E1", fontWeight: active ? 800 : 500 }}>
                      {active ? "▸ " : "• "}
                      {tool}
                    </div>
                  );
                })}
              </div>
            </div>
            <div style={{ padding: "13px 16px", borderRadius: 11, background: "#04060B", border: "1px solid rgba(16,185,129,0.45)", fontFamily: FONT_MONO, fontSize: 14, color: "#34D399", marginTop: 14 }}>
              $ mcp call {tools[activeIdx]}() → 200 OK
            </div>
          </RefractiveGlassPanel>
        </div>
      </ParallaxStage3D>
    </CinemaTransition>
  );
};

// ========== SCENE 4: AURORA SLEEP + ORBITAL DREAM VORTEX ==========
const SceneAuroraDream: React.FC<{ duration: number }> = ({ duration }) => {
  const f = useFrame();
  const progress = easeOutExpo(f, 8, Math.max(24, duration - 28), 0, 1);
  const broken = Math.round(22 - progress * 17);
  return (
    <CinemaTransition duration={duration} inStyle="iris_bloom" outStyle="crt_power" accent="#FBBF24">
      <ParallaxStage3D duration={duration} zoomFrom={1.03} zoomTo={1.0} orbitXFrom={1.4} orbitXTo={-1.2} backdrop={<WebGLShaderBackdrop preset="aurora_sleep" speed={1.1} fps={120} />}>
        <div style={{ position: "absolute", inset: "84px 88px 162px 88px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 36, alignItems: "center" }}>
          <RefractiveGlassPanel accent="#FBBF24" secondaryAccent="#E879F9" padding={0} delay={6} style={{ height: "100%", minHeight: 560, overflow: "hidden" }}>
            <PlexusCanvas mode="dream_vortex" width={840} height={640} count={36} progress={progress} />
          </RefractiveGlassPanel>

          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <KineticHeadline text="The 6-Hour Dreamer" fontSize={64} delay={6} gradient="linear-gradient(90deg, #FFFFFF, #FDE68A, #F0ABFC)" />
            <div style={{ fontSize: 22, color: "#E2E8F0", lineHeight: 1.5 }}>
              Scans unconsolidated sessions, runs up to 40 agent steps, merges duplicates, and repairs broken wikilinks while you sleep.
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
              <RefractiveGlassPanel accent="#34D399" secondaryAccent="#FBBF24" delay={10} padding={22} style={{ textAlign: "center" }}>
                <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: "#CBD5E1" }}>BROKEN LINKS HEALED</div>
                <div style={{ fontFamily: FONT_MONO, fontSize: 46, fontWeight: 900, color: "#34D399", marginTop: 6 }}>22 → {broken}</div>
              </RefractiveGlassPanel>
              <RefractiveGlassPanel accent="#FBBF24" secondaryAccent="#E879F9" delay={14} padding={22} style={{ textAlign: "center" }}>
                <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: "#CBD5E1" }}>CONSOLIDATION</div>
                <div style={{ fontFamily: FONT_MONO, fontSize: 46, fontWeight: 900, color: "#FBBF24", marginTop: 6 }}>{Math.round(progress * 100)}%</div>
              </RefractiveGlassPanel>
            </div>
          </div>
        </div>
      </ParallaxStage3D>
    </CinemaTransition>
  );
};

// ========== SCENE 5: CURVED WEBGL AMBER CRT PHOSPHOR ==========
const SceneAmberCRT: React.FC<{ duration: number }> = ({ duration }) => {
  const f = useFrame();
  const typedChars = Math.min(260, Math.floor(f * 0.95));
  const codeSnippet = `// StarEdit - One TSX file = One deterministic MP4
import { Sequence, Audio, staticFile } from "@rendiv/core";

export const Video = () => (
  <Sequence durationInFrames={1800} from={0}>
    <NeurostarShowcase fps={30} styles={7} />
    <Audio src={staticFile("/neurostar/voice.wav")} />
  </Sequence>
);`;
  return (
    <CinemaTransition duration={duration} inStyle="crt_power" outStyle="luminous_wipe" accent="#FFB000">
      <WebGLShaderBackdrop preset="amber_crt_phosphor" speed={1.1} fps={120} />
      <div style={{ position: "absolute", inset: "92px 96px 160px 96px", border: "2px solid #FFB000", borderRadius: 18, background: "rgba(18,11,2,0.78)", padding: 40, display: "flex", flexDirection: "column", justifyContent: "space-between", fontFamily: FONT_MONO, color: "#FFB000" }}>
        <ChromaticGlitchFX triggerFrames={[0, 8]} intensity={10}>
          <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px dashed #FFB000", paddingBottom: 16 }}>
            <GlitchDecodeText text="> PLOT_TWIST.EXE // STAREDIT STUDIO (:3000)" style={{ fontSize: 22, fontWeight: 800, color: "#FFB000" }} />
            <span style={{ fontSize: 16 }}>[ ZERO PREMIERE • ZERO AFTER EFFECTS ]</span>
          </div>
          <div style={{ fontSize: 52, fontWeight: 900, letterSpacing: -1, color: "#FFB000", marginTop: 14 }}>VIDEO AS DETERMINISTIC REACT CODE</div>
          <pre style={{ margin: "18px 0", padding: 24, borderRadius: 10, border: "1px solid rgba(255,176,0,0.5)", background: "rgba(0,0,0,0.55)", fontSize: 21, lineHeight: 1.6, color: "#FFD166", whiteSpace: "pre-wrap" }}>
            {codeSnippet.slice(0, typedChars)}
            <span style={{ opacity: Math.floor(f / 32) % 2 === 0 ? 1 : 0 }}>█</span>
          </pre>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 16, color: "#F59E0B" }}>
            <span>NON-DESTRUCTIVE OVERRIDES: timeline-overrides.json</span>
            <span>RENDER ENGINE: @rendiv/core FRAME-ACCURATE MP4</span>
          </div>
        </ChromaticGlitchFX>
      </div>
    </CinemaTransition>
  );
};

// ========== SCENE 6: OPTICAL CHROMATIC PRISM + BEAT-REACTIVE EQ ==========
const ScenePrismAudio: React.FC<{ duration: number }> = ({ duration }) => {
  const f = useFrame();
  const beat = getBeatPulse(f, 120);
  const bars = Array.from({ length: 38 }, (_, i) => {
    const wave = Math.abs(Math.sin(f * 0.07 + i * 0.48) * Math.cos(f * 0.035 + i * 0.22));
    return 18 + wave * 155 * (0.85 + beat * 0.45);
  });
  const stages = [
    { tag: "ASR", name: "Nemotron 0.6B", sub: "Bilingual hi-IN / en-US", color: C.cyan },
    { tag: "LLM", name: "OmniRoute :20128", sub: "Local Model Routing", color: "#C084FC" },
    { tag: "TTS", name: "GSV-Lite :9880", sub: "Moonlight + Zero Two", color: C.rose },
  ];
  return (
    <CinemaTransition duration={duration} inStyle="luminous_wipe" outStyle="portal_zoom" accent="#00F0FF">
      <ParallaxStage3D duration={duration} zoomFrom={1} zoomTo={1.045} orbitYFrom={-2} orbitYTo={2} backdrop={<WebGLShaderBackdrop preset="prism_refraction" speed={1.2} fps={120} />}>
        <RefractiveGlassPanel accent="#00F0FF" secondaryAccent="#FF2E63" padding={36} delay={4} style={{ position: "absolute", inset: "82px 88px 164px 88px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 16, letterSpacing: 4, color: C.cyan }}>STARLIGHT ENGINE // 100% LOCAL VOICE STACK</div>
              <div style={{ fontSize: 52, fontWeight: 900, color: "#FFFFFF", marginTop: 4 }}>Moonlight & Zero Two Live Pipeline</div>
            </div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 15, padding: "9px 16px", borderRadius: 999, background: "rgba(0,240,255,0.14)", border: "1px solid #00F0FF", color: "#7DD3FC" }}>116 BPM • RTX 3050 6GB</div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 20 }}>
            {stages.map((st) => (
              <div key={st.tag} style={{ padding: "22px 24px", borderRadius: 20, background: "rgba(5,9,18,0.58)", border: `1.5px solid ${st.color}77`, boxShadow: `0 0 34px ${st.color}22` }}>
                <div style={{ fontFamily: FONT_MONO, fontSize: 14, fontWeight: 800, color: st.color }}>{st.tag}</div>
                <div style={{ fontSize: 28, fontWeight: 800, color: "#FFFFFF", marginTop: 6 }}>{st.name}</div>
                <div style={{ fontFamily: FONT_MONO, fontSize: 15, color: "#CBD5E1", marginTop: 6 }}>{st.sub}</div>
              </div>
            ))}
          </div>
          <div style={{ height: 190, borderRadius: 22, background: "rgba(3,6,14,0.62)", border: "1px solid rgba(255,255,255,0.14)", padding: "18px 26px", display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 8 }}>
            {bars.map((h, i) => (
              <div key={i} style={{ flex: 1, height: h, borderRadius: 99, background: i < 19 ? "linear-gradient(to top, #00F0FF, #A855F7)" : "linear-gradient(to top, #A855F7, #FF2E63)", boxShadow: i < 19 ? "0 0 14px rgba(0,240,255,0.45)" : "0 0 14px rgba(255,46,99,0.45)" }} />
            ))}
          </div>
        </RefractiveGlassPanel>
      </ParallaxStage3D>
    </CinemaTransition>
  );
};

// ========== SCENE 7: THIN-FILM IRIDESCENT DIAMOND FINALE ==========
const SceneHoloFinale: React.FC<{ duration: number }> = ({ duration }) => {
  const cards = [
    { title: "Starlight Memories", desc: "Git-Synced OKF Markdown Vault", accent: "#38BDF8" },
    { title: "Neurostar :3800", desc: "3,010 Concepts • 15 MCP Tools • 6h Dreamer", accent: "#C084FC" },
    { title: "Starlight Engine", desc: "Local ASR → LLM → Moonlight & Zero Two", accent: "#FB7185" },
    { title: "StarEdit Studio", desc: "Deterministic Video-as-Code in TSX", accent: "#34D399" },
  ];
  return (
    <CinemaTransition duration={duration} inStyle="portal_zoom" outStyle="whip_flare" accent="#00F0FF">
      <ParallaxStage3D duration={duration} zoomFrom={1.04} zoomTo={1.0} orbitYFrom={1.5} orbitYTo={-1.5} backdrop={<WebGLShaderBackdrop preset="holo_diamond" speed={0.95} fps={120} />}>
        <ParallaxLayer depth={-30}><PlexusCanvas mode="bokeh_dust" count={50} opacity={0.7} /></ParallaxLayer>
        <ParallaxLayer depth={35}>
          <div style={{ position: "absolute", inset: "84px 104px 168px 104px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
            <div style={{ fontFamily: FONT_MONO, fontSize: 18, letterSpacing: 5, color: "#7DD3FC" }}>100% LOCAL • ZERO CLOUD LOCK-IN • ONE MACHINE</div>
            <div style={{ marginTop: 14 }}>
              <KineticHeadline text="THE STARLIGHT STACK" align="center" fontSize={84} delay={4} gradient="linear-gradient(90deg, #FFFFFF, #00F0FF, #C084FC, #FF2E63)" />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, width: "100%", marginTop: 32 }}>
              {cards.map((c, i) => (
                <RefractiveGlassPanel key={c.title} accent={c.accent} secondaryAccent="#00F0FF" delay={6 + i * 6} padding={28} style={{ textAlign: "left" }}>
                  <div style={{ fontSize: 27, fontWeight: 900, color: c.accent }}>{c.title}</div>
                  <div style={{ fontFamily: FONT_MONO, fontSize: 16, color: "#E2E8F0", marginTop: 6 }}>{c.desc}</div>
                </RefractiveGlassPanel>
              ))}
            </div>
            <div style={{ marginTop: 32, padding: "17px 34px", borderRadius: 999, background: "rgba(8, 12, 24, 0.82)", border: "1.5px solid rgba(56, 189, 248, 0.55)", fontFamily: FONT_MONO, fontSize: 21, color: "#FFFFFF" }}>
              Built by <strong style={{ color: "#38BDF8" }}>Pankaj Bagariya</strong> (@Starlightmii) • Follow for Architecture Breakdowns
            </div>
          </div>
        </ParallaxLayer>
      </ParallaxStage3D>
    </CinemaTransition>
  );
};

// ========== ROOT COMPOSITION (audio + SFX preserved) ==========
const STYLE_INFO: Record<string, { label: string; accent: string }> = {
  obsidian: { label: "OBSIDIAN VOID", accent: "#FF2E63" },
  liquid_glass: { label: "LIQUID MERCURY GLASS", accent: "#38BDF8" },
  neural_cockpit: { label: "NEURAL PLEXUS", accent: "#A855F7" },
  aurora_dream: { label: "AURORA SLEEP", accent: "#FBBF24" },
  amber_crt: { label: "AMBER CRT PHOSPHOR", accent: "#FFB000" },
  prism_audio: { label: "PRISM REFRACTION", accent: "#00F0FF" },
  holo_finale: { label: "HOLO DIAMOND", accent: "#C084FC" },
  holo_finale_outro: { label: "HOLO DIAMOND", accent: "#C084FC" },
};

export const NeurostarShowcase: React.FC = () => {
  const segs = timings.segments;
  const byScene = (name: string) => segs.find((s) => s.scene === name)!;
  const s1 = byScene("obsidian");
  const s2 = byScene("liquid_glass");
  const s3 = byScene("neural_cockpit");
  const s4 = byScene("aurora_dream");
  const s5 = byScene("amber_crt");
  const s6 = byScene("prism_audio");
  const s7a = byScene("holo_finale");

  const s1Total = s1.startFrame + s1.durationInFrames;
  const s7Total = Math.max(30, timings.totalFrames - s7a.startFrame);

  const styleLabels = segs.map((s) => ({
    startFrame: s.startFrame,
    endFrame: s.startFrame + s.durationInFrames,
    label: STYLE_INFO[s.scene]?.label ?? "STARLIGHT",
    accent: STYLE_INFO[s.scene]?.accent ?? "#00F0FF",
  }));

  return (
    <div style={{ position: "relative", width: 1920, height: 1080, background: "#04060A", overflow: "hidden" }}>
      {/* Audio preserved */}
      <DuckedBGM />
      {segs.map((s) => (
        <Sequence key={`vo-${s.id}`} from={s.startFrame} durationInFrames={s.audioDurationInFrames + 5}>
          <Audio src={asset(s.audioFile)} />
        </Sequence>
      ))}
      <Sequence from={0} durationInFrames={64} name="SFX whoosh"><Audio src={asset(timings.sfx.whoosh)} /></Sequence>
      <Sequence from={s2.startFrame} durationInFrames={72} name="SFX glass"><Audio src={asset(timings.sfx.glass)} /></Sequence>
      <Sequence from={s3.startFrame} durationInFrames={64} name="SFX whoosh"><Audio src={asset(timings.sfx.whoosh)} /></Sequence>
      <Sequence from={s4.startFrame} durationInFrames={128} name="SFX dream"><Audio src={asset(timings.sfx.dream)} /></Sequence>
      <Sequence from={s5.startFrame} durationInFrames={108} name="SFX CRT"><Audio src={asset(timings.sfx.crt)} /></Sequence>
      <Sequence from={s6.startFrame} durationInFrames={72} name="SFX glass"><Audio src={asset(timings.sfx.glass)} /></Sequence>
      <Sequence from={s7a.startFrame} durationInFrames={72} name="SFX glass"><Audio src={asset(timings.sfx.glass)} /></Sequence>
      <Sequence from={s4.startFrame} durationInFrames={80} name="SFX UI"><Audio src={asset(timings.sfx.ui)} /></Sequence>
      <Sequence from={s5.startFrame} durationInFrames={80} name="SFX UI"><Audio src={asset(timings.sfx.ui)} /></Sequence>
      <Sequence from={Math.round(s1Total * 0.52)} durationInFrames={96} name="SFX impact"><Audio src={asset(timings.sfx.impact)} /></Sequence>
      <Sequence from={s6.startFrame} durationInFrames={80} name="SFX UI"><Audio src={asset(timings.sfx.ui)} /></Sequence>
      <Sequence from={s7a.startFrame} durationInFrames={80} name="SFX UI"><Audio src={asset(timings.sfx.ui)} /></Sequence>

      {/* Visual scenes */}
      <Sequence from={0} durationInFrames={s1Total} name="Scene 01 · Obsidian Void">
        <SceneObsidian duration={s1Total} />
      </Sequence>
      <Sequence from={s2.startFrame} durationInFrames={s2.durationInFrames} name="Scene 02 · Liquid Mercury Glass">
        <SceneLiquidGlass duration={s2.durationInFrames} />
      </Sequence>
      <Sequence from={s3.startFrame} durationInFrames={s3.durationInFrames} name="Scene 03 · Neural Plexus">
        <SceneNeuralCockpit duration={s3.durationInFrames} />
      </Sequence>
      <Sequence from={s4.startFrame} durationInFrames={s4.durationInFrames} name="Scene 04 · Aurora Sleep">
        <SceneAuroraDream duration={s4.durationInFrames} />
      </Sequence>
      <Sequence from={s5.startFrame} durationInFrames={s5.durationInFrames} name="Scene 05 · Amber CRT">
        <SceneAmberCRT duration={s5.durationInFrames} />
      </Sequence>
      <Sequence from={s6.startFrame} durationInFrames={s6.durationInFrames} name="Scene 06 · Prism Audio">
        <ScenePrismAudio duration={s6.durationInFrames} />
      </Sequence>
      <Sequence from={s7a.startFrame} durationInFrames={s7Total} name="Scene 07 · Holo Finale">
        <SceneHoloFinale duration={s7Total} />
      </Sequence>

      <CinemaPostHUD totalFrames={timings.totalFrames} styleLabels={styleLabels} fps={120} />
      <MasterFade />
    </div>
  );
};

export default NeurostarShowcase;
