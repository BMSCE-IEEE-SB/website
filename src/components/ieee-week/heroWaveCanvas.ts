export interface WaveConfig {
  fill: string;
  stroke: string;
  cloudFill: string;
  yBase: number;
  mobCount: number;
  deskCount: number;
  mobClouds: number;
  deskClouds: number;
}

export interface WaveBush {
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
}

export interface WaveCloud {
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
}

export interface WaveLayerMeta {
  currentY: number;
  swayX: number;
}

export interface PointerState {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  normX: number;
  normY: number;
}

export interface WaveEngineState {
  dpr: number;
  width: number;
  height: number;
  viewBoxW: number;
  isMobile: boolean;
  bushesByLayer: WaveBush[][];
  cloudsByLayer: WaveCloud[][];
  bushSprites: HTMLCanvasElement[];
  bushGlowSprites: HTMLCanvasElement[];
  cloudSprites: HTMLCanvasElement[];
  cloudGlowSprites: HTMLCanvasElement[];
  layerMeta: WaveLayerMeta[];
}

const WAVE_CONFIGS: WaveConfig[] = [
  {
    fill: '#073b27',
    stroke: '#d49b27',
    cloudFill: '#d49b27',
    yBase: 140,
    mobCount: 5,
    deskCount: 10,
    mobClouds: 3,
    deskClouds: 6,
  },
  {
    fill: '#0b5d3b',
    stroke: '#f6b32b',
    cloudFill: '#f6b32b',
    yBase: 185,
    mobCount: 4,
    deskCount: 9,
    mobClouds: 3,
    deskClouds: 6,
  },
  {
    fill: '#0e6b45',
    stroke: '#f9eed3',
    cloudFill: '#f9eed3',
    yBase: 230,
    mobCount: 5,
    deskCount: 11,
    mobClouds: 3,
    deskClouds: 6,
  },
  {
    fill: '#094e32',
    stroke: '#f6b32b',
    cloudFill: '#f6b32b',
    yBase: 280,
    mobCount: 4,
    deskCount: 8,
    mobClouds: 3,
    deskClouds: 6,
  },
  {
    fill: '#113d27',
    stroke: '#f9eed3',
    cloudFill: '#f9eed3',
    yBase: 335,
    mobCount: 5,
    deskCount: 10,
    mobClouds: 3,
    deskClouds: 6,
  },
];

const BUSH_SPRITE_SIZE = 220;
const BUSH_SPRITE_HALF = BUSH_SPRITE_SIZE * 0.5;
const BUSH_SPRITE_R = 96;
const CLOUD_SPRITE_W = 200;
const CLOUD_SPRITE_H = 104;
const CLOUD_ANCHOR_X = 94;
const CLOUD_ANCHOR_Y = 58;

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

function createOffscreenSprite(
  w: number,
  h: number,
  dpr: number,
  paintFn: (ctx: CanvasRenderingContext2D) => void
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.round(w * dpr);
  c.height = Math.round(h * dpr);
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.scale(dpr, dpr);
    paintFn(ctx);
  }
  return c;
}

function traceWaveCloudPath(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(-55, 18);
  ctx.bezierCurveTo(-70, 18, -72, -4, -52, -8);
  ctx.bezierCurveTo(-48, -28, -22, -36, -4, -22);
  ctx.bezierCurveTo(10, -42, 46, -40, 58, -18);
  ctx.bezierCurveTo(76, -22, 92, -2, 80, 16);
  ctx.bezierCurveTo(64, 24, -30, 24, -55, 18);
  ctx.closePath();
}

