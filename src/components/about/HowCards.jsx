import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import useMediaQuery from '../../hooks/useMediaQuery';

const MotionLi = motion.li;
const MotionH3 = motion.h3;
const MotionDiv = motion.div;
const EASE = [0.22, 1, 0.36, 1];

// Tarjetas de "Cómo trabajo" (tareas 34 y 35). Fondo animado SOLO con CSS dentro de cada tarjeta (clases `how-*` en
// index.css): cara sólida → trama de puntos → resplandor selva-500 que se desplaza (@property --gx/--gy). La grilla
// pausa las animaciones fuera de pantalla (clase `how-paused`).
//
// Tarea 35 — telón (basado en "Card Curtain Reveal" de 21st.dev, adaptado):
//  - reposo: ícono arriba y título al pie (desplazado con `y`); la descripción recortada en una franja de 0 px al
//    centro con clip-path (sigue en el DOM y la leen los lectores de pantalla);
//  - revelado: el título sube (y → 0, 0,3 s ease-out) y la descripción y una capa selva-500 al 10 % se abren desde el
//    centro (clip-path, 0,4 s con el rebote del original [0.25, 1.5, 0.5, 1]; cierre 0,3 s). Sin mix-blend-difference
//    (invertiría los verdes); borde selva-500/40 mientras está abierta;
//  - disparadores: mouse (entrar/salir), teclado (foco visible), táctil (al pasar por la franja central de la pantalla
//    o al tocar; queda abierta), reduced-motion (abiertas desde el inicio, sin animación).
//  - la altura no cambia al revelar: el layout siempre es el de la tarjeta abierta (filas `1fr`, todas iguales a la
//    más alta) y en reposo solo cambian transform y clip-path.
// El foco de luz que seguía al mouse (tarea 34) se quitó: competía con el telón y con él el texto bajaba a 3,85:1.

// Con unidades en todos los puntos: mezclar 0 y % hace que motion interpole valores sin unidad (inválidos)
const OPEN = 'polygon(0% 0%,100% 0%,100% 100%,0% 100%)';
const CLOSED = 'polygon(50% 0%,50% 0%,50% 100%,50% 100%)';
const CURTAIN = {
  visible: { clipPath: OPEN, transition: { duration: 0.4, ease: [0.25, 1.5, 0.5, 1] } },
  hidden: { clipPath: CLOSED, transition: { duration: 0.3, ease: 'easeOut' } },
};
// Descripción: se abre 0,24 s después (el título ya pasó por su lugar; si no, se cruzan y no se lee)
const TEXT = {
  visible: { clipPath: OPEN, transition: { duration: 0.4, ease: [0.25, 1.5, 0.5, 1], delay: 0.24 } },
  hidden: CURTAIN.hidden,
};
const INSTANT = {
  visible: { clipPath: OPEN, transition: { duration: 0 } },
  hidden: { clipPath: CLOSED, transition: { duration: 0 } },
};

// Recorrido del resplandor por tarjeta: [x0, y0, x1, y1] en % y duración en s
const PATHS = [
  { from: [12, 18], to: [82, 72], dur: 14 },
  { from: [88, 20], to: [18, 80], dur: 17 },
  { from: [20, 85], to: [78, 15], dur: 12.5 },
  { from: [50, 10], to: [40, 92], dur: 15.5 },
  { from: [85, 80], to: [15, 25], dur: 18 },
];

// Grilla: escritorio 2 arriba (3 de 6 columnas) + 3 abajo (2 de 6); tablet 2 columnas con la última a todo el ancho
const SPAN = ['lg:col-span-3', 'lg:col-span-3', 'lg:col-span-2', 'lg:col-span-2', 'sm:col-span-2 lg:col-span-2'];

