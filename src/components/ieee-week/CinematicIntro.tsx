'use client';

import { useEffect, useRef } from 'react';
import './ieee-week-intro.css';

interface CinematicIntroProps {
  active: boolean;
  onEnterV6: () => void;
  onOpenRegister: () => void;
}

export default function CinematicIntro({
  active,
  onEnterV6,
  onOpenRegister,
}: CinematicIntroProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const onEnterV6Ref = useRef(onEnterV6);
  const onOpenRegisterRef = useRef(onOpenRegister);

  useEffect(() => {
    onEnterV6Ref.current = onEnterV6;
    onOpenRegisterRef.current = onOpenRegister;
  }, [onEnterV6, onOpenRegister]);

  useEffect(() => {
    if (!active) return;

    document.body.classList.add('ieee-intro-active');

    const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const mapRange = (v: number, inMin: number, inMax: number, outMin: number, outMax: number) => {
      const t = clamp((v - inMin) / (inMax - inMin), 0, 1);
      return outMin + t * (outMax - outMin);
    };
    const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
    const easeInOutCubic = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const KEYBOARD_ROWS = [
      ['ESC', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', 'BACK'],
      ['TAB', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']'],
      ['CAPS', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', 'ENT'],
      ['SHIFT', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', 'SHIFT'],
      ['CTRL', 'FN', 'ALT', 'SPACE', 'ALT', 'CTRL', '◀', '▲', '▶'],
    ];

    const HOME_ROW_LOCK = [
      { col: 1, char: 'I' },
      { col: 2, char: 'E' },
      { col: 3, char: 'E' },
      { col: 4, char: 'E' },
      { col: 6, char: 'W' },
      { col: 7, char: 'E' },
      { col: 8, char: 'E' },
      { col: 9, char: 'K' },
    ];

    let homeRowEls: HTMLDivElement[] = [];
    let allKeyEls: HTMLDivElement[] = [];
    let introTimerIds: ReturnType<typeof setTimeout>[] = [];
    let introFinished = false;
    let modalOpen = false;
    let autoCruiseActive = false;
    let targetProgress = 0;
    let currentProgress = 0;
    let transitionStarted = false;
    let rafId = 0;
    let alive = true;

    const clearIntroTimers = () => {
      introTimerIds.forEach((id) => clearTimeout(id));
      introTimerIds = [];
    };

    const buildLaptopKeyboard = () => {
      const ventContainer = document.getElementById('vent-slots-container');
      const well = document.getElementById('keyboard-well');
      if (!ventContainer || !well) return;

      ventContainer.innerHTML = '';
      for (let i = 0; i < 28; i++) {
        const slot = document.createElement('div');
        slot.className = 'vent-slot';
        ventContainer.appendChild(slot);
      }

      well.innerHTML = '';
      homeRowEls = [];
      allKeyEls = [];

      KEYBOARD_ROWS.forEach((row, rIdx) => {
        const rowEl = document.createElement('div');
        rowEl.className = 'kb-row';
        row.forEach((label) => {
          const keyEl = document.createElement('div');
          keyEl.className = 'keycap';
          keyEl.dataset.orig = label === 'SPACE' ? '' : label;
          if (label === 'SPACE') keyEl.style.flex = '4.5';
          else if (label === 'SHIFT' || label === 'BACK' || label === 'ENT') keyEl.style.flex = '1.8';
          else if (label === 'CAPS' || label === 'TAB') keyEl.style.flex = '1.4';
          keyEl.textContent = keyEl.dataset.orig || '';
          rowEl.appendChild(keyEl);
          allKeyEls.push(keyEl);
          if (rIdx === 2) homeRowEls.push(keyEl);
        });
        well.appendChild(rowEl);
      });
    };

    const finishIntroSequence = (startCruise = true) => {
      if (introFinished) return;
      introFinished = true;
      clearIntroTimers();

      const overlay = document.getElementById('intro-overlay');
      const bloom = document.getElementById('intro-bloom');
      const hud = document.getElementById('floating-hud');
      const rail = document.getElementById('chapter-rail');
      const cue = document.getElementById('scroll-cue');

      if (overlay) overlay.classList.add('zoom-out');
      if (bloom) bloom.style.opacity = '0.92';

      introTimerIds.push(
        setTimeout(() => {
          if (overlay) overlay.style.opacity = '0';
          if (bloom) bloom.style.opacity = '0';
          if (hud) hud.style.opacity = '1';
          if (rail) rail.style.opacity = '1';
          if (cue) cue.style.opacity = '1';
          if (startCruise && !modalOpen && targetProgress < 0.98) {
            autoCruiseActive = true;
          }
        }, 280),
      );

      introTimerIds.push(
        setTimeout(() => {
          if (overlay) overlay.style.display = 'none';
        }, 1080),
      );
    };

    const playIntroSequence = () => {
      clearIntroTimers();
      introFinished = false;
      autoCruiseActive = false;

      const overlay = document.getElementById('intro-overlay');
      const bloom = document.getElementById('intro-bloom');
      const hud = document.getElementById('floating-hud');
      const rail = document.getElementById('chapter-rail');
      const cue = document.getElementById('scroll-cue');
      const bar = document.getElementById('boot-bar');
      const pct = document.getElementById('boot-percent');
      const statusText = document.getElementById('boot-status-text');

      if (hud) hud.style.opacity = '0';
      if (rail) rail.style.opacity = '0';
      if (cue) cue.style.opacity = '0';

      if (overlay) {
        overlay.style.display = 'flex';
        overlay.style.opacity = '1';
        overlay.classList.remove('zoom-out');
      }
      if (bloom) bloom.style.opacity = '0';
      if (bar) bar.style.width = '0%';
      if (pct) pct.textContent = '0%';
      if (statusText) statusText.textContent = 'BOOTING IEEE WEEK 2026...';

      allKeyEls.forEach((k) => {
        k.classList.remove('shimmer', 'locked-word', 'pulse-hit');
        k.textContent = k.dataset.orig || '';
      });

      const startTime = performance.now();
      const duration = 5050;
      const updateProgress = (now: number) => {
        if (introFinished || !alive) return;
        const p = clamp((now - startTime) / duration, 0, 1);
        if (bar) bar.style.width = `${Math.round(p * 100)}%`;
        if (pct) pct.textContent = `${Math.round(p * 100)}%`;
        if (p < 1) requestAnimationFrame(updateProgress);
        else if (statusText) statusText.textContent = 'READY · LAUNCHING EXPERIENCE';
      };
      requestAnimationFrame(updateProgress);

      for (let step = 0; step < 16; step++) {
        introTimerIds.push(
          setTimeout(() => {
            allKeyEls.forEach((k) => k.classList.remove('shimmer'));
            for (let j = 0; j < 8; j++) {
              const randKey = allKeyEls[Math.floor(Math.random() * allKeyEls.length)];
              if (randKey) randKey.classList.add('shimmer');
            }
          }, step * 115),
        );
      }

      introTimerIds.push(
        setTimeout(() => {
          allKeyEls.forEach((k) => k.classList.remove('shimmer'));
        }, 1920),
      );

      HOME_ROW_LOCK.forEach((item, i) => {
        introTimerIds.push(
          setTimeout(() => {
            const el = homeRowEls[item.col];
            if (!el) return;
            el.textContent = item.char;
            el.classList.add('locked-word', 'pulse-hit');
            setTimeout(() => el.classList.remove('pulse-hit'), 190);
          }, 2050 + i * 295),
        );
      });

      introTimerIds.push(
        setTimeout(() => {
          finishIntroSequence(true);
        }, 5500),
      );
    };

    const triggerV6Transition = () => {
      if (transitionStarted) return;
      transitionStarted = true;
      autoCruiseActive = false;
      clearIntroTimers();

      const overlay = document.getElementById('intro-overlay');
      if (overlay) {
        overlay.style.opacity = '0';
        overlay.style.display = 'none';
      }

      const cinematicRoot = rootRef.current;
      if (cinematicRoot) {
        cinematicRoot.classList.add('is-morphing-to-v3');
      }

      setTimeout(() => {
        if (!alive) return;
        document.body.classList.remove('ieee-intro-active');
        onEnterV6Ref.current();
      }, 650);
    };

    // Wave Canvas & Sparks
    const sparkCanvas = document.getElementById('spark-canvas') as HTMLCanvasElement | null;
    const sparkCtx = sparkCanvas ? sparkCanvas.getContext('2d') : null;
    const sparks: { x: number; y: number; r: number; vx: number; vy: number; alpha: number }[] = [];

    const resizeSpark = () => {
      if (!sparkCanvas) return;
      sparkCanvas.width = window.innerWidth;
      sparkCanvas.height = window.innerHeight;
    };

    const initSparks = () => {
      resizeSpark();
      sparks.length = 0;
      for (let i = 0; i < 42; i++) {
        sparks.push({
          x: Math.random() * window.innerWidth,
          y: Math.random() * window.innerHeight,
          r: 1 + Math.random() * 2.2,
          vx: (Math.random() - 0.5) * 18,
          vy: -12 - Math.random() * 24,
          alpha: 0.25 + Math.random() * 0.55,
        });
      }
    };

    // 5-Layer Emerald Wave Bushes & Golden Clouds (GPU Canvas Sprites)
    const WAVE_CONFIGS = [
      { fill: '#073b27', stroke: '#d49b27', cloudFill: '#d49b27', yBase: 140, mobCount: 5, deskCount: 10, mobClouds: 3, deskClouds: 6 },
      { fill: '#0b5d3b', stroke: '#f4c44e', cloudFill: '#f4c44e', yBase: 185, mobCount: 4, deskCount: 9, mobClouds: 3, deskClouds: 6 },
      { fill: '#0e6b45', stroke: '#ffe28a', cloudFill: '#ffe28a', yBase: 230, mobCount: 5, deskCount: 11, mobClouds: 3, deskClouds: 6 },
      { fill: '#094e32', stroke: '#f4c44e', cloudFill: '#f4c44e', yBase: 280, mobCount: 4, deskCount: 8, mobClouds: 3, deskClouds: 6 },
      { fill: '#073b27', stroke: '#ffe28a', cloudFill: '#ffe28a', yBase: 335, mobCount: 5, deskCount: 10, mobClouds: 3, deskClouds: 6 },
    ];
    const BUSH_SPRITE_SIZE = 220;
    const BUSH_SPRITE_HALF = BUSH_SPRITE_SIZE * 0.5;
    const BUSH_SPRITE_R = 96;
    const CLOUD_SPRITE_W = 200;
    const CLOUD_SPRITE_H = 104;
    const CLOUD_ANCHOR_X = 94;
    const CLOUD_ANCHOR_Y = 58;

    const waveCanvas = document.getElementById('wave-canvas') as HTMLCanvasElement | null;
    const waveCtx = waveCanvas ? waveCanvas.getContext('2d', { alpha: true }) : null;
    let waveDpr = 1;
    let waveIsMobile = window.innerWidth < 768;
    let waveViewBoxW = waveIsMobile ? 640 : 1440;
    const waveLayerMeta = [
      { currentY: 82, swayX: 0 },
      { currentY: 85, swayX: 0 },
      { currentY: 88, swayX: 0 },
      { currentY: 91, swayX: 0 },
      { currentY: 94, swayX: 0 },
    ];
    type WaveBush = {
      layerIdx: number;
      baseCx: number;
      baseCy: number;
      r: number;
      phase: number;
      dx: number;
      dy: number;
      vx: number;
      vy: number;
      rot: number;
      sx: number;
      sy: number;
      glow: number;
    };
    type WaveCloud = {
      layerIdx: number;
      baseCx: number;
      baseCy: number;
      scale: number;
      phase: number;
      dx: number;
      dy: number;
      vx: number;
      vy: number;
      rot: number;
      glow: number;
    };
    let waveBushesByLayer: WaveBush[][] = [[], [], [], [], []];
    let waveCloudsByLayer: WaveCloud[][] = [[], [], [], [], []];
    let bushSprites: HTMLCanvasElement[] = [];
    let bushGlowSprites: HTMLCanvasElement[] = [];
    let cloudSprites: HTMLCanvasElement[] = [];
    let cloudGlowSprites: HTMLCanvasElement[] = [];

    let pointerActive = false;
    let pointerX = 0;
    let pointerY = 0;
    let pointerVX = 0;

    const createOffscreenSprite = (
      w: number,
      h: number,
      dpr: number,
      paintFn: (ctx: CanvasRenderingContext2D) => void,
    ) => {
      const c = document.createElement('canvas');
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.scale(dpr, dpr);
        paintFn(ctx);
      }
      return c;
    };

    const traceWaveCloudPath = (ctx: CanvasRenderingContext2D) => {
      ctx.beginPath();
      ctx.moveTo(-55, 18);
      ctx.bezierCurveTo(-70, 18, -72, -4, -52, -8);
      ctx.bezierCurveTo(-48, -28, -22, -36, -4, -22);
      ctx.bezierCurveTo(10, -42, 46, -40, 58, -18);
      ctx.bezierCurveTo(76, -22, 92, -2, 80, 16);
      ctx.bezierCurveTo(64, 24, -30, 24, -55, 18);
      ctx.closePath();
    };

    const buildWaveSprites = () => {
      const sDpr = Math.min(window.devicePixelRatio || 1, 1.5);
      bushSprites = WAVE_CONFIGS.map((cfg) =>
        createOffscreenSprite(BUSH_SPRITE_SIZE, BUSH_SPRITE_SIZE, sDpr, (ctx) => {
          ctx.translate(BUSH_SPRITE_HALF, BUSH_SPRITE_HALF);
          ctx.beginPath();
          ctx.arc(0, 0, BUSH_SPRITE_R, 0, Math.PI * 2);
          ctx.fillStyle = cfg.fill;
          ctx.fill();
          ctx.strokeStyle = cfg.stroke;
          ctx.lineWidth = 4.6;
          ctx.stroke();

          ctx.globalAlpha = 0.55;
          ctx.beginPath();
          ctx.arc(0, 0, BUSH_SPRITE_R * 0.78, 0, Math.PI * 2);
          ctx.lineWidth = 1.9;
          ctx.stroke();

          ctx.globalAlpha = 0.4;
          ctx.beginPath();
          ctx.arc(0, 0, BUSH_SPRITE_R * 0.56, 0, Math.PI * 2);
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }),
      );

      bushGlowSprites = WAVE_CONFIGS.map((cfg) =>
        createOffscreenSprite(BUSH_SPRITE_SIZE, BUSH_SPRITE_SIZE, sDpr, (ctx) => {
          ctx.translate(BUSH_SPRITE_HALF, BUSH_SPRITE_HALF);
          ctx.beginPath();
          ctx.arc(0, 0, BUSH_SPRITE_R, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 232, 160, 0.22)';
          ctx.fill();
          ctx.strokeStyle = '#fff5c8';
          ctx.lineWidth = 5.4;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, BUSH_SPRITE_R * 0.78, 0, Math.PI * 2);
          ctx.strokeStyle = cfg.stroke;
          ctx.lineWidth = 2.2;
          ctx.stroke();
        }),
      );

      cloudSprites = WAVE_CONFIGS.map((cfg) =>
        createOffscreenSprite(CLOUD_SPRITE_W, CLOUD_SPRITE_H, sDpr, (ctx) => {
          ctx.translate(CLOUD_ANCHOR_X, CLOUD_ANCHOR_Y);
          traceWaveCloudPath(ctx);
          ctx.fillStyle = cfg.cloudFill;
          ctx.fill();
          ctx.strokeStyle = '#3d1a08';
          ctx.lineWidth = 3.2;
          ctx.lineJoin = 'round';
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(-32, 6);
          ctx.bezierCurveTo(-18, -6, 4, -4, 14, 6);
          ctx.moveTo(24, -2);
          ctx.bezierCurveTo(36, -12, 52, -10, 60, 0);
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          ctx.stroke();
        }),
      );

      cloudGlowSprites = WAVE_CONFIGS.map(() =>
        createOffscreenSprite(CLOUD_SPRITE_W, CLOUD_SPRITE_H, sDpr, (ctx) => {
          ctx.translate(CLOUD_ANCHOR_X, CLOUD_ANCHOR_Y);
          traceWaveCloudPath(ctx);
          ctx.fillStyle = 'rgba(255, 250, 224, 0.45)';
          ctx.fill();
          ctx.strokeStyle = '#fff7d1';
          ctx.lineWidth = 4.2;
          ctx.lineJoin = 'round';
          ctx.stroke();
        }),
      );
    };

    const buildWaveLayers = () => {
      waveIsMobile = window.innerWidth < 768;
      waveViewBoxW = waveIsMobile ? 640 : 1440;
      const vbW = waveViewBoxW;
      const halfVb = vbW * 0.5;
      const valleyOffset = (x: number) => {
        const edgeDist = clamp(Math.abs(x - halfVb) / halfVb, 0, 1);
        return (1 - Math.pow(edgeDist, 1.65)) * 96;
      };

      waveBushesByLayer = [[], [], [], [], []];
      waveCloudsByLayer = [[], [], [], [], []];

      WAVE_CONFIGS.forEach((cfg, layerIdx) => {
        const count = waveIsMobile ? cfg.mobCount : cfg.deskCount;
        const cloudCount = waveIsMobile ? cfg.mobClouds : cfg.deskClouds;
        const step = vbW / count;

        for (let i = -2, idx = 0; i <= count + 2; i++, idx++) {
          const cx = i * step + (layerIdx % 2 === 0 ? 0 : step * 0.45);
          const cy = cfg.yBase + valleyOffset(cx) + Math.sin(i * 1.4 + layerIdx) * 18;
          const r = step * 0.62;
          const bush: WaveBush = {
            layerIdx,
            baseCx: cx,
            baseCy: cy + r * 0.55,
            r,
            phase: idx * 0.73 + layerIdx * 1.15,
            dx: 0,
            dy: 0,
            vx: 0,
            vy: 0,
            rot: 0,
            sx: 1,
            sy: 1,
            glow: 0,
          };
          waveBushesByLayer[layerIdx].push(bush);
        }

        const cloudSpan = (vbW - 140) / Math.max(1, cloudCount - 1);
        for (let c = 0; c < cloudCount; c++) {
          const cx = 70 + c * cloudSpan + (layerIdx % 2 === 0 ? 14 : -18);
          const cy = cfg.yBase + valleyOffset(cx) + 32 + (c % 2 === 0 ? -12 : 16);
          const scale = (waveIsMobile ? 0.68 : 0.82) + layerIdx * 0.05;
          const cloud: WaveCloud = {
            layerIdx,
            baseCx: cx,
            baseCy: cy,
            scale,
            phase: c * 1.1 + layerIdx * 0.85,
            dx: 0,
            dy: 0,
            vx: 0,
            vy: 0,
            rot: 0,
            glow: 0,
          };
          waveCloudsByLayer[layerIdx].push(cloud);
        }
      });

      buildWaveSprites();
    };

    const resizeWaveCanvas = () => {
      if (!waveCanvas) return;
      waveDpr = Math.min(window.devicePixelRatio || 1, 2);
      waveCanvas.width = Math.round((window.innerWidth + 48) * waveDpr);
      waveCanvas.height = Math.round((window.innerHeight + 48) * waveDpr);
      buildWaveLayers();
    };

    const renderWaveCanvas = (dt: number, t: number) => {
      if (!waveCtx || !waveCanvas) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const layerHFactor = waveIsMobile ? 0.76 : 1.25;
      const vbW = waveViewBoxW;
      const layerH = h * layerHFactor;
      const containerW = w + 136;
      const baseLeftPx = -68;
      const baseTopPx = 28 + (1 - layerHFactor) * h;

      const scaleX = containerW / vbW;
      const scaleY = layerH / 720;
      const halfVb = vbW * 0.5;
      const bushRadius = waveIsMobile ? 165 : 245;
      const cloudRadius = waveIsMobile ? 160 : 240;
      const dampAlpha = 1 - Math.exp(-10 * dt);
      const cloudDampAlpha = 1 - Math.exp(-9 * dt);
      const glowAlpha = 1 - Math.exp(-9 * dt);

      waveCtx.setTransform(waveDpr, 0, 0, waveDpr, 0, 0);
      waveCtx.clearRect(0, 0, w + 48, h + 48);

      for (let layerIdx = 0; layerIdx < WAVE_CONFIGS.length; layerIdx++) {
        const cfg = WAVE_CONFIGS[layerIdx];
        const meta = waveLayerMeta[layerIdx];
        const layerLeftPx = baseLeftPx + meta.swayX;
        const layerTopPx = baseTopPx + meta.currentY * 0.01 * h;

        waveCtx.setTransform(waveDpr, 0, 0, waveDpr, waveDpr * 24, waveDpr * 24);
        const yEdge = layerTopPx + (cfg.yBase + 115) * scaleY;
        const yMid = layerTopPx + (cfg.yBase + 165) * scaleY;
        if (yEdge < h + 60 || yMid < h + 60) {
          const xL = layerLeftPx - 180 * scaleX;
          const xMid = layerLeftPx + halfVb * scaleX;
          const xR = layerLeftPx + (vbW + 180) * scaleX;
          waveCtx.fillStyle = cfg.fill;
          waveCtx.beginPath();
          waveCtx.moveTo(xL, h + 96);
          waveCtx.lineTo(xL, yEdge);
          waveCtx.quadraticCurveTo(xMid, yMid, xR, yEdge);
          waveCtx.lineTo(xR, h + 96);
          waveCtx.closePath();
          waveCtx.fill();
        }

        const bushes = waveBushesByLayer[layerIdx];
        const bSprite = bushSprites[layerIdx];
        const bGlowSprite = bushGlowSprites[layerIdx];
        const depthFactor = 0.78 + layerIdx * 0.14;

        for (let i = 0; i < bushes.length; i++) {
          const b = bushes[i];
          const baseScreenX = layerLeftPx + b.baseCx * scaleX;
          const hitScreenY = layerTopPx + (b.baseCy - b.r * 0.42) * scaleY;

          const idleBob = Math.sin(t * 1.15 + b.phase) * 2.2;
          const idleRot = Math.cos(t * 0.9 + b.phase) * 0.65;
          let tx = 0;
          let ty = idleBob;
          let tRot = idleRot;
          let tSx = 1;
          let tSy = 1;
          let tGlow = 0;

          if (pointerActive) {
            const dx = baseScreenX - pointerX;
            const dy = hitScreenY - pointerY;
            const dist = Math.hypot(dx, dy);
            if (dist < bushRadius && dist > 0.1) {
              const f = Math.pow(1 - dist / bushRadius, 1.32);
              tx += (dx / dist) * f * 38 * depthFactor + clamp(pointerVX * 0.032, -22, 22) * f;
              ty += f * 20 * depthFactor + (dy / dist) * f * 12;
              tRot += clamp((dx / bushRadius) * f * 14 + clamp(pointerVX * 0.012, -8, 8) * f, -14, 14);
              tSx = 1 + f * 0.075;
              tSy = 1 - f * 0.085;
              tGlow = f;
            }
          }

          b.vx += ((tx - b.dx) * 36 - b.vx * 5.2) * dt;
          b.vy += ((ty - b.dy) * 36 - b.vy * 5.2) * dt;
          b.dx += b.vx * dt;
          b.dy += b.vy * dt;
          b.rot = lerp(b.rot, tRot, dampAlpha);
          b.sx = lerp(b.sx, tSx, dampAlpha);
          b.sy = lerp(b.sy, tSy, dampAlpha);
          b.glow = lerp(b.glow, tGlow, glowAlpha);

          const drawX = layerLeftPx + (b.baseCx + b.dx) * scaleX;
          const drawY = layerTopPx + (b.baseCy + b.dy) * scaleY;
          const rx = b.r * scaleX;
          const ry = b.r * scaleY;
          if (drawY - ry * 1.15 > h + 20 || drawX + rx < -40 || drawX - rx > w + 40) continue;

          const sxFit = (rx * b.sx) / BUSH_SPRITE_R;
          const syFit = (ry * b.sy) / BUSH_SPRITE_R;
          const cxDraw = drawX + 24;
          const cyDraw = drawY + 24;
          if (Math.abs(b.rot) > 0.03) {
            const rad = b.rot * 0.0174533;
            const cosR = Math.cos(rad);
            const sinR = Math.sin(rad);
            waveCtx.setTransform(
              waveDpr * cosR * sxFit,
              waveDpr * sinR * sxFit,
              -waveDpr * sinR * syFit,
              waveDpr * cosR * syFit,
              waveDpr * cxDraw,
              waveDpr * cyDraw,
            );
          } else {
            waveCtx.setTransform(waveDpr * sxFit, 0, 0, waveDpr * syFit, waveDpr * cxDraw, waveDpr * cyDraw);
          }
          if (bSprite) {
            waveCtx.drawImage(bSprite, -BUSH_SPRITE_HALF, -BUSH_SPRITE_HALF, BUSH_SPRITE_SIZE, BUSH_SPRITE_SIZE);
          }
          if (b.glow > 0.04 && bGlowSprite) {
            waveCtx.globalAlpha = b.glow * 0.72;
            waveCtx.drawImage(bGlowSprite, -BUSH_SPRITE_HALF, -BUSH_SPRITE_HALF, BUSH_SPRITE_SIZE, BUSH_SPRITE_SIZE);
            waveCtx.globalAlpha = 1;
          }
        }

        const clouds = waveCloudsByLayer[layerIdx];
        const cSprite = cloudSprites[layerIdx];
        const cGlowSprite = cloudGlowSprites[layerIdx];

        for (let i = 0; i < clouds.length; i++) {
          const c = clouds[i];
          const baseScreenX = layerLeftPx + c.baseCx * scaleX;
          const baseScreenY = layerTopPx + c.baseCy * scaleY;

          let tx = Math.sin(t * 0.85 + c.phase) * 3.5;
          let ty = Math.cos(t * 1.1 + c.phase) * 2.5;
          let tRot = Math.sin(t * 0.7 + c.phase) * 1.2;
          let tGlow = 0;

          if (pointerActive) {
            const dx = baseScreenX - pointerX;
            const dy = baseScreenY - pointerY;
            const dist = Math.hypot(dx, dy);
            if (dist < cloudRadius && dist > 0.1) {
              const f = Math.pow(1 - dist / cloudRadius, 1.35);
              tx += (dx / dist) * f * 66 + clamp(pointerVX * 0.045, -30, 30) * f;
              ty += (dy / dist) * f * 38 - f * 24;
              tRot += clamp((dx / cloudRadius) * f * 16 + clamp(pointerVX * 0.014, -9, 9) * f, -16, 16);
              tGlow = f;
            }
          }

          c.vx += ((tx - c.dx) * 30 - c.vx * 4.8) * dt;
          c.vy += ((ty - c.dy) * 30 - c.vy * 4.8) * dt;
          c.dx += c.vx * dt;
          c.dy += c.vy * dt;
          c.rot = lerp(c.rot, tRot, cloudDampAlpha);
          c.glow = lerp(c.glow, tGlow, glowAlpha);

          const drawX = layerLeftPx + (c.baseCx + c.dx) * scaleX;
          const drawY = layerTopPx + (c.baseCy + c.dy) * scaleY;
          const cw = 90 * c.scale * scaleX;
          const ch = 48 * c.scale * scaleY;
          if (drawY - ch > h + 20 || drawX + cw < -40 || drawX - cw > w + 40) continue;

          const cxFit = c.scale * scaleX;
          const cyFit = c.scale * scaleY;
          const ccxDraw = drawX + 24;
          const ccyDraw = drawY + 24;
          if (Math.abs(c.rot) > 0.03) {
            const rad = c.rot * 0.0174533;
            const cosR = Math.cos(rad);
            const sinR = Math.sin(rad);
            waveCtx.setTransform(
              waveDpr * cosR * cxFit,
              waveDpr * sinR * cxFit,
              -waveDpr * sinR * cyFit,
              waveDpr * cosR * cyFit,
              waveDpr * ccxDraw,
              waveDpr * ccyDraw,
            );
          } else {
            waveCtx.setTransform(waveDpr * cxFit, 0, 0, waveDpr * cyFit, waveDpr * ccxDraw, waveDpr * ccyDraw);
          }
          if (cSprite) {
            waveCtx.drawImage(cSprite, -CLOUD_ANCHOR_X, -CLOUD_ANCHOR_Y, CLOUD_SPRITE_W, CLOUD_SPRITE_H);
          }
          if (c.glow > 0.04 && cGlowSprite) {
            waveCtx.globalAlpha = c.glow * 0.7;
            waveCtx.drawImage(cGlowSprite, -CLOUD_ANCHOR_X, -CLOUD_ANCHOR_Y, CLOUD_SPRITE_W, CLOUD_SPRITE_H);
            waveCtx.globalAlpha = 1;
          }
        }
      }
    };

    const updateScene = (p: number) => {
      const backdrop = document.getElementById('royal-backdrop');
      const openLayer = document.getElementById('scene-opening');
      const openContent = document.getElementById('opening-content');
      const s4 = document.getElementById('scene-4');
      const s4Parch = document.getElementById('scroll-parchment');
      const s4RollerL = document.getElementById('scroll-roller-left');
      const s4RollerR = document.getElementById('scroll-roller-right');
      const s4Orns = document.getElementById('scroll-ornaments');
      const s4Title = document.getElementById('scroll-title-block');
      const s5 = document.getElementById('scene-5');
      const s5Content = document.getElementById('finale-content');
      const cloudL = document.getElementById('cloud-top-left');
      const cloudR = document.getElementById('cloud-top-right');
      const railFill = document.getElementById('rail-progress-fill');
      const railFillMob = document.getElementById('rail-progress-fill-mobile');

      if (railFill) railFill.style.height = `${Math.round(p * 100)}%`;
      if (railFillMob) railFillMob.style.width = `${Math.round(p * 100)}%`;

      if (backdrop) {
        backdrop.style.opacity = String(clamp(mapRange(p, 0, 0.14, 0.72, 1), 0, 1));
      }

      if (openLayer && openContent) {
        const openAlpha = 1 - easeInOutCubic(mapRange(p, 0.08, 0.28, 0, 1));
        openLayer.style.opacity = openAlpha.toFixed(3);
        openLayer.style.visibility = openAlpha > 0.01 ? 'visible' : 'hidden';
        const scale = lerp(1, 1.18, mapRange(p, 0, 0.28, 0, 1));
        openContent.style.transform = `scale(${scale.toFixed(3)})`;
      }

      const cloudAlpha = easeOutCubic(mapRange(p, 0.15, 0.36, 0, 1));
      if (cloudL) cloudL.style.opacity = cloudAlpha.toFixed(3);
      if (cloudR) cloudR.style.opacity = cloudAlpha.toFixed(3);

      if (s4 && s4Parch && s4RollerL && s4RollerR && s4Orns && s4Title) {
        const s4In = easeOutCubic(mapRange(p, 0.24, 0.38, 0, 1));
        const s4Out = 1 - easeInOutCubic(mapRange(p, 0.72, 0.86, 0, 1));
        const s4Alpha = s4In * s4Out;
        s4.style.opacity = s4Alpha.toFixed(3);
        s4.style.visibility = s4Alpha > 0.01 ? 'visible' : 'hidden';

        const unfurl = easeInOutCubic(mapRange(p, 0.32, 0.58, 0, 1));
        const halfClip = (1 - unfurl) * 50;
        s4Parch.style.clipPath = `inset(0 ${halfClip.toFixed(2)}% 0 ${halfClip.toFixed(2)}%)`;

        const maxW = Math.min(window.innerWidth * 0.72, 640);
        const shift = (1 - unfurl) * (maxW * 0.5);
        s4RollerL.style.transform = `translateX(${shift.toFixed(1)}px)`;
        s4RollerR.style.transform = `translateX(${(-shift).toFixed(1)}px)`;

        const ornAlpha = easeOutCubic(mapRange(p, 0.48, 0.64, 0, 1));
        s4Orns.style.opacity = ornAlpha.toFixed(3);
        s4Title.style.opacity = ornAlpha.toFixed(3);
      }

      if (s5 && s5Content) {
        const s5Alpha = easeOutCubic(mapRange(p, 0.80, 0.94, 0, 1));
        s5.style.opacity = s5Alpha.toFixed(3);
        s5.style.visibility = s5Alpha > 0.01 ? 'visible' : 'hidden';
        const s5Scale = lerp(0.92, 1, s5Alpha);
        s5Content.style.transform = `scale(${s5Scale.toFixed(3)})`;
      }

      if (p >= 0.985 && !transitionStarted) {
        triggerV6Transition();
      }
    };

    let lastFrame = performance.now();
    const animate = (now: number) => {
      if (!alive) return;
      const dt = Math.min((now - lastFrame) * 0.001, 0.05);
      lastFrame = now;

      if (autoCruiseActive && !modalOpen && introFinished && !transitionStarted) {
        targetProgress = clamp(targetProgress + dt * 0.068, 0, 1);
      }
      currentProgress = lerp(currentProgress, targetProgress, 1 - Math.exp(-9 * dt));
      updateScene(currentProgress);

      if (sparkCtx && sparkCanvas) {
        sparkCtx.clearRect(0, 0, sparkCanvas.width, sparkCanvas.height);
        for (const s of sparks) {
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          if (s.y < -10) {
            s.y = sparkCanvas.height + 10;
            s.x = Math.random() * sparkCanvas.width;
          }
          sparkCtx.fillStyle = `rgba(255, 226, 138, ${s.alpha})`;
          sparkCtx.beginPath();
          sparkCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          sparkCtx.fill();
        }
      }

      renderWaveCanvas(dt, now * 0.001);

      rafId = requestAnimationFrame(animate);
    };

    const onWheel = (e: WheelEvent) => {
      if (modalOpen || transitionStarted) return;
      if (!introFinished) {
        finishIntroSequence(false);
        return;
      }
      autoCruiseActive = false;
      targetProgress = clamp(targetProgress + e.deltaY * 0.00028, 0, 1);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (modalOpen || transitionStarted) return;
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' '].includes(e.key)) {
        if (!introFinished) {
          finishIntroSequence(false);
          return;
        }
        autoCruiseActive = false;
        if (e.key === 'ArrowDown' || e.key === ' ') targetProgress = clamp(targetProgress + 0.05, 0, 1);
        else if (e.key === 'ArrowUp') targetProgress = clamp(targetProgress - 0.05, 0, 1);
        else if (e.key === 'PageDown') targetProgress = clamp(targetProgress + 0.14, 0, 1);
        else if (e.key === 'PageUp') targetProgress = clamp(targetProgress - 0.14, 0, 1);
      }
    };

    const skipIntroBtn = document.getElementById('skip-intro-btn');
    const skipToV3Btn = document.getElementById('skip-to-v3-btn');
    const hudRegisterBtn = document.getElementById('hud-register-btn');
    const finaleRegisterBtn = document.getElementById('finale-register-btn');
    const hudScheduleBtn = document.getElementById('hud-schedule-btn');
    const finaleScheduleBtn = document.getElementById('finale-schedule-btn');
    const closeScheduleBtn = document.getElementById('close-schedule-drawer');
    const drawerToRegBtn = document.getElementById('drawer-to-register-btn');
    const schedDrawer = document.getElementById('schedule-drawer');

    const handleSkipIntro = () => finishIntroSequence(true);
    const handleSkipToV6 = () => triggerV6Transition();
    const handleOpenReg = () => onOpenRegisterRef.current();
    const handleOpenSched = () => {
      modalOpen = true;
      schedDrawer?.classList.remove('hidden');
      schedDrawer?.classList.add('flex');
    };
    const handleCloseSched = () => {
      modalOpen = false;
      schedDrawer?.classList.add('hidden');
      schedDrawer?.classList.remove('flex');
    };
    const handleDrawerToReg = () => {
      handleCloseSched();
      onOpenRegisterRef.current();
    };

    skipIntroBtn?.addEventListener('click', handleSkipIntro);
    skipToV3Btn?.addEventListener('click', handleSkipToV6);
    hudRegisterBtn?.addEventListener('click', handleOpenReg);
    finaleRegisterBtn?.addEventListener('click', handleOpenReg);
    hudScheduleBtn?.addEventListener('click', handleOpenSched);
    finaleScheduleBtn?.addEventListener('click', handleOpenSched);
    closeScheduleBtn?.addEventListener('click', handleCloseSched);
    drawerToRegBtn?.addEventListener('click', handleDrawerToReg);

    const onResize = () => {
      resizeSpark();
      resizeWaveCanvas();
    };

    const onPointerMove = (e: PointerEvent) => {
      pointerVX = e.clientX - pointerX;
      pointerX = e.clientX;
      pointerY = e.clientY;
      pointerActive = true;
    };

    const onPointerLeave = () => {
      pointerActive = false;
      pointerVX = 0;
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);

    buildLaptopKeyboard();
    initSparks();
    resizeWaveCanvas();
    playIntroSequence();
    rafId = requestAnimationFrame(animate);

    return () => {
      alive = false;
      document.body.classList.remove('ieee-intro-active');
      clearIntroTimers();
      cancelAnimationFrame(rafId);
      skipIntroBtn?.removeEventListener('click', handleSkipIntro);
      skipToV3Btn?.removeEventListener('click', handleSkipToV6);
      hudRegisterBtn?.removeEventListener('click', handleOpenReg);
      finaleRegisterBtn?.removeEventListener('click', handleOpenReg);
      hudScheduleBtn?.removeEventListener('click', handleOpenSched);
      finaleScheduleBtn?.removeEventListener('click', handleOpenSched);
      closeScheduleBtn?.removeEventListener('click', handleCloseSched);
      drawerToRegBtn?.removeEventListener('click', handleDrawerToReg);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div id="cinematic-experience" ref={rootRef}>
      {/* SCENE 0: 3D LAPTOP KEYBOARD LOADING INTRO */}
      <div id="intro-overlay" role="dialog" aria-label="Loading BMSCE IEEE Week 2026">
        <button
          id="skip-intro-btn"
          type="button"
          className="absolute top-5 right-6 z-20 font-hud text-xs font-semibold tracking-widest uppercase px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-amber-200 border border-amber-300/35 transition cursor-pointer"
        >
          Skip Intro &rarr;
        </button>

        <div id="laptop-wrapper">
          <div id="laptop-chassis">
            <div className="vent-row">
              <div className="flex-1 flex gap-1.5 h-full" id="vent-slots-container" />
              <div className="ml-3 w-5 h-5 rounded-full bg-[#0f1116] border border-amber-400/45 flex items-center justify-center shadow-inner shrink-0">
                <div className="w-1.5 h-1.5 rounded-full bg-amber-300 shadow-[0_0_8px_#f4c44e]" />
              </div>
            </div>
            <div className="keyboard-well" id="keyboard-well" />
            <div className="trackpad" />
          </div>
          <div className="usb-dongle" title="Wireless Receiver" />
        </div>

        <div className="mt-7 w-[min(80vw,360px)] text-center">
          <div className="flex items-center justify-between text-[11px] font-mono tracking-[0.18em] text-amber-200/80 mb-2">
            <span id="boot-status-text">BOOTING IEEE WEEK 2026...</span>
            <span id="boot-percent">0%</span>
          </div>
          <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div
              id="boot-bar"
              className="h-full w-0 rounded-full bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-400 shadow-[0_0_12px_#f4c44e]"
            />
          </div>
        </div>
      </div>

      <div id="intro-bloom" />
      <canvas id="spark-canvas" className="fixed inset-0 w-full h-full pointer-events-none z-30" />

      {/* TOP FLOATING HUD */}
      <header
        id="floating-hud"
        className="fixed top-0 left-0 right-0 z-40 px-3 sm:px-6 py-3 flex items-center justify-end gap-2 pointer-events-none opacity-0 transition-opacity duration-700"
      >
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
          <button
            id="hud-schedule-btn"
            type="button"
            className="hidden sm:flex font-hud text-xs font-medium tracking-wider px-3 py-2 rounded-full backdrop-blur-sm bg-[#0b5d3b]/85 hover:bg-[#0f6e47] text-amber-100 border border-amber-400/35 transition cursor-pointer shadow-md"
          >
            Schedule
          </button>
          <button
            id="skip-to-v3-btn"
            type="button"
            className="font-hud text-[10px] sm:text-xs font-semibold tracking-wider uppercase px-3 py-2 rounded-full backdrop-blur-sm bg-white/10 hover:bg-white/20 text-amber-200 border border-amber-300/35 transition cursor-pointer shadow-md"
          >
            Skip &rarr;
          </button>
          <button
            id="hud-register-btn"
            type="button"
            className="font-hud text-[10px] sm:text-xs font-bold tracking-wider uppercase px-3.5 py-2 rounded-full backdrop-blur-sm bg-[#4a0b21]/90 hover:bg-[#61102d] text-[#ffe28a] border border-[#f4c44e]/60 transition cursor-pointer shadow-md"
          >
            Register
          </button>
        </div>
      </header>

      {/* PROGRESS RAIL */}
      <nav
        id="chapter-rail"
        aria-label="Experience Chapters"
        className="fixed top-3 left-3 sm:top-1/2 sm:left-auto sm:right-5 sm:-translate-y-1/2 z-40 flex items-center opacity-0 transition-opacity duration-700"
      >
        <div className="relative flex flex-row sm:flex-col items-center gap-4 sm:gap-5 py-2 px-3 sm:py-3 sm:px-1.5 rounded-full bg-[#1c1917]/80 backdrop-blur-sm border border-amber-400/25 shadow-xl">
          <div className="hidden sm:block absolute top-4 bottom-4 w-[2px] bg-white/15 rounded-full overflow-hidden pointer-events-none">
            <div id="rail-progress-fill" className="w-full h-0 bg-gradient-to-b from-[#ffe28a] to-[#d49b27]" />
          </div>
          <div className="sm:hidden absolute left-4 right-4 h-[2px] bg-white/15 rounded-full overflow-hidden pointer-events-none">
            <div id="rail-progress-fill-mobile" className="h-full w-0 bg-gradient-to-r from-[#ffe28a] to-[#d49b27]" />
          </div>
          <span className="chapter-dot relative z-10 w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full border border-amber-300/70 bg-[#1c1917]" />
          <span className="chapter-dot relative z-10 w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full border border-amber-300/70 bg-[#1c1917]" />
          <span className="chapter-dot relative z-10 w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full border border-amber-300/70 bg-[#1c1917]" />
        </div>
      </nav>

      {/* SCROLL CUE */}
      <div
        id="scroll-cue"
        className="fixed bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-40 pointer-events-none opacity-0 transition-opacity duration-500"
      >
        <span className="font-hud text-[10px] sm:text-[11px] font-semibold tracking-[0.2em] sm:tracking-[0.24em] uppercase px-3.5 sm:px-4 py-1.5 rounded-full bg-[#1c1917]/82 text-amber-200 border border-amber-400/30 backdrop-blur-sm shadow-lg inline-block whitespace-nowrap animate-scroll-cue">
          Scroll / Arrow Keys &darr;
        </span>
      </div>

      {/* STICKY 3D STAGE */}
      <div id="stage-viewport">
        <div id="camera-rig">
          <section
            id="royal-backdrop"
            className="scene-layer seigaiha-bg opacity-0 overflow-hidden"
            style={{ zIndex: 5, inset: '-32px', width: 'calc(100% + 64px)', height: 'calc(100% + 64px)' }}
          >
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle at 50% 42%, rgba(244, 196, 78, 0.14) 0%, rgba(74, 11, 33, 0.2) 50%, rgba(28, 4, 13, 0.72) 100%)',
              }}
            />
            <div id="cloud-top-left-wrap" className="absolute top-[12%] left-[5%] w-24 sm:w-44 will-change-transform">
              <svg id="cloud-top-left" className="w-full h-auto opacity-0" viewBox="0 0 200 90" fill="none">
                <path
                  d="M22 65 C10 65 8 48 22 45 C24 30 45 22 60 32 C68 14 102 12 114 28 C128 20 154 28 156 45 C172 45 178 65 160 68 C135 72 45 72 22 65 Z"
                  stroke="#f4c44e"
                  strokeWidth="2.4"
                  fill="rgba(244,196,78,0.1)"
                />
              </svg>
            </div>
            <div id="cloud-top-right-wrap" className="absolute top-[14%] right-[5%] w-24 sm:w-44 will-change-transform">
              <svg id="cloud-top-right" className="w-full h-auto opacity-0" viewBox="0 0 200 90" fill="none">
                <path
                  d="M178 65 C190 65 192 48 178 45 C176 30 155 22 140 32 C132 14 98 12 86 28 C72 20 46 28 44 45 C28 45 22 65 40 68 C65 72 155 72 178 65 Z"
                  stroke="#f4c44e"
                  strokeWidth="2.4"
                  fill="rgba(244,196,78,0.1)"
                />
              </svg>
            </div>
          </section>

          <section
            id="scene-opening"
            className="scene-layer flex flex-col items-center justify-center opacity-100 px-4 pt-12 pb-20 sm:pt-16 sm:pb-28"
            style={{ zIndex: 22 }}
          >
            <div
              id="opening-content"
              className="w-full max-w-4xl mx-auto text-center flex flex-col items-center justify-center will-change-transform"
            >
              <h1 className="font-royal font-extrabold text-[28px] sm:text-5xl md:text-[62px] tracking-[0.13em] sm:tracking-[0.15em] leading-[1.16] flex flex-col items-center justify-center gap-1 sm:gap-2">
                <span className="gold-metallic-text inline-block">BMSCE IEEE</span>
                <span className="gold-metallic-text inline-block">STUDENT BRANCH</span>
              </h1>
              <div className="mt-4 sm:mt-6 flex items-center justify-center gap-3 sm:gap-5">
                <span className="h-[1px] w-8 sm:w-16 bg-gradient-to-r from-transparent to-[#f4c44e]/80" />
                <span className="font-royal font-bold text-xs sm:text-base md:text-lg tracking-[0.38em] uppercase text-[#ffe28a]/90">
                  PRESENTS
                </span>
                <span className="h-[1px] w-8 sm:w-16 bg-gradient-to-l from-transparent to-[#f4c44e]/80" />
              </div>
            </div>
          </section>

          <section id="scene-4" className="scene-layer flex items-center justify-center opacity-0 px-4" style={{ zIndex: 26 }}>
            <div
              id="scroll-assembly"
              className="relative flex items-center justify-center will-change-transform"
              style={{ transformStyle: 'preserve-3d' }}
            >
              <div
                id="scroll-ambient-shadow"
                className="absolute -inset-x-6 -inset-y-5 pointer-events-none rounded-full"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(16, 2, 7, 0.72) 0%, rgba(16, 2, 7, 0.34) 52%, transparent 76%)',
                  transform: 'translateY(14px)',
                }}
              />
              {/* Left Turned-Gold & Jade Roller */}
              <div id="scroll-roller-left" className="scroll-roller">
                <svg className="roller-finial-svg" viewBox="0 0 56 40" fill="none" aria-hidden="true">
                  <defs>
                    <linearGradient id="finGoldL" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#6b3d05" />
                      <stop offset="32%" stopColor="#ffe699" />
                      <stop offset="65%" stopColor="#d49522" />
                      <stop offset="100%" stopColor="#4e2b03" />
                    </linearGradient>
                  </defs>
                  <path d="M21 6 C21 2 35 2 35 6 L37 11 L19 11 Z" fill="url(#finGoldL)" stroke="#3d1e04" strokeWidth="1.3" />
                  <path d="M12 16 C12 10 44 10 44 16 L46 23 C46 25 10 25 10 23 Z" fill="url(#finGoldL)" stroke="#3d1e04" strokeWidth="1.4" />
                  <rect x="6" y="24" width="44" height="9" rx="4.5" fill="url(#finGoldL)" stroke="#3d1e04" strokeWidth="1.4" />
                  <rect x="4" y="33" width="48" height="6" rx="3" fill="url(#finGoldL)" stroke="#3d1e04" strokeWidth="1.4" />
                </svg>
                <div className="roller-sleeve" />
                <svg className="roller-finial-svg scale-y-[-1]" viewBox="0 0 56 40" fill="none" aria-hidden="true">
                  <path d="M21 6 C21 2 35 2 35 6 L37 11 L19 11 Z" fill="url(#finGoldL)" stroke="#3d1e04" strokeWidth="1.3" />
                  <path d="M12 16 C12 10 44 10 44 16 L46 23 C46 25 10 25 10 23 Z" fill="url(#finGoldL)" stroke="#3d1e04" strokeWidth="1.4" />
                  <rect x="6" y="24" width="44" height="9" rx="4.5" fill="url(#finGoldL)" stroke="#3d1e04" strokeWidth="1.4" />
                  <rect x="4" y="33" width="48" height="6" rx="3" fill="url(#finGoldL)" stroke="#3d1e04" strokeWidth="1.4" />
                </svg>
              </div>
              <div id="scroll-parchment" className="scroll-parchment">
                <div id="scroll-canvas" className="scroll-canvas" style={{ width: '640px' }}>
                  <svg
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    viewBox="0 0 640 240"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="parchFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#deb163" />
                        <stop offset="14%" stopColor="#f8e3aa" />
                        <stop offset="50%" stopColor="#fef7df" />
                        <stop offset="86%" stopColor="#f6df9e" />
                        <stop offset="100%" stopColor="#d29c48" />
                      </linearGradient>
                      <radialGradient id="parchWash" cx="50%" cy="50%" r="58%">
                        <stop offset="0%" stopColor="rgba(255, 252, 238, 0.55)" />
                        <stop offset="68%" stopColor="rgba(244, 196, 108, 0.08)" />
                        <stop offset="100%" stopColor="rgba(122, 58, 12, 0.24)" />
                      </radialGradient>
                      <linearGradient id="parchEdgeL" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="rgba(78, 32, 8, 0.48)" />
                        <stop offset="9%" stopColor="rgba(78, 32, 8, 0.12)" />
                        <stop offset="20%" stopColor="rgba(78, 32, 8, 0)" />
                        <stop offset="80%" stopColor="rgba(78, 32, 8, 0)" />
                        <stop offset="91%" stopColor="rgba(78, 32, 8, 0.12)" />
                        <stop offset="100%" stopColor="rgba(78, 32, 8, 0.48)" />
                      </linearGradient>
                      <linearGradient id="rimGold" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#a86d10" />
                        <stop offset="24%" stopColor="#ffe799" />
                        <stop offset="50%" stopColor="#d49722" />
                        <stop offset="76%" stopColor="#ffe799" />
                        <stop offset="100%" stopColor="#a86d10" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0,20 C115,4 215,28 320,18 C425,8 525,32 640,16 L640,220 C525,236 425,212 320,222 C215,232 115,208 0,224 Z"
                      fill="url(#parchFill)"
                    />
                    <path
                      d="M0,20 C115,4 215,28 320,18 C425,8 525,32 640,16 L640,220 C525,236 425,212 320,222 C215,232 115,208 0,224 Z"
                      fill="url(#parchWash)"
                    />
                    <path
                      d="M0,20 C115,4 215,28 320,18 C425,8 525,32 640,16 L640,220 C525,236 425,212 320,222 C215,232 115,208 0,224 Z"
                      fill="url(#parchEdgeL)"
                    />
                    <path d="M0,20 C115,4 215,28 320,18 C425,8 525,32 640,16" fill="none" stroke="url(#rimGold)" strokeWidth="5.5" />
                    <path d="M0,224 C115,208 215,232 320,222 C425,212 525,236 640,220" fill="none" stroke="url(#rimGold)" strokeWidth="5.5" />
                    <path
                      d="M12,28 C122,12 218,36 320,26 C422,16 518,40 628,24 L628,212 C518,228 422,204 320,214 C218,224 122,200 12,216 Z"
                      fill="none"
                      stroke="#5a1321"
                      strokeWidth="2.1"
                      opacity="0.88"
                    />
                    <path
                      d="M17,33 C125,18 220,41 320,31 C420,21 515,45 623,29 L623,207 C515,223 420,199 320,209 C220,219 125,195 17,211 Z"
                      fill="none"
                      stroke="#5a1321"
                      strokeWidth="1.15"
                      opacity="0.52"
                    />
                  </svg>
                  <div id="scroll-ornaments" className="absolute inset-0 pointer-events-none opacity-0">
                    <svg
                      className="absolute top-4 sm:top-6 left-3 sm:left-4 w-6 h-6 sm:w-8 sm:h-8 text-[#5a1321]/80"
                      viewBox="0 0 36 36"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                    >
                      <path d="M4 30 C4 14 14 4 30 4 M4 20 C10 16 16 10 20 4" />
                    </svg>
                    <svg
                      className="absolute top-4 sm:top-6 right-3 sm:right-4 w-6 h-6 sm:w-8 sm:h-8 text-[#5a1321]/80 -scale-x-100"
                      viewBox="0 0 36 36"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                    >
                      <path d="M4 30 C4 14 14 4 30 4 M4 20 C10 16 16 10 20 4" />
                    </svg>
                    <svg
                      className="absolute bottom-4 sm:bottom-6 left-3 sm:left-4 w-6 h-6 sm:w-8 sm:h-8 text-[#5a1321]/80 -scale-y-100"
                      viewBox="0 0 36 36"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                    >
                      <path d="M4 30 C4 14 14 4 30 4 M4 20 C10 16 16 10 20 4" />
                    </svg>
                    <svg
                      className="absolute bottom-4 sm:bottom-6 right-3 sm:right-4 w-6 h-6 sm:w-8 sm:h-8 text-[#5a1321]/80 scale-x-[-1] scale-y-[-1]"
                      viewBox="0 0 36 36"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                    >
                      <path d="M4 30 C4 14 14 4 30 4 M4 20 C10 16 16 10 20 4" />
                    </svg>
                  </div>
                  <div
                    id="scroll-title-block"
                    className="relative z-10 w-full h-full flex flex-col items-center justify-center opacity-0 pointer-events-none text-center"
                  >
                    <div className="font-royal font-extrabold text-3xl sm:text-5xl text-[#4a0b21] tracking-[0.14em]">
                      IEEE WEEK
                    </div>
                    <div className="font-serif-display font-bold text-2xl sm:text-3xl text-[#0b5d3b] tracking-[0.22em] mt-1">
                      2026
                    </div>
                    <div className="font-serif-display italic text-sm sm:text-base text-[#5a1321] mt-2">
                      Theme &middot; The Green Paradigm
                    </div>
                  </div>
                </div>
              </div>
              {/* Right Turned-Gold & Jade Roller */}
              <div id="scroll-roller-right" className="scroll-roller">
                <svg className="roller-finial-svg" viewBox="0 0 56 40" fill="none" aria-hidden="true">
                  <path d="M21 6 C21 2 35 2 35 6 L37 11 L19 11 Z" fill="url(#finGoldL)" stroke="#3d1e04" strokeWidth="1.3" />
                  <path d="M12 16 C12 10 44 10 44 16 L46 23 C46 25 10 25 10 23 Z" fill="url(#finGoldL)" stroke="#3d1e04" strokeWidth="1.4" />
                  <rect x="6" y="24" width="44" height="9" rx="4.5" fill="url(#finGoldL)" stroke="#3d1e04" strokeWidth="1.4" />
                  <rect x="4" y="33" width="48" height="6" rx="3" fill="url(#finGoldL)" stroke="#3d1e04" strokeWidth="1.4" />
                </svg>
                <div className="roller-sleeve" />
                <svg className="roller-finial-svg scale-y-[-1]" viewBox="0 0 56 40" fill="none" aria-hidden="true">
                  <path d="M21 6 C21 2 35 2 35 6 L37 11 L19 11 Z" fill="url(#finGoldL)" stroke="#3d1e04" strokeWidth="1.3" />
                  <path d="M12 16 C12 10 44 10 44 16 L46 23 C46 25 10 25 10 23 Z" fill="url(#finGoldL)" stroke="#3d1e04" strokeWidth="1.4" />
                  <rect x="6" y="24" width="44" height="9" rx="4.5" fill="url(#finGoldL)" stroke="#3d1e04" strokeWidth="1.4" />
                  <rect x="4" y="33" width="48" height="6" rx="3" fill="url(#finGoldL)" stroke="#3d1e04" strokeWidth="1.4" />
                </svg>
              </div>
            </div>
          </section>

          {/* SCENE 3: 5-LAYER 3D EMERALD WAVE BUSHES & GOLDEN CLOUDS (GPU CANVAS SPRITES) */}
          <section
            id="wave-transition-layer"
            className="scene-layer pointer-events-none overflow-hidden"
            style={{ zIndex: 15, inset: '-24px', width: 'calc(100% + 48px)', height: 'calc(100% + 48px)' }}
          >
            <canvas id="wave-canvas" className="w-full h-full block" />
          </section>

          <section
            id="scene-5"
            className="scene-layer flex flex-col items-center justify-center opacity-0 px-4 pt-12 pb-20 sm:pt-16 sm:pb-28"
            style={{ zIndex: 28 }}
          >
            <div
              id="finale-content"
              className="w-full max-w-3xl mx-auto text-center flex flex-col items-center justify-center will-change-transform"
            >
              <div className="flex items-center justify-center gap-3 sm:gap-5 mb-3 sm:mb-4">
                <span className="h-[1px] w-7 sm:w-14 bg-gradient-to-r from-transparent to-[#f4c44e]/80" />
                <span className="font-royal font-semibold text-[11px] sm:text-[13px] md:text-sm tracking-[0.34em] uppercase text-[#ffe28a]/90">
                  Save The Dates
                </span>
                <span className="h-[1px] w-7 sm:w-14 bg-gradient-to-l from-transparent to-[#f4c44e]/80" />
              </div>
              <h2 className="font-royal font-bold text-[38px] sm:text-6xl md:text-[74px] tracking-[0.16em] gold-metallic-text leading-none">
                DECEMBER
              </h2>
              <div className="mt-3 sm:mt-4 text-[34px] sm:text-[54px] md:text-[64px] flex items-center justify-center gap-3 sm:gap-5 leading-none">
                <span className="font-editorial-nums font-bold gold-metallic-text">10TH</span>
                <span className="font-serif-display italic font-medium gold-metallic-text text-[0.52em]">to</span>
                <span className="font-editorial-nums font-bold gold-metallic-text">14TH</span>
              </div>
              <div className="mt-7 sm:mt-10 flex flex-wrap items-center justify-center gap-3 sm:gap-4 pointer-events-auto">
                <button
                  id="finale-register-btn"
                  type="button"
                  className="font-hud text-xs font-bold tracking-[0.16em] uppercase px-6 py-3 rounded-full bg-gradient-to-r from-[#f4c44e] via-[#ffe28a] to-[#d49b27] text-[#2a1405] shadow-lg hover:scale-105 transition cursor-pointer"
                >
                  Register Now
                </button>
                <button
                  id="finale-schedule-btn"
                  type="button"
                  className="font-hud text-xs font-semibold tracking-[0.16em] uppercase px-6 py-3 rounded-full bg-[#0b5d3b]/90 hover:bg-[#0f6e47] text-[#ffe28a] border border-[#f4c44e]/70 transition cursor-pointer"
                >
                  5-Day Schedule
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* 5-DAY SCHEDULE DRAWER */}
      <div
        id="schedule-drawer"
        className="fixed inset-0 z-[120] hidden justify-end bg-black/65 backdrop-blur-sm select-text"
        role="dialog"
        aria-modal="true"
      >
        <div className="w-full max-w-md h-full bg-[#1f0812] border-l border-[#f4c44e]/40 shadow-2xl flex flex-col">
          <div className="px-6 py-5 bg-gradient-to-r from-[#4a0b21] to-[#2b0815] border-b border-[#f4c44e]/25 flex items-center justify-between">
            <div>
              <div className="font-hud text-[10px] tracking-[0.25em] uppercase text-emerald-300">
                BMSCE Campus &middot; Bengaluru
              </div>
              <h3 className="font-royal text-xl font-bold text-[#ffe28a] tracking-wider">5-Day Schedule</h3>
            </div>
            <button
              id="close-schedule-drawer"
              type="button"
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-amber-100 flex items-center justify-center cursor-pointer"
            >
              &times;
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            <div className="p-4 rounded-xl bg-white/5 border border-amber-400/25">
              <span className="font-hud text-xs font-bold uppercase tracking-widest text-[#f4c44e]">Day 1 · Dec 10</span>
              <h4 className="font-serif-display text-base font-bold text-white mt-1">Grand Inauguration &amp; Chapter Expo</h4>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-amber-400/25">
              <span className="font-hud text-xs font-bold uppercase tracking-widest text-[#f4c44e]">Day 2 · Dec 11</span>
              <h4 className="font-serif-display text-base font-bold text-white mt-1">HackTrail &amp; Systems Sprint</h4>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-amber-400/25">
              <span className="font-hud text-xs font-bold uppercase tracking-widest text-[#f4c44e]">Day 3 · Dec 12</span>
              <h4 className="font-serif-display text-base font-bold text-white mt-1">Robotics, Power &amp; MedTech Forge</h4>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-amber-400/25">
              <span className="font-hud text-xs font-bold uppercase tracking-widest text-[#f4c44e]">Day 4 · Dec 13</span>
              <h4 className="font-serif-display text-base font-bold text-white mt-1">Protocol CTF, Pentagram &amp; ComSoc</h4>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-amber-400/25">
              <span className="font-hud text-xs font-bold uppercase tracking-widest text-[#f4c44e]">Day 5 · Dec 14</span>
              <h4 className="font-serif-display text-base font-bold text-white mt-1">WIE Summit, SSIT Impact &amp; Valedictory</h4>
            </div>
          </div>
          <div className="p-5 border-t border-[#f4c44e]/25 bg-[#15050b]">
            <button
              id="drawer-to-register-btn"
              type="button"
              className="w-full py-3 rounded-xl font-hud font-bold text-xs tracking-wider uppercase bg-gradient-to-r from-[#f4c44e] via-[#ffe28a] to-[#d49b27] text-[#2a1405] cursor-pointer"
            >
              Reserve Your Seat &rarr;
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
