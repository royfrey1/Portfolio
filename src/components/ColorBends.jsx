'use client';

import { useEffect, useRef } from 'react';

// ColorBends de React Bits (https://reactbits.dev/components/color-bends, variante JS + Tailwind), portado a WebGL2 puro
// (sin `three`, como LightRays): un triángulo de pantalla completa y el MISMO fragment shader en GLSL ES 3.00.
// Diferencias con la versión de three:
//  - sin `three` (~140 kB gzip): un contexto WebGL2, un programa y un VAO vacío (el vértice sale de gl_VertexID);
//  - `vUv` se calcula en el vertex shader (pos * 0.5 + 0.5, igual que el plano 2×2 de three) y la salida es `out vec4`;
//  - alpha premultiplicado (`premultipliedAlpha: true`), canvas transparente, sin conversión sRGB (el ShaderMaterial de
//    three tampoco la aplicaba a un fragment propio);
//  - resolución de render reducida (`renderScale` × DPR efectivo ≤ 1; las bandas son suaves y el canvas se escala por CSS);
//  - el loop se cancela por completo fuera de pantalla (IntersectionObserver) o con la pestaña oculta, y al volver el
//    tiempo no salta (el primer cuadro no suma delta); con reduced-motion se dibuja UN cuadro estático;
//  - sin escuchas de puntero salvo que mouseInfluence o parallax sean > 0 (y solo con puntero fino);
//  - `onUnsupported`: avisa si no hay WebGL2, si el shader no compila o si se pierde el contexto.

const MAX_COLORS = 8;
const STATIC_TIME = 7; // reduced-motion: instante fijo del ciclo

const VERTEX = `#version 300 es
out vec2 vUv;
const vec2 corners[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() {
  vec2 pos = corners[gl_VertexID];
  vUv = pos * 0.5 + 0.5;
  gl_Position = vec4(pos, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
#define MAX_COLORS ${MAX_COLORS}
uniform vec2 uCanvas;
uniform float uTime;
uniform float uSpeed;
uniform vec2 uRot;
uniform int uColorCount;
uniform vec3 uColors[MAX_COLORS];
uniform int uTransparent;
uniform float uScale;
uniform float uFrequency;
uniform float uWarpStrength;
uniform vec2 uPointer; // en NDC [-1,1]
uniform float uMouseInfluence;
uniform float uParallax;
uniform float uNoise;
uniform int uIterations;
uniform float uIntensity;
uniform float uBandWidth;
in vec2 vUv;
out vec4 fragColor;

void main() {
  float t = uTime * uSpeed;
  vec2 p = vUv * 2.0 - 1.0;
  p += uPointer * uParallax * 0.1;
  vec2 rp = vec2(p.x * uRot.x - p.y * uRot.y, p.x * uRot.y + p.y * uRot.x);
  vec2 q = vec2(rp.x * (uCanvas.x / uCanvas.y), rp.y);
  q /= max(uScale, 0.0001);
  q /= 0.5 + 0.2 * dot(q, q);
  q += 0.2 * cos(t) - 7.56;
  vec2 shift = vec2(0.2 * cos(t) - 7.56);
  vec2 toward = (uPointer - rp);
  q += toward * uMouseInfluence * 0.2;

  for (int j = 0; j < 5; j++) {
    if (j >= uIterations - 1) break;
    vec2 rr = sin(1.5 * (q.yx * uFrequency) + 2.0 * cos(q * uFrequency));
    q += (rr - q) * 0.15;
    shift *= 0.85;
  }

  vec3 col = vec3(0.0);
  float a = 1.0;

  if (uColorCount > 0) {
    vec2 s = q;
    vec3 sumCol = vec3(0.0);
    float cover = 0.0;
    for (int i = 0; i < MAX_COLORS; ++i) {
      if (i >= uColorCount) break;
      s -= 0.01;
      vec2 r = sin(1.5 * (s.yx * uFrequency) + 2.0 * cos(s * uFrequency));
      float m0 = length(r + sin(5.0 * r.y * uFrequency - 3.0 * t + float(i)) / 4.0);
      float kBelow = clamp(uWarpStrength, 0.0, 1.0);
      float kMix = pow(kBelow, 0.3); // respuesta fuerte en 0..1
      float gain = 1.0 + max(uWarpStrength - 1.0, 0.0); // permite >1 para amplificar el desplazamiento
      vec2 disp = (r - s) * kBelow;
      vec2 warped = s + disp * gain;
      float spare = 1.0 - kBelow * gain;
      if (spare != 0.0) warped -= shift * spare;
      float m1 = length(warped + sin(5.0 * warped.y * uFrequency - 3.0 * t + float(i)) / 4.0);
      float m = mix(m0, m1, kMix);
      float w = 1.0 - exp(-uBandWidth / exp(uBandWidth * m));
      sumCol += uColors[i] * w;
      cover = max(cover, w);
    }
    col = clamp(sumCol, 0.0, 1.0);
    a = uTransparent > 0 ? cover : 1.0;
  } else {
    vec2 s = q;
    for (int k = 0; k < 3; ++k) {
      s -= 0.01;
      vec2 r = sin(1.5 * (s.yx * uFrequency) + 2.0 * cos(s * uFrequency));
      float m0 = length(r + sin(5.0 * r.y * uFrequency - 3.0 * t + float(k)) / 4.0);
      float kBelow = clamp(uWarpStrength, 0.0, 1.0);
      float kMix = pow(kBelow, 0.3);
      float gain = 1.0 + max(uWarpStrength - 1.0, 0.0);
      vec2 disp = (r - s) * kBelow;
      vec2 warped = s + disp * gain;
      float spare = 1.0 - kBelow * gain;
      if (spare != 0.0) warped -= shift * spare;
      float m1 = length(warped + sin(5.0 * warped.y * uFrequency - 3.0 * t + float(k)) / 4.0);
      float m = mix(m0, m1, kMix);
      col[k] = 1.0 - exp(-uBandWidth / exp(uBandWidth * m));
    }
    a = uTransparent > 0 ? max(max(col.r, col.g), col.b) : 1.0;
  }

  col *= uIntensity;

  if (uNoise > 0.0001) {
    float n = fract(sin(dot(gl_FragCoord.xy + vec2(uTime), vec2(12.9898, 78.233))) * 43758.5453123);
    col += (n - 0.5) * uNoise;
    col = clamp(col, 0.0, 1.0);
  }

  vec3 rgb = (uTransparent > 0) ? col * a : col;
  fragColor = vec4(rgb, a);
}`;

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

