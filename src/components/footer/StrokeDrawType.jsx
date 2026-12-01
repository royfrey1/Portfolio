import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import useVisibleLoop from '../../hooks/useVisibleLoop';
import { cubicBezier, hashString, mulberry32 } from '../../lib/anim';

// "Stroke Draw Type" (tarea 30a; idea del componente de 21st.dev, reescrito en JS para el sitio):
//  1) el contorno de cada letra se dibuja con stroke-dasharray/dashoffset, escalonado, con una chispa selva-300 con
//     glow en la punta (un segundo trazo con un guion corto que sigue al primero);
//  2) a mitad del dibujo, cada letra se llena desde abajo como un líquido: máscara SVG con la superficie ondulada y
//     gotas, pasada por un filtro "goo" (blur + umbral de alfa) para que las gotas se peguen a la superficie;
//  3) con hover (solo mouse real) el líquido baja y vuelve a subir al salir.
// Solo el contorno EXTERIOR real (tarea 30b): Bricolage es variable y sus glifos tienen contornos superpuestos (uniones
// internas en A, E, L, D…). El trazo va al DOBLE de ancho y se recorta con una máscara "fuera de las letras" (rectángulo
// blanco + las mismas letras en negro): queda visible solo su mitad externa, que sigue el borde real; las uniones
// internas caen dentro del negro. Las contraformas (A, O, D) están fuera, así que su contorno se ve. La chispa usa la
// misma máscara. El contorno queda visible siempre (dibujo, relleno, lleno, hover y reduced-motion).
// Duración por letra según su perímetro real (medido una vez en un canvas contando los píxeles de borde del glifo).
// Todo cuadro a cuadro se escribe en el DOM por ref (sin re-render); el loop corre solo en vista, con la pestaña visible y
// mientras hay algo que animar. Con el líquido lleno se quitan máscara y filtro. Decorativo: aria-hidden.
//
// Geometría: las letras se miden con un duplicado oculto del wordmark anterior (mismas clases, letras inline-block y
// un espacio de 0,22 em), así el SVG ocupa EXACTAMENTE el mismo ancho, alto y posición de cada letra.

// ---------- componente ----------
const EASE_DRAW = cubicBezier(0.45, 0.05, 0.25, 1); // parejo: no "dispara" al principio
const EASE_FILL = cubicBezier(0.22, 1, 0.36, 1);
const FILL_AT = 0.7; // el líquido de cada letra arranca cuando su trazo va por el 70 %
const LEN_MIN = 0.8; // duración del trazo por letra: base × (perímetro / perímetro medio), entre 0,8× y 1,2×
const LEN_MAX = 1.2;
const PERIMETER_FALLBACK_EM = 4.6; // si no se pudo medir el glifo
const SPARK_EM = 0.09; // largo de la chispa
const HOVER_LEVEL = 0.18; // nivel al que baja el líquido con hover
const HOVER_TAU = 0.32; // s, constante de tiempo del vaciado/llenado
const HOVER_STAGGER = 0.035; // s entre letras al vaciar/llenar
const TRIGGER_AMOUNT = 0.35;

