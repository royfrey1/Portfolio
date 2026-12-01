import { motion } from 'motion/react';

const MotionSpan = motion.span;
const EASE = [0.22, 1, 0.36, 1];

// Línea separadora de sección (borde superior del contenedor `relative` que la envuelve):
// se dibuja de izquierda a derecha con un punto de luz verde en la punta. Una sola vez,
// solo transform y opacity. Reduced-motion: línea completa y estática, sin punto de luz.
export default function SectionLine({ reduced, inView, lineDuration }) {
  if (reduced) {
    return <span aria-hidden="true" className="absolute inset-x-0 top-0 z-30 h-px bg-ink-700" />;
  }
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-30 h-px">
      <MotionSpan
        className="absolute inset-0 origin-left bg-ink-700"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: inView ? 1 : 0 }}
        transition={{ duration: lineDuration, ease: EASE }}
      />
      {/* Punto de luz en la punta: una capa del ancho de la línea que entra desde la
          izquierda (translateX −100% → 0) con el punto en su extremo derecho */}
      <MotionSpan
        className="absolute inset-0"
        initial={{ x: '-100%', opacity: 0 }}
        animate={inView ? { x: '0%', opacity: [0, 1, 1, 0] } : { x: '-100%', opacity: 0 }}
        transition={{
          x: { duration: lineDuration, ease: EASE },
          opacity: { duration: lineDuration, times: [0, 0.08, 0.6, 1], ease: 'linear' },
        }}
      >
        <span className="absolute right-0 top-1/2 h-[5px] w-[5px] -translate-y-1/2 translate-x-1/2 rounded-full bg-selva-400 shadow-[0_0_10px_2px_rgb(95_209_42/0.55)]" />
      </MotionSpan>
    </span>
  );
}
