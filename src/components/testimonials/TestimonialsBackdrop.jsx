import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import useMediaQuery from '../../hooks/useMediaQuery';

// El shader va en su propio chunk y se monta recién cuando la sección está por entrar a pantalla.
const ColorBends = lazy(() => import('../ColorBends'));

// Fondo animado de la sección 04 (ColorBends). Capa `absolute inset-0 z-0`, detrás de tarjetas (z-10), texto (z-20) y línea (z-30).
// La MÁSCARA (sobre el contenedor del fondo, nunca sobre las tarjetas) mantiene rgb(5,7,5) puro en la zona donde nacen y se
// disuelven las tarjetas (punto de fuga arriba a la derecha): la saliente se disuelve en el color EXACTO del fondo y la entrante
// nace de ese color, así que cualquier banda ahí volvería a mostrar una silueta. Valores por breakpoint.
const sides = (edge) => `linear-gradient(to right, transparent 0%, #000 ${edge}%, #000 ${100 - edge}%, transparent 100%)`;
const vertical = (...stops) => `linear-gradient(to bottom, ${stops.join(', ')})`;
const BASE = { speed: 0.14, scale: 1, frequency: 1, warpStrength: 1, iterations: 1, bandWidth: 6, noise: 0.04, mouseInfluence: 0, parallax: 0, autoRotate: 0 };
const CONFIG = {
  // ≥ 1024 px: zona libre hasta ~38 % de la altura, plena desde ~70 %, fade en el último ~8 %
  desktop: {
    mask: vertical('transparent 0%', 'transparent 38%', '#000 70%', '#000 92%', 'transparent 100%') + ', ' + sides(10),
    opacity: 0.5,
    renderScale: 0.6,
    settings: { ...BASE, rotation: 60, intensity: 0.8 },
  },
  // 768–1023 px (apilado): cubre gran parte de la sección. Alfa 0,55 bajo el título y la intro y 0,3 bajo los controles
  // (contraste AA del texto sobre el píxel más claro); plena en los márgenes de la tarjeta y al pie
  tablet: {
    mask: vertical('transparent 0%', 'transparent 6%', 'rgb(0 0 0 / 0.55) 14%', 'rgb(0 0 0 / 0.55) 36%', '#000 40%', '#000 72%', 'rgb(0 0 0 / 0.3) 75%', 'rgb(0 0 0 / 0.3) 85%', '#000 91%', 'transparent 100%') + ', ' + sides(10),
    opacity: 0.42,
    renderScale: 0.5,
    settings: { ...BASE, rotation: 120, scale: 0.7, frequency: 1.2, intensity: 0.8 },
  },
  // < 768 px
  mobile: {
    mask: vertical('transparent 0%', 'transparent 8%', 'rgb(0 0 0 / 0.55) 20%', 'rgb(0 0 0 / 0.55) 32%', '#000 36%', '#000 76%', 'rgb(0 0 0 / 0.3) 79%', 'rgb(0 0 0 / 0.3) 89%', '#000 93%', 'transparent 100%') + ', ' + sides(10),
    opacity: 0.42,
    renderScale: 0.4,
    settings: { ...BASE, rotation: 120, scale: 0.5, frequency: 1.4, intensity: 0.8, speed: 0.1 },
  },
};

const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export default function TestimonialsBackdrop() {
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
  const stacked = useMediaQuery('(max-width: 1023px)');
  const cfg = CONFIG[mobile ? 'mobile' : stacked ? 'tablet' : 'desktop'];
  const mask = cfg.mask;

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

  // colores de los tokens (selva-700, selva-500, selva-300)
  const colors = useMemo(
    () => (near ? ['--color-selva-700', '--color-selva-500', '--color-selva-300'].map(token) : []),
    [near]
  );

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0"
      style={{ opacity: cfg.opacity, maskImage: mask, WebkitMaskImage: mask, maskComposite: 'intersect', WebkitMaskComposite: 'source-in' }}
    >
      {near && !failed && (
        <Suspense fallback={null}>
          <ColorBends
            key={attempt}
            {...cfg.settings}
            colors={colors}
            renderScale={cfg.renderScale}
            onUnsupported={onUnsupported}
            className="absolute inset-0"
          />
        </Suspense>
      )}
    </div>
  );
}
