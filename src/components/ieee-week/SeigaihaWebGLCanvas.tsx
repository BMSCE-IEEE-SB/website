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
    grad.addColorStop(0, 'rgba(26, 92, 58, 0.56)');
    grad.addColorStop(0.62, 'rgba(26, 92, 58, 0.28)');
    grad.addColorStop(0.86, 'rgba(201, 162, 39, 0.34)');
    grad.addColorStop(1, 'rgba(201, 162, 39, 0)');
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
  grad.addColorStop(0, 'rgba(255, 248, 214, 1)');
  grad.addColorStop(0.5, 'rgba(229, 193, 88, 0.85)');
  grad.addColorStop(1, 'rgba(201, 162, 39, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(-14, -14, 28, 28);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

const SEIGAIHA_VERTEX_SHADER = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SEIGAIHA_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uProgress;
  varying vec3 vDir;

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
        float ring = smoothstep(0.84, 0.96, cos(d * 25.13274));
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

    vec3 maroon = vec3(0.239, 0.039, 0.157);
    vec3 maroonDeep = vec3(0.149, 0.020, 0.094);
    vec3 emerald = vec3(0.102, 0.361, 0.227);
    vec3 gold = vec3(0.788, 0.635, 0.153);

    float mist = sin(lon * 2.0 + uTime * 0.12) * cos(lat * 3.0 - uProgress * 2.5);
    float emeraldMask = smoothstep(-0.2, 0.85, mist) * 0.42;

    vec3 col = mix(maroonDeep, maroon, smoothstep(-0.6, 0.6, vDir.y));
    col = mix(col, emerald, emeraldMask);

    float rings = seigaihaLayer(tile);
    col += gold * rings * 0.09;

    float horizonGlow = exp(-abs(vDir.y) * 3.2) * 0.18;
    col += emerald * horizonGlow;

    float vignette = smoothstep(1.15, 0.25, abs(vDir.y));
    col *= mix(0.68, 1.0, vignette);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export const SeigaihaWebGLCanvas = forwardRef<
  SeigaihaWebGLHandle,
  SeigaihaWebGLCanvasProps
>(function SeigaihaWebGLCanvas(
  { sceneStateRef, reducedMotion, onContextLostChange },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderFnRef = useRef<((timeSec: number) => void) | null>(null);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const contextLostCallbackRef = useRef(onContextLostChange);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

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
    scene.background = new THREE.Color(0x3d0a28);
    scene.fog = new THREE.FogExp2(0x3d0a28, 0.014);

    const camera = new THREE.PerspectiveCamera(
      52,
      initialWidth / initialHeight,
      0.1,
      260
    );

    // 1. Camera-centered Seigaiha sky sphere
    const seigaihaUniforms = {
      uTime: { value: 0 },
      uProgress: { value: 0 },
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

    // 2. Gold-leaf & emerald embers (scaled down for mobile portrait GPUs)
    const EMBER_COUNT = isMobileViewport ? 550 : 1200;
    const emberPositions = new Float32Array(EMBER_COUNT * 3);
    const emberBasePositions = new Float32Array(EMBER_COUNT * 3);
    const emberColors = new Float32Array(EMBER_COUNT * 3);
    const emberPhases = new Float32Array(EMBER_COUNT);

    const goldBright = new THREE.Color(0xe5c158);
    const goldWarm = new THREE.Color(0xc9a227);
    const emeraldLuminous = new THREE.Color(0x3aa76d);
    const emeraldDeep = new THREE.Color(0x1a5c3a);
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
      size: 0.44,
      map: emberTexture ?? undefined,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    materials.push(emberMat);

    const emberPoints = new THREE.Points(emberGeo, emberMat);
    scene.add(emberPoints);

    // 3. 10 soft procedural ink-wash parallax clouds flanking x = ±(8..18)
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

    // 4. 4 large atmospheric portal rings positioned near each chapter depth
    const RING_DEPTHS = [28, 8, -12, -28] as const;
    const ringGroup = new THREE.Group();
    const diamondTex = createDiamondTexture();
    if (diamondTex) textures.push(diamondTex);

    const outerRingMat = new THREE.MeshBasicMaterial({
      color: 0xc9a227,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    });
    const innerRingMat = new THREE.MeshBasicMaterial({
      color: 0x3aa76d,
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
          color: 0xe5c158,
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
        speed: (i % 2 === 0 ? 1 : -1) * 0.14,
      });
    }
    scene.add(ringGroup);

    let isContextLost = false;
    let smoothMouseX = 0;
    let smoothMouseY = 0;
    let smoothProgress = clamp(sceneStateRef.current.pageProgress, 0, 1);
    let smoothVelocity = 0;

    const renderFrame = (timeSec: number): void => {
      if (!renderer || isContextLost) return;

      const { pageProgress, mouseX, mouseY } = sceneStateRef.current;
      const targetProgress = clamp(pageProgress, 0, 1);
      const isReduced = reducedMotionRef.current;

      if (isReduced || Math.abs(targetProgress - smoothProgress) < 0.0004) {
        smoothProgress = targetProgress;
      } else {
        smoothProgress += (targetProgress - smoothProgress) * 0.14;
      }

      const rawVelocity = isReduced
        ? 0
        : clamp(Math.abs(targetProgress - smoothProgress) * 7.5, 0, 1.4);
      smoothVelocity += (rawVelocity - smoothVelocity) * 0.16;

      if (isReduced) {
        smoothMouseX = 0;
        smoothMouseY = 0;
      } else {
        smoothMouseX += (clamp(mouseX, -1, 1) - smoothMouseX) * 0.08;
        smoothMouseY += (clamp(mouseY, -1, 1) - smoothMouseY) * 0.08;
      }

      const parallaxScale = isReduced ? 0 : 1;
      const isCompactAspect = camera.aspect < 0.85;
      const parallaxAmpX = isCompactAspect ? 0.9 : 1.7;
      const baseZ = lerp(42, -32, smoothProgress);
      const camX = smoothMouseX * parallaxAmpX * parallaxScale;
      const camY = smoothMouseY * 1.15 * parallaxScale;

      camera.fov = isReduced ? 52 : 52 + smoothVelocity * 5.2;
      camera.updateProjectionMatrix();
      camera.position.set(camX, camY, baseZ);
      camera.lookAt(camX * 0.25, camY * 0.25, baseZ - 26);
      camera.rotation.z = isReduced
        ? 0
        : smoothMouseX * -0.018 + Math.sin(smoothProgress * Math.PI * 3) * 0.024;

      skySphere.position.copy(camera.position);
      seigaihaUniforms.uTime.value = isReduced ? 0 : timeSec;
      seigaihaUniforms.uProgress.value = smoothProgress;

      if (!isReduced) {
        const posAttr = emberGeo.getAttribute(
          'position'
        ) as THREE.BufferAttribute;
        const posArray = posAttr.array as Float32Array;
        const shimmerBoost = 1 + smoothVelocity * 1.6;
        for (let i = 0; i < EMBER_COUNT; i++) {
          const ph = emberPhases[i];
          posArray[i * 3] =
            emberBasePositions[i * 3] +
            Math.sin(timeSec * 0.45 + ph) * 0.35 * shimmerBoost;
          posArray[i * 3 + 1] =
            emberBasePositions[i * 3 + 1] +
            Math.cos(timeSec * 0.35 + ph) * 0.35 * shimmerBoost;
        }
        posAttr.needsUpdate = true;

        const cloudNarrowScale = isCompactAspect ? 0.62 : 1;
        for (let c = 0; c < cloudEntries.length; c++) {
          const cloud = cloudEntries[c];
          const side = c % 2 === 0 ? -1 : 1;
          const baseOffsetX = side * (8.5 + (c % 4) * 2.9);
          cloud.mesh.position.x = baseOffsetX * cloudNarrowScale;
          cloud.mesh.position.y =
            cloud.baseY + Math.sin(timeSec * 0.5 + cloud.phase) * cloud.ampY;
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

    // Initial synchronous render on setup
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
      renderer = null;
    };
  }, [sceneStateRef]);

  return <canvas id="webgl-canvas" ref={canvasRef} aria-hidden="true" />;
});

SeigaihaWebGLCanvas.displayName = 'SeigaihaWebGLCanvas';
