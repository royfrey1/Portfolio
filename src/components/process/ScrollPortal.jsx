import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useInView, useMotionValueEvent, useScroll, useSpring, useTransform } from 'motion/react';
import useMediaQuery from '../../hooks/useMediaQuery';

const MotionDiv = motion.div;
const EASE = [0.22, 1, 0.36, 1];

// "Scroll portal" (tarea 29; recreado desde cero, idea de React Bits Pro): los pasos son marcos anidados en profundidad
// y, con el scroll, la cámara avanza a través de ellos como por un túnel, con una pausa ("hold") en cada paso.
//
//  - Contenedor alto (N tramos + 1 pantalla) con un escenario sticky de 100svh y `overflow: clip`.
//  - Cámara `cam` (en "pasos": 0 = paso 1 a tamaño completo, 1 = paso 2…) = useScroll → mapeo con pausa → useSpring.
//    Todo lo demás (z, --dim, --act, opacidad) se deriva de `cam` con useTransform: CERO re-render por frame. El estado
//    de React (paso actual / paso en pausa) cambia solo al cruzar umbrales.
//  - Marcos "ventana": borde de 1 px OPACO y el interior sin relleno, para que a través de cada marco se vean los
//    siguientes anidados (con una cara sólida, el marco del frente tapaba a todos los de atrás y en las pausas no se
//    veía el túnel). Oscurecido sin capas encima (lección de Testimonios: una capa semitransparente sobre algo con
//    transform 3D da franjas en el compositor): el borde se mezcla hacia ink-950 con `--dim` (color-mix, alfa 1) y el
//    contenido baja su opacidad 1 − k·dim.
//  - Accesibilidad: el texto real va en una <ol> solo para lectores de pantalla (en la sección); el escenario es una
//    copia visual `aria-hidden`, sin nada enfocable (Tab no queda atrapado).
const CONFIG = {
  desktop: { perspective: 1000, depth: 900, segment: 90, contentK: 1.6, frame: 'h-[min(620px,72svh)] w-[min(1100px,86vw)]' },
  mobile: { perspective: 700, depth: 500, segment: 70, contentK: 2.2, frame: 'h-[68svh] w-[92vw]' },
};
const HOLD = 0.35; // fracción de cada tramo con la cámara quieta en el paso
const PASS_FADE = 150; // px: un marco que pasa la cámara se apaga en los primeros 150 px
const DIM_PER_LEVEL = 0.35; // oscurecido por nivel de profundidad (1 nivel 0,35; 2 niveles 0,70)
const DIM_MAX = 0.9;
// Opacidad del contenido = 1 − k·dim (contentK por tamaño): el siguiente paso queda al ~44 % (escritorio) / ~23 % (móvil),
// el de 2 niveles apagado.
const SPRING = { stiffness: 120, damping: 26, mass: 1 };

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (t) => t * t * (3 - 2 * t);

// Progreso del scroll (0–1) → posición de la cámara en pasos, con pausa al principio de cada tramo.
// El último tramo es todo pausa en el último paso (después el escenario se libera).
function cameraFromProgress(p, n) {
  const x = clamp01(p) * n;
  const i = Math.min(n - 1, Math.floor(x));
  if (i >= n - 1) return n - 1;
  const u = x - i;
  return i + smooth(clamp01((u - HOLD) / (1 - HOLD)));
}

// Borde opaco: selva-500 al 40 % (70 % en el activo) sobre ink-950, oscurecido hacia ink-950 con --dim
const BORDER =
  'color-mix(in srgb, color-mix(in srgb, var(--color-selva-500) calc(40% + var(--act, 0) * 30%), var(--color-ink-950)) calc((1 - var(--dim, 0)) * 100%), var(--color-ink-950))';

