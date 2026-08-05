import React, { useEffect, useRef } from 'react';
import { Audio, Fill, Sequence, useFrame, Video } from '@rendiv/core';
import { AnimatedText, fadeIn, slideUp } from '@rendiv/text';

const bigText = {
  color: '#ffffff',
  fontSize: 92,
  fontWeight: 900,
  fontFamily: "'Trebuchet MS', system-ui, sans-serif",
  letterSpacing: '0.04em',
  textShadow: '0 0 34px rgba(0, 212, 255, 0.55)',
};

const subText = {
  color: '#9aa7b8',
  fontSize: 26,
  fontWeight: 600,
  fontFamily: "'Trebuchet MS', system-ui, sans-serif",
  letterSpacing: '0.45em',
  textTransform: 'uppercase' as const,
};

const RunnerCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const GROUND_Y = 880;
    const W = 1920;
    const H = 1080;

    const KNIFE_COUNT = 16;
    const knives = Array.from({ length: KNIFE_COUNT }, (_, i) => ({
      x: (i * 137.3) % W,
      phase: (i * 53.7) % 3.2,
      fallTime: 1.6 + (i % 5) * 0.35,
      spin: 2.4 + (i % 4) * 1.1,
      size: 0.85 + (i % 3) * 0.18,
    }));
    const splatters: { x: number; size: number; born: number }[] = [];

    let raf = 0;
    const draw = (time: number) => {
      const t = time / 1000;
      ctx.clearRect(0, 0, W, H);

      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#1a0503');
      sky.addColorStop(0.65, '#3a0d04');
      sky.addColorStop(1, '#571405');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      const hellGlow = ctx.createRadialGradient(960, GROUND_Y, 60, 960, GROUND_Y, 1100);
      hellGlow.addColorStop(0, 'rgba(255, 120, 30, 0.35)');
      hellGlow.addColorStop(0.55, 'rgba(200, 50, 10, 0.22)');
      hellGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hellGlow;
      ctx.fillRect(0, 0, W, H);

      const rnd = (a: number, b: number): number => {
        const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
        return x - Math.floor(x);
      };

      const speed = 330;
      const dist = ((t * speed) % (W + 400)) - 200;

      ctx.strokeStyle = 'rgba(255, 90, 30, 0.12)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 10; i++) {
        ctx.beginPath();
        ctx.moveTo(0, GROUND_Y - 120 + i * 110);
        ctx.lineTo(W, GROUND_Y - 120 + i * 110);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(255, 120, 20, 0.75)';
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.shadowColor = 'rgba(255, 110, 10, 0.9)';
      ctx.shadowBlur = 12;
      for (let c = 0; c < 6; c++) {
        const x0 = c * 340 + 60;
        ctx.beginPath();
        ctx.moveTo(x0, GROUND_Y + 2);
        for (let s = 0; s < 4; s++) {
          ctx.lineTo(x0 + (s + 1) * 22, GROUND_Y + 2 - (s % 2 === 0 ? 8 : -8) * (0.5 + 0.5 * rnd(c, s)));
        }
        ctx.stroke();
      }
      ctx.shadowBlur = 0;

      const dashSpeed = speed * 1.6;
      ctx.strokeStyle = 'rgba(255, 200, 60, 0.5)';
      ctx.lineWidth = 4;
      for (let i = 0; i < 14; i++) {
        const sx = ((i * 180 - (t * dashSpeed) % 180 + W) % W);
        ctx.beginPath();
        ctx.moveTo(sx, GROUND_Y - 6);
        ctx.lineTo(sx + 60, GROUND_Y - 6);
        ctx.stroke();
      }

      const flame = (fx: number, fw: number, fh: number, color: string) => {
        ctx.beginPath();
        ctx.moveTo(fx - fw, 0);
        ctx.quadraticCurveTo(fx - fw, -fh * 0.62, fx, -fh);
        ctx.quadraticCurveTo(fx + fw, -fh * 0.62, fx + fw, 0);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      };
      for (let i = 0; i < 16; i++) {
        const bx = i * 128 + 56;
        const fh = 46 + rnd(i, Math.floor(t * 18)) * 60;
        const sway = Math.sin(t * 3 + i * 1.7) * 10;
        ctx.save();
        ctx.translate(bx + sway, GROUND_Y);
        flame(0, 34, fh, 'rgba(255, 70, 0, 0.8)');
        flame(0, 22, fh * 0.72, 'rgba(255, 140, 20, 0.85)');
        flame(0, 11, fh * 0.45, 'rgba(255, 225, 110, 0.9)');
        ctx.restore();
      }

      for (const s of splatters) {
        const age = t - s.born;
        const a = Math.max(0, 1 - age / 2.2);
        if (a <= 0) continue;
        ctx.fillStyle = `rgba(140, 16, 16, ${a * 0.9})`;
        ctx.beginPath();
        ctx.ellipse(s.x, GROUND_Y - 2, s.size * 1.4, s.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(217, 33, 33, ${a})`;
        ctx.beginPath();
        ctx.ellipse(s.x - s.size * 0.3, GROUND_Y - 3, s.size * 0.8, s.size * 0.3, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(s.x - s.size * 0.55, GROUND_Y - 6, s.size * 0.22, 0, Math.PI * 2);
        ctx.arc(s.x + s.size * 0.4, GROUND_Y - 7, s.size * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }
      while (splatters.length > 60) splatters.shift();

      for (const k of knives) {
        const prog = ((t - k.phase) / k.fallTime) % 1.6;
        const ky = prog * 1.6 * H - 120;
        const landed = ky >= GROUND_Y - 6 && ky - 20 <= GROUND_Y;
        if (landed) {
          splatters.push({ x: k.x, size: 16 + ((k.x + k.phase) % 20), born: t });
        }
        if (ky > GROUND_Y - 40) continue;
        ctx.save();
        ctx.translate(k.x, ky);
        ctx.rotate(t * k.spin + k.phase);
        ctx.scale(k.size, k.size);
        ctx.shadowColor = 'rgba(220, 230, 255, 0.5)';
        ctx.shadowBlur = 8;
        ctx.fillStyle = '#c8ccd4';
        ctx.beginPath();
        ctx.moveTo(0, -46);
        ctx.lineTo(7, -10);
        ctx.lineTo(0, 4);
        ctx.lineTo(-7, -10);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#7a4a21';
        ctx.fillRect(-5, 4, 10, 18);
        ctx.fillStyle = '#5c3516';
        ctx.fillRect(-5, 12, 10, 5);
        ctx.restore();
      }

      const runPhase = t * 11;
      const cx = dist + 200;
      const swing = Math.sin(runPhase);
      const swing2 = Math.sin(runPhase + Math.PI);

      ctx.save();
      ctx.translate(cx, GROUND_Y);

      ctx.strokeStyle = '#00d4ff';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(0, 212, 255, 0.8)';
      ctx.shadowBlur = 18;

      const leg = (phase: number) => {
        const s = Math.sin(phase) * 30;
        ctx.beginPath();
        ctx.moveTo(0, -62);
        ctx.lineTo(s, -30);
        ctx.lineTo(s * 1.6, 0);
        ctx.stroke();
      };
      leg(runPhase);
      leg(runPhase + Math.PI);

      const arm = (phase: number) => {
        const s = Math.sin(phase) * 26;
        ctx.beginPath();
        ctx.moveTo(0, -112);
        ctx.lineTo(s * 0.9 + 14, -74);
        ctx.stroke();
      };
      arm(runPhase + Math.PI);
      arm(runPhase);

      ctx.beginPath();
      ctx.moveTo(0, -62);
      ctx.lineTo(6, -112);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(10, -132, 21, 0, Math.PI * 2);
      ctx.fillStyle = '#00d4ff';
      ctx.shadowBlur = 22;
      ctx.fill();

      ctx.restore();

      const girlX = cx + 150;
      const girlPhase = t * 11.6;
      ctx.save();
      ctx.translate(girlX, GROUND_Y);
      ctx.scale(0.8, 0.8);

      ctx.strokeStyle = '#ff6b8a';
      ctx.fillStyle = '#ff6b8a';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(255, 107, 138, 0.7)';
      ctx.shadowBlur = 14;

      const girlLeg = (phase: number) => {
        const s = Math.sin(phase) * 30;
        ctx.beginPath();
        ctx.moveTo(0, -60);
        ctx.lineTo(s, -30);
        ctx.lineTo(s * 1.6, 0);
        ctx.stroke();
      };
      girlLeg(girlPhase);
      girlLeg(girlPhase + Math.PI);

      const girlArm = (phase: number) => {
        const s = Math.sin(phase) * 26;
        ctx.beginPath();
        ctx.moveTo(0, -110);
        ctx.lineTo(s * 0.9 + 14, -72);
        ctx.stroke();
      };
      girlArm(girlPhase + Math.PI);
      girlArm(girlPhase);

      ctx.beginPath();
      ctx.moveTo(0, -60);
      ctx.lineTo(4, -110);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-14, -104);
      ctx.lineTo(26, -104);
      ctx.lineTo(6, -56);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.arc(8, -128, 19, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd9b3';
      ctx.fill();
      ctx.strokeStyle = '#ffd9b3';
      ctx.stroke();

      ctx.strokeStyle = '#5a2d0c';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(2, -136);
      ctx.quadraticCurveTo(-16, -152, -2, -166);
      ctx.moveTo(14, -140);
      ctx.quadraticCurveTo(22, -158, 12, -168);
      ctx.stroke();

      ctx.fillStyle = '#ff2d55';
      const heart = (hx: number, hy: number, hs: number) => {
        ctx.beginPath();
        ctx.moveTo(hx, hy + hs * 0.4);
        ctx.bezierCurveTo(hx - hs, hy, hx - hs * 0.7, hy - hs * 0.9, hx, hy - hs * 0.35);
        ctx.bezierCurveTo(hx + hs * 0.7, hy - hs * 0.9, hx + hs, hy, hx, hy + hs * 0.4);
        ctx.fill();
      };
      heart(30, -170, 12 * (1 + 0.2 * Math.sin(t * 6)));
      heart(62, -184, 8 * (1 + 0.2 * Math.sin(t * 6 + 1.5)));

      ctx.restore();

      const bossX = cx - 470;
      const bossPhase = t * 8.5;
      const bossLurch = Math.sin(bossPhase) * 26;
      const bossY = GROUND_Y + Math.abs(Math.sin(bossPhase)) * 5;

      ctx.save();
      ctx.translate(bossX, bossY);

      ctx.strokeStyle = '#b94a6e';
      ctx.fillStyle = '#b94a6e';
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(185, 74, 110, 0.8)';
      ctx.shadowBlur = 20;

      const bossLeg = (phase: number) => {
        const s = Math.sin(phase) * 38;
        ctx.beginPath();
        ctx.moveTo(0, -70);
        ctx.lineTo(s * 1.2, -36);
        ctx.lineTo(s * 2, 0);
        ctx.stroke();
      };
      bossLeg(bossPhase);
      bossLeg(bossPhase + Math.PI);

      const bossArm = (phase: number) => {
        const s = Math.sin(phase) * 34;
        ctx.beginPath();
        ctx.moveTo(0, -128);
        ctx.lineTo(s * 1.1 - 20, -96);
        ctx.stroke();
      };
      bossArm(bossPhase + Math.PI);
      bossArm(bossPhase);

      ctx.beginPath();
      ctx.moveTo(0, -70);
      ctx.lineTo(6, -128);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(6, -128);
      ctx.lineTo(40, -150);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(22, -160, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-2, -185);
      ctx.quadraticCurveTo(-46, -205, -42, -252);
      ctx.lineTo(-26, -238);
      ctx.quadraticCurveTo(-22, -196, 12, -184);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(48, -185);
      ctx.quadraticCurveTo(92, -205, 88, -252);
      ctx.lineTo(72, -238);
      ctx.quadraticCurveTo(68, -196, 34, -184);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ff4d4d';
      ctx.shadowBlur = 14;
      ctx.shadowColor = 'rgba(255, 60, 60, 0.9)';
      ctx.beginPath();
      ctx.arc(6, -166, 5, 0, Math.PI * 2);
      ctx.arc(38, -166, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ff4d4d';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-2, -150);
      ctx.lineTo(14, -157);
      ctx.moveTo(32, -157);
      ctx.lineTo(48, -150);
      ctx.stroke();

      const stickHand = { x: 40, y: -150 };
      const stickTip = { x: stickHand.x + 96, y: stickHand.y + Math.sin(bossPhase * 0.6) * 6 };
      ctx.strokeStyle = '#2b2b33';
      ctx.lineWidth = 11;
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.moveTo(stickHand.x, stickHand.y);
      ctx.lineTo(stickTip.x, stickTip.y);
      ctx.stroke();
      ctx.fillStyle = '#5b5b66';
      ctx.fillRect(stickTip.x - 9, stickTip.y - 26, 18, 26);

      const seedA = Math.floor(t * 30);
      ctx.strokeStyle = '#7df9ff';
      ctx.lineWidth = 3;
      ctx.shadowColor = 'rgba(125, 249, 255, 0.95)';
      ctx.shadowBlur = 14;
      for (let i = 0; i < 5; i++) {
        const sx = stickTip.x + rnd(seedA + i, i) * 30 - 15;
        const sy = stickTip.y - 24 - rnd(seedA, i + 7) * 34;
        ctx.beginPath();
        ctx.moveTo(stickTip.x, stickTip.y - 20);
        ctx.lineTo(sx, sy);
        ctx.lineTo(sx + rnd(seedA + i, i + 3) * 24 - 12, sy - 14 - rnd(seedA, i + 11) * 16);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(stickTip.x, stickTip.y - 20, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#7df9ff';
      ctx.fill();

      ctx.restore();

      const arrowX = cx - 210;
      const arrowY = GROUND_Y - 40 + Math.sin(t * 5) * 7;
      const lean = Math.sin(t * 5) * 0.08;

      ctx.save();
      ctx.translate(arrowX, arrowY);
      ctx.rotate(lean);
      ctx.strokeStyle = '#ff8c00';
      ctx.fillStyle = '#ff8c00';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(255, 140, 0, 0.9)';
      ctx.shadowBlur = 16;

      ctx.beginPath();
      ctx.moveTo(-46, 0);
      ctx.lineTo(26, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(26, -14);
      ctx.lineTo(52, 0);
      ctx.lineTo(26, 14);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-46, -12);
      ctx.lineTo(-36, 0);
      ctx.lineTo(-46, 12);
      ctx.closePath();
      ctx.stroke();

      ctx.font = 'bold 26px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffb34d';
      ctx.shadowBlur = 12;
      ctx.shadowColor = 'rgba(255, 140, 0, 0.9)';
      ctx.fillText('aaaaaaaaaaaaa', 4, -34);
      ctx.restore();

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={1920}
      height={1080}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        display: 'block',
      }}
    />
  );
};

export const AakashRun: React.FC = () => {
  const frame = useFrame();
  return (
    <Fill style={{ background: '#070d15', position: 'relative', overflow: 'hidden' }}>
      <RunnerCanvas />
      <Sequence from={0} durationInFrames={180} name="Title" trackIndex={0}>
        <div
          style={{
            position: 'absolute',
            top: 64,
            left: 0,
            right: 0,
            textAlign: 'center',
            opacity: interpolate01(frame),
          }}
        >
          <AnimatedText text="Aakash Singh Rajput" splitBy="word" animation={slideUp({ durationInFrames: 18 })} stagger={8} style={bigText} />
          <div style={{ marginTop: 18 }}>
            <AnimatedText text="always moving forward" splitBy="word" animation={fadeIn({ durationInFrames: 20 })} stagger={10} style={subText} />
          </div>
        </div>
      </Sequence>
      <Sequence from={0} durationInFrames={85} name="Scream 1" trackIndex={1}>
        <Audio src="/audio/arrow_aaa.wav" volume={0.85} />
      </Sequence>
      <Sequence from={160} durationInFrames={85} name="Scream 2" trackIndex={1}>
        <Audio src="/audio/arrow_aaa.wav" volume={0.85} />
      </Sequence>
      <Sequence from={320} durationInFrames={85} name="Scream 3" trackIndex={1}>
        <Audio src="/audio/arrow_aaa.wav" volume={0.85} />
      </Sequence>
      <Sequence from={430} durationInFrames={50} name="Scream 4" trackIndex={1}>
        <Audio src="/audio/arrow_aaa.wav" volume={0.85} />
      </Sequence>
    
      <Sequence from={183} durationInFrames={90} name="sample.mp4" trackIndex={2}>
        <Video src="/sample.mp4" />
      </Sequence>

      <Sequence from={103} durationInFrames={90} name="meow_1.wav" trackIndex={2}>
        <Audio src="/compliments/meow_1.wav" />
      </Sequence>
</Fill>
  );
};

function interpolate01(f: number): number {
  return Math.min(1, Math.max(0, f / 30));
}
