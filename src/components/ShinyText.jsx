import { useEffect, useRef } from 'react';

// ShinyText de React Bits (variante JS-TW), podado (Selva): queda solo el barrido en
// loop con las props que usa NavLabel (color, shineColor, speed, delay, disabled).
// Se sacaron el seguimiento del puntero, las bandas, el glow, los disparadores
// hover/view, el yoyo y las curvas alternativas. Si hacen falta, reinstalar con
// `npx shadcn@latest add @react-bits/ShinyText-JS-TW`.

const ANGLE = 120; // inclinación del brillo
const WIDTH = 40; // ancho del brillo, en % del texto
const SOFTNESS = 0.8; // 0 = borde duro, 1 = todo degradado
const FALLOFF = [0, 0.2, 0.4, 0.6, 0.8, 1];
const HALF = WIDTH / 2;
// El brillo entra por la derecha y sale por la izquierda, empezando y terminando fuera del texto
const ENTRY = 100 + HALF + 2;
const EXIT = -(HALF + 2);

const smooth = (t) => 0.5 - Math.cos(Math.PI * t) / 2;

let paint = null;

// Color CSS → [r, g, b] (usa un canvas: acepta hex, rgb() y nombres, no var())
const parseColor = (value) => {
  if (typeof document === 'undefined') return null;
  if (!paint) paint = document.createElement('canvas').getContext('2d');
  if (!paint) return null;
  paint.fillStyle = '#000000';
  paint.fillStyle = value;
  const resolved = String(paint.fillStyle);
  if (resolved.startsWith('#')) return [1, 3, 5].map((i) => parseInt(resolved.slice(i, i + 2), 16));
  const parts = resolved.match(/[\d.]+/g);
  return parts && parts.length >= 3 ? parts.slice(0, 3).map(Number) : null;
};

// Mezcla en espacio lineal (gamma 2.2) para que el degradado no se vea sucio
const blend = (from, to, amount) => {
  const channel = (a, b) =>
    Math.round(Math.pow(Math.pow(a / 255, 2.2) * (1 - amount) + Math.pow(b / 255, 2.2) * amount, 1 / 2.2) * 255);
  return `rgb(${channel(from[0], to[0])}, ${channel(from[1], to[1])}, ${channel(from[2], to[2])})`;
};

const gradient = (pos, base, shine) => {
  const core = HALF * (1 - SOFTNESS);
  const fade = HALF - core;
  const stops = [];
  for (const side of [-1, 1]) {
    for (const f of FALLOFF) {
      stops.push([pos + side * (core + fade * (1 - f)), f * f * (3 - 2 * f)]);
    }
  }
  stops.sort((a, b) => a[0] - b[0]);
  const list = stops.map(([at, amount]) => `${blend(base, shine, amount)} ${at.toFixed(2)}%`);
  const flat = blend(base, shine, 0);
  return `linear-gradient(${ANGLE}deg, ${flat} 0%, ${list.join(', ')}, ${flat} 100%)`;
};

// speed: duración del barrido (s) · delay: espera entre barridos (s)
// disabled: color fijo, sin animación. Con prefers-reduced-motion tampoco anima.
const ShinyText = ({
  text,
  children,
  color = '#b5b5b5',
  shineColor = '#ffffff',
  speed = 2,
  delay = 0,
  disabled = false,
  className = '',
  style,
}) => {
  const rootRef = useRef(null);
  const settingsRef = useRef(null);
  const syncRef = useRef(null);

  // Se actualiza en un effect: escribir refs durante el render rompe la regla de React
  useEffect(() => {
    settingsRef.current = { color, shineColor, speed: Math.max(0.1, speed), delay: Math.max(0, delay), disabled };
    syncRef.current?.();
  });

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let colors = '';
    let base = null;
    let shine = null;
    let phase = 'idle'; // idle | sweep | wait
    let start = 0;
    let resume = 0;
    let visible = true;
    let raf = 0;
    let timer = 0;
    let alive = true;

    const draw = (pos) => {
      const s = settingsRef.current;
      const key = `${s.color}|${s.shineColor}`;
      if (key !== colors) {
        colors = key;
        base = parseColor(s.color);
        shine = parseColor(s.shineColor);
      }
      root.style.backgroundImage =
        pos === null || !base || !shine ? `linear-gradient(${s.color}, ${s.color})` : gradient(pos, base, shine);
    };

    const wake = () => {
      if (raf || !alive) return;
      window.clearTimeout(timer);
      timer = 0;
      raf = requestAnimationFrame(tick);
    };

    const tick = (now) => {
      raf = 0;
      if (!alive) return;
      const s = settingsRef.current;
      if (s.disabled || reduce) {
        phase = 'idle';
        draw(null);
        return;
      }
      if (phase === 'idle') {
        if (!visible) return;
        phase = 'sweep';
        start = now;
      }
      if (phase === 'sweep') {
        const t = Math.min(1, (now - start) / (s.speed * 1000));
        draw(ENTRY + (EXIT - ENTRY) * smooth(t));
        if (t < 1) {
          raf = requestAnimationFrame(tick);
          return;
        }
        phase = 'wait';
        resume = now + s.delay * 1000;
      }
      if (phase === 'wait') {
        // Fuera de pantalla no sigue: retoma cuando vuelve a verse
        if (!visible) return;
        if (now < resume) {
          timer = window.setTimeout(wake, resume - now);
          return;
        }
        phase = 'sweep';
        start = now;
        raf = requestAnimationFrame(tick);
      }
    };

    const observer = new IntersectionObserver((entries) => {
      visible = entries.some((item) => item.isIntersecting);
      if (visible) wake();
    });
    observer.observe(root);

    syncRef.current = () => {
      if (settingsRef.current.disabled) {
        phase = 'idle';
        draw(null);
      }
      wake();
    };
    draw(null);
    wake();

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      observer.disconnect();
      syncRef.current = null;
    };
  }, []);

  return (
    <span
      ref={rootRef}
      className={`relative inline-block bg-no-repeat [background-size:100%_100%] bg-clip-text [-webkit-background-clip:text] [-webkit-text-fill-color:transparent] ${className}`}
      style={{ backgroundImage: `linear-gradient(${color}, ${color})`, ...style }}
    >
      {children ?? text}
    </span>
  );
};

export default ShinyText;
