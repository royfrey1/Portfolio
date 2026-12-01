import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import useMediaQuery from '../../hooks/useMediaQuery';

// El shader va en su propio chunk y se monta solo con la zona a ≤ 400 px de la pantalla (al alejarse se desmonta y
// libera su contexto WebGL).
const MagnetLines = lazy(() => import('../MagnetLines'));

// Fondo "Magnet Lines" de /sobre-mi (tarea 33). Una zona = un bloque contiguo de secciones con un único canvas.
// Valores del preset "horizon" elegido en la demo de React Bits; el acento #38bdf8 se reemplaza por la marca.
const SETTINGS = {
  spacing: 26,
  lineHeight: 15,
  radius: 160,
  edgeFade: 0.5,
  tiltX: 55,
  // resto: valores por defecto del componente (= LOOK de la demo)
  maxDevicePixelRatio: 1.5,
  // Reposo: blanco al 12 % (reemplaza fade 0,65 → 35 %, que con blanco quedaba demasiado presente)
  lineColor: '#ffffff',
  restAlpha: 0.12,
  // El borde vertical lo resuelve la máscara CSS de la zona (fundido de 100 px arriba y abajo)
  edgeFadeY: 0,
  // Bajo títulos y párrafos las líneas quedan al 12 % (contraste ≥ 4,5:1, ver ESTRUCTURA §4)
  maskAlpha: 0.12,
  // Táctil: el punto de atracción recorre la zona en ~10 s
  wanderSpeed: 1.6,
};

// Fundido de 100 px hacia ink-950 en los bordes de la zona (debajo del navbar, hacia el negro mate y hacia el footer)
const FADE = 'linear-gradient(to bottom, transparent 0, #000 100px, #000 calc(100% - 100px), transparent 100%)';

const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export default function MagnetZone({ children, className = '' }) {
  const zoneRef = useRef(null);
  const [near, setNear] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const mouse = useMediaQuery('(hover: hover) and (pointer: fine)');

  useEffect(() => {
    const el = zoneRef.current;
    if (!el) return undefined;
    const io = new IntersectionObserver((entries) => setNear(entries.some((e) => e.isIntersecting)), {
      rootMargin: '400px 0px',
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const colors = useMemo(
    () => (near ? { accent: token('--color-selva-500'), nearest: token('--color-selva-300') } : null),
    [near]
  );

  const onUnsupported = (reason) => {
    if (reason !== 'unsupported' && attempt < 2) setAttempt((a) => a + 1);
    else setFailed(true);
  };

  return (
    <div ref={zoneRef} className={`relative isolate bg-ink-950 ${className}`}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-clip"
        style={{ maskImage: FADE, WebkitMaskImage: FADE }}
      >
        {/* Del alto de la pantalla (o de la zona, si es más baja) y pegado arriba mientras se recorre la zona */}
        <div className="sticky top-0 h-[min(100lvh,100%)] w-full">
          {near && !failed && colors && (
            <Suspense fallback={null}>
              <MagnetLines
                key={`${mouse}-${reduced}-${attempt}`}
                {...SETTINGS}
                accentColor={colors.accent}
                nearColor={colors.nearest}
                interactive={mouse}
                idle={!mouse}
                intro={!reduced}
                zoneRef={zoneRef}
                onUnsupported={onUnsupported}
                className="absolute inset-0"
              />
            </Suspense>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}
