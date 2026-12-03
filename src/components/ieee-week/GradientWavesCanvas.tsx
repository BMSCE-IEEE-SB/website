'use client';

import { useEffect, useRef } from 'react';

interface GradientWavesCanvasProps {
  scrollProgressRef: React.MutableRefObject<number>;
}

export default function GradientWavesCanvas({ scrollProgressRef }: GradientWavesCanvasProps) {
  const wavesCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const wordmarkWrapRef = useRef<HTMLDivElement | null>(null);

  // 1. Lush Silk Gradient Waves Background (WebGL2 + Canvas2D fallback)
  useEffect(() => {
    const wavesCanvas = wavesCanvasRef.current;
    if (!wavesCanvas) return;

    const wavesGl = wavesCanvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
    });

    let pointerNormX = 0;
    let pointerNormY = 0;
    let raf = 0;
    let wavesProg: WebGLProgram | null = null;
    let wavesQuadBuf: WebGLBuffer | null = null;
    let wavesResLoc: WebGLUniformLocation | null = null;
    let wavesTimeLoc: WebGLUniformLocation | null = null;
    let wavesPointerLoc: WebGLUniformLocation | null = null;
    let fallbackCtx: CanvasRenderingContext2D | null = null;

    if (wavesGl) {
      const wavesVS = `#version 300 es
        in vec2 a_pos;
        out vec2 v_uv;
        void main() {
          v_uv = a_pos * 0.5 + 0.5;
          gl_Position = vec4(a_pos, 0.0, 1.0);
        }
      `;
      const wavesFS = `#version 300 es
        precision highp float;
        in vec2 v_uv;
        out vec4 outColor;
        uniform vec2 u_res;
        uniform float u_time;
        uniform vec2 u_pointer;

        float hash(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }
        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          mat2 rot = mat2(0.82, 0.57, -0.57, 0.82);
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p = rot * p * 1.95;
            a *= 0.5;
          }
          return v;
        }
        void main() {
          vec2 uv = v_uv;
          float aspect = u_res.x / max(u_res.y, 1.0);
          vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
          p += u_pointer * vec2(-0.07, 0.05);

          float t = u_time * 0.22;
          float warpA = fbm(p * 1.45 + vec2(t * 0.45, -t * 0.25));
          float warpB = fbm(p * 2.15 + vec2(-t * 0.30, t * 0.38) + warpA * 0.9);

          float w1 = sin(p.x * 2.3 + p.y * 1.4 + t * 1.1 + warpA * 3.1);
          float w2 = sin(p.x * 3.4 - p.y * 2.1 - t * 0.85 + warpB * 2.6);
          float w3 = cos(p.x * 1.6 + p.y * 2.8 + t * 0.65 + (warpA - warpB) * 2.2);
          float silk = (w1 * 0.46 + w2 * 0.34 + w3 * 0.20) * 0.5 + 0.5;

          vec3 colDarkMaroon = vec3(0.110, 0.016, 0.051);
          vec3 colMaroon     = vec3(0.290, 0.043, 0.129);
          vec3 colBurgundy   = vec3(0.451, 0.090, 0.212);
          vec3 colEmerald    = vec3(0.043, 0.365, 0.231);
          vec3 colGold       = vec3(0.957, 0.769, 0.306);
          vec3 colGoldBright = vec3(1.000, 0.886, 0.541);

          vec3 col = mix(colDarkMaroon, colMaroon, smoothstep(0.08, 0.55, silk));
          col = mix(col, colBurgundy, smoothstep(0.42, 0.84, silk) * 0.88);

          float emeraldBand = smoothstep(0.15, 0.75, sin(p.x * 1.8 - p.y * 1.5 + t * 0.5 + warpA * 2.4) * 0.5 + 0.5);
          float emeraldCrest = smoothstep(0.45, 0.88, silk) * emeraldBand;
          col = mix(col, colEmerald, emeraldCrest * 0.78);

          float ridge1 = exp(-pow((w1 + 0.15) * 4.2, 2.0));
          float ridge2 = exp(-pow((w2 - 0.25) * 5.2, 2.0));
          float goldSheen = clamp(ridge1 * 0.55 + ridge2 * 0.45, 0.0, 1.0) * smoothstep(0.38, 0.92, silk);
          col += mix(colGold, colGoldBright, ridge2) * goldSheen * 0.48;

          float vig = smoothstep(1.15, 0.15, length(p));
          col *= mix(0.62, 1.08, vig);

          float grain = (hash(gl_FragCoord.xy + fract(u_time) * 60.0) - 0.5) * 0.025;
          col += grain;
          outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
        }
      `;

      const compile = (type: number, src: string) => {
        const s = wavesGl.createShader(type);
        if (!s) return null;
        wavesGl.shaderSource(s, src);
        wavesGl.compileShader(s);
        return wavesGl.getShaderParameter(s, wavesGl.COMPILE_STATUS) ? s : null;
      };
      const vs = compile(wavesGl.VERTEX_SHADER, wavesVS);
      const fs = compile(wavesGl.FRAGMENT_SHADER, wavesFS);
      if (vs && fs) {
        wavesProg = wavesGl.createProgram();
        if (wavesProg) {
          wavesGl.attachShader(wavesProg, vs);
          wavesGl.attachShader(wavesProg, fs);
          wavesGl.linkProgram(wavesProg);
          wavesQuadBuf = wavesGl.createBuffer();
          wavesGl.bindBuffer(wavesGl.ARRAY_BUFFER, wavesQuadBuf);
          wavesGl.bufferData(wavesGl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), wavesGl.STATIC_DRAW);
          wavesResLoc = wavesGl.getUniformLocation(wavesProg, 'u_res');
          wavesTimeLoc = wavesGl.getUniformLocation(wavesProg, 'u_time');
          wavesPointerLoc = wavesGl.getUniformLocation(wavesProg, 'u_pointer');
        }
      }
    } else {
      fallbackCtx = wavesCanvas.getContext('2d');
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      wavesCanvas.width = Math.floor(window.innerWidth * dpr);
      wavesCanvas.height = Math.floor(window.innerHeight * dpr);
    };

    const onPointerMove = (e: PointerEvent) => {
      pointerNormX = e.clientX / window.innerWidth - 0.5;
      pointerNormY = e.clientY / window.innerHeight - 0.5;
      document.documentElement.style.setProperty('--px', pointerNormX.toFixed(4));
      document.documentElement.style.setProperty('--py', pointerNormY.toFixed(4));
    };

    const render = (now: number) => {
      if (wavesGl && wavesProg) {
        wavesGl.viewport(0, 0, wavesCanvas.width, wavesCanvas.height);
        wavesGl.useProgram(wavesProg);
        wavesGl.bindBuffer(wavesGl.ARRAY_BUFFER, wavesQuadBuf);
        const posLoc = wavesGl.getAttribLocation(wavesProg, 'a_pos');
        wavesGl.enableVertexAttribArray(posLoc);
        wavesGl.vertexAttribPointer(posLoc, 2, wavesGl.FLOAT, false, 0, 0);
        wavesGl.uniform2f(wavesResLoc, wavesCanvas.width, wavesCanvas.height);
        wavesGl.uniform1f(wavesTimeLoc, now * 0.001);
        wavesGl.uniform2f(wavesPointerLoc, pointerNormX, pointerNormY);
        wavesGl.drawArrays(wavesGl.TRIANGLE_STRIP, 0, 4);
      } else if (fallbackCtx) {
        const w = wavesCanvas.width;
        const h = wavesCanvas.height;
        const grad = fallbackCtx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, '#1c040d');
        grad.addColorStop(0.5, '#4a0b21');
        grad.addColorStop(0.8, '#0b5d3b');
        grad.addColorStop(1, '#731736');
        fallbackCtx.fillStyle = grad;
        fallbackCtx.fillRect(0, 0, w, h);
      }
      raf = requestAnimationFrame(render);
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  // 2. WebGL2 Fluid Wordmark ("IEEE WEEK / 2 0 2 6") with scroll-linked dissolve
  useEffect(() => {
    const canvas = heroCanvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      powerPreference: 'high-performance',
    });
    if (!gl) return;

    const extFloat = gl.getExtension('EXT_color_buffer_float');
    const linearFilter = gl.getExtension('OES_texture_float_linear') ? gl.LINEAR : gl.NEAREST;

    const baseVS = `#version 300 es
      in vec2 a_pos;
      out vec2 v_uv;
      void main() {
        v_uv = a_pos * 0.5 + 0.5;
        gl_Position = vec4(a_pos, 0.0, 1.0);
      }
    `;
    const splatFS = `#version 300 es
      precision highp float;
      in vec2 v_uv;
      out vec4 outColor;
      uniform sampler2D u_target;
      uniform float u_aspect;
      uniform vec2 u_point;
      uniform vec3 u_value;
      uniform float u_radius;
      void main() {
        vec2 p = v_uv - u_point;
        p.x *= u_aspect;
        float splat = exp(-dot(p, p) / u_radius);
        vec3 base = texture(u_target, v_uv).xyz;
        outColor = vec4(base + splat * u_value, 1.0);
      }
    `;
    const advectFS = `#version 300 es
      precision highp float;
      in vec2 v_uv;
      out vec4 outColor;
      uniform sampler2D u_velocity;
      uniform sampler2D u_source;
      uniform vec2 u_texelSize;
      uniform float u_dt;
      uniform float u_dissipation;
      void main() {
        vec2 vel = texture(u_velocity, v_uv).xy;
        vec2 coord = v_uv - u_dt * vel * u_texelSize;
        vec4 result = texture(u_source, clamp(coord, 0.001, 0.999));
        outColor = vec4(result.xyz * u_dissipation, 1.0);
      }
    `;
    const divergenceFS = `#version 300 es
      precision highp float;
      in vec2 v_uv;
      out vec4 outColor;
      uniform sampler2D u_velocity;
      uniform vec2 u_texelSize;
      void main() {
        float L = texture(u_velocity, v_uv - vec2(u_texelSize.x, 0.0)).x;
        float R = texture(u_velocity, v_uv + vec2(u_texelSize.x, 0.0)).x;
        float T = texture(u_velocity, v_uv + vec2(0.0, u_texelSize.y)).y;
        float B = texture(u_velocity, v_uv - vec2(0.0, u_texelSize.y)).y;
        outColor = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
      }
    `;
    const pressureFS = `#version 300 es
      precision highp float;
      in vec2 v_uv;
      out vec4 outColor;
      uniform sampler2D u_pressure;
      uniform sampler2D u_divergence;
      uniform vec2 u_texelSize;
      void main() {
        float L = texture(u_pressure, v_uv - vec2(u_texelSize.x, 0.0)).x;
        float R = texture(u_pressure, v_uv + vec2(u_texelSize.x, 0.0)).x;
        float T = texture(u_pressure, v_uv + vec2(0.0, u_texelSize.y)).x;
        float B = texture(u_pressure, v_uv - vec2(0.0, u_texelSize.y)).x;
        float div = texture(u_divergence, v_uv).x;
        outColor = vec4((L + R + T + B - div) * 0.25, 0.0, 0.0, 1.0);
      }
    `;
    const gradSubtractFS = `#version 300 es
      precision highp float;
      in vec2 v_uv;
      out vec4 outColor;
      uniform sampler2D u_pressure;
      uniform sampler2D u_velocity;
      uniform vec2 u_texelSize;
      void main() {
        float L = texture(u_pressure, v_uv - vec2(u_texelSize.x, 0.0)).x;
        float R = texture(u_pressure, v_uv + vec2(u_texelSize.x, 0.0)).x;
        float T = texture(u_pressure, v_uv + vec2(0.0, u_texelSize.y)).x;
        float B = texture(u_pressure, v_uv - vec2(0.0, u_texelSize.y)).x;
        vec2 vel = texture(u_velocity, v_uv).xy - 0.5 * vec2(R - L, T - B);
        outColor = vec4(vel, 0.0, 1.0);
      }
    `;
    const displayFS = `#version 300 es
      precision highp float;
      in vec2 v_uv;
      out vec4 outColor;
      uniform vec2 u_res;
      uniform sampler2D u_velocity;
      uniform sampler2D u_disp;
      uniform sampler2D u_textTex;
      uniform float u_wordmarkAlpha;
      float bayer4(vec2 pos) {
        int x = int(mod(pos.x, 4.0));
        int y = int(mod(pos.y, 4.0));
        int idx = y * 4 + x;
        float m[16] = float[16](
           0.0,  8.0,  2.0, 10.0,
          12.0,  4.0, 14.0,  6.0,
           3.0, 11.0,  1.0,  9.0,
          15.0,  7.0, 13.0,  5.0
        );
        return (m[idx] + 0.5) / 16.0;
      }
      void main() {
        vec2 uv = v_uv;
        vec2 aspect = vec2(u_res.x / max(u_res.y, 1.0), 1.0);
        vec2 disp = texture(u_disp, uv).xy;
        vec2 vel = texture(u_velocity, uv).xy;
        float threshold = bayer4(floor(gl_FragCoord.xy / 3.0));

        float textAspect = 0.42;
        vec2 textUv = uv - disp * 0.11;
        vec2 tUv = vec2(textUv.x, (textUv.y - 0.5) / (textAspect * aspect.x) + 0.5);
        float textMask = 0.0;
        if (tUv.x >= 0.0 && tUv.x <= 1.0 && tUv.y >= 0.0 && tUv.y <= 1.0) {
          float rawAlpha = texture(u_textTex, tUv).a;
          float shear = length(disp) * 1.6;
          textMask = smoothstep(0.32 + shear * 0.15, 0.68, rawAlpha + (threshold - 0.5) * (0.14 + shear * 0.35));
        }

        vec3 colCream = vec3(0.969, 0.941, 0.863);
        vec3 colGold  = vec3(0.957, 0.769, 0.306);
        float velGlow = clamp(length(vel) * 0.04, 0.0, 0.38);
        vec3 wordCol  = mix(colCream, colGold, velGlow);
        float alpha   = clamp(textMask * u_wordmarkAlpha, 0.0, 1.0);
        outColor = vec4(wordCol * alpha, alpha);
      }
    `;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const createProgram = (fsSrc: string) => {
      const p = gl.createProgram()!;
      gl.attachShader(p, compile(gl.VERTEX_SHADER, baseVS)!);
      gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fsSrc)!);
      gl.linkProgram(p);
      return p;
    };

    const splatProg = createProgram(splatFS);
    const advectProg = createProgram(advectFS);
    const divProg = createProgram(divergenceFS);
    const pressProg = createProgram(pressureFS);
    const gradProg = createProgram(gradSubtractFS);
    const displayProg = createProgram(displayFS);

    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const blit = (targetFBO: WebGLFramebuffer | null, width: number, height: number) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, targetFBO);
      gl.viewport(0, 0, width, height);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const createFBO = (w: number, h: number) => {
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, linearFilter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, linearFilter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        extFloat ? gl.RGBA16F : gl.RGBA8,
        w,
        h,
        0,
        gl.RGBA,
        extFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
        null,
      );
      const fbo = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { tex, fbo, w, h };
    };

    const createDoubleFBO = (w: number, h: number) => {
      let f1 = createFBO(w, h);
      let f2 = createFBO(w, h);
      return {
        get read() { return f1; },
        get write() { return f2; },
        swap() { const tmp = f1; f1 = f2; f2 = tmp; },
      };
    };

    const SIM_W = 192;
    const SIM_H = 192;
    const velocity = createDoubleFBO(SIM_W, SIM_H);
    const disp = createDoubleFBO(SIM_W, SIM_H);
    const pressure = createDoubleFBO(SIM_W, SIM_H);
    const divergence = createFBO(SIM_W, SIM_H);

    const textCanvas = document.createElement('canvas');
    const textCtx = textCanvas.getContext('2d')!;
    const textTexture = gl.createTexture()!;

    const updateTextTexture = () => {
      const w = Math.max(512, Math.min(2048, window.innerWidth * window.devicePixelRatio));
      const h = Math.max(256, Math.min(1024, Math.round(w * 0.42)));
      textCanvas.width = w;
      textCanvas.height = h;
      textCtx.clearRect(0, 0, w, h);
      textCtx.fillStyle = '#ffffff';
      textCtx.strokeStyle = '#ffffff';
      textCtx.textAlign = 'center';
      textCtx.textBaseline = 'middle';

      let fontSize = w * 0.16;
      textCtx.font = `800 ${fontSize}px "Cinzel", serif`;
      const measured = textCtx.measureText('IEEE WEEK').width || 1;
      fontSize = fontSize * ((w * 0.76) / measured);
      textCtx.font = `800 ${fontSize}px "Cinzel", serif`;
      textCtx.fillText('IEEE WEEK', w / 2, h * 0.42);

      const subSize = Math.max(14, fontSize * 0.22);
      textCtx.font = `700 ${subSize}px "Space Grotesk", sans-serif`;
      const subText = '2  0  2  6';
      const subY = h * 0.74;
      textCtx.fillText(subText, w / 2, subY);

      const subWidth = textCtx.measureText(subText).width;
      const lineGap = subSize * 0.85;
      const lineLen = subSize * 2.2;
      textCtx.lineWidth = Math.max(1.5, subSize * 0.08);
      textCtx.beginPath();
      textCtx.moveTo(w / 2 - subWidth / 2 - lineGap - lineLen, subY);
      textCtx.lineTo(w / 2 - subWidth / 2 - lineGap, subY);
      textCtx.moveTo(w / 2 + subWidth / 2 + lineGap, subY);
      textCtx.lineTo(w / 2 + subWidth / 2 + lineGap + lineLen, subY);
      textCtx.stroke();

      gl.bindTexture(gl.TEXTURE_2D, textTexture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, textCanvas);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      updateTextTexture();
    };

    resize();
    window.addEventListener('resize', resize);
    document.fonts?.ready.then(updateTextTexture);

    let lastX: number | null = null;
    let lastY: number | null = null;
    const splatQueue: { x: number; y: number; dx: number; dy: number }[] = [];

    const onPointerMove = (e: PointerEvent) => {
      const x = e.clientX / window.innerWidth;
      const y = 1.0 - e.clientY / window.innerHeight;
      if (lastX !== null && lastY !== null && scrollProgressRef.current < 0.7) {
        const dx = (x - lastX) * 28.0;
        const dy = (y - lastY) * 28.0;
        if (Math.abs(dx) + Math.abs(dy) > 0.001) {
          splatQueue.push({ x, y, dx, dy });
        }
      }
      lastX = x;
      lastY = y;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const bindQuad = (prog: WebGLProgram) => {
      gl.useProgram(prog);
      const loc = gl.getAttribLocation(prog, 'a_pos');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    };

    const applySplat = (x: number, y: number, dx: number, dy: number) => {
      const aspect = canvas.width / Math.max(canvas.height, 1);
      bindQuad(splatProg);
      gl.uniform1f(gl.getUniformLocation(splatProg, 'u_aspect'), aspect);
      gl.uniform2f(gl.getUniformLocation(splatProg, 'u_point'), x, y);
      gl.uniform1f(gl.getUniformLocation(splatProg, 'u_radius'), 0.0045);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, velocity.read.tex);
      gl.uniform1i(gl.getUniformLocation(splatProg, 'u_target'), 0);
      gl.uniform3f(gl.getUniformLocation(splatProg, 'u_value'), dx, dy, 0.0);
      blit(velocity.write.fbo, SIM_W, SIM_H);
      velocity.swap();

      gl.bindTexture(gl.TEXTURE_2D, disp.read.tex);
      gl.uniform3f(gl.getUniformLocation(splatProg, 'u_value'), dx * 0.35, dy * 0.35, 0.0);
      blit(disp.write.fbo, SIM_W, SIM_H);
      disp.swap();
    };

    let lastTime = performance.now();
    let raf = 0;

    const render = (now: number) => {
      const dt = Math.min((now - lastTime) * 0.001, 0.033);
      lastTime = now;

      const p = scrollProgressRef.current;
      const heroOpacity = Math.min(Math.max(1 - p * 1.45, 0), 1);

      if (wordmarkWrapRef.current) {
        if (p <= 0.0005) {
          wordmarkWrapRef.current.style.opacity = '1';
          wordmarkWrapRef.current.style.transform = '';
          wordmarkWrapRef.current.style.filter = '';
        } else {
          wordmarkWrapRef.current.style.opacity = heroOpacity.toFixed(4);
          wordmarkWrapRef.current.style.transform = `translate3d(0, ${(-p * 34).toFixed(2)}px, 0) scale(${(1 - p * 0.08).toFixed(4)})`;
          wordmarkWrapRef.current.style.filter = `blur(${(p * 6).toFixed(2)}px)`;
        }
      }

      while (splatQueue.length > 0) {
        const s = splatQueue.shift()!;
        applySplat(s.x, s.y, s.dx, s.dy);
      }

      const texelX = 1.0 / SIM_W;
      const texelY = 1.0 / SIM_H;

      bindQuad(advectProg);
      gl.uniform2f(gl.getUniformLocation(advectProg, 'u_texelSize'), texelX, texelY);
      gl.uniform1f(gl.getUniformLocation(advectProg, 'u_dt'), dt * 18.0);
      gl.uniform1f(gl.getUniformLocation(advectProg, 'u_dissipation'), 0.975);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, velocity.read.tex);
      gl.uniform1i(gl.getUniformLocation(advectProg, 'u_velocity'), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, velocity.read.tex);
      gl.uniform1i(gl.getUniformLocation(advectProg, 'u_source'), 1);
      blit(velocity.write.fbo, SIM_W, SIM_H);
      velocity.swap();

      bindQuad(divProg);
      gl.uniform2f(gl.getUniformLocation(divProg, 'u_texelSize'), texelX, texelY);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, velocity.read.tex);
      gl.uniform1i(gl.getUniformLocation(divProg, 'u_velocity'), 0);
      blit(divergence.fbo, SIM_W, SIM_H);

      bindQuad(pressProg);
      gl.uniform2f(gl.getUniformLocation(pressProg, 'u_texelSize'), texelX, texelY);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, divergence.tex);
      gl.uniform1i(gl.getUniformLocation(pressProg, 'u_divergence'), 1);
      for (let i = 0; i < 12; i++) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, pressure.read.tex);
        gl.uniform1i(gl.getUniformLocation(pressProg, 'u_pressure'), 0);
        blit(pressure.write.fbo, SIM_W, SIM_H);
        pressure.swap();
      }

      bindQuad(gradProg);
      gl.uniform2f(gl.getUniformLocation(gradProg, 'u_texelSize'), texelX, texelY);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, pressure.read.tex);
      gl.uniform1i(gl.getUniformLocation(gradProg, 'u_pressure'), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, velocity.read.tex);
      gl.uniform1i(gl.getUniformLocation(gradProg, 'u_velocity'), 1);
      blit(velocity.write.fbo, SIM_W, SIM_H);
      velocity.swap();

      bindQuad(advectProg);
      gl.uniform2f(gl.getUniformLocation(advectProg, 'u_texelSize'), texelX, texelY);
      gl.uniform1f(gl.getUniformLocation(advectProg, 'u_dt'), dt * 18.0);
      gl.uniform1f(gl.getUniformLocation(advectProg, 'u_dissipation'), 0.965);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, velocity.read.tex);
      gl.uniform1i(gl.getUniformLocation(advectProg, 'u_velocity'), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, disp.read.tex);
      gl.uniform1i(gl.getUniformLocation(advectProg, 'u_source'), 1);
      blit(disp.write.fbo, SIM_W, SIM_H);
      disp.swap();

      bindQuad(displayProg);
      gl.uniform2f(gl.getUniformLocation(displayProg, 'u_res'), canvas.width, canvas.height);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, velocity.read.tex);
      gl.uniform1i(gl.getUniformLocation(displayProg, 'u_velocity'), 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, disp.read.tex);
      gl.uniform1i(gl.getUniformLocation(displayProg, 'u_disp'), 1);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, textTexture);
      gl.uniform1i(gl.getUniformLocation(displayProg, 'u_textTex'), 2);
      gl.uniform1f(gl.getUniformLocation(displayProg, 'u_wordmarkAlpha'), 1.0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [scrollProgressRef]);

  return (
    <>
      <div className="ieee-gradient-waves-wrapper" aria-hidden="true">
        <canvas ref={wavesCanvasRef} className="block h-full w-full" />
      </div>
      <div ref={wordmarkWrapRef} className="ieee-wordmark-wrapper" aria-hidden="true">
        <canvas ref={heroCanvasRef} className="block h-full w-full" />
      </div>
    </>
  );
}
