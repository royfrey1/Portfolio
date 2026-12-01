import { useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import useElementWidth from '../../hooks/useElementWidth';
import { cardTransform, computeGeometry } from './geometry';

// Esqueleto de carga con la misma forma del carrusel (tarjetas ink-800 + shimmer sutil)
export default function CarouselSkeleton({ label }) {
  const ref = useRef(null);
  const width = useElementWidth(ref);
  const flat = !!useReducedMotion();
  const g = width ? computeGeometry(width) : null;
  // Las mismas que se ven en el carrusel: 5 en escritorio, 3 en tablet y celular
  const side = g ? (g.visible - 1) / 2 : 1;
  const ds = [];
  for (let d = -side; d <= side; d++) ds.push(d);

  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      <div
        ref={ref}
        aria-hidden="true"
        className="relative w-full"
        style={{ height: g ? g.sceneH : 320, perspective: g ? `${g.perspective}px` : undefined }}
      >
        {g && (
          <div className="absolute inset-0 [transform-style:preserve-3d]">
            {ds.map((d) => (
              <div
                key={d}
                className="absolute left-1/2 overflow-hidden rounded-2xl bg-ink-800"
                style={{
                  top: g.cardTop,
                  width: g.W,
                  height: g.H,
                  marginLeft: -g.W / 2,
                  transform: cardTransform(d, g, { flat }),
                  opacity: 1 - Math.abs(d) * 0.22,
                }}
              >
                <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-ink-50/[0.06] to-transparent [animation:shimmer_1.8s_ease-in-out_infinite]" />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Lugar del título y la línea de categoría */}
      <div aria-hidden="true" className="mx-auto mt-4 flex min-h-[4.75rem] flex-col items-center gap-3 md:mt-6">
        <span className="h-7 w-56 rounded-lg bg-ink-800" />
        <span className="h-4 w-32 rounded bg-ink-800" />
      </div>
    </div>
  );
}
