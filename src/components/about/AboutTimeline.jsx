import { useLayoutEffect, useRef, useState } from 'react';
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring } from 'motion/react';
import Reveal from '../Reveal';

const MotionSpan = motion.span;

// Centro vertical del punto respecto del <li> (período en text-xs, línea de 16 px)
const DOT_CENTER = 8;

// Línea de tiempo con relleno por scroll (ESTRUCTURA §4):
// línea vertical white/10 a la izquierda que se rellena en selva-500 con el progreso del scroll de la
// lista (useScroll + useSpring sobre scaleY, sin re-render por frame). Cada punto se enciende cuando el
// relleno lo alcanza: el estado de React cambia solo al cruzar un umbral.
// Reduced-motion: línea rellena y puntos encendidos, sin animación.
// `roomy` (página /sobre-mi, tarea 31): más aire entre ítems, título más grande y en <h3>.
export default function AboutTimeline({ items, roomy = false }) {
  const Heading = roomy ? 'h3' : 'h4';
  const reduced = useReducedMotion();
  const listRef = useRef(null);
  const [geo, setGeo] = useState({ height: 0, stops: [] });
  const stopsRef = useRef([]);
  const [lit, setLit] = useState(0);
  const litRef = useRef(0);

  const { scrollYProgress } = useScroll({ target: listRef, offset: ['start 0.9', 'end 0.98'] });
  const fill = useSpring(scrollYProgress, { stiffness: 110, damping: 20, restDelta: 0.001 });

  // Geometría: la línea va del centro del primer punto al del último; cada punto tiene su umbral (0..1).
  useLayoutEffect(() => {
    const ol = listRef.current;
    if (!ol) return undefined;
    const measure = () => {
      const centers = [...ol.querySelectorAll(':scope > li')].map((li) => li.offsetTop + DOT_CENTER);
      const height = Math.max(0, centers.at(-1) - centers[0]);
      const stops = centers.map((c) => (height ? (c - centers[0]) / height : 0));
      stopsRef.current = stops;
      setGeo((g) => (g.height === height && g.stops.join() === stops.join() ? g : { height, stops }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(ol);
    return () => ro.disconnect();
  }, [items.length]);

  const update = (v) => {
    const n = v <= 0.002 ? 0 : stopsRef.current.filter((s) => v >= s - 0.005).length;
    if (n !== litRef.current) {
      litRef.current = n;
      setLit(n);
    }
  };
  useMotionValueEvent(fill, 'change', update);

  const litCount = reduced ? items.length : lit;

  return (
    <ol ref={listRef} className={`relative flex flex-col pl-7 ${roomy ? 'gap-8 md:gap-10' : 'gap-4 lg:gap-3.5'}`}>
      {/* Línea y relleno: decorativos */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-[5px] w-px -translate-x-1/2 bg-white/10"
        style={{ top: DOT_CENTER, height: geo.height }}
      >
        {reduced ? (
          <span className="absolute inset-0 bg-selva-500" />
        ) : (
          <MotionSpan className="absolute inset-0 origin-top bg-selva-500" style={{ scaleY: fill }} />
        )}
      </span>

      {items.map((item, i) => (
        <Reveal key={item.key} as="li" delay={i * 0.08} className="relative">
          <span
            aria-hidden="true"
            data-lit={i < litCount ? '' : undefined}
            className="absolute -left-7 top-[3px] h-2.5 w-2.5 rounded-full border border-white/25 bg-ink-950 transition-[background-color,border-color,box-shadow] duration-300 data-lit:border-selva-500 data-lit:bg-selva-500 data-lit:shadow-[0_0_0_3px_rgb(62_189_0/0.14)] motion-reduce:transition-none"
          />
          <p className="text-xs leading-4 tracking-wide text-ink-300 tabular-nums">{item.period}</p>
          <Heading
            className={`mt-1 font-heading font-semibold leading-snug text-ink-50 ${roomy ? 'text-lg md:text-xl' : 'text-base lg:text-[15px]'}`}
          >
            {item.title}
          </Heading>
          <p className={`mt-0.5 leading-relaxed text-ink-300 ${roomy ? 'text-base max-w-[60ch]' : 'text-sm lg:leading-normal'}`}>
            {item.desc}
          </p>
        </Reveal>
      ))}
    </ol>
  );
}