function Frame({ index, cam, depth, contentK, frameClass, step, active, animate }) {
  // z del marco relativo a la cámara: 0 en pausa, negativo = más lejos (anidado), positivo = ya pasó la cámara
  const z = useTransform(cam, (c) => (c - index) * depth);
  const dim = useTransform(cam, (c) => Math.min(DIM_MAX, Math.max(0, index - c) * DIM_PER_LEVEL));
  const act = useTransform(cam, (c) => clamp01(1 - Math.abs(c - index) * 2));
  const contentOpacity = useTransform(dim, (d) => clamp01(1 - contentK * d));
  // Se apaga al pasar la cámara y los que están a más de 2 niveles se ocultan
  const opacity = useTransform(cam, (c) => {
    const passed = (c - index) * depth;
    if (passed > 0) return clamp01(1 - passed / PASS_FADE);
    return clamp01((2.5 - (index - c)) / 0.5);
  });
  const visibility = useTransform(opacity, (o) => (o <= 0.001 ? 'hidden' : 'visible'));

  const on = active === index;
  const item = (order) =>
    animate
      ? {
          initial: false,
          animate: on ? { opacity: 1, y: 0 } : { opacity: 0.55, y: 12 },
          transition: { duration: 0.45, ease: EASE, delay: on ? order * 0.06 : 0 },
        }
      : {};

  return (
    <MotionDiv
      className={`absolute left-1/2 top-1/2 flex flex-col rounded-2xl border p-8 md:p-14 ${frameClass} ${animate ? 'will-change-transform' : ''}`}
      style={{
        x: '-50%',
        y: '-50%',
        z,
        opacity,
        visibility,
        pointerEvents: 'none',
        '--dim': dim,
        '--act': act,
        borderColor: BORDER,
        zIndex: 100 - index,
      }}
    >
      <MotionDiv style={{ opacity: contentOpacity }} className="flex flex-1 flex-col justify-between">
        <MotionDiv
          {...item(0)}
          className="font-heading text-[clamp(4.5rem,11vw,9rem)] font-bold leading-none tracking-tight text-selva-300"
        >
          {String(index + 1).padStart(2, '0')}
        </MotionDiv>
        <div>
        <MotionDiv {...item(1)} className="font-heading text-3xl font-bold tracking-tight text-ink-50 md:text-5xl">
          {step.title}
        </MotionDiv>
        <MotionDiv {...item(2)} className="mt-4 max-w-[52ch] text-base leading-relaxed text-ink-300 md:text-lg">
          {step.desc}
        </MotionDiv>
        </div>
      </MotionDiv>
    </MotionDiv>
  );
}

export default function ScrollPortal({ steps }) {
  const { t } = useTranslation();
  const mobile = useMediaQuery('(max-width: 767px)');
  const cfg = mobile ? CONFIG.mobile : CONFIG.desktop;
  const n = steps.length;

  const trackRef = useRef(null);
  const inView = useInView(trackRef, { margin: '200px 0px' });
  const { scrollYProgress } = useScroll({ target: trackRef, offset: ['start start', 'end end'] });
  const raw = useTransform(scrollYProgress, (p) => cameraFromProgress(p, n));
  const cam = useSpring(raw, SPRING);

  // Estado solo al cruzar umbrales: paso más cercano (indicador) y paso en pausa (entrada del texto)
  const [current, setCurrent] = useState(0);
  const [active, setActive] = useState(0);
  useMotionValueEvent(cam, 'change', (c) => {
    const nearest = Math.min(n - 1, Math.max(0, Math.round(c)));
    setCurrent((prev) => (prev === nearest ? prev : nearest));
    const holding = Math.abs(c - nearest) < 0.04 ? nearest : -1;
    setActive((prev) => (holding === -1 || prev === holding ? prev : holding));
  });

  return (
    <div
      ref={trackRef}
      aria-hidden="true"
      className="relative mt-10 md:mt-14"
      style={{ height: `calc(${n} * ${cfg.segment}svh + 100svh)` }}
    >
      <div className="sticky top-0 h-[100svh] overflow-clip">
        <div
          className="absolute inset-0"
          style={{ perspective: `${cfg.perspective}px`, perspectiveOrigin: '50% 50%', transformStyle: 'preserve-3d' }}
        >
          {steps.map((step, i) => (
            <Frame
              key={i}
              index={i}
              cam={cam}
              depth={cfg.depth}
              contentK={cfg.contentK}
              frameClass={cfg.frame}
              step={step}
              active={active}
              animate={inView}
            />
          ))}
        </div>

        {/* Indicador de progreso (visual; el lector de pantalla ya tiene la lista) */}
        <div className="absolute inset-x-0 bottom-6 z-[200] mx-auto flex max-w-7xl items-center gap-4 px-6 md:bottom-8">
          <span className="text-sm text-ink-300 tabular-nums">
            {t('process_progress', { current: current + 1, total: n })}
          </span>
          <span className="relative h-px w-28 overflow-hidden bg-white/15 md:w-40">
            <MotionDiv className="absolute inset-0 origin-left bg-selva-500" style={{ scaleX: scrollYProgress }} />
          </span>
        </div>
      </div>
    </div>
  );
}