function buildWaveSprites(dpr: number): {
  bushSprites: HTMLCanvasElement[];
  bushGlowSprites: HTMLCanvasElement[];
  cloudSprites: HTMLCanvasElement[];
  cloudGlowSprites: HTMLCanvasElement[];
} {
  const bushSprites = WAVE_CONFIGS.map((cfg) =>
    createOffscreenSprite(BUSH_SPRITE_SIZE, BUSH_SPRITE_SIZE, dpr, (ctx) => {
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
    })
  );

  const bushGlowSprites = WAVE_CONFIGS.map((cfg) =>
    createOffscreenSprite(BUSH_SPRITE_SIZE, BUSH_SPRITE_SIZE, dpr, (ctx) => {
      ctx.translate(BUSH_SPRITE_HALF, BUSH_SPRITE_HALF);
      ctx.beginPath();
      ctx.arc(0, 0, BUSH_SPRITE_R, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(249, 238, 211, 0.22)';
      ctx.fill();
      ctx.strokeStyle = '#f9eed3';
      ctx.lineWidth = 5.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, BUSH_SPRITE_R * 0.78, 0, Math.PI * 2);
      ctx.strokeStyle = cfg.stroke;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    })
  );

  const cloudSprites = WAVE_CONFIGS.map((cfg) =>
    createOffscreenSprite(CLOUD_SPRITE_W, CLOUD_SPRITE_H, dpr, (ctx) => {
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
    })
  );

  const cloudGlowSprites = WAVE_CONFIGS.map(() =>
    createOffscreenSprite(CLOUD_SPRITE_W, CLOUD_SPRITE_H, dpr, (ctx) => {
      ctx.translate(CLOUD_ANCHOR_X, CLOUD_ANCHOR_Y);
      traceWaveCloudPath(ctx);
      ctx.fillStyle = 'rgba(249, 238, 211, 0.42)';
      ctx.fill();
      ctx.strokeStyle = '#f9eed3';
      ctx.lineWidth = 4.2;
      ctx.lineJoin = 'round';
      ctx.stroke();
    })
  );

  return { bushSprites, bushGlowSprites, cloudSprites, cloudGlowSprites };
}

export function createWaveEngineState(width: number, height: number): WaveEngineState {
  const isMobile = width < 768;
  const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 1.5);
  const viewBoxW = isMobile ? 640 : 1440;
  const halfVb = viewBoxW * 0.5;
  const valleyOffset = (x: number): number => {
    const edgeDist = clamp(Math.abs(x - halfVb) / halfVb, 0, 1);
    return (1 - Math.pow(edgeDist, 1.65)) * (isMobile ? 32 : 42);
  };

  const bushesByLayer: WaveBush[][] = [[], [], [], [], []];
  const cloudsByLayer: WaveCloud[][] = [[], [], [], [], []];

  WAVE_CONFIGS.forEach((cfg, layerIdx) => {
    const count = isMobile ? cfg.mobCount : cfg.deskCount;
    const cloudCount = isMobile ? cfg.mobClouds : cfg.deskClouds;
    const step = viewBoxW / count;

    for (let i = -2, idx = 0; i <= count + 2; i++, idx++) {
      const cx = i * step + (layerIdx % 2 === 0 ? 0 : step * 0.45);
      const cy = cfg.yBase + valleyOffset(cx) + Math.sin(i * 1.4 + layerIdx) * 18;
      const r = step * 0.62;
      const bushY = cy + r * 0.55;
      bushesByLayer[layerIdx].push({
        layerIdx,
        baseCx: cx,
        baseCy: bushY,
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
      });
    }

    const cloudSpan = (viewBoxW - 140) / Math.max(1, cloudCount - 1);
    for (let c = 0; c < cloudCount; c++) {
      const cx = 70 + c * cloudSpan + (layerIdx % 2 === 0 ? 14 : -18);
      const cy = cfg.yBase + valleyOffset(cx) + 32 + (c % 2 === 0 ? -12 : 16);
      const scale = (isMobile ? 0.68 : 0.82) + layerIdx * 0.05;
      cloudsByLayer[layerIdx].push({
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
      });
    }
  });

  const sprites = buildWaveSprites(dpr);

  return {
    dpr,
    width,
    height,
    viewBoxW,
    isMobile,
    bushesByLayer,
    cloudsByLayer,
    ...sprites,
    layerMeta: isMobile
      ? [
          { currentY: 44, swayX: 0 },
          { currentY: 49, swayX: 0 },
          { currentY: 54, swayX: 0 },
          { currentY: 59, swayX: 0 },
          { currentY: 64, swayX: 0 },
        ]
      : [
          { currentY: 52, swayX: 0 },
          { currentY: 57, swayX: 0 },
          { currentY: 62, swayX: 0 },
          { currentY: 67, swayX: 0 },
          { currentY: 72, swayX: 0 },
        ],
  };
}

export function resizeWaveEngineState(
  state: WaveEngineState,
  canvas: HTMLCanvasElement,
  width: number,
  height: number
): WaveEngineState {
  const nextDpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const nextIsMobile = width < 768;

  canvas.width = Math.round((width + 48) * nextDpr);
  canvas.height = Math.round((height + 48) * nextDpr);

  if (nextIsMobile !== state.isMobile || nextDpr !== state.dpr) {
    return createWaveEngineState(width, height);
  }

  state.width = width;
  state.height = height;
  return state;
}

