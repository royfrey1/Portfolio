import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import useMediaQuery from '../../hooks/useMediaQuery';

// El shader va en su propio chunk y se monta recién cuando el footer está a ≤ 600 px de la pantalla.
const Aurora = lazy(() => import('../Aurora'));

// Aurora del footer (tareas 28b y 28c): capa `absolute inset-0 z-0` que cubre TODO el footer (el contenido va z-10).
// Como la demo de React Bits con direction "bottom": la luz nace con fuerza en el borde inferior de la página y sube en
// columnas que se apagan hacia el tercio superior. Solo un fundido superior suave a ink-950 (empalme con la sección de
// arriba); sin fundidos laterales ni inferior.
// Rampa de colores (horizontal en el shader): bordes en verde profundo (selva-700/600) y centro selva-500 (selva-400 tiraba a
// verde blanquecino con las dos capas). Intensidad (tarea 29, opción b de la 28c): capa al 60 % (58 % en móvil) con los
// textos del footer en ink-50; la opacidad está limitada por su contraste (≥ 4,5:1; ver ESTRUCTURA §4).
const MASK = 'linear-gradient(to bottom, transparent 0%, #000 32%)';
const STOPS = ['--color-selva-700', '--color-selva-600', '--color-selva-500', '--color-selva-600', '--color-selva-700'];
const BASE = { direction: 'bottom', height: 0.5, blend: 0.45, glow: 0.3, brightness: 1, layers: 2, speed: 0.45, scale: 1, intro: true };
const CONFIG = {
  desktop: { opacity: 0.6, renderScale: 0.6, settings: { ...BASE, amplitude: 2 } },
  // Móvil: misma idea, algo más tenue
  mobile: { opacity: 0.58, renderScale: 0.4, settings: { ...BASE, amplitude: 1.8, scale: 0.8 } },
};
// Sin WebGL2: degradado estático con la misma forma (verde fuerte abajo que se apaga hacia arriba). Va dentro de la capa,
// así que sus alfas se multiplican por `opacity`: el pico queda ≈ igual al de la aurora (selva-500 × 0,35).
const FALLBACK =
  'radial-gradient(90% 75% at 50% 100%, rgb(62 189 0 / 0.85) 0%, rgb(51 160 0 / 0.5) 40%, transparent 100%), linear-gradient(to top, rgb(45 135 0 / 0.6) 0%, transparent 65%)';

const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export default function FooterAurora() {
  const ref = useRef(null);
  const [near, setNear] = useState(false);
  const [failed, setFailed] = useState(false);
  // Tarea 32: si se pierde el contexto, se recrea (nuevo key → canvas nuevo) hasta 2 veces antes del respaldo
  const [attempt, setAttempt] = useState(0);
  const onUnsupported = (reason) => {
    if (reason === 'lost' && attempt < 2) setAttempt((a) => a + 1);
    else setFailed(true);
  };
  const mobile = useMediaQuery('(max-width: 767px)');
  const cfg = CONFIG[mobile ? 'mobile' : 'desktop'];

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        // Tarea 32: se monta a ≤ 600 px de la pantalla y se desmonta al alejarse (libera el contexto WebGL)
        setNear(entries.some((e) => e.isIntersecting));
      },
      { rootMargin: '600px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const colors = useMemo(() => (near ? STOPS.map(token) : []), [near]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0"
      style={{ opacity: cfg.opacity, maskImage: MASK, WebkitMaskImage: MASK }}
    >
      {near &&
        (failed ? (
          <div className="absolute inset-0" style={{ background: FALLBACK }} />
        ) : (
          <Suspense fallback={null}>
            <Aurora
              key={`${mobile ? 'm' : 'd'}-${attempt}`}
              {...cfg.settings}
              colorStops={colors}
              renderScale={cfg.renderScale}
              onUnsupported={onUnsupported}
              className="absolute inset-0"
            />
          </Suspense>
        ))}
    </div>
  );
}