const parseColor = (value) => {
  const text = String(value || '').trim();
  const hex = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text);
  if (hex) {
    const full = hex[1].length === 3 ? hex[1].replace(/./g, (d) => d + d) : hex[1];
    return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
  }
  const rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(text);
  if (rgb) return [rgb[1], rgb[2], rgb[3]].map((c) => clamp(parseFloat(c) / 255, 0, 1));
  return null;
};

const compile = (gl, type, source) => {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
};

const link = (gl) => {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = vertex && fragment ? gl.createProgram() : null;
  if (!vertex || !fragment || !program) {
    if (vertex) gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  const uniforms = {};
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(program, i);
    if (info) uniforms[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(program, info.name);
  }
  return { program, uniforms };
};

export default function ColorBends({
  className = '',
  style,
  rotation = 90,
  speed = 0.2,
  colors = [],
  transparent = true,
  autoRotate = 0,
  scale = 1,
  frequency = 1,
  warpStrength = 1,
  mouseInfluence = 1,
  parallax = 0.5,
  noise = 0.15,
  iterations = 1,
  intensity = 1.5,
  bandWidth = 6,
  // Agregados Selva Code
  renderScale = 0.6, // resolución de render respecto de la CSS (DPR efectivo ≤ 1)
  onUnsupported,
}) {
  const containerRef = useRef(null);
  const wakeRef = useRef(null);
  const unsupportedRef = useRef(onUnsupported);
  unsupportedRef.current = onUnsupported;

  const settings = {
    rotation,
    autoRotate,
    speed,
    colors: (colors || []).map(parseColor).filter(Boolean).slice(0, MAX_COLORS),
    transparent,
    scale,
    frequency,
    warpStrength,
    mouseInfluence,
    parallax,
    noise,
    iterations: Math.round(clamp(iterations, 1, 6)),
    intensity,
    bandWidth,
    renderScale: clamp(renderScale, 0.2, 1),
  };
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  // Si cambian los props, se redibuja (un cuadro si no hay loop)
  useEffect(() => {
    wakeRef.current?.();
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    // El canvas se crea acá (uno nuevo por montaje): si se reutilizara uno cuyo contexto se perdió al desmontar (p. ej. StrictMode en
    // desarrollo), getContext devolvería el contexto perdido.
    const canvas = document.createElement('canvas');
    canvas.className = 'absolute inset-0 block h-full w-full';
    canvas.setAttribute('aria-hidden', 'true');
    container.appendChild(canvas);

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    });
    const shader = gl ? link(gl) : null;
    if (!gl || !shader) {
      container.removeChild(canvas);
      unsupportedRef.current?.();
      return undefined;
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const vao = gl.createVertexArray();
    const colorData = new Float32Array(MAX_COLORS * 3);
    const pointer = { target: [0, 0], current: [0, 0] };
    let time = reduced ? STATIC_TIME : 0;
    let raf = 0;
    let last = 0;
    let visible = false;
    let pageVisible = document.visibilityState !== 'hidden';
    let lost = false;
    let resizePending = true;

    const applyResize = () => {
      const s = settingsRef.current;
      const rect = container.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 1) * s.renderScale;
      const width = Math.max(1, Math.round(rect.width * ratio));
      const height = Math.max(1, Math.round(rect.height * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
    };

    const draw = () => {
      const s = settingsRef.current;
      const deg = (s.rotation % 360) + s.autoRotate * time;
      const rad = (deg * Math.PI) / 180;
      colorData.fill(0);
      s.colors.forEach((c, i) => colorData.set(c, i * 3));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(shader.program);
      gl.bindVertexArray(vao);
      const u = shader.uniforms;
      gl.uniform2f(u.uCanvas, canvas.width, canvas.height);
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uSpeed, s.speed);
      gl.uniform2f(u.uRot, Math.cos(rad), Math.sin(rad));
      gl.uniform1i(u.uColorCount, s.colors.length);
      gl.uniform3fv(u.uColors, colorData);
      gl.uniform1i(u.uTransparent, s.transparent ? 1 : 0);
      gl.uniform1f(u.uScale, s.scale);
      gl.uniform1f(u.uFrequency, s.frequency);
      gl.uniform1f(u.uWarpStrength, s.warpStrength);
      gl.uniform2f(u.uPointer, pointer.current[0], pointer.current[1]);
      gl.uniform1f(u.uMouseInfluence, s.mouseInfluence);
      gl.uniform1f(u.uParallax, s.parallax);
      gl.uniform1f(u.uNoise, s.noise);
      gl.uniform1i(u.uIterations, s.iterations);
      gl.uniform1f(u.uIntensity, s.intensity);
      gl.uniform1f(u.uBandWidth, s.bandWidth);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const frame = (now) => {
      raf = 0;
      if (lost || !visible || !pageVisible) return;
      if (resizePending) {
        resizePending = false;
        applyResize();
      }
      const s = settingsRef.current;
      const dt = clamp((now - last) / 1000 || 0, 0, 0.05);
      last = Math.max(last, now);
      if (!reduced) time += dt;
      const follow = finePointer && (s.mouseInfluence > 0 || s.parallax > 0);
      if (follow) {
        const amt = Math.min(1, dt * 8);
        pointer.current[0] += (pointer.target[0] - pointer.current[0]) * amt;
        pointer.current[1] += (pointer.target[1] - pointer.current[1]) * amt;
      }
      draw();
      // reduced-motion o velocidad 0: un cuadro y se detiene
      if (!reduced && s.speed > 0) raf = requestAnimationFrame(frame);
    };

    // Retoma el loop sin salto de tiempo: el primer cuadro no suma delta (last = ahora)
    const wake = () => {
      if (raf || lost || !visible || !pageVisible) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    wakeRef.current = () => {
      resizePending = true;
      wake();
    };

    const onMove = (event) => {
      const rect = container.getBoundingClientRect();
      pointer.target[0] = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointer.target[1] = -(((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
      wake();
    };
    const s0 = settingsRef.current;
    const usePointer = finePointer && !reduced && (s0.mouseInfluence > 0 || s0.parallax > 0);
    if (usePointer) window.addEventListener('pointermove', onMove, { passive: true });

    const onLost = (event) => {
      event.preventDefault();
      lost = true;
      cancelAnimationFrame(raf);
      raf = 0;
      unsupportedRef.current?.('lost');
    };
    canvas.addEventListener('webglcontextlost', onLost);

    const resizeObserver = new ResizeObserver(() => {
      resizePending = true;
      wake();
    });
    resizeObserver.observe(container);

    const intersection = new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting);
      if (visible) wake();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    intersection.observe(container);

    const onVisibility = () => {
      pageVisible = document.visibilityState !== 'hidden';
      if (pageVisible) wake();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(raf);
      wakeRef.current = null;
      resizeObserver.disconnect();
      intersection.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onLost);
      if (!gl.isContextLost()) {
        gl.deleteVertexArray(vao);
        gl.deleteProgram(shader.program);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      }
      if (canvas.parentNode === container) container.removeChild(canvas);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`pointer-events-none relative h-full w-full overflow-hidden ${className}`.trim()}
      style={style}
    />
  );
}
