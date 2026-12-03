'use client';

import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import * as THREE from 'three';
import type { IeeeWeekSceneState } from '@/data/ieee-week';

export interface SeigaihaWebGLHandle {
  renderFrame: (timeSec: number) => void;
}

export interface SeigaihaWebGLCanvasProps {
  sceneStateRef: React.MutableRefObject<IeeeWeekSceneState>;
  reducedMotion: boolean;
  introDone: boolean;
  onContextLostChange?: (lost: boolean) => void;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

function createEmberTexture(): THREE.CanvasTexture | null {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.85)');
  grad.addColorStop(0.7, 'rgba(255, 255, 255, 0.25)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createCloudPuffTexture(seed: number): THREE.CanvasTexture | null {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const puffs = [
    { x: 128, y: 84, rx: 72, ry: 42 },
    { x: 76, y: 92, rx: 50, ry: 34 },
    { x: 180, y: 92, rx: 52, ry: 35 },
    { x: 105, y: 66, rx: 46, ry: 32 },
    { x: 152, y: 68, rx: 44, ry: 30 },
  ];

  ctx.save();
  for (let i = 0; i < puffs.length; i++) {
    const puff = puffs[i];
    const jx = Math.sin(seed * 3.1 + i * 1.7) * 6;
    const jy = Math.cos(seed * 2.3 + i * 2.1) * 4;
    const grad = ctx.createRadialGradient(
      puff.x + jx,
      puff.y + jy,
      4,
      puff.x + jx,
      puff.y + jy,
      puff.rx
    );
    grad.addColorStop(0, 'rgba(28, 81, 53, 0.56)');
    grad.addColorStop(0.62, 'rgba(28, 81, 53, 0.28)');
    grad.addColorStop(0.86, 'rgba(246, 179, 43, 0.34)');
    grad.addColorStop(1, 'rgba(246, 179, 43, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(puff.x + jx, puff.y + jy, puff.rx, puff.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createDiamondTexture(): THREE.CanvasTexture | null {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.translate(32, 32);
  ctx.rotate(Math.PI / 4);
  const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.5, 'rgba(246, 179, 43, 0.85)');
  grad.addColorStop(1, 'rgba(144, 81, 1, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(-14, -14, 28, 28);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

const SEIGAIHA_VERTEX_SHADER = /* glsl */ `
  varying vec3 vDir;
  varying vec2 vScreenUv;
  void main() {
    vDir = normalize(position);
    vec4 clipPos = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    vScreenUv = (clipPos.xy / max(clipPos.w, 0.0001)) * 0.5 + 0.5;
    gl_Position = clipPos;
  }
`;

const SEIGAIHA_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uProgress;
  uniform vec2 uMouse;
  uniform float uHover;
  uniform float uVelocity;
  varying vec3 vDir;
  varying vec2 vScreenUv;

  float seigaihaLayer(vec2 tile) {
    vec2 centers[4];
    centers[0] = vec2(0.5, 1.0);
    centers[1] = vec2(0.0, 0.5);
    centers[2] = vec2(1.0, 0.5);
    centers[3] = vec2(0.5, 0.0);

    float arcs = 0.0;
    for (int i = 0; i < 4; i++) {
      float d = length((tile - centers[i]) * vec2(2.0, 1.0));
      if (d <= 1.0) {
        float ring = smoothstep(0.86, 0.96, cos(d * 25.13274));
        float edge = smoothstep(1.0, 0.94, d) * smoothstep(0.05, 0.14, d);
        arcs = ring * edge;
      }
    }
    return arcs;
  }

  void main() {
    float lon = atan(vDir.x, -vDir.z);
    float lat = asin(clamp(vDir.y, -1.0, 1.0));
    vec2 uv = vec2(lon * 14.0 + uProgress * 1.8, lat * 14.0 + uTime * 0.015);
    vec2 tile = fract(uv * vec2(1.0, 2.0));

    // 6-page ombré stops (0.0, 0.2, 0.4, 0.6, 0.8, 1.0)
    vec3 p0Top = vec3(0.329, 0.008, 0.157); // #540228 Deep Wine-Crimson
    vec3 p0Bot = vec3(0.231, 0.004, 0.106); // #3b011b

    vec3 p1Top = vec3(0.408, 0.027, 0.212); // #680736 Royal Plum-Burgundy
    vec3 p1Bot = vec3(0.271, 0.012, 0.137); // #450323

    vec3 p2Top = vec3(0.086, 0.294, 0.188); // #164b30 Deep Forest-Emerald
    vec3 p2Bot = vec3(0.043, 0.161, 0.102); // #0b291a

    vec3 p3Top = vec3(0.490, 0.255, 0.031); // #7d4108 Burnished Amber-Bronze
    vec3 p3Bot = vec3(0.290, 0.133, 0.012); // #4a2203

    vec3 p4Top = vec3(0.149, 0.082, 0.278); // #261547 Midnight Indigo-Plum
    vec3 p4Bot = vec3(0.075, 0.035, 0.149); // #130926

    vec3 p5Top = vec3(0.259, 0.008, 0.125); // #420220 Velvet Crimson-Noir
    vec3 p5Bot = vec3(0.133, 0.004, 0.063); // #220110

    vec3 gold = vec3(0.965, 0.702, 0.169);  // #F6B32B Sunflower Gold

    float p = clamp(uProgress, 0.0, 1.0);
    vec3 topColor = p0Top;
    topColor = mix(topColor, p1Top, smoothstep(0.0, 0.2, p));
    topColor = mix(topColor, p2Top, smoothstep(0.2, 0.4, p));
    topColor = mix(topColor, p3Top, smoothstep(0.4, 0.6, p));
    topColor = mix(topColor, p4Top, smoothstep(0.6, 0.8, p));
    topColor = mix(topColor, p5Top, smoothstep(0.8, 1.0, p));

    vec3 bottomColor = p0Bot;
    bottomColor = mix(bottomColor, p1Bot, smoothstep(0.0, 0.2, p));
    bottomColor = mix(bottomColor, p2Bot, smoothstep(0.2, 0.4, p));
    bottomColor = mix(bottomColor, p3Bot, smoothstep(0.4, 0.6, p));
    bottomColor = mix(bottomColor, p4Bot, smoothstep(0.6, 0.8, p));
    bottomColor = mix(bottomColor, p5Bot, smoothstep(0.8, 1.0, p));

    // Smooth vertical + subtle radial ombré blend across screen
    float ombreY = clamp(vScreenUv.y, 0.0, 1.0);
    float radialCenter = 1.0 - clamp(length(vScreenUv - vec2(0.5, 0.45)) * 1.15, 0.0, 1.0);
    vec3 col = mix(bottomColor, topColor, smoothstep(0.05, 0.95, ombreY));
    col = mix(col, topColor * 1.14, radialCenter * 0.22);

    float mist = sin(lon * 2.0 + uTime * 0.12) * cos(lat * 3.0 - uProgress * 2.5);
    float mistMask = smoothstep(-0.25, 0.85, mist) * 0.18;
    col = mix(col, topColor * 1.18, mistMask);

    // Harmonious seigaiha arc tinting so concentric arcs stay crisp on every page color
    float rings = seigaihaLayer(tile);
    vec3 arcLuminous = topColor * 1.52 + vec3(0.075, 0.045, 0.055);
    vec3 arcGoldTint = mix(arcLuminous, gold, 0.22);
    vec3 arcCol = mix(arcLuminous, arcGoldTint, 0.45 + 0.35 * sin(lat * 2.5 + uTime * 0.14));
    col = mix(col, arcCol, rings * 0.60);

    // Delicate gold/warm rim highlight only on hover or transition wave motion
    float hoverProx = exp(-length(vec2(lon * 0.6, lat) - uMouse * vec2(0.8, 0.45)) * 2.6);
    float motionRim = clamp(hoverProx * uHover * 0.65 + uVelocity * 0.75, 0.0, 1.0);
    col += gold * rings * motionRim * 0.22;

    float horizonGlow = exp(-abs(vDir.y) * 3.2) * 0.09;
    col += arcLuminous * horizonGlow;

    float vignette = smoothstep(1.22, 0.25, abs(vDir.y));
    col *= mix(0.80, 1.0, vignette);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export const SeigaihaWebGLCanvas = forwardRef<
  SeigaihaWebGLHandle,
  SeigaihaWebGLCanvasProps
>(function SeigaihaWebGLCanvas(
  { sceneStateRef, reducedMotion, introDone, onContextLostChange },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderFnRef = useRef<((timeSec: number) => void) | null>(null);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const introDoneRef = useRef<boolean>(introDone);
  const contextLostCallbackRef = useRef(onContextLostChange);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    introDoneRef.current = introDone;
  }, [introDone]);

  useEffect(() => {
    contextLostCallbackRef.current = onContextLostChange;
  }, [onContextLostChange]);

  useImperativeHandle(
    ref,
    () => ({
      renderFrame: (timeSec: number) => {
        renderFnRef.current?.(timeSec);
      },
    }),
    []
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      contextLostCallbackRef.current?.(true);
      return;
    }

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    const initialWidth = Math.max(1, canvas.clientWidth || window.innerWidth);
    const initialHeight = Math.max(1, canvas.clientHeight || window.innerHeight);
    const isMobileViewport = initialWidth < 640;

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, isMobileViewport ? 1.25 : 1.5)
    );
    renderer.setSize(initialWidth, initialHeight, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x540228);
    scene.fog = new THREE.FogExp2(0x540228, 0.014);

    const camera = new THREE.PerspectiveCamera(
      52,
      initialWidth / initialHeight,
      0.1,
      260
    );

    const seigaihaUniforms = {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uHover: { value: 0 },
      uVelocity: { value: 0 },
    };

    const seigaihaMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: seigaihaUniforms,
      vertexShader: SEIGAIHA_VERTEX_SHADER,
      fragmentShader: SEIGAIHA_FRAGMENT_SHADER,
    });
    const skyGeo = new THREE.SphereGeometry(140, 32, 24);
    geometries.push(skyGeo);
    materials.push(seigaihaMat);

    const skySphere = new THREE.Mesh(skyGeo, seigaihaMat);
    scene.add(skySphere);

    const EMBER_COUNT = isMobileViewport ? 70 : 140;
    const emberPositions = new Float32Array(EMBER_COUNT * 3);
    const emberBasePositions = new Float32Array(EMBER_COUNT * 3);
    const emberColors = new Float32Array(EMBER_COUNT * 3);
    const emberPhases = new Float32Array(EMBER_COUNT);

    const goldBright = new THREE.Color(0xf6b32b);
    const goldWarm = new THREE.Color(0x905101);
    const emeraldLuminous = new THREE.Color(0x2d7a50);
    const emeraldDeep = new THREE.Color(0x1c5135);
    const scratchColor = new THREE.Color();

    for (let i = 0; i < EMBER_COUNT; i++) {
      const x = (Math.random() - 0.5) * 52;
      const y = (Math.random() - 0.5) * 32;
      const z = lerp(46, -42, Math.random());

      emberPositions[i * 3] = x;
      emberPositions[i * 3 + 1] = y;
      emberPositions[i * 3 + 2] = z;

      emberBasePositions[i * 3] = x;
      emberBasePositions[i * 3 + 1] = y;
      emberBasePositions[i * 3 + 2] = z;

      emberPhases[i] = Math.random() * Math.PI * 2;

      const roll = Math.random();
      if (roll < 0.45) {
        scratchColor.copy(goldBright);
      } else if (roll < 0.72) {
        scratchColor.copy(goldWarm);
      } else if (roll < 0.9) {
        scratchColor.copy(emeraldLuminous);
      } else {
        scratchColor.copy(emeraldDeep);
      }
      emberColors[i * 3] = scratchColor.r;
      emberColors[i * 3 + 1] = scratchColor.g;
      emberColors[i * 3 + 2] = scratchColor.b;
    }

    const emberGeo = new THREE.BufferGeometry();
    emberGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(emberPositions, 3)
    );
    emberGeo.setAttribute('color', new THREE.BufferAttribute(emberColors, 3));
    geometries.push(emberGeo);

    const emberTexture = createEmberTexture();
    if (emberTexture) textures.push(emberTexture);

    const emberMat = new THREE.PointsMaterial({
      size: 0.32,
      map: emberTexture ?? undefined,
      vertexColors: true,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    materials.push(emberMat);

    const emberPoints = new THREE.Points(emberGeo, emberMat);
    scene.add(emberPoints);

    const CLOUD_COUNT = 10;
    const cloudGroup = new THREE.Group();
    const cloudGeo = new THREE.PlaneGeometry(11.5, 7.2);
    geometries.push(cloudGeo);

    interface CloudEntry {
      mesh: THREE.Mesh;
      baseY: number;
      phase: number;
      ampY: number;
    }
    const cloudEntries: CloudEntry[] = [];

    for (let i = 0; i < CLOUD_COUNT; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const offsetX = side * (8.5 + (i % 4) * 2.9);
      const offsetY = ((i % 4) - 1.5) * 2.2;
      const posZ = lerp(30, -30, i / (CLOUD_COUNT - 1));

      const cloudTex = createCloudPuffTexture(i + 1);
      if (cloudTex) textures.push(cloudTex);

      const cloudMat = new THREE.MeshBasicMaterial({
        map: cloudTex ?? undefined,
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
      });
      materials.push(cloudMat);

      const mesh = new THREE.Mesh(cloudGeo, cloudMat);
      mesh.position.set(offsetX, offsetY, posZ);
      cloudGroup.add(mesh);

      cloudEntries.push({
        mesh,
        baseY: offsetY,
        phase: i * 0.9,
        ampY: 0.32 + (i % 3) * 0.14,
      });
    }
    scene.add(cloudGroup);

    const RING_DEPTHS = [28, 8, -12, -28] as const;
    const ringGroup = new THREE.Group();
    const diamondTex = createDiamondTexture();
    if (diamondTex) textures.push(diamondTex);

    const outerRingMat = new THREE.MeshBasicMaterial({
      color: 0xf6b32b,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    });
    const innerRingMat = new THREE.MeshBasicMaterial({
      color: 0x1c5135,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    });
    materials.push(outerRingMat, innerRingMat);

    interface PortalRingEntry {
      outer: THREE.Mesh;
      inner: THREE.Mesh;
      speed: number;
    }
    const portalRings: PortalRingEntry[] = [];

    for (let i = 0; i < RING_DEPTHS.length; i++) {
      const holder = new THREE.Group();
      holder.position.set(0, 0, RING_DEPTHS[i]);

      const radius = 8.6 + (i % 2) * 0.95;
      const outerGeo = new THREE.TorusGeometry(radius, 0.028, 10, 72);
      const innerGeo = new THREE.TorusGeometry(radius - 0.68, 0.016, 8, 56);
      geometries.push(outerGeo, innerGeo);

      const outer = new THREE.Mesh(outerGeo, outerRingMat);
      const inner = new THREE.Mesh(innerGeo, innerRingMat);
      holder.add(outer, inner);

      for (let d = 0; d < 4; d++) {
        const ang = (d * Math.PI) / 2 + Math.PI / 4;
        const spriteMat = new THREE.SpriteMaterial({
          map: diamondTex ?? undefined,
          color: 0xf6b32b,
          transparent: true,
          opacity: 0.62,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        materials.push(spriteMat);

        const sprite = new THREE.Sprite(spriteMat);
        sprite.position.set(Math.cos(ang) * radius, Math.sin(ang) * radius, 0);
        sprite.scale.set(0.6, 0.6, 0.6);
        holder.add(sprite);
      }

      ringGroup.add(holder);
      portalRings.push({
        outer,
        inner,
        speed: (i % 2 === 0 ? 1 : -1) * 0.075,
      });
    }
    scene.add(ringGroup);

    let isContextLost = false;
    let smoothMouseX = 0;
    let smoothMouseY = 0;
    let smoothProgress = clamp(sceneStateRef.current.pageProgress, 0, 1);
    let smoothVelocity = 0;
    let introArrival = reducedMotionRef.current || introDoneRef.current ? 1 : 0;
    let introArrivalStartSec: number | null =
      reducedMotionRef.current || introDoneRef.current ? 0 : null;

    const moodColors = [
      new THREE.Color(0x470121), // 0.00 Presents: Deep Wine-Crimson
      new THREE.Color(0x57052d), // 0.20 Gate: Royal Plum-Burgundy
      new THREE.Color(0x113a25), // 0.40 Manifesto: Deep Forest-Emerald
      new THREE.Color(0x633105), // 0.60 IEEE SB: Burnished Amber-Bronze
      new THREE.Color(0x1c0f36), // 0.80 Collaborations: Midnight Indigo-Plum
      new THREE.Color(0x320118), // 1.00 Invocation: Velvet Crimson-Noir
    ];
    const activeMoodColor = new THREE.Color(0x470121);

    const renderFrame = (timeSec: number): void => {
      if (!renderer || isContextLost) return;

      const { pageProgress, mouseX, mouseY } = sceneStateRef.current;
      const targetProgress = clamp(pageProgress, 0, 1);
      const isReduced = reducedMotionRef.current;

      if (isReduced) {
        introArrival = 1;
      } else if (introDoneRef.current) {
        if (introArrivalStartSec === null) {
          introArrivalStartSec = timeSec;
        }
        const elapsed = Math.max(0, timeSec - introArrivalStartSec);
        const linear = clamp(elapsed / 1.45, 0, 1);
        introArrival = 1 - Math.pow(1 - linear, 3);
      } else {
        introArrival = 0;
      }

      if (isReduced || Math.abs(targetProgress - smoothProgress) < 0.0004) {
        smoothProgress = targetProgress;
      } else {
        smoothProgress += (targetProgress - smoothProgress) * 0.075;
      }

      const rawVelocity = isReduced
        ? 0
        : clamp(Math.abs(targetProgress - smoothProgress) * 6.5, 0, 1.2);
      smoothVelocity += (rawVelocity - smoothVelocity) * 0.09;

      if (isReduced) {
        smoothMouseX = 0;
        smoothMouseY = 0;
      } else {
        smoothMouseX += (clamp(mouseX, -1, 1) - smoothMouseX) * 0.045;
        smoothMouseY += (clamp(mouseY, -1, 1) - smoothMouseY) * 0.045;
      }

      const parallaxScale = isReduced ? 0 : introArrival;
      const isCompactAspect = camera.aspect < 0.85;
      const parallaxAmpX = isCompactAspect ? 0.9 : 1.7;
      const arrivalZOffset = isReduced ? 0 : (1 - introArrival) * 14;
      const baseZ = lerp(42, -32, smoothProgress) + arrivalZOffset;
      const camX = smoothMouseX * parallaxAmpX * parallaxScale;
      const camY = smoothMouseY * 1.15 * parallaxScale;

      camera.fov = isReduced
        ? 52
        : 52 + (1 - introArrival) * 6 + smoothVelocity * 5.2;
      camera.updateProjectionMatrix();
      camera.position.set(camX, camY, baseZ);
      camera.lookAt(camX * 0.25, camY * 0.25, baseZ - 26);
      camera.rotation.z = isReduced
        ? 0
        : smoothMouseX * -0.018 + Math.sin(smoothProgress * Math.PI * 3) * 0.024;

      skySphere.position.copy(camera.position);
      seigaihaUniforms.uTime.value = isReduced ? 0 : timeSec * 0.65;
      seigaihaUniforms.uProgress.value = smoothProgress;
      seigaihaUniforms.uMouse.value.set(smoothMouseX, smoothMouseY);
      const mouseMag = Math.hypot(smoothMouseX, smoothMouseY);
      seigaihaUniforms.uHover.value =
        isReduced || mouseMag < 0.002 ? 0 : Math.min(1, mouseMag * 1.15);
      seigaihaUniforms.uVelocity.value = isReduced
        ? 0
        : clamp(smoothVelocity, 0, 1);

      // Sync fog & scene background subtly to current page mood across 6 stops (0..1)
      const scaledMood = clamp(smoothProgress, 0, 1) * 5;
      const moodIdx = Math.min(4, Math.floor(scaledMood));
      const moodFrac = scaledMood - moodIdx;
      activeMoodColor
        .copy(moodColors[moodIdx])
        .lerp(moodColors[moodIdx + 1], moodFrac);
      if (scene.background instanceof THREE.Color) {
        scene.background.copy(activeMoodColor);
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(activeMoodColor);
      }

      if (!isReduced) {
        const posAttr = emberGeo.getAttribute(
          'position'
        ) as THREE.BufferAttribute;
        const posArray = posAttr.array as Float32Array;
        const shimmerBoost = 1 + smoothVelocity * 1.3;
        for (let i = 0; i < EMBER_COUNT; i++) {
          const ph = emberPhases[i];
          posArray[i * 3] =
            emberBasePositions[i * 3] +
            Math.sin(timeSec * 0.25 + ph) * 0.32 * shimmerBoost;
          posArray[i * 3 + 1] =
            emberBasePositions[i * 3 + 1] +
            Math.cos(timeSec * 0.2 + ph) * 0.32 * shimmerBoost;
        }
        posAttr.needsUpdate = true;

        const cloudNarrowScale = isCompactAspect ? 0.62 : 1;
        for (let c = 0; c < cloudEntries.length; c++) {
          const cloud = cloudEntries[c];
          const side = c % 2 === 0 ? -1 : 1;
          const baseOffsetX = side * (8.5 + (c % 4) * 2.9);
          cloud.mesh.position.x = baseOffsetX * cloudNarrowScale;
          cloud.mesh.position.y =
            cloud.baseY + Math.sin(timeSec * 0.28 + cloud.phase) * cloud.ampY;
          cloud.mesh.quaternion.copy(camera.quaternion);
        }

        const ringBoostScale = 1 + smoothVelocity * 0.14;
        for (const ring of portalRings) {
          ring.outer.rotation.z =
            timeSec * ring.speed + smoothProgress * ring.speed * 4.5;
          ring.inner.rotation.z =
            -timeSec * ring.speed * 1.3 - smoothProgress * ring.speed * 5.2;
          ring.outer.scale.setScalar(ringBoostScale);
          ring.inner.scale.setScalar(ringBoostScale);
        }
        outerRingMat.opacity = 0.28 + smoothVelocity * 0.18;
        innerRingMat.opacity = 0.22 + smoothVelocity * 0.16;
      } else {
        camera.rotation.z = 0;
        outerRingMat.opacity = 0.28;
        innerRingMat.opacity = 0.22;
        for (const ring of portalRings) {
          ring.outer.scale.setScalar(1);
          ring.inner.scale.setScalar(1);
        }
        for (const cloud of cloudEntries) {
          cloud.mesh.position.y = cloud.baseY;
          cloud.mesh.quaternion.copy(camera.quaternion);
        }
      }

      renderer.render(scene, camera);
    };

    renderFnRef.current = renderFrame;

    const handleResize = (): void => {
      if (!renderer || !canvas) return;
      const w = Math.max(1, canvas.clientWidth || window.innerWidth);
      const h = Math.max(1, canvas.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(w, h, false);
      renderFrame(0);
    };

    const handleContextLost = (event: Event): void => {
      event.preventDefault();
      isContextLost = true;
      contextLostCallbackRef.current?.(true);
    };

    const handleContextRestored = (): void => {
      isContextLost = false;
      contextLostCallbackRef.current?.(false);
      renderFrame(0);
    };

    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);
    window.addEventListener('resize', handleResize, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(canvas);
    }

    renderFrame(0);

    return () => {
      renderFnRef.current = null;
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      window.removeEventListener('resize', handleResize);
      resizeObserver?.disconnect();

      for (const geo of geometries) {
        geo.dispose();
      }
      for (const mat of materials) {
        mat.dispose();
      }
      for (const tex of textures) {
        tex.dispose();
      }
      renderer?.dispose();
    };
  }, [sceneStateRef]);

  return <canvas id="webgl-canvas" ref={canvasRef} aria-hidden="true" />;
});

SeigaihaWebGLCanvas.displayName = 'SeigaihaWebGLCanvas';