export default function StrokeDrawType({
  text,
  className = '',
  measureClassName = '',
  duration = 2.6, // trazo de una letra de largo medio (s)
  fillDuration = 1.6,
  stagger = 0.16,
  delay = 0.2,
  strokeColor = 'rgb(255 255 255 / 0.55)',
  sparkColor = 'var(--color-selva-300)',
  fillTop = 'rgb(255 255 255 / 0.3)',
  fillBottom = 'rgb(255 255 255 / 0.55)',
}) {
  const reduced = useReducedMotion();
  const uid = useId().replace(/:/g, '');
  const rootRef = useRef(null);
  const measureRef = useRef(null);
  const [layout, setLayout] = useState(null); // { w, h, fs, base, top, bottom, letters: [{ ch, x, w }] }
  const [filled, setFilled] = useState(false); // true = sin máscara (líquido lleno)
  const nodes = useRef({ stroke: [], spark: [], wave: [], drops: [] });
  const anim = useRef({ started: false, clock: 0, mode: 'idle', hoverT: 0, levels: [], phase: 0 });

  // Medición con el duplicado oculto (al montar, al cargar la fuente y al cambiar de tamaño)
  useLayoutEffect(() => {
    const m = measureRef.current;
    if (!m) return undefined;
    const measure = () => {
      const box = m.getBoundingClientRect();
      const fs = parseFloat(getComputedStyle(m).fontSize);
      const spans = [...m.querySelectorAll('[data-ch]')];
      const baseEl = m.querySelector('[data-base]');
      const letters = spans.map((s) => {
        const r = s.getBoundingClientRect();
        return { ch: s.dataset.ch, x: r.left - box.left, w: r.width };
      });
      const base = baseEl.getBoundingClientRect().top - box.top;
      // Perímetro real de cada glifo: se dibuja a 120 px en un canvas y se cuentan los píxeles de borde (dentro con un
      // vecino fuera); × 1,15 de margen (diagonales) y escalado a fs. Es ≥ cualquier subtrazo del glifo, así que sirve
      // también como largo del dasharray.
      const cs = getComputedStyle(m);
      const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const S = 120;
      ctx.canvas.width = S * 1.6;
      ctx.canvas.height = S * 1.4;
      ctx.font = `${cs.fontWeight} ${S}px ${cs.fontFamily}`;
      ctx.textBaseline = 'alphabetic';
      letters.forEach((lt) => {
        const W = ctx.canvas.width, H = ctx.canvas.height;
        ctx.clearRect(0, 0, W, H);
        ctx.fillText(lt.ch, S * 0.2, S * 1.1);
        const px = ctx.getImageData(0, 0, W, H).data;
        const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H && px[(y * W + x) * 4 + 3] > 127;
        let edge = 0;
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++)
            if (inside(x, y) && (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1))) edge++;
        lt.per = edge > 0 ? edge * 1.15 * (fs / S) : fs * PERIMETER_FALLBACK_EM;
      });
      // Duración del trazo de cada letra según su largo (0,8×–1,2× de la base) y duración total de la intro
      const mean = letters.reduce((sum, lt) => sum + lt.per, 0) / Math.max(1, letters.length);
      letters.forEach((lt) => {
        lt.dur = duration * Math.min(LEN_MAX, Math.max(LEN_MIN, lt.per / mean));
      });
      const total = delay + Math.max(...letters.map((lt, i) => i * stagger + lt.dur * FILL_AT + fillDuration));
      // alto de mayúsculas aprox. (Bricolage ≈ 0,72 em) para el recorrido del líquido
      const top = base - fs * 0.76;
      const bottom = base + fs * 0.03;
      setLayout({ w: box.width, h: box.height, fs, base, top, bottom, letters, total });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(m);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [text, duration, fillDuration, stagger, delay]);

  const n = layout ? layout.letters.filter((l) => l.ch !== ' ').length : 0;
  const static_ = reduced;

  // Un cuadro: trazo, chispa, superficie del líquido y gotas
  const frame = useCallback(
    (dt) => {
      const a = anim.current;
      const L = layout;
      if (!L) return false;
      a.clock += dt;
      a.phase += dt;
      if (a.mode === 'drain' || a.mode === 'refill') a.hoverT += dt;
      const spark = L.fs * SPARK_EM;
      let busy = false;
      let k = 0;
      L.letters.forEach((lt) => {
        if (lt.ch === ' ') return;
        const i = k++;
        const st = nodes.current.stroke[i];
        const sp = nodes.current.spark[i];
        if (a.mode === 'intro') {
          const per = lt.per;
          const t = a.clock - delay - i * stagger;
          const d = EASE_DRAW(Math.min(1, Math.max(0, t / lt.dur)));
          const tf = (t - lt.dur * FILL_AT) / fillDuration;
          const f = EASE_FILL(Math.min(1, Math.max(0, tf)));
          a.levels[i] = f;
          const drawn = per * d;
          if (st) st.style.strokeDashoffset = `${per - drawn}`;
          if (sp) {
            sp.style.strokeDashoffset = `${-(drawn - spark)}`;
            sp.style.opacity = d > 0 && d < 1 ? `${Math.min(1, (1 - d) * 6)}` : '0';
          }
          if (tf < 1) busy = true;
        } else if (a.mode === 'drain' || a.mode === 'refill') {
          const target = a.mode === 'drain' ? HOVER_LEVEL : 1;
          if (a.hoverT >= i * HOVER_STAGGER) {
            const cur = a.levels[i] ?? 1;
            a.levels[i] = cur + (target - cur) * (1 - Math.exp(-dt / HOVER_TAU));
          }
          if (Math.abs((a.levels[i] ?? 1) - target) > 0.002) busy = true;
          else a.levels[i] = target;
        }
        // Líquido: superficie ondulada + gotas
        const lvl = a.levels[i] ?? 0;
        const wave = nodes.current.wave[i];
        if (wave) {
          // la superficie cubre la letra con margen; a la derecha más, porque con el tracking negativo (−0,045 em) el
          // glifo se sale de su caja medida (la E final quedaba con una franja sin llenar)
          const x0 = lt.x - L.fs * 0.1;
          const x1 = lt.x + lt.w + L.fs * 0.16;
          const span = L.bottom - L.top + L.fs * 0.12;
          const y = L.bottom + L.fs * 0.06 - span * lvl;
          const amp = L.fs * 0.03 * (lvl > 0 && lvl < 1 ? 1 : 0.4);
          const len = Math.max(40, lt.w * 0.9);
          const ph = a.phase * 3.2 + i * 1.7;
          let dPath = `M${x0} ${L.h + 4}`;
          for (let x = x0; x <= x1 + 0.1; x += Math.max(3, L.fs * 0.03)) {
            dPath += `L${x.toFixed(1)} ${(y + Math.sin((x / len) * Math.PI * 2 + ph) * amp).toFixed(1)}`;
          }
          dPath += `L${x1} ${L.h + 4}Z`;
          wave.setAttribute('d', dPath);
          const drops = nodes.current.drops[i] || [];
          drops.forEach((c, j) => {
            if (!c) return;
            const seed = mulberry32(hashString(`${text}-${i}-${j}`));
            const fx = seed();
            const sp2 = 0.8 + seed() * 0.9;
            const r = L.fs * (0.022 + seed() * 0.02);
            const bob = (Math.sin(a.phase * sp2 * 2.4 + j * 2.1) * 0.5 + 0.5) * L.fs * 0.06;
            c.setAttribute('cx', (lt.x + lt.w * (0.15 + fx * 0.7)).toFixed(1));
            c.setAttribute('cy', (y - r * 0.6 - bob).toFixed(1));
            c.setAttribute('r', (lvl > 0.02 && lvl < 0.99 ? r : 0).toFixed(1));
          });
        }
      });
      if (!busy) {
        if (a.mode === 'intro' || a.mode === 'refill') {
          // Estado final idéntico en todas las letras: nivel 1 exacto, superficies llenas (sin parpadeo hasta que se
          // quitan las máscaras), trazo completo y sin gotas.
          a.mode = 'idle';
          a.levels = Array(n).fill(1);
          const full = `M${-L.w} ${-L.h}H${L.w * 2}V${L.h * 2}H${-L.w}Z`;
          nodes.current.wave.forEach((el) => el && el.setAttribute('d', full));
          nodes.current.drops.forEach((ds) => ds && ds.forEach((c) => c && c.setAttribute('r', '0')));
          nodes.current.stroke.forEach((el) => {
            if (!el) return;
            el.style.strokeDashoffset = '0';
          });
          rootRef.current?.setAttribute('data-levels', a.levels.join(','));
          setFilled(true); // con el líquido lleno se quitan máscara y filtro
          return false;
        }
        if (a.mode === 'drain') return true; // sigue ondulando mientras el mouse está encima
      }
      return true;
    },
    [layout, delay, stagger, fillDuration, text, n]
  );

  const wake = useVisibleLoop(rootRef, frame, { enabled: !static_ && !!layout });

  // Arranque: cuando el wordmark entra en vista (35 %), una sola vez
  useEffect(() => {
    const el = rootRef.current;
    if (static_ || !layout || !el || anim.current.started) return undefined;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        Object.assign(anim.current, { started: true, clock: 0, mode: 'intro', levels: [] });
        wake();
      },
      { threshold: TRIGGER_AMOUNT }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [static_, layout, wake]);

  // Hover: solo con mouse real
  const fine = useRef(false);
  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    fine.current = mq.matches;
    const on = () => (fine.current = mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  const onEnter = (e) => {
    const a = anim.current;
    if (static_ || e.pointerType !== 'mouse' || !fine.current || a.mode === 'intro' || !a.started) return;
    a.mode = 'drain';
    a.hoverT = 0;
    if (!a.levels.length) a.levels = Array(n).fill(1);
    setFilled(false);
    wake();
  };
  const onLeave = (e) => {
    const a = anim.current;
    if (e.pointerType !== 'mouse' || a.mode !== 'drain') return;
    a.mode = 'refill';
    a.hoverT = 0;
    wake();
  };

  const L = layout;
  // Ancho VISIBLE del trazo (1,68 px a 1440, 1 px a 390); se dibuja al doble y la máscara deja solo la mitad externa
  const sw = L ? Math.min(1.8, Math.max(1, L.fs * 0.0065)) : 1;
  // Margen de las regiones de máscaras y filtros: el glifo de la última letra se sale del ancho medido (tracking
  // negativo) y la superficie del líquido se extiende a los lados; sin margen, la E final quedaba recortada (tarea 30c)
  const pad = L ? L.fs * 0.25 : 0;
  const showFull = static_ || filled;
  let k = -1;

  return (
    <div ref={rootRef} aria-hidden="true" className={`relative ${className}`} onPointerEnter={onEnter} onPointerLeave={onLeave}>
      {/* Duplicado oculto del wordmark anterior: da el tamaño y la posición de cada letra */}
      <p ref={measureRef} className={`pointer-events-none invisible absolute left-1/2 top-0 -translate-x-1/2 ${measureClassName}`}>
        {[...text].map((ch, i) =>
          ch === ' ' ? (
            <span key={i} className="inline-block w-[0.22em]" />
          ) : (
            <span key={i} data-ch={ch} className="inline-block">
              {ch}
            </span>
          )
        )}
        <span data-base="" className="inline-block h-0 w-0 align-baseline" />
      </p>

      {L && (
        <svg
          width={L.w}
          height={L.h}
          viewBox={`0 0 ${L.w} ${L.h}`}
          className="mx-auto block overflow-visible"
          data-total={L.total.toFixed(2)}
          style={{ fontSize: `${L.fs}px` }}
        >
          <defs>
            <linearGradient id={`${uid}-fill`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={L.h}>
              <stop offset="0.15" stopColor={fillTop} />
              <stop offset="0.95" stopColor={fillBottom} />
            </linearGradient>
            <filter id={`${uid}-goo`} filterUnits="userSpaceOnUse" x={-pad} y={-L.h} width={L.w + pad * 2} height={L.h * 3}>
              <feGaussianBlur in="SourceGraphic" stdDeviation={Math.max(1.5, L.fs * 0.018)} result="b" />
              <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" />
            </filter>
            <filter id={`${uid}-glow`} filterUnits="userSpaceOnUse" x={-pad} y={-L.h} width={L.w + pad * 2} height={L.h * 3}>
              <feGaussianBlur stdDeviation={Math.max(1.5, sw * 2.2)} result="g" />
              <feMerge>
                <feMergeNode in="g" />
                <feMergeNode in="g" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            {/* "Fuera de las letras": blanco en todo el lienzo y las mismas letras en negro encima */}
            <mask id={`${uid}-out`} maskUnits="userSpaceOnUse" x={-L.w} y={-L.h} width={L.w * 3} height={L.h * 3}>
              <rect x={-L.w} y={-L.h} width={L.w * 3} height={L.h * 3} fill="#fff" />
              {L.letters.map((lt, i) => (
                <text key={i} x={lt.x} y={L.base} fontFamily="var(--font-heading)" fontWeight={700} fill="#000">
                  {lt.ch}
                </text>
              ))}
            </mask>
            {!showFull &&
              L.letters.map((lt) => {
                if (lt.ch === ' ') return null;
                k += 1;
                const i = k;
                return (
                  <mask key={i} id={`${uid}-m${i}`} maskUnits="userSpaceOnUse" x={-pad} y={-L.h} width={L.w + pad * 2} height={L.h * 3}>
                    <g filter={`url(#${uid}-goo)`}>
                      {/* antes del primer cuadro: vacía en la intro, llena al empezar un hover (sin parpadeo) */}
                      <path
                        ref={(el) => (nodes.current.wave[i] = el)}
                        fill="#fff"
                        d={anim.current.started ? `M${-L.w} ${-L.h}H${L.w * 2}V${L.h * 2}H${-L.w}Z` : ''}
                      />
                      {[0, 1, 2].map((j) => (
                        <circle
                          key={j}
                          ref={(el) => {
                            (nodes.current.drops[i] ||= [])[j] = el;
                          }}
                          fill="#fff"
                          r="0"
                        />
                      ))}
                    </g>
                  </mask>
                );
              })}
          </defs>

          {(() => {
            let idx = -1;
            return L.letters.map((lt) => {
              if (lt.ch === ' ') return null;
              idx += 1;
              const i = idx;
              const common = {
                x: lt.x,
                y: L.base,
                fontFamily: 'var(--font-heading)',
                fontWeight: 700,
              };
              return (
                <g key={i}>
                  <text {...common} fill={`url(#${uid}-fill)`} mask={showFull ? undefined : `url(#${uid}-m${i})`}>
                    {lt.ch}
                  </text>
                  {/* Contorno exterior: trazo al doble de ancho recortado por la máscara "fuera de las letras" */}
                  <text
                    {...common}
                    ref={(el) => (nodes.current.stroke[i] = el)}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={sw * 2}
                    strokeLinejoin="round"
                    strokeDasharray={static_ ? undefined : `${lt.per} ${lt.per}`}
                    strokeDashoffset={static_ || anim.current.started ? 0 : lt.per}
                    mask={`url(#${uid}-out)`}
                  >
                    {lt.ch}
                  </text>
                  {!static_ && !filled && (
                    <g mask={`url(#${uid}-out)`}>
                      <text
                        {...common}
                        ref={(el) => (nodes.current.spark[i] = el)}
                        fill="none"
                        stroke={sparkColor}
                        strokeWidth={sw * 3.6}
                        strokeLinecap="round"
                        strokeDasharray={`${L.fs * SPARK_EM} ${lt.per * 3}`}
                        filter={`url(#${uid}-glow)`}
                        style={{ opacity: 0 }}
                      >
                        {lt.ch}
                      </text>
                    </g>
                  )}
                </g>
              );
            });
          })()}
        </svg>
      )}
    </div>
  );
}