export function renderInteractiveWaves(
  ctx: CanvasRenderingContext2D,
  state: WaveEngineState,
  timeSec: number,
  dt: number,
  pointer: PointerState,
  reducedMotion: boolean
): void {
  const w = Math.max(1, state.width);
  const h = Math.max(1, state.height);
  const layerHFactor = state.isMobile ? 0.62 : 0.76;
  const layerH = h * layerHFactor;
  const containerW = w + 136;
  const baseLeftPx = -68;
  const baseTopPx = (1 - layerHFactor) * h;

  const scaleX = containerW / state.viewBoxW;
  const scaleY = layerH / 720;
  const halfVb = state.viewBoxW * 0.5;
  const bushRadius = state.isMobile ? 165 : 245;
  const cloudRadius = state.isMobile ? 160 : 240;

  const dampAlpha = reducedMotion ? 1 : 1 - Math.exp(-10 * dt);
  const cloudDampAlpha = reducedMotion ? 1 : 1 - Math.exp(-9 * dt);
  const glowAlpha = reducedMotion ? 1 : 1 - Math.exp(-9 * dt);

  ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  ctx.clearRect(0, 0, w + 48, h + 48);

  for (let layerIdx = 0; layerIdx < WAVE_CONFIGS.length; layerIdx++) {
    const cfg = WAVE_CONFIGS[layerIdx];
    const meta = state.layerMeta[layerIdx];
    const sway = reducedMotion ? 0 : Math.sin(timeSec * 0.45 + layerIdx * 1.1) * (10 + layerIdx * 3);
    meta.swayX = sway;

    const layerLeftPx = baseLeftPx + meta.swayX;
    const layerTopPx = baseTopPx + meta.currentY * 0.01 * h;

    ctx.setTransform(state.dpr, 0, 0, state.dpr, state.dpr * 24, state.dpr * 24);
    const yEdge = layerTopPx + (cfg.yBase + 115) * scaleY;
    const yMid = layerTopPx + (cfg.yBase + 165) * scaleY;
    if (yEdge < h + 60 || yMid < h + 60) {
      const xL = layerLeftPx - 180 * scaleX;
      const xMid = layerLeftPx + halfVb * scaleX;
      const xR = layerLeftPx + (state.viewBoxW + 180) * scaleX;
      ctx.fillStyle = cfg.fill;
      ctx.beginPath();
      ctx.moveTo(xL, h + 96);
      ctx.lineTo(xL, yEdge);
      ctx.quadraticCurveTo(xMid, yMid, xR, yEdge);
      ctx.lineTo(xR, h + 96);
      ctx.closePath();
      ctx.fill();
    }

    const bushes = state.bushesByLayer[layerIdx];
    const bSprite = state.bushSprites[layerIdx];
    const bGlowSprite = state.bushGlowSprites[layerIdx];
    const depthFactor = 0.78 + layerIdx * 0.14;

    for (let i = 0; i < bushes.length; i++) {
      const b = bushes[i];
      const baseScreenX = layerLeftPx + b.baseCx * scaleX;
      const hitScreenY = layerTopPx + (b.baseCy - b.r * 0.42) * scaleY;

      const idleBob = reducedMotion ? 0 : Math.sin(timeSec * 1.15 + b.phase) * 2.2;
      const idleRot = reducedMotion ? 0 : Math.cos(timeSec * 0.9 + b.phase) * 0.65;
      let tx = 0;
      let ty = idleBob;
      let tRot = idleRot;
      let tSx = 1;
      let tSy = 1;
      let tGlow = 0;

      if (!reducedMotion && pointer.active) {
        const dx = baseScreenX - pointer.x;
        const dy = hitScreenY - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < bushRadius && dist > 0.1) {
          const f = Math.pow(1 - dist / bushRadius, 1.32);
          tx += (dx / dist) * f * 38 * depthFactor + clamp(pointer.vx * 0.032, -22, 22) * f;
          ty += f * 20 * depthFactor + (dy / dist) * f * 12;
          tRot += clamp((dx / bushRadius) * f * 14 + clamp(pointer.vx * 0.012, -8, 8) * f, -14, 14);
          tSx = 1 + f * 0.075;
          tSy = 1 - f * 0.085;
          tGlow = f;
        }
      }

      if (reducedMotion) {
        b.dx = 0;
        b.dy = 0;
        b.vx = 0;
        b.vy = 0;
        b.rot = 0;
        b.sx = 1;
        b.sy = 1;
        b.glow = 0;
      } else {
        b.vx += ((tx - b.dx) * 36 - b.vx * 5.2) * dt;
        b.vy += ((ty - b.dy) * 36 - b.vy * 5.2) * dt;
        b.dx += b.vx * dt;
        b.dy += b.vy * dt;
        b.rot = lerp(b.rot, tRot, dampAlpha);
        b.sx = lerp(b.sx, tSx, dampAlpha);
        b.sy = lerp(b.sy, tSy, dampAlpha);
        b.glow = lerp(b.glow, tGlow, glowAlpha);
      }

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
        ctx.setTransform(
          state.dpr * cosR * sxFit,
          state.dpr * sinR * sxFit,
          -state.dpr * sinR * syFit,
          state.dpr * cosR * syFit,
          state.dpr * cxDraw,
          state.dpr * cyDraw
        );
      } else {
        ctx.setTransform(
          state.dpr * sxFit,
          0,
          0,
          state.dpr * syFit,
          state.dpr * cxDraw,
          state.dpr * cyDraw
        );
      }
      ctx.drawImage(bSprite, -BUSH_SPRITE_HALF, -BUSH_SPRITE_HALF, BUSH_SPRITE_SIZE, BUSH_SPRITE_SIZE);
      if (b.glow > 0.04 && bGlowSprite) {
        ctx.globalAlpha = b.glow * 0.72;
        ctx.drawImage(
          bGlowSprite,
          -BUSH_SPRITE_HALF,
          -BUSH_SPRITE_HALF,
          BUSH_SPRITE_SIZE,
          BUSH_SPRITE_SIZE
        );
        ctx.globalAlpha = 1;
      }
    }

    const clouds = state.cloudsByLayer[layerIdx];
    const cSprite = state.cloudSprites[layerIdx];
    const cGlowSprite = state.cloudGlowSprites[layerIdx];

    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      const baseScreenX = layerLeftPx + c.baseCx * scaleX;
      const baseScreenY = layerTopPx + c.baseCy * scaleY;

      let tx = reducedMotion ? 0 : Math.sin(timeSec * 0.85 + c.phase) * 3.5;
      let ty = reducedMotion ? 0 : Math.cos(timeSec * 1.1 + c.phase) * 2.5;
      let tRot = reducedMotion ? 0 : Math.sin(timeSec * 0.7 + c.phase) * 1.2;
      let tGlow = 0;

      if (!reducedMotion && pointer.active) {
        const dx = baseScreenX - pointer.x;
        const dy = baseScreenY - pointer.y;
        const dist = Math.hypot(dx, dy);
        if (dist < cloudRadius && dist > 0.1) {
          const f = Math.pow(1 - dist / cloudRadius, 1.35);
          tx += (dx / dist) * f * 66 + clamp(pointer.vx * 0.045, -30, 30) * f;
          ty += (dy / dist) * f * 38 - f * 24;
          tRot += clamp((dx / cloudRadius) * f * 16 + clamp(pointer.vx * 0.014, -9, 9) * f, -16, 16);
          tGlow = f;
        }
      }

      if (reducedMotion) {
        c.dx = 0;
        c.dy = 0;
        c.vx = 0;
        c.vy = 0;
        c.rot = 0;
        c.glow = 0;
      } else {
        c.vx += ((tx - c.dx) * 30 - c.vx * 4.8) * dt;
        c.vy += ((ty - c.dy) * 30 - c.vy * 4.8) * dt;
        c.dx += c.vx * dt;
        c.dy += c.vy * dt;
        c.rot = lerp(c.rot, tRot, cloudDampAlpha);
        c.glow = lerp(c.glow, tGlow, glowAlpha);
      }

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
        ctx.setTransform(
          state.dpr * cosR * cxFit,
          state.dpr * sinR * cxFit,
          -state.dpr * sinR * cyFit,
          state.dpr * cosR * cyFit,
          state.dpr * ccxDraw,
          state.dpr * ccyDraw
        );
      } else {
        ctx.setTransform(
          state.dpr * cxFit,
          0,
          0,
          state.dpr * cyFit,
          state.dpr * ccxDraw,
          state.dpr * ccyDraw
        );
      }
      ctx.drawImage(cSprite, -CLOUD_ANCHOR_X, -CLOUD_ANCHOR_Y, CLOUD_SPRITE_W, CLOUD_SPRITE_H);
      if (c.glow > 0.04 && cGlowSprite) {
        ctx.globalAlpha = c.glow * 0.7;
        ctx.drawImage(
          cGlowSprite,
          -CLOUD_ANCHOR_X,
          -CLOUD_ANCHOR_Y,
          CLOUD_SPRITE_W,
          CLOUD_SPRITE_H
        );
        ctx.globalAlpha = 1;
      }
    }
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  }
}
