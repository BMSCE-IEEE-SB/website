'use client';

import React, { useEffect, useRef, useState } from 'react';

export interface HolidayEasterEggProps {
  reducedMotion: boolean;
  modalOpenRef: React.MutableRefObject<boolean>;
  activePageRef: React.MutableRefObject<number>;
}

interface Snowflake {
  x: number;
  y: number;
  r: number;
  depth: number;
  vx: number;
  vy: number;
  baseVy: number;
  alpha: number;
  phase: number;
  bokeh: boolean;
  temp: boolean;
}

interface SkyStar {
  x: number;
  y: number;
  r: number;
  phase: number;
}

interface TreeLight {
  dx: number;
  dy: number;
  core: string;
  halo: string;
  phase: number;
  r: number;
}

interface TrailSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  r: number;
}

const clamp = (val: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, val));

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

function createOffscreenSprite(
  w: number,
  h: number,
  dpr: number,
  drawFn: (ctx: CanvasRenderingContext2D) => void
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * dpr));
  c.height = Math.max(1, Math.round(h * dpr));
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawFn(ctx);
  }
  return c;
}

function drawFlareStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#fff9df';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.14, cy - r * 0.14, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.14, cy + r * 0.14, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.14, cy + r * 0.14, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * 0.14, cy - r * 0.14, cx, cy - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawReindeerLimb(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  kneeX: number,
  kneeY: number,
  hoofX: number,
  hoofY: number,
  upperW: number,
  midW: number,
  fillColor: string,
  rimColor: string | null
) {
  ctx.fillStyle = fillColor;
  ctx.beginPath();
  ctx.moveTo(hipX - upperW * 0.55, hipY);
  ctx.quadraticCurveTo(kneeX - midW * 0.6, kneeY - 0.5, hoofX - 1.1, hoofY);
  ctx.lineTo(hoofX + 1.5, hoofY + 0.6);
  ctx.quadraticCurveTo(kneeX + midW * 0.65, kneeY + 0.5, hipX + upperW * 0.6, hipY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#120604';
  ctx.beginPath();
  ctx.moveTo(hoofX - 1.4, hoofY - 0.4);
  ctx.lineTo(hoofX + 2.3, hoofY + 0.6);
  ctx.lineTo(hoofX + 0.9, hoofY + 2.3);
  ctx.lineTo(hoofX - 1.7, hoofY + 1.9);
  ctx.closePath();
  ctx.fill();

  if (rimColor) {
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(hipX + upperW * 0.45, hipY + 0.5);
    ctx.quadraticCurveTo(kneeX + midW * 0.45, kneeY, hoofX + 0.8, hoofY - 0.5);
    ctx.stroke();
  }
}

function drawSculptedReindeer(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  stride: number,
  t: number,
  isLead: boolean,
  goldGlowSprite: HTMLCanvasElement | null
) {
  const pitch = Math.sin(stride) * 0.11;
  const fA = Math.sin(stride);
  const fB = Math.sin(stride + 0.55);
  const bA = Math.sin(stride + Math.PI);
  const bB = Math.sin(stride + Math.PI + 0.55);

  ctx.save();
  ctx.translate(rx, ry);
  ctx.rotate(pitch);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Far-side hind & fore limbs
  drawReindeerLimb(
    ctx,
    -11.5,
    2.5,
    -16.5 + bB * 5.2,
    8.2,
    -22 + bB * 9.2,
    14.4 - Math.max(0, -bB) * 3.2,
    3.4,
    1.7,
    '#220b06',
    null
  );
  drawReindeerLimb(
    ctx,
    9.5,
    2.5,
    14.8 + fB * 5.8,
    7.6,
    20.5 + fB * 9.2,
    13.4 - Math.max(0, fB) * 3.6,
    3.0,
    1.5,
    '#290e08',
    null
  );

  // Far-side antler & ear
  ctx.strokeStyle = 'rgba(205, 162, 92, 0.52)';
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(16.5, -16);
  ctx.bezierCurveTo(15, -24, 12, -28.5, 9.5, -32.5);
  ctx.moveTo(14, -22.5);
  ctx.lineTo(19.5, -26);
  ctx.moveTo(12, -27);
  ctx.lineTo(15.5, -31.5);
  ctx.stroke();

  ctx.fillStyle = '#331209';
  ctx.beginPath();
  ctx.moveTo(15, -16);
  ctx.quadraticCurveTo(11.5, -20.5, 10.5, -21);
  ctx.quadraticCurveTo(13, -18, 16.2, -16.5);
  ctx.closePath();
  ctx.fill();

  // Cream tail
  const tailWag = Math.sin(stride * 1.8) * 1.1;
  ctx.fillStyle = '#efe5cf';
  ctx.beginPath();
  ctx.moveTo(-15, -1);
  ctx.quadraticCurveTo(-20.5, -4 + tailWag, -19, -6.5 + tailWag);
  ctx.quadraticCurveTo(-15.5, -5.5, -14, -2.5);
  ctx.closePath();
  ctx.fill();

  // Chestnut-russet coat silhouette
  const bodyG = ctx.createLinearGradient(-15, -21, 18, 10);
  bodyG.addColorStop(0, '#8a411c');
  bodyG.addColorStop(0.5, '#59230e');
  bodyG.addColorStop(1, '#260c06');
  ctx.fillStyle = bodyG;
  ctx.beginPath();
  ctx.moveTo(-15.5, -1);
  ctx.bezierCurveTo(-16.5, -6.5, -8, -7.2, 4.5, -5.2);
  ctx.quadraticCurveTo(9.5, -11.5, 14, -17);
  ctx.quadraticCurveTo(17.5, -18.2, 20.5, -15.6);
  ctx.quadraticCurveTo(24.5, -14, 26.2, -11.2);
  ctx.quadraticCurveTo(25.2, -8.5, 20.2, -8.2);
  ctx.quadraticCurveTo(16.8, -7.8, 15.8, -3.5);
  ctx.quadraticCurveTo(15.2, 1.5, 12.2, 4);
  ctx.bezierCurveTo(6.5, 6.2, -5.5, 5.2, -11.5, 3.8);
  ctx.quadraticCurveTo(-15.5, 3.2, -15.5, -1);
  ctx.closePath();
  ctx.fill();

  // Cream chest ruff & underbelly
  ctx.fillStyle = 'rgba(239, 222, 192, 0.72)';
  ctx.beginPath();
  ctx.moveTo(15.2, -5.8);
  ctx.quadraticCurveTo(17.2, -1.5, 13.8, 3.1);
  ctx.quadraticCurveTo(11.4, 0.2, 12.6, -5.4);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(232, 210, 174, 0.42)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-10, 3.5);
  ctx.quadraticCurveTo(-2, 4.6, 8, 4.1);
  ctx.stroke();

  // Emerald & gold saddle blanket + crimson sleigh-bell collar
  ctx.fillStyle = '#0c4a32';
  ctx.beginPath();
  ctx.moveTo(-8.5, -6.2);
  ctx.lineTo(3.2, -5.2);
  ctx.quadraticCurveTo(3.8, 0.5, 0.8, 1.8);
  ctx.lineTo(-9.2, 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f4c44e';
  ctx.lineWidth = 0.85;
  ctx.stroke();

  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(9.8, -7.2);
  ctx.quadraticCurveTo(12.2, -2.5, 14.4, 2.2);
  ctx.stroke();
  ctx.strokeStyle = '#f4c44e';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(10.5, -7);
  ctx.quadraticCurveTo(12.8, -2.4, 15, 2.1);
  ctx.stroke();

  for (let b = 0; b < 3; b++) {
    const bx = 11.2 + b * 1.45;
    const by = -5.2 + b * 2.85;
    ctx.fillStyle = '#f4c44e';
    ctx.beginPath();
    ctx.arc(bx, by, 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(bx - 0.3, by - 0.35, 0.42, 0, Math.PI * 2);
    ctx.fill();
  }

  // Headstall & leather bridle
  ctx.strokeStyle = 'rgba(244, 196, 78, 0.68)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(17.5, -14.8);
  ctx.lineTo(22.2, -10.8);
  ctx.moveTo(20.6, -14.5);
  ctx.lineTo(19.6, -9);
  ctx.stroke();

  // Near ear & eye
  ctx.fillStyle = '#5e250f';
  ctx.beginPath();
  ctx.moveTo(13.8, -16.2);
  ctx.quadraticCurveTo(10.2, -20.8, 9.2, -21.6);
  ctx.quadraticCurveTo(11.6, -18.5, 14.8, -16.8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e7c69e';
  ctx.beginPath();
  ctx.moveTo(13.2, -16.8);
  ctx.lineTo(10.7, -20.1);
  ctx.lineTo(13.8, -17.3);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#120705';
  ctx.beginPath();
  ctx.arc(19.4, -13.8, 1.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff9df';
  ctx.beginPath();
  ctx.arc(19.75, -14.1, 0.42, 0, Math.PI * 2);
  ctx.fill();

  // Moonlit spine, brow & muzzle rim highlight
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.68)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(-14.2, -2.5);
  ctx.bezierCurveTo(-5, -6.5, 4.5, -4.8, 14, -16.6);
  ctx.quadraticCurveTo(18.5, -17.8, 25.2, -11.8);
  ctx.stroke();

  // Near-side champagne-gold antlers
  ctx.strokeStyle = '#efd08a';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(15.2, -17.2);
  ctx.bezierCurveTo(13.2, -24.5, 10, -29.5, 6.8, -33.5);
  ctx.moveTo(14, -21.5);
  ctx.quadraticCurveTo(17.5, -22, 18.8, -20.5);
  ctx.moveTo(12.2, -24.8);
  ctx.quadraticCurveTo(16.8, -26.5, 19.2, -25.8);
  ctx.moveTo(10.3, -28.6);
  ctx.quadraticCurveTo(13.5, -31.2, 14.8, -33.8);
  ctx.moveTo(9.4, -27.5);
  ctx.lineTo(4.8, -28.8);
  ctx.stroke();

  // Near-side hind & fore limbs
  drawReindeerLimb(
    ctx,
    -10.2,
    1.2,
    -15.6 + bA * 6.0,
    8.4,
    -20.8 + bA * 10.2,
    14.6 - Math.max(0, -bA) * 3.8,
    4.0,
    2.0,
    '#5a2410',
    'rgba(253, 224, 138, 0.42)'
  );
  drawReindeerLimb(
    ctx,
    10.4,
    1.5,
    17.0 + fA * 7.0,
    7.6,
    23.2 + fA * 10.4,
    13.4 - Math.max(0, fA) * 4.2,
    3.4,
    1.7,
    '#6b2c13',
    'rgba(253, 224, 138, 0.48)'
  );

  // Nose detail / Rudolph beacon
  if (isLead) {
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(25.8, -11.1, 1.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff1f2';
    ctx.beginPath();
    ctx.arc(26.1, -11.5, 0.65, 0, Math.PI * 2);
    ctx.fill();
    if (goldGlowSprite) {
      const pulse = 0.8 + 0.2 * Math.sin(t * 7);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const halo = ctx.createRadialGradient(
        25.8,
        -11.1,
        0,
        25.8,
        -11.1,
        17 * pulse
      );
      halo.addColorStop(0, 'rgba(255, 228, 232, 0.96)');
      halo.addColorStop(0.24, 'rgba(244, 63, 94, 0.68)');
      halo.addColorStop(0.68, 'rgba(225, 29, 72, 0.16)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(25.8, -11.1, 17 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else {
    ctx.fillStyle = '#180906';
    ctx.beginPath();
    ctx.arc(25.7, -11.2, 1.35, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawSleighTeam(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  tiltRad: number,
  scale: number,
  t: number,
  boost: number,
  goldGlowSprite: HTMLCanvasElement | null
) {
  ctx.save();
  ctx.translate(baseX, baseY);
  ctx.rotate(tiltRad);
  ctx.scale(scale, scale);

  const flutter = Math.sin(t * 7.8 + boost * 4.2) * 3.4;

  // Far-side sleigh runner
  ctx.strokeStyle = 'rgba(202, 150, 54, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-45, 11);
  ctx.bezierCurveTo(-15, 14, 21, 13, 44, 10);
  ctx.bezierCurveTo(53, 8, 56, 1, 50, -1);
  ctx.stroke();

  // Far-side braided rein
  ctx.strokeStyle = 'rgba(244, 196, 78, 0.36)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(4, -20.5);
  ctx.quadraticCurveTo(64, -10, 98, -11);
  ctx.quadraticCurveTo(160, -14, 254, -12.5);
  ctx.stroke();

  // Toy sack & parcels
  const sackG = ctx.createLinearGradient(-36, -30, -14, -6);
  sackG.addColorStop(0, '#78350f');
  sackG.addColorStop(0.5, '#451a03');
  sackG.addColorStop(1, '#270e02');
  ctx.fillStyle = sackG;
  ctx.beginPath();
  ctx.moveTo(-36, -9);
  ctx.bezierCurveTo(-40, -18, -36, -26, -29, -27);
  ctx.lineTo(-27.5, -30.5);
  ctx.lineTo(-24, -28.5);
  ctx.lineTo(-22.5, -31);
  ctx.bezierCurveTo(-18, -28, -14, -20, -16, -9);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f4c44e';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-29.5, -26.5);
  ctx.lineTo(-22, -26);
  ctx.stroke();

  ctx.save();
  ctx.translate(-30, -21);
  ctx.rotate(-0.24);
  ctx.fillStyle = '#0f6a46';
  ctx.fillRect(-5, -5, 10, 10);
  ctx.fillStyle = '#f4c44e';
  ctx.fillRect(-0.9, -5, 1.8, 10);
  ctx.fillRect(-5, -0.9, 10, 1.8);
  ctx.restore();

  ctx.save();
  ctx.translate(-19, -20);
  ctx.rotate(0.18);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(-4.5, -4.5, 9, 9);
  ctx.fillStyle = '#ffe28a';
  ctx.fillRect(-0.8, -4.5, 1.6, 9);
  ctx.fillRect(-4.5, -0.8, 9, 1.6);
  ctx.restore();

  // Santa cloak
  ctx.fillStyle = '#6b0f22';
  ctx.beginPath();
  ctx.moveTo(-10, -22);
  ctx.quadraticCurveTo(-26, -20 + flutter, -39, -12 + flutter * 0.75);
  ctx.quadraticCurveTo(-26, -8 + flutter * 0.4, -14, -7);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.5)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(-10, -22);
  ctx.quadraticCurveTo(-26, -20 + flutter, -39, -12 + flutter * 0.75);
  ctx.stroke();

  // Santa coat torso & belt
  const santaCoatG = ctx.createLinearGradient(-15, -34, 4, -8);
  santaCoatG.addColorStop(0, '#dc2626');
  santaCoatG.addColorStop(0.52, '#991b1b');
  santaCoatG.addColorStop(1, '#450a18');
  ctx.fillStyle = santaCoatG;
  ctx.beginPath();
  ctx.ellipse(-6.5, -14.5, 10.5, 11.5, -0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#1c0b07';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-15.5, -12.5);
  ctx.quadraticCurveTo(-6, -10.5, 3, -12.5);
  ctx.stroke();
  ctx.strokeStyle = '#f4c44e';
  ctx.lineWidth = 1.1;
  ctx.strokeRect(-2.6, -14, 3.6, 3.2);

  // Santa head
  ctx.fillStyle = '#f3c1a8';
  ctx.beginPath();
  ctx.arc(-3.2, -27.2, 5.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e58e7c';
  ctx.beginPath();
  ctx.arc(2.5, -26.8, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(244, 63, 94, 0.35)';
  ctx.beginPath();
  ctx.arc(-0.4, -25.4, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.arc(-0.1, -28.1, 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.78)';
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.arc(0, -28.0, 1.55, 0, Math.PI * 2);
  ctx.stroke();

  // Eyebrow, beard & mustache (using #F9EED3 parchment beige — zero pure white)
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(-0.3, -29.8, 1.8, 0.65, 0.12, 0, Math.PI * 2);
  ctx.fill();

  const beardG = ctx.createLinearGradient(-6, -26, 2, -13);
  beardG.addColorStop(0, '#F9EED3');
  beardG.addColorStop(1, '#dbe4f0');
  ctx.fillStyle = beardG;
  ctx.beginPath();
  ctx.moveTo(2.4, -25.2);
  ctx.quadraticCurveTo(4.2, -21.2, 1.8, -17.6);
  ctx.quadraticCurveTo(0.2, -13.6, -3.5, -14.8);
  ctx.quadraticCurveTo(-7.2, -15.6, -7.8, -20.2);
  ctx.quadraticCurveTo(-8.2, -24.5, -4.6, -25.8);
  ctx.quadraticCurveTo(-1.2, -24.6, 2.4, -25.2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#F9EED3';
  ctx.beginPath();
  ctx.moveTo(2.4, -25.6);
  ctx.quadraticCurveTo(5.6, -26.4, 5.2, -24.4);
  ctx.quadraticCurveTo(2.2, -23.2, -0.5, -24.4);
  ctx.closePath();
  ctx.fill();

  // Santa cap
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.moveTo(-8.8, -29.2);
  ctx.lineTo(1.8, -30.5);
  ctx.quadraticCurveTo(-3.8, -38.8, -17.8, -36.4 + flutter * 0.45);
  ctx.quadraticCurveTo(-13, -32.2, -8.8, -29.2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(-3.5, -30.1, 5.9, 1.9, -0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-18.2, -36.2 + flutter * 0.45, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(-17, -36.3 + flutter * 0.45);
  ctx.quadraticCurveTo(-4, -36.5, 1.5, -30.5);
  ctx.stroke();

  // Victorian sleigh carriage
  ctx.fillStyle = '#064e3b';
  ctx.beginPath();
  ctx.ellipse(-18.5, -13.5, 4.2, 6.2, -0.32, 0, Math.PI * 2);
  ctx.fill();

  const sleighG = ctx.createLinearGradient(-48, -18, 42, 10);
  sleighG.addColorStop(0, '#881337');
  sleighG.addColorStop(0.45, '#b91c1c');
  sleighG.addColorStop(1, '#450a18');
  ctx.fillStyle = sleighG;
  ctx.strokeStyle = '#ffe28a';
  ctx.lineWidth = 1.65;
  ctx.beginPath();
  ctx.moveTo(-50, -12.5);
  ctx.bezierCurveTo(-44, 7.5, -20, 8.5, 24, 6.5);
  ctx.bezierCurveTo(40, 5.5, 44, -4.8, 38, -12.2);
  ctx.quadraticCurveTo(26, -4.5, 15, -7.8);
  ctx.quadraticCurveTo(2, -1.2, -18, -13);
  ctx.bezierCurveTo(-32, -20, -45, -17.5, -50, -12.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(253, 224, 138, 0.78)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(-36, -6.5);
  ctx.bezierCurveTo(-24, 2.5, -6, 3.2, 18, 1.5);
  ctx.bezierCurveTo(27, 0.8, 33, -2.5, 30, -5.5);
  ctx.bezierCurveTo(28, -7, 25, -4, 27, -2.5);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-40, -11);
  ctx.bezierCurveTo(-43, -6, -34, -2, -29, -6.5);
  ctx.stroke();

  // Near-side gold runners
  ctx.strokeStyle = '#f4c44e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-52, 14);
  ctx.bezierCurveTo(-20, 17, 20, 16, 45, 13);
  ctx.bezierCurveTo(55, 11, 58, 3.2, 51, 0);
  ctx.bezierCurveTo(46.5, -1.5, 45.5, 4.2, 49.8, 4.4);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 249, 223, 0.72)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-50, 13);
  ctx.bezierCurveTo(-18, 16, 21, 15, 44.5, 12.2);
  ctx.stroke();

  ctx.strokeStyle = '#f4c44e';
  ctx.lineWidth = 1.75;
  ctx.beginPath();
  ctx.moveTo(-31, 14.8);
  ctx.quadraticCurveTo(-29, 9.5, -24.5, 5.8);
  ctx.moveTo(-4, 15.6);
  ctx.quadraticCurveTo(-2, 10, 0, 6.8);
  ctx.moveTo(22, 14.6);
  ctx.quadraticCurveTo(23.5, 9.5, 22.5, 5.5);
  ctx.stroke();

  // Foreground sleeve & gloved hand
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.moveTo(-4, -20.5);
  ctx.quadraticCurveTo(2, -17.5, 6.2, -19.5);
  ctx.lineTo(5.6, -16.4);
  ctx.quadraticCurveTo(0, -14.2, -6.5, -16.2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(5.8, -18.0, 1.35, 2.1, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#290d09';
  ctx.beginPath();
  ctx.arc(8.1, -18.2, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Dual golden harness reins
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.78)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(8.8, -18.2);
  ctx.quadraticCurveTo(56, -7.5, 102, -10.5);
  ctx.quadraticCurveTo(156, -13.5, 206, -10.5);
  ctx.quadraticCurveTo(234, -12, 260, -11.5);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(244, 196, 78, 0.5)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(39, -2.5);
  ctx.quadraticCurveTo(64, 0.5, 98, -3.5);
  ctx.lineTo(254, -4.5);
  ctx.stroke();

  // Hanging brass bow lantern
  ctx.strokeStyle = '#f4c44e';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(38, -11.5);
  ctx.quadraticCurveTo(43.5, -14.2, 43.5, -9.8);
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(42, -9.6, 3.0, 4.2);
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(42, -9.6, 3.0, 4.2);
  if (goldGlowSprite) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.52;
    ctx.drawImage(goldGlowSprite, 29, -21, 30, 30);
    ctx.restore();
  }

  // 4 galloping reindeer
  const speedMul = 7.8 + boost * 4.5;
  for (let r = 0; r < 4; r++) {
    const rx = 86 + r * 52;
    const stride = t * speedMul + r * 1.15;
    const ry = -6 + Math.sin(stride) * 4.6;
    drawSculptedReindeer(ctx, rx, ry, stride, t, r === 3, goldGlowSprite);
  }

  ctx.restore();
}

export function HolidayEasterEgg({
  reducedMotion,
  modalOpenRef,
  activePageRef,
}: HolidayEasterEggProps) {
  const [active, setActive] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeRef = useRef(false);
  const reducedMotionRef = useRef(reducedMotion);
  const keyBufRef = useRef('');
  const tapTimesRef = useRef<number[]>([]);
  const spawnBurstRef = useRef<((cx: number, cy: number, count: number) => void) | null>(null);
  const boostSleighRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  // Global trigger (dec25 sequence + 5-tap on top-left hero cloud) & Escape close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target;
      if (target instanceof Element) {
        const tag = target.tagName.toUpperCase();
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          (target instanceof HTMLElement && target.isContentEditable)
        ) {
          return;
        }
      }

      if (e.key === 'Escape' && activeRef.current) {
        e.preventDefault();
        setActive(false);
        return;
      }

      if (modalOpenRef.current) return;

      if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key && e.key.length === 1) {
        keyBufRef.current = (keyBufRef.current + e.key.toLowerCase()).slice(-8);
        if (keyBufRef.current.endsWith('dec25')) {
          keyBufRef.current = '';
          setActive((prev) => !prev);
        }
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (modalOpenRef.current) return;

      if (
        e.target instanceof Element &&
        e.target.closest('.presents-cloud--tl, .holiday-exit-badge')
      ) {
        return;
      }

      if (activePageRef.current === 1) {
        const tlCloud = document.querySelector('.hero-line-cloud--tl');
        if (tlCloud) {
          const cr = tlCloud.getBoundingClientRect();
          if (
            cr.width > 0 &&
            cr.height > 0 &&
            e.clientX >= cr.left - 10 &&
            e.clientX <= cr.right + 10 &&
            e.clientY >= cr.top - 10 &&
            e.clientY <= cr.bottom + 10
          ) {
            const now = performance.now();
            tapTimesRef.current = tapTimesRef.current.filter(
              (ts) => now - ts < 2200
            );
            tapTimesRef.current.push(now);
            if (tapTimesRef.current.length >= 5) {
              tapTimesRef.current = [];
              setActive((prev) => !prev);
              return;
            }
          }
        }
      }

      if (activeRef.current && !reducedMotionRef.current) {
        spawnBurstRef.current?.(e.clientX, e.clientY, 16);
        boostSleighRef.current?.();
      }
    };

    const handleToggleEvent = () => {
      if (modalOpenRef.current) return;
      setActive((prev) => !prev);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('ieee-week-holiday-toggle', handleToggleEvent);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('ieee-week-holiday-toggle', handleToggleEvent);
    };
  }, [activePageRef, modalOpenRef]);

  // Lazy-allocated seasonal canvas renderer
  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let seasonalDpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let seasonalTreeSprite: HTMLCanvasElement | null = null;
    let seasonalMoonSprite: HTMLCanvasElement | null = null;
    let snowSoftSprite: HTMLCanvasElement | null = null;
    let goldGlowSprite: HTMLCanvasElement | null = null;
    let bokehOverlay: HTMLCanvasElement | null = null;

    let snowflakes: Snowflake[] = [];
    let sleighTrail: TrailSpark[] = [];
    let skyStars: SkyStar[] = [];
    let treeLights: TreeLight[] = [];

    let sleighX = -260;
    let sleighBoost = 0;
    let shoutLife = 0;
    let sleighCycle = 0;
    let shoutLastCycle = -1;

    let pointerActive = false;
    let pointerX = 0;
    let pointerY = 0;
    let pointerVX = 0;
    let mouseCurrentX = 0;
    let mouseTargetX = 0;

    let rafId = 0;
    let fadeRafId = 0;
    let lastTime = performance.now();

    const buildSprites = () => {
      bokehOverlay = createOffscreenSprite(320, 180, 1, (bCtx) => {
        const gL = bCtx.createRadialGradient(72, 28, 4, 72, 28, 120);
        gL.addColorStop(0, 'rgba(224, 242, 254, 0.08)');
        gL.addColorStop(0.5, 'rgba(186, 230, 253, 0.03)');
        gL.addColorStop(1, 'rgba(0, 0, 0, 0)');
        bCtx.fillStyle = gL;
        bCtx.fillRect(0, 0, 320, 180);

        const gR = bCtx.createRadialGradient(275, 160, 8, 275, 160, 95);
        gR.addColorStop(0, 'rgba(244, 196, 78, 0.11)');
        gR.addColorStop(0.55, 'rgba(244, 196, 78, 0.03)');
        gR.addColorStop(1, 'rgba(0, 0, 0, 0)');
        bCtx.fillStyle = gR;
        bCtx.fillRect(0, 0, 320, 180);
      });

      snowSoftSprite = createOffscreenSprite(64, 64, 1, (sCtx) => {
        const g = sCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, 'rgba(248, 250, 252, 1)');
        g.addColorStop(0.38, 'rgba(241, 245, 249, 0.72)');
        g.addColorStop(0.75, 'rgba(226, 232, 240, 0.18)');
        g.addColorStop(1, 'rgba(226, 232, 240, 0)');
        sCtx.fillStyle = g;
        sCtx.fillRect(0, 0, 64, 64);
      });

      goldGlowSprite = createOffscreenSprite(64, 64, 1, (gCtx) => {
        const g = gCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, 'rgba(255, 248, 220, 1)');
        g.addColorStop(0.28, 'rgba(255, 218, 125, 0.65)');
        g.addColorStop(0.65, 'rgba(244, 180, 60, 0.16)');
        g.addColorStop(1, 'rgba(244, 180, 60, 0)');
        gCtx.fillStyle = g;
        gCtx.fillRect(0, 0, 64, 64);
      });

      const ms = 140;
      const mCut = createOffscreenSprite(ms, ms, seasonalDpr, (mCtx) => {
        const cx = ms * 0.5;
        const cy = ms * 0.5;
        const moonGrad = mCtx.createRadialGradient(cx - 8, cy - 6, 4, cx, cy, 28);
        moonGrad.addColorStop(0, '#fffdf4');
        moonGrad.addColorStop(0.75, '#fde68a');
        moonGrad.addColorStop(1, '#e2c078');
        mCtx.fillStyle = moonGrad;
        mCtx.beginPath();
        mCtx.arc(cx, cy, 24, 0, Math.PI * 2);
        mCtx.fill();
        mCtx.globalCompositeOperation = 'destination-out';
        mCtx.beginPath();
        mCtx.arc(cx + 10.5, cy - 6, 21.5, 0, Math.PI * 2);
        mCtx.fill();
      });

      seasonalMoonSprite = createOffscreenSprite(ms, ms, seasonalDpr, (mCtx) => {
        const cx = ms * 0.5;
        const cy = ms * 0.5;
        const halo = mCtx.createRadialGradient(cx - 6, cy, 6, cx, cy, 66);
        halo.addColorStop(0, 'rgba(255, 247, 214, 0.34)');
        halo.addColorStop(0.45, 'rgba(224, 242, 254, 0.10)');
        halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        mCtx.fillStyle = halo;
        mCtx.fillRect(0, 0, ms, ms);
        mCtx.drawImage(mCut, 0, 0, ms, ms);
      });

      const tw = 280;
      const th = 360;
      seasonalTreeSprite = createOffscreenSprite(tw, th, seasonalDpr, (tCtx) => {
        const cx = tw * 0.5;

        const baseHaze = tCtx.createRadialGradient(cx, 322, 12, cx, 324, 118);
        baseHaze.addColorStop(0, 'rgba(2, 18, 12, 0.85)');
        baseHaze.addColorStop(0.55, 'rgba(5, 36, 24, 0.48)');
        baseHaze.addColorStop(1, 'rgba(5, 36, 24, 0)');
        tCtx.fillStyle = baseHaze;
        tCtx.beginPath();
        tCtx.ellipse(cx, 326, 116, 22, 0, 0, Math.PI * 2);
        tCtx.fill();

        const trunk = tCtx.createLinearGradient(cx - 11, 270, cx + 11, 270);
        trunk.addColorStop(0, '#2e1508');
        trunk.addColorStop(0.5, '#4b2612');
        trunk.addColorStop(1, '#1d0b03');
        tCtx.fillStyle = trunk;
        tCtx.fillRect(cx - 10, 274, 20, 48);

        const layers = [
          { yTop: 224, yBot: 294, spread: 102, needles: 22, lit: '#0d4e34', mid: '#063322', dark: '#021a11' },
          { yTop: 178, yBot: 254, spread: 86, needles: 19, lit: '#0f5c3e', mid: '#073b27', dark: '#031e14' },
          { yTop: 132, yBot: 210, spread: 68, needles: 16, lit: '#126b48', mid: '#08452d', dark: '#032216' },
          { yTop: 88, yBot: 164, spread: 50, needles: 13, lit: '#147751', mid: '#094e34', dark: '#042719' },
          { yTop: 46, yBot: 118, spread: 34, needles: 10, lit: '#17855b', mid: '#0b5d3b', dark: '#052d1d' },
        ];

        for (let l = 0; l < layers.length; l++) {
          const ly = layers[l];
          const coreG = tCtx.createLinearGradient(
            cx - ly.spread * 0.6,
            ly.yTop,
            cx + ly.spread * 0.5,
            ly.yBot
          );
          coreG.addColorStop(0, ly.lit);
          coreG.addColorStop(0.55, ly.mid);
          coreG.addColorStop(1, ly.dark);
          tCtx.fillStyle = coreG;
          tCtx.beginPath();
          tCtx.moveTo(cx, ly.yTop);
          tCtx.bezierCurveTo(
            cx - ly.spread * 0.45,
            ly.yTop + 26,
            cx - ly.spread * 0.85,
            ly.yBot - 16,
            cx - ly.spread,
            ly.yBot
          );
          tCtx.quadraticCurveTo(cx, ly.yBot + 14, cx + ly.spread, ly.yBot);
          tCtx.bezierCurveTo(
            cx + ly.spread * 0.85,
            ly.yBot - 16,
            cx + ly.spread * 0.45,
            ly.yTop + 26,
            cx,
            ly.yTop
          );
          tCtx.closePath();
          tCtx.fill();

          for (let n = 0; n < ly.needles; n++) {
            const frac = (n / (ly.needles - 1)) * 2 - 1;
            const bx = cx + frac * ly.spread * 0.9;
            const by =
              ly.yBot - (1 - Math.abs(frac)) * 4 + Math.sin(n * 2.1 + l) * 6;
            const angle = frac * 0.48 + Math.PI * 0.5;
            const bLen = 14 + (1 - Math.abs(frac)) * 10;

            tCtx.save();
            tCtx.translate(bx, by - 12);
            tCtx.rotate(angle - Math.PI * 0.5);
            tCtx.fillStyle = frac < 0.1 ? ly.lit : ly.dark;
            tCtx.beginPath();
            tCtx.moveTo(-4, 0);
            tCtx.quadraticCurveTo(0, bLen * 1.15, 4, 0);
            tCtx.closePath();
            tCtx.fill();
            if ((n + l) % 2 === 0 && frac < 0.65) {
              tCtx.fillStyle = 'rgba(226, 232, 240, 0.28)';
              tCtx.beginPath();
              tCtx.arc(0, bLen * 0.58, 2.2, 0, Math.PI * 2);
              tCtx.fill();
            }
            tCtx.restore();
          }
        }

        tCtx.strokeStyle = 'rgba(244, 196, 78, 0.58)';
        tCtx.lineWidth = 1.35;
        [
          [cx - 24, 104, cx + 22, 114, 10],
          [cx - 42, 148, cx + 40, 162, 14],
          [cx - 60, 194, cx + 58, 210, 16],
          [cx - 78, 242, cx + 76, 260, 18],
        ].forEach((sw) => {
          tCtx.beginPath();
          tCtx.moveTo(sw[0], sw[1]);
          tCtx.quadraticCurveTo(
            cx,
            Math.max(sw[1], sw[3]) + sw[4],
            sw[2],
            sw[3]
          );
          tCtx.stroke();
        });

        const gifts = [
          { x: cx - 54, y: 292, w: 30, h: 24, c0: '#7f1d1d', c1: '#450a0a', rib: '#f4c44e' },
          { x: cx - 18, y: 298, w: 26, h: 19, c0: '#b45309', c1: '#78350f', rib: '#fde68a' },
          { x: cx + 18, y: 290, w: 32, h: 26, c0: '#064e3b', c1: '#022c22', rib: '#f4c44e' },
        ];
        gifts.forEach((gf) => {
          const boxG = tCtx.createLinearGradient(
            gf.x,
            gf.y,
            gf.x + gf.w,
            gf.y + gf.h
          );
          boxG.addColorStop(0, gf.c0);
          boxG.addColorStop(1, gf.c1);
          tCtx.fillStyle = boxG;
          tCtx.fillRect(gf.x, gf.y, gf.w, gf.h);
          tCtx.strokeStyle = 'rgba(255, 226, 138, 0.24)';
          tCtx.lineWidth = 0.8;
          tCtx.strokeRect(gf.x, gf.y, gf.w, gf.h);
          tCtx.fillStyle = gf.rib;
          tCtx.fillRect(gf.x + gf.w * 0.5 - 1.6, gf.y, 3.2, gf.h);
          tCtx.fillRect(gf.x, gf.y + gf.h * 0.45 - 1.4, gf.w, 2.8);
          tCtx.beginPath();
          tCtx.ellipse(
            gf.x + gf.w * 0.5 - 4.2,
            gf.y - 1.5,
            4.2,
            2.2,
            -0.35,
            0,
            Math.PI * 2
          );
          tCtx.ellipse(
            gf.x + gf.w * 0.5 + 4.2,
            gf.y - 1.5,
            4.2,
            2.2,
            0.35,
            0,
            Math.PI * 2
          );
          tCtx.fill();
        });
      });

      treeLights = [];
      const palette = [
        { core: '#fffbeb', halo: 'rgba(255, 226, 138, 0.55)' },
        { core: '#fef3c7', halo: 'rgba(245, 158, 11, 0.45)' },
        { core: '#ffe4e6', halo: 'rgba(244, 63, 94, 0.42)' },
      ];
      const pts: Array<[number, number]> = [
        [-16, 94],
        [14, 102],
        [-28, 136],
        [2, 148],
        [30, 140],
        [-48, 184],
        [-14, 198],
        [20, 194],
        [48, 188],
        [-64, 232],
        [-26, 246],
        [10, 248],
        [42, 244],
        [66, 236],
        [-78, 274],
        [-34, 282],
        [28, 280],
        [74, 274],
      ];
      pts.forEach((pt, idx) => {
        const p = palette[idx % palette.length];
        treeLights.push({
          dx: pt[0],
          dy: pt[1] - 328,
          core: p.core,
          halo: p.halo,
          phase: idx * 0.85,
          r: idx % 3 === 0 ? 15 : 11,
        });
      });
    };

    const initParticles = () => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      const mob = w < 768;
      const snowCount = mob ? 52 : 98;
      snowflakes = [];
      for (let i = 0; i < snowCount; i++) {
        const bokeh = i % 10 === 0;
        const depth = bokeh ? 1.25 : 0.35 + Math.random() * 0.75;
        snowflakes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: bokeh ? 14 + Math.random() * 14 : 1.8 + depth * 3.0,
          depth,
          vx: 0,
          vy: 18 + depth * 34,
          baseVy: 18 + depth * 34,
          alpha: bokeh ? 0.055 + Math.random() * 0.055 : 0.28 + depth * 0.52,
          phase: Math.random() * Math.PI * 2,
          bokeh,
          temp: false,
        });
      }
      skyStars = [];
      const starCount = mob ? 14 : 26;
      for (let i = 0; i < starCount; i++) {
        skyStars.push({
          x: Math.random() * w,
          y: h * (0.04 + Math.random() * 0.44),
          r: 1.6 + Math.random() * 3.0,
          phase: Math.random() * Math.PI * 2,
        });
      }
      sleighTrail = [];
      sleighX = reducedMotionRef.current ? w * 0.46 : mob ? -195 : -295;
      sleighCycle = 0;
      shoutLastCycle = -1;
      shoutLife = reducedMotionRef.current ? 0.5 : 0;
    };

    const renderScene = (timeMs: number, dt: number) => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      const t = timeMs * 0.001;
      const mob = w < 768;
      const isReduced = reducedMotionRef.current;

      ctx.setTransform(seasonalDpr, 0, 0, seasonalDpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      if (bokehOverlay) {
        ctx.drawImage(bokehOverlay, 0, 0, w, h);
      }

      for (let i = 0; i < skyStars.length; i++) {
        const st = skyStars[i];
        const tw = isReduced
          ? 0.75
          : 0.22 + 0.78 * Math.max(0, Math.sin(t * 2.0 + st.phase));
        drawFlareStar(ctx, st.x, st.y, st.r * (1.1 + tw * 0.8), 0.72 * tw);
      }

      if (seasonalMoonSprite) {
        const mx = w * (mob ? 0.24 : 0.22);
        const my = h * (mob ? 0.14 : 0.16);
        const ms = mob ? 98 : 140;
        ctx.drawImage(seasonalMoonSprite, mx - ms * 0.5, my - ms * 0.5, ms, ms);
      }

      if (seasonalTreeSprite) {
        const treeScale = mob ? 0.54 : Math.min(0.95, h / 900);
        const treeBaseX = w * (mob ? 0.82 : 0.87);
        const treeBaseY = h * (mob ? 0.9 : 0.92);
        ctx.save();
        ctx.translate(treeBaseX, treeBaseY);
        ctx.scale(treeScale, treeScale);
        ctx.drawImage(seasonalTreeSprite, -140, -328, 280, 360);

        ctx.globalCompositeOperation = 'lighter';
        if (goldGlowSprite) {
          for (let i = 0; i < treeLights.length; i++) {
            const lg = treeLights[i];
            const tw = isReduced
              ? 0.75
              : 0.52 + 0.48 * Math.sin(t * 2.6 + lg.phase);
            ctx.globalAlpha = 0.28 + tw * 0.52;
            const s = lg.r * (0.9 + tw * 0.25);
            ctx.drawImage(goldGlowSprite, lg.dx - s, lg.dy - s, s * 2, s * 2);
            ctx.fillStyle = lg.core;
            ctx.beginPath();
            ctx.arc(lg.dx, lg.dy, 1.5, 0, Math.PI * 2);
            ctx.fill();
          }

          const starPulse = isReduced ? 1 : 1 + 0.12 * Math.sin(t * 2.8);
          ctx.globalAlpha = 0.75;
          ctx.drawImage(
            goldGlowSprite,
            -30 * starPulse,
            -284 - 30 * starPulse,
            60 * starPulse,
            60 * starPulse
          );
          ctx.globalAlpha = 0.42;
          const flareGrad = ctx.createLinearGradient(
            -46 * starPulse,
            -284,
            46 * starPulse,
            -284
          );
          flareGrad.addColorStop(0, 'rgba(255, 248, 220, 0)');
          flareGrad.addColorStop(0.5, 'rgba(255, 248, 220, 0.95)');
          flareGrad.addColorStop(1, 'rgba(255, 248, 220, 0)');
          ctx.fillStyle = flareGrad;
          ctx.fillRect(-46 * starPulse, -284.7, 92 * starPulse, 1.4);
        }
        drawFlareStar(
          ctx,
          0,
          -284,
          15 * (isReduced ? 1 : 1 + 0.1 * Math.sin(t * 2.8)),
          0.96
        );
        ctx.restore();
      }

      const sScale = mob ? 0.68 : 1.12;
      if (!isReduced) {
        sleighBoost = Math.max(0, sleighBoost - dt * 1.4);
        const speed = (mob ? 82 : 116) * (1 + sleighBoost * 1.75);
        sleighX += speed * dt;
        if (sleighX > w + 160) {
          sleighX = mob ? -210 : -320;
          sleighTrail = [];
          sleighCycle++;
        }
      }

      const skyBaseY = h * (mob ? 0.21 : 0.19);
      const skyAmp = mob ? 14 : 24;
      const sleighY = skyBaseY + Math.sin(sleighX * 0.0052) * skyAmp;
      const slope = Math.cos(sleighX * 0.0052) * skyAmp * 0.0052;
      const tiltRad = Math.atan2(slope, 1);

      if (!isReduced) {
        if (
          shoutLastCycle !== sleighCycle &&
          sleighX > w * 0.24 &&
          sleighX < w * 0.65
        ) {
          shoutLastCycle = sleighCycle;
          shoutLife = 1;
        }

        if (Math.random() < 0.85) {
          sleighTrail.push({
            x: sleighX - 42 * sScale + (Math.random() - 0.5) * 8,
            y: sleighY + 11 * sScale + (Math.random() - 0.5) * 6,
            vx: -24 - Math.random() * 26,
            vy: (Math.random() - 0.5) * 14,
            life: 1,
            r: 4.5 + Math.random() * 6.5,
          });
        }
        if (goldGlowSprite) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (let i = sleighTrail.length - 1; i >= 0; i--) {
            const p = sleighTrail[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt * 1.05;
            if (p.life <= 0) {
              sleighTrail.splice(i, 1);
              continue;
            }
            const sz = p.r * (0.4 + p.life * 0.8);
            ctx.globalAlpha = p.life * p.life * 0.65;
            ctx.drawImage(goldGlowSprite, p.x - sz, p.y - sz, sz * 2, sz * 2);
          }
          ctx.restore();
        }
      }

      drawSleighTeam(
        ctx,
        sleighX,
        sleighY,
        tiltRad,
        sScale,
        isReduced ? 0.5 : t,
        sleighBoost,
        goldGlowSprite
      );

      if (shoutLife > 0.01) {
        if (!isReduced) {
          shoutLife = Math.max(0, shoutLife - dt * 0.42);
        }
        const fade = Math.sin(shoutLife * Math.PI);
        const drift = isReduced ? 10 : (1 - shoutLife) * (mob ? 18 : 26);
        const tx = clamp(sleighX - 22 * sScale, 28, w - 125);
        const ty = sleighY - 46 * sScale - drift;
        ctx.save();
        ctx.font = `italic 700 ${mob ? 13 : 18}px 'Playfair Display', Georgia, serif`;
        if (goldGlowSprite) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = fade * 0.25;
          ctx.drawImage(goldGlowSprite, tx - 14, ty - 28, 108, 42);
        }
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = fade * 0.94;
        ctx.fillStyle = '#fff3c4';
        ctx.fillText('Ho Ho Ho!', tx, ty);
        ctx.restore();
      }

      const snowRadius = mob ? 115 : 175;
      if (snowSoftSprite) {
        if (!isReduced) {
          mouseCurrentX = lerp(mouseCurrentX, mouseTargetX, 1 - Math.exp(-6 * dt));
        }
        for (let i = snowflakes.length - 1; i >= 0; i--) {
          const sf = snowflakes[i];
          if (!isReduced) {
            let windX =
              Math.sin(t * 1.15 + sf.phase) * (14 * sf.depth) +
              mouseCurrentX * (22 * sf.depth);
            if (pointerActive) {
              const dx = sf.x - pointerX;
              const dy = sf.y - pointerY;
              const d = Math.hypot(dx, dy);
              if (d < snowRadius && d > 0.5) {
                const f = 1 - d / snowRadius;
                windX +=
                  (dx / d) * f * 105 +
                  clamp(pointerVX * 0.18, -75, 75) * f;
                sf.vy = lerp(
                  sf.vy,
                  sf.baseVy + (dy / d) * f * 75,
                  1 - Math.exp(-6 * dt)
                );
              } else {
                sf.vy = lerp(sf.vy, sf.baseVy, 1 - Math.exp(-3 * dt));
              }
            } else {
              sf.vy = lerp(sf.vy, sf.baseVy, 1 - Math.exp(-3 * dt));
            }
            sf.vx = lerp(sf.vx, windX, 1 - Math.exp(-4.5 * dt));
            sf.x += sf.vx * dt;
            sf.y += sf.vy * dt;

            if (sf.temp && (sf.y > h + 24 || sf.x < -30 || sf.x > w + 30)) {
              snowflakes.splice(i, 1);
              continue;
            }
            if (sf.y > h + 24) {
              sf.y = -24;
              sf.x = Math.random() * w;
            }
            if (sf.x < -28) sf.x = w + 28;
            if (sf.x > w + 28) sf.x = -28;
          }

          ctx.globalAlpha = sf.alpha;
          ctx.drawImage(
            snowSoftSprite,
            sf.x - sf.r,
            sf.y - sf.r,
            sf.r * 2,
            sf.r * 2
          );
        }
        ctx.globalAlpha = 1;
      }
    };

    const resizeCanvas = () => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      seasonalDpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * seasonalDpr);
      canvas.height = Math.round(h * seasonalDpr);
      buildSprites();
      if (reducedMotionRef.current) {
        sleighX = w * 0.46;
        renderScene(0, 0);
      }
    };

    spawnBurstRef.current = (cx: number, cy: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 35 + Math.random() * 125;
        snowflakes.push({
          x: cx,
          y: cy,
          r: 2.2 + Math.random() * 4.0,
          depth: 0.7 + Math.random() * 0.5,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 30,
          baseVy: 26 + Math.random() * 38,
          alpha: 0.85,
          phase: Math.random() * Math.PI * 2,
          bokeh: Math.random() > 0.78,
          temp: true,
        });
      }
      if (snowflakes.length > 180) {
        snowflakes.splice(0, snowflakes.length - 180);
      }
    };

    boostSleighRef.current = () => {
      sleighBoost = 1;
      shoutLife = 1;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || reducedMotionRef.current) return;
      const w = Math.max(1, window.innerWidth);
      pointerVX = (e.clientX - pointerX) * 60;
      pointerX = e.clientX;
      pointerY = e.clientY;
      pointerActive = true;
      mouseTargetX = (e.clientX / w) * 2 - 1;
    };

    const handleMouseLeave = () => {
      pointerActive = false;
    };

    resizeCanvas();
    initParticles();

    if (reducedMotionRef.current) {
      canvas.style.opacity = '1';
      renderScene(0, 0);
    } else {
      canvas.style.opacity = '0';
      fadeRafId = requestAnimationFrame(() => {
        canvas.style.opacity = '1';
      });
      const tick = (now: number) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
        lastTime = now;
        renderScene(now, dt);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(fadeRafId);
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      spawnBurstRef.current = null;
      boostSleighRef.current = null;
      snowflakes = [];
      sleighTrail = [];
      skyStars = [];
      treeLights = [];
      seasonalTreeSprite = null;
      seasonalMoonSprite = null;
      snowSoftSprite = null;
      goldGlowSprite = null;
      bokehOverlay = null;
    };
  }, [active]);

  if (!active) return null;

  return (
    <>
      <canvas
        ref={canvasRef}
        className="holiday-easter-canvas"
        aria-hidden="true"
      />
      <button
        type="button"
        aria-label="Close holiday overlay"
        className="holiday-exit-badge"
        onClick={(e) => {
          e.stopPropagation();
          setActive(false);
        }}
      >
        <span aria-hidden="true">❄</span>
        <span>Exit</span>
        <span aria-hidden="true" className="holiday-exit-x">
          ×
        </span>
      </button>
    </>
  );
}