function HowCard({ index, item, mouse, reduced }) {
  const ref = useRef(null);
  const innerRef = useRef(null);
  const titleRef = useRef(null);
  const titleId = useId();
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [stuck, setStuck] = useState(false); // táctil: una vez abierta, queda abierta
  const [drop, setDrop] = useState(0); // cuánto baja el título en reposo para quedar al pie
  const path = PATHS[index % PATHS.length];
  const open = reduced || hover || focus || stuck;

  // Distancia del título (posición de la tarjeta abierta) al pie del contenido
  useLayoutEffect(() => {
    const inner = innerRef.current;
    const title = titleRef.current;
    if (!inner || !title) return undefined;
    const measure = () => setDrop(Math.max(0, inner.clientHeight - (title.offsetTop + title.offsetHeight)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(inner);
    ro.observe(title);
    return () => ro.disconnect();
  }, []);

  // Táctil: se abre sola al entrar en la franja central de la pantalla y queda abierta
  useEffect(() => {
    const el = ref.current;
    if (!el || mouse || reduced || stuck) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setStuck(true);
      },
      { rootMargin: '-35% 0px -35% 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [mouse, reduced, stuck]);

  const style = {
    '--gx0': `${path.from[0]}%`,
    '--gy0': `${path.from[1]}%`,
    '--gx1': `${path.to[0]}%`,
    '--gy1': `${path.to[1]}%`,
    '--how-dur': `${path.dur}s`,
    // desfase para que no arranquen todas del mismo punto
    '--how-delay': `${-index * 3.7}s`,
  };

  const enter = reduced
    ? {}
    : {
        initial: { opacity: 0, y: 18, filter: 'blur(8px)' },
        whileInView: { opacity: 1, y: 0, filter: 'blur(0px)', transitionEnd: { filter: 'none' } },
        viewport: { once: true, margin: '0px 0px -10% 0px' },
        transition: { duration: 0.6, ease: EASE, delay: index * 0.08 },
      };
  const curtain = {
    variants: reduced ? INSTANT : CURTAIN,
    initial: false,
    animate: open ? 'visible' : 'hidden',
  };
  const text = { ...curtain, variants: reduced ? INSTANT : TEXT };

  return (
    <MotionLi
      ref={ref}
      data-open={open ? '' : undefined}
      className={`how-card flex flex-col ${SPAN[index] ?? 'lg:col-span-2'}`}
      style={style}
      onPointerEnter={(e) => e.pointerType === 'mouse' && mouse && setHover(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(false)}
      // Solo el foco de teclado abre (un clic con mouse también enfoca, y no debe dejarla abierta al salir).
      // El foco lo toma el grupo interno (tarea 43: el <li> conserva su rol de ítem de lista); los eventos suben al <li>.
      onFocus={(e) => e.target.matches(':focus-visible') && setFocus(true)}
      onBlur={() => setFocus(false)}
      onClick={() => !mouse && setStuck(true)}
      {...enter}
    >
      <span aria-hidden="true" className="how-dots" />
      <span aria-hidden="true" className="how-glow" />
      <MotionDiv aria-hidden="true" className="how-curtain" {...curtain} />
      <div
        ref={innerRef}
        role="group"
        aria-labelledby={titleId}
        tabIndex={0}
        className="how-focus relative flex flex-1 flex-col outline-none"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-selva-500/30 bg-selva-500/10 text-selva-300">
          {item.icon}
        </span>
        <MotionH3
          ref={titleRef}
          id={titleId}
          className="mt-5 font-heading text-lg font-semibold text-ink-50 md:text-xl"
          initial={false}
          animate={{ y: open ? 0 : drop }}
          // al cerrar baja 0,18 s después, cuando la descripción ya se cerró
          transition={reduced ? { duration: 0 } : { duration: 0.3, ease: 'easeOut', delay: open ? 0 : 0.18 }}
        >
          {item.title}
        </MotionH3>
        <MotionDiv className="mt-2" {...text}>
          <p className="text-base leading-relaxed text-ink-300">{item.text}</p>
        </MotionDiv>
      </div>
    </MotionLi>
  );
}

export default function HowCards({ items }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const mouse = useMediaQuery('(hover: hover) and (pointer: fine)');

  // Animaciones pausadas con la grilla fuera de pantalla (con la pestaña oculta el navegador ya no las corre)
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    el.classList.add('how-paused');
    const io = new IntersectionObserver((entries) => {
      el.classList.toggle('how-paused', !entries.some((e) => e.isIntersecting));
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <ul
      ref={ref}
      className="mt-10 grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 md:mt-14 md:gap-5 lg:grid-cols-6"
    >
      {items.map((item, i) => (
        <HowCard key={item.key} index={i} item={item} mouse={mouse} reduced={!!reduced} />
      ))}
    </ul>
  );
}
