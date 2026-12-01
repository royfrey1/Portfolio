import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'motion/react';
import SectionLine from '../SectionLine';
import useHeaderMotion from '../../hooks/useHeaderMotion';
import WordPullUp, { TITLE_DELAY } from '../WordPullUp';
import useMediaQuery from '../../hooks/useMediaQuery';
import useElementWidth from '../../hooks/useElementWidth';
import BorderGlow from '../BorderGlow';
import TestimonialCard from './TestimonialCard';
import { cubicBezier, crossingTime } from './bezier';
import { CARD_FRAME, CARD_LAYOUT, CARD_SOLID, CARD_STYLE, FOG_CONTENT_OPACITY, FOG_FACE } from './cardStyle';
import { useTestimonios } from './useTestimonios';
import TestimonialsBackdrop from './TestimonialsBackdrop';

const MotionDiv = motion.div;
const MotionP = motion.p;

const EASE = [0.22, 1, 0.36, 1];

// ----- Valores del efecto -----
// Profundidad real: las tarjetas viajan por un rayo hacia un punto de fuga ubicado ARRIBA A LA DERECHA
// de la sección (detrás del título y la intro). La saliente se achica, se oscurece y sube en diagonal;
// la entrante nace en ese mismo punto y vuelve por el mismo camino. Las dos son OPACAS en todo momento
// (la entrante arranca con la niebla al 100 %, o sea invisible sobre el fondo; nunca es translúcida), así
// una no se ve a través de la otra. La saliente se desvanece solo al final del recorrido.
const DEPTH = {
  perspective: 1100, // px
  originX: 150, // % del ancho de la zona de tarjetas: punto de fuga a la derecha, detrás del texto
  originY: -60, // %: por encima de la zona (esquina superior derecha de la sección)
  z: -1250, // px: hasta dónde se hunde la tarjeta
  xFactor: 0.3, // residual en x = ancho de la zona × 0,3 (hacia la derecha)
  yFactor: -0.256, // residual en y = ancho de la zona × −0,256 (hacia arriba): trayecto de ≈31° sobre la horizontal
  rotate: 20, // grados de rotateY
  fog: 0.6, // oscurecimiento máximo de la saliente (capa interna 0 → 0,6)
  outDuration: 1.05, // s
  inDuration: 1.0, // s
  delay: 0.2, // la entrante arranca 200 ms después de la saliente
  dissolveFrom: 0.72, // desde el 72 % del recorrido la niebla de la saliente sube de DEPTH.fog a 1 (se disuelve en el fondo)
  dissolveTo: 0.9, // y llega a 1 (color del fondo) al 90 %: el último 10 % es invisible, antes de desmontarse
  textFade: 0.3, // s: el texto de la saliente se apaga rápido; queda su silueta viajando
  easeOut: [0.3, 0.1, 0.3, 1], // arranca enseguida (≈7 % del recorrido a los 100 ms) y acelera hacia el medio
  easeIn: [0.16, 1, 0.3, 1], // la entrante llega desacelerando
};
const SLIDE = { perspective: 900, z: -300, rotate: 8, x: 24, fog: 0.5, outDuration: 0.45, inDuration: 0.5, delay: 0.08, textFade: 0.15 }; // < 1024 px
const FADE = { out: 0.11, in: 0.14 }; // reduced-motion: la saliente se desvanece y recién después aparece la entrante

const bezierOf = (c) => cubicBezier(...c);
// Instante exacto del cruce de profundidad (con las curvas reales): ahí se intercambia el z-index
const CROSS = {
  depth: crossingTime({ outEase: bezierOf(DEPTH.easeOut), outDuration: DEPTH.outDuration, inEase: bezierOf(DEPTH.easeIn), inDuration: DEPTH.inDuration, delay: DEPTH.delay }),
  slide: crossingTime({ outEase: bezierOf(EASE), outDuration: SLIDE.outDuration, inEase: bezierOf(EASE), inDuration: SLIDE.inDuration, delay: SLIDE.delay }),
};
// Bloqueo del cambio por rueda y pausa del BorderGlow: lo que dura la transición
const LOCK_MS = { depth: 1250, slide: 600, fade: 300 };

// ----- Rueda -----
const WHEEL_THRESHOLD = 24; // px acumulados para cambiar de tarjeta
const GESTURE_GAP = 140; // ms sin eventos de rueda = gesto nuevo
const SWIPE_MIN = 50; // px de swipe horizontal

// Variantes de cada modo. `custom` = dirección (1 siguiente, −1 anterior): solo cambia el signo del rotateY.
// z-index: la saliente va ARRIBA (2) hasta el cruce y la entrante (1) pasa a ir arriba (2) en ese instante.
function makeVariants(mode, zoneWidth) {
  if (mode === 'fade') {
    // Secuencial (mode="wait" en AnimatePresence): sin superposición, nunca se transparentan entre sí
    return {
      enter: { opacity: 0 },
      center: { opacity: 1, transition: { duration: FADE.in } },
      exit: { opacity: 0, transition: { duration: FADE.out } },
    };
  }
  if (mode === 'slide') {
    return {
      // visibility: la entrante no existe visualmente durante su desfase (nada de opacidad fraccionaria)
      enter: (dir) => ({ opacity: 1, visibility: 'hidden', z: SLIDE.z, x: dir * SLIDE.x, rotateY: dir * SLIDE.rotate }),
      center: {
        opacity: 1,
        visibility: 'visible',
        z: 0,
        x: 0,
        rotateY: 0,
        transition: {
          delay: SLIDE.delay,
          duration: SLIDE.inDuration,
          ease: EASE,
          visibility: { delay: SLIDE.delay, duration: 0 },
        },
      },
      exit: (dir) => ({
        opacity: 1, // la saliente nunca baja su opacidad: se disuelve en el fondo con la niebla (--fog → 1)
        z: SLIDE.z,
        x: -dir * SLIDE.x,
        rotateY: -dir * SLIDE.rotate,
        transition: {
          duration: SLIDE.outDuration,
          ease: EASE,
        },
      }),
    };
  }
  const x = zoneWidth * DEPTH.xFactor;
  const y = zoneWidth * DEPTH.yFactor;
  return {
    enter: (dir) => ({ opacity: 1, visibility: 'hidden', z: DEPTH.z, x, y, rotateY: -dir * DEPTH.rotate }),
    center: {
      opacity: 1,
      visibility: 'visible',
      z: 0,
      x: 0,
      y: 0,
      rotateY: 0,
      transition: {
        delay: DEPTH.delay,
        duration: DEPTH.inDuration,
        ease: DEPTH.easeIn,
        visibility: { delay: DEPTH.delay, duration: 0 },
      },
    },
    exit: (dir) => ({
      opacity: 1, // siempre opaca: la disolución en el fondo la hace la niebla
      z: DEPTH.z,
      x,
      y,
      rotateY: dir * DEPTH.rotate,
      transition: {
        duration: DEPTH.outDuration,
        ease: DEPTH.easeOut,
      },
    }),
  };
}

// Niebla: capa interna oscura sobre la tarjeta; hereda las etiquetas enter/center/exit del padre.
// La entrante empieza al 100 % (invisible sobre el fondo) y se aclara en el recorrido; la saliente se
// oscurece de forma gradual.
function makeFogVariants(mode) {
  if (mode === 'fade') return {};
  if (mode === 'slide') {
    return {
      enter: { '--fog': 1 },
      center: { '--fog': 0, transition: { delay: SLIDE.delay, duration: SLIDE.inDuration, ease: EASE } },
      // oscurece hasta SLIDE.fog y en el tramo final se disuelve en el fondo (niebla 1)
      exit: { '--fog': [null, SLIDE.fog, 1, 1], transition: { duration: SLIDE.outDuration, times: [0, DEPTH.dissolveFrom, DEPTH.dissolveTo, 1], ease: ['linear', 'linear', 'linear'] } },
    };
  }
  return {
    enter: { '--fog': 1 },
    center: { '--fog': 0, transition: { delay: DEPTH.delay, duration: DEPTH.inDuration, ease: DEPTH.easeIn } },
    // 0 → DEPTH.fog hasta el 78 % del recorrido y luego → 1 (la cara y el borde terminan con el color del fondo)
    exit: { '--fog': [null, DEPTH.fog, 1, 1], transition: { duration: DEPTH.outDuration, times: [0, DEPTH.dissolveFrom, DEPTH.dissolveTo, 1], ease: [[0.3, 0, 0.7, 1], 'linear', 'linear'] } },
  };
}

// Contenido (texto) de la tarjeta: el de la saliente se apaga rápido (queda su silueta oscura viajando,
// sin letras fantasma); el de la entrante aparece cuando ya viene cerca.
function makeContentVariants(mode) {
  if (mode === 'fade') return {};
  const c = mode === 'slide' ? SLIDE : DEPTH;
  const delay = mode === 'slide' ? SLIDE.delay : DEPTH.delay;
  const inDur = mode === 'slide' ? SLIDE.inDuration : DEPTH.inDuration;
  return {
    enter: { opacity: 0 },
    // La entrante muestra su texto cuando ya viene cerca (a la mitad del recorrido en escritorio, antes en celular)
    center: { opacity: 1, transition: { delay: delay + inDur * (mode === 'slide' ? 0.2 : 0.5), duration: mode === 'slide' ? 0.2 : 0.3, ease: 'linear' } },
    exit: { opacity: 0, transition: { duration: c.textFade, ease: 'linear' } },
  };
}

const pad = (n) => String(n).padStart(2, '0');

function Chevron({ dir }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={dir === 'prev' ? 'm15 6-6 6 6 6' : 'm9 6 6 6-6 6'} />
    </svg>
  );
}

function ArrowButton({ dir, disabled, onClick, label }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={disabled || undefined}
      onClick={() => {
        if (!disabled) onClick();
      }}
      className={`flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-ink-50 shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] backdrop-blur-md transition-[background-color,border-color,opacity,scale] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-selva-400 ${
        disabled
          ? 'cursor-not-allowed opacity-40'
          : 'hover:border-selva-500/60 hover:bg-selva-500/15 active:scale-95'
      }`}
    >
      <Chevron dir={dir} />
    </button>
  );
}

function MouseIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
      <rect x="6" y="2.5" width="12" height="19" rx="6" />
      <path d="M12 7v3" />
    </svg>
  );
}

// Misma medida que una tarjeta real (para no saltar al cargar)
function SkeletonCard() {
  return (
    <div aria-hidden="true" className={`flex h-full flex-col lg:min-h-[420px] xl:min-h-0 ${CARD_LAYOUT} ${CARD_FRAME}`} style={CARD_STYLE}>
      <div className="h-8" />
      <div className="mt-1 flex flex-col gap-[13px]">
        <div className="h-8 w-full animate-pulse rounded bg-white/5" />
        <div className="h-8 w-11/12 animate-pulse rounded bg-white/5" />
        {/* Nº de líneas según el ancho: 4 en celular y escritorio, 2 en tablet, 5 en laptop angosta (cercano a la tarjeta real) */}
        <div className="h-8 w-10/12 animate-pulse rounded bg-white/5 md:hidden lg:block" />
        <div className="h-8 w-2/3 animate-pulse rounded bg-white/5 md:hidden lg:block" />
        <div className="hidden h-8 w-1/2 animate-pulse rounded bg-white/5 lg:block xl:hidden" />
      </div>
      <div className="mt-6 flex items-center gap-4">
        <div className="h-11 w-11 animate-pulse rounded-full bg-white/5" />
        <div className="space-y-2">
          <div className="h-4 w-32 animate-pulse rounded bg-white/5" />
          <div className="h-3 w-20 animate-pulse rounded bg-white/5" />
        </div>
      </div>
    </div>
  );
}

// Testimonios: tarjetas que cambian con la rueda / flechas / puntos / teclado / swipe y
// giran por detrás de la columna de texto. Si la carga falla o no hay filas, no se renderiza
// nada (ni encabezado ni línea).
export default function Testimonials() {
  const { t } = useTranslation();
  const { status, items } = useTestimonios();
  const { ref, reduced, inView, lineDuration, enter } = useHeaderMotion();
  const desktop = useMediaQuery('(min-width: 1024px)');
  const finePointer = useMediaQuery('(hover: hover) and (pointer: fine)');

  const zoneRef = useRef(null);
  const zoneWidth = useElementWidth(zoneRef);

  const [{ index, dir }, setPos] = useState({ index: 0, dir: 1 });
  const [usedWheel, setUsedWheel] = useState(false);
  const indexRef = useRef(0);
  const stepRef = useRef(() => {});
  const swipe = useRef(null);

  const count = items.length;
  const mode = reduced ? 'fade' : desktop ? 'depth' : 'slide';
  const modeRef = useRef(mode);
  // Mientras la tarjeta se mueve en 3D el BorderGlow no sigue al mouse (la posición no es fiable)
  const [moving, setMoving] = useState(false);
  // Orden de profundidad: hasta el cruce la saliente va arriba; desde el cruce, la entrante
  const [crossed, setCrossed] = useState(true);
  const crossTimer = useRef(0);
  // Autorreparación: cambiar la `key` del AnimatePresence lo remonta con `initial={false}`: solo queda la tarjeta activa en reposo
  const [epoch, setEpoch] = useState(0);

  // ----- Candado único de transición (tarea 23) -----
  // TODO pedido de cambio (rueda, swipe, flechas, puntos, teclado) pasa por requestChange. Hay UNA transición a la vez:
  // dura hasta que la saliente se desmonta (onExitComplete) Y la entrante llegó a reposo (onAnimationComplete 'center'),
  // con un temporizador de respaldo. Durante el candado TODO pedido (rueda, swipe, flechas, puntos, teclado) se ignora en
  // silencio: sin cola ni pedido pendiente.
  const lockedRef = useRef(false);
  const txRef = useRef({ exit: false, enter: false });
  const backupTimer = useRef(0);
  const settleTimer = useRef(0);
  const zoneNode = zoneRef;

  const startTransition = useRef(() => {});
  // Cierra la transición: verifica el invariante (una sola tarjeta montada, en reposo) y repara si hace falta;
  // recién después libera el candado.
  const settle = useCallback((forced) => {
    clearTimeout(backupTimer.current);
    clearTimeout(settleTimer.current);
    const finish = () => {
      let broken = forced;
      const slides = zoneNode.current ? zoneNode.current.querySelectorAll('[aria-roledescription=slide]') : [];
      if (slides.length !== 1) broken = true;
      else {
        const el = slides[0];
        const root = el.firstElementChild;
        const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
        const fog = parseFloat(getComputedStyle(root).getPropertyValue('--fog') || '0');
        if (!m.isIdentity || fog > 0.001 || getComputedStyle(el).visibility === 'hidden' || getComputedStyle(el).opacity !== '1') broken = true;
      }
      if (broken) setEpoch((e) => e + 1);
      clearTimeout(crossTimer.current);
      setCrossed(true);
      setMoving(false);
      lockedRef.current = false;
    };
    if (forced) finish();
    else settleTimer.current = setTimeout(finish, 60); // el DOM de la saliente se retira justo después de onExitComplete
  }, [zoneNode]);

  const doStart = (next, source) => {
    const direction = next > indexRef.current ? 1 : -1;
    indexRef.current = next;
    lockedRef.current = true;
    txRef.current = { exit: false, enter: false };
    setPos({ index: next, dir: direction });
    setMoving(true);
    const cross = CROSS[modeRef.current];
    if (cross !== undefined) {
      setCrossed(false);
      clearTimeout(crossTimer.current);
      crossTimer.current = setTimeout(() => setCrossed(true), cross * 1000);
    }
    if (source === 'wheel') setUsedWheel(true);
    // respaldo: duración de la transición + 600 ms, con tope de 2,5 s
    clearTimeout(backupTimer.current);
    backupTimer.current = setTimeout(() => settle(true), Math.min(2500, LOCK_MS[modeRef.current] + 600));
  };

  const requestChange = useCallback(
    (target, source) => {
      const next = Math.max(0, Math.min(items.length - 1, target));
      if (lockedRef.current) return; // transición en curso: se ignora en silencio (sin cola)
      if (next === indexRef.current) return;
      startTransition.current(next, source);
    },
    [items.length]
  );

  const onExitComplete = () => {
    if (!lockedRef.current) return;
    txRef.current.exit = true;
    if (txRef.current.enter) settle(false);
  };
  const onEnterComplete = () => {
    if (!lockedRef.current) return;
    txRef.current.enter = true;
    if (txRef.current.exit) settle(false);
  };

  useEffect(
    () => () => {
      clearTimeout(backupTimer.current);
      clearTimeout(settleTimer.current);
      clearTimeout(crossTimer.current);
    },
    []
  );

  // Si la pestaña se oculta en plena transición, se completa de inmediato (estado final consistente al volver)
  useEffect(() => {
    const onVis = () => {
      if (document.hidden && lockedRef.current) {
        settle(true);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [settle]);

  useEffect(() => {
    modeRef.current = mode;
    startTransition.current = doStart;
    stepRef.current = (delta, source) => requestChange(indexRef.current + delta, source);
  });

  // Rueda sobre la zona de tarjetas: listener nativo no pasivo (el onWheel de React es pasivo
  // y no permite preventDefault). Un cambio por gesto; en los extremos se libera el scroll de
  // la página, pero solo se evalúa en un gesto NUEVO (así la inercia de un gesto que acaba de
  // llegar a la última tarjeta no empuja la página).
  useEffect(() => {
    const el = zoneRef.current;
    if (!el) return undefined;
    const g = { last: -Infinity, mode: null, acc: 0, changed: false };

    const onWheel = (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 16;
      else if (e.deltaMode === 2) dy *= window.innerHeight;
      if (dy === 0) return;

      const now = performance.now();
      if (now - g.last > GESTURE_GAP) {
        g.mode = null;
        g.acc = 0;
        g.changed = false;
      }
      g.last = now;

      if (g.mode === null) {
        const i = indexRef.current;
        const atEdge = (dy > 0 && i === count - 1) || (dy < 0 && i === 0);
        g.mode = atEdge ? 'release' : 'capture';
      }
      if (g.mode === 'release') return; // el scroll sigue en la página

      e.preventDefault(); // también mientras está bloqueado dentro del mismo gesto
      if (g.changed || lockedRef.current) return;
      g.acc += dy;
      if (Math.abs(g.acc) >= WHEEL_THRESHOLD) {
        g.changed = true;
        stepRef.current(g.acc > 0 ? 1 : -1, 'wheel');
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [count, status]);

  if (status === 'error' || (status === 'ready' && count === 0)) return null;

  const loading = status === 'loading';
  const variants = makeVariants(mode, zoneWidth);
  // Cara: anima --fog (el oscurecimiento es de la propia cara y del borde; sin capa semitransparente)
  const faceFog = mode !== 'fade';
  const fogVariants = makeFogVariants(mode);
  const contentVariants = makeContentVariants(mode);
  const follow = finePointer && !reduced;
  const current = items[index];

  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') stepRef.current(1, 'key');
    else if (e.key === 'ArrowLeft') stepRef.current(-1, 'key');
    else if (e.key === 'Home') requestChange(0, 'key');
    else if (e.key === 'End') requestChange(count - 1, 'key');
    else return;
    e.preventDefault();
  };

  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse') return;
    swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) >= SWIPE_MIN && Math.abs(dx) > Math.abs(dy) * 1.2) stepRef.current(dx < 0 ? 1 : -1, 'swipe');
  };

  return (
    <section
      id="testimonios"
      aria-labelledby="testimonios-title"
      className="relative scroll-mt-[104px] overflow-clip bg-ink-950 pb-16 md:pb-24"
    >
      <TestimonialsBackdrop />
      <div className="mx-auto max-w-7xl px-6">
        <div
          ref={ref}
          className="relative grid grid-cols-1 gap-8 pt-8 md:pt-12 lg:grid-cols-12 lg:grid-rows-[1fr_auto] lg:gap-x-10 lg:gap-y-8 xl:gap-x-16"
        >
          <SectionLine reduced={reduced} inView={inView} lineDuration={lineDuration} />

          {/* Texto: por ENCIMA de las tarjetas (z-20), a la derecha en escritorio */}
          <div className="relative z-20 lg:col-span-5 lg:col-start-8 lg:row-start-1">
            <WordPullUp
              id="testimonios-title"
              text={t('testimonials_title')}
              inView={inView}
              delay={TITLE_DELAY}
              className="text-4xl font-bold leading-[1.05] tracking-tight text-ink-50 md:text-6xl"
            />
            <MotionP {...enter(1)} className="mt-5 max-w-[40ch] text-base leading-relaxed text-ink-300 md:text-lg">
              {t('testimonials_intro')}
            </MotionP>
          </div>

          {/* Tarjetas: por DEBAJO del texto (z-10), pueden desbordar hacia la derecha */}
          <div
            ref={zoneRef}
            role={loading ? undefined : 'group'}
            aria-roledescription={loading ? undefined : 'carousel'}
            aria-label={loading ? undefined : t('testimonials_carousel_label')}
            tabIndex={loading ? undefined : 0}
            onKeyDown={loading ? undefined : onKeyDown}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            style={{ touchAction: 'pan-y' }}
            className="relative z-10 rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-selva-400 lg:col-span-7 lg:col-start-1 lg:row-span-2 lg:row-start-1"
            aria-busy={loading}
          >
            {loading ? (
              <SkeletonCard />
            ) : (
              <div
                className="relative grid h-full"
                // La perspectiva va en el padre DIRECTO de las tarjetas (si no, no hay Z real)
                style={{
                  perspective: mode === 'slide' ? SLIDE.perspective : DEPTH.perspective,
                  perspectiveOrigin: mode === 'depth' ? `${DEPTH.originX}% ${DEPTH.originY}%` : '50% 50%',
                }}
              >
                {/* Pila invisible: reserva el alto de la tarjeta más larga */}
                {items.map((item) => (
                  <div key={item.id} aria-hidden="true" inert className="pointer-events-none invisible col-start-1 row-start-1 flex flex-col">
                    <TestimonialCard item={item} interactive={false} />
                  </div>
                ))}
                {/* display: contents: el último hijo es la tarjeta que llega y el anterior la que se va */}
                <div
                  className="group/tm contents [&>*:last-child]:z-[var(--zn)] [&>*:not(:last-child)]:z-[var(--zo)]"
                  data-moving={mode !== 'fade' && moving ? 'true' : 'false'}
                  style={{ '--zn': crossed ? 2 : 1, '--zo': crossed ? 1 : 2 }}
                >
                <AnimatePresence key={epoch} initial={false} custom={dir} mode={mode === 'fade' ? 'wait' : 'sync'} onExitComplete={onExitComplete}>
                  <MotionDiv
                    key={current.id}
                    custom={dir}
                    variants={variants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    role="group"
                    aria-roledescription="slide"
                    aria-label={t('testimonials_slide', { current: index + 1, total: count })}
                    onAnimationComplete={(def) => { if (def === 'center') onEnterComplete(); }}
                    style={{ backfaceVisibility: 'hidden' }}
                    className="absolute inset-0 col-start-1 row-start-1"
                  >
                    <BorderGlow
                      background={faceFog ? FOG_FACE : CARD_SOLID}
                      variants={faceFog ? fogVariants : undefined}
                      follow={follow}
                      paused={moving}
                    >
                      {/* opacidad del contenido derivada de la misma curva --fog */}
                      <div className="flex flex-1 flex-col" style={faceFog ? { opacity: FOG_CONTENT_OPACITY } : undefined}>
                        <MotionDiv variants={contentVariants} className="flex flex-1 flex-col">
                          <TestimonialCard item={current} framed={false} />
                        </MotionDiv>
                      </div>
                    </BorderGlow>
                  </MotionDiv>
                </AnimatePresence>
                </div>
              </div>
            )}
          </div>

          {/* Controles: abajo, alineados con el borde inferior de la tarjeta */}
          <div className="relative z-20 flex min-h-[80px] flex-col items-center gap-4 lg:col-span-5 lg:col-start-8 lg:row-start-2 lg:min-h-12 lg:items-start lg:self-end">
            {!loading && (
              <>
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-3 lg:justify-start">
                  <div className="flex items-center gap-2">
                    <ArrowButton
                      dir="prev"
                      label={t('testimonials_prev')}
                      disabled={index === 0}
                      onClick={() => requestChange(indexRef.current - 1, 'arrow')}
                    />
                    <ArrowButton
                      dir="next"
                      label={t('testimonials_next')}
                      disabled={index === count - 1}
                      onClick={() => requestChange(indexRef.current + 1, 'arrow')}
                    />
                  </div>
                  <span aria-hidden="true" className="text-sm tabular-nums text-ink-300">
                    <span className="text-ink-50">{pad(index + 1)}</span> / {pad(count)}
                  </span>
                  <div className="flex items-center">
                    {items.map((item, i) => (
                      <button
                        key={item.id}
                        type="button"
                        aria-label={t('testimonials_goto', { n: i + 1 })}
                        aria-current={i === index ? 'true' : undefined}
                        onClick={() => requestChange(i, 'dot')}
                        className="group flex h-6 items-center px-[3px] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-selva-400"
                      >
                        <span
                          className={`block h-1.5 rounded-full transition-[width,background-color] duration-300 ${
                            i === index ? 'w-6 bg-selva-500' : 'w-1.5 bg-white/20 group-hover:bg-white/40'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                {finePointer && (
                  <p
                    aria-hidden="true"
                    className={`flex items-center gap-2 text-xs text-ink-300 transition-opacity duration-500 ${
                      usedWheel ? 'opacity-0' : 'opacity-100'
                    }`}
                  >
                    <MouseIcon />
                    {t('testimonials_hint')}
                  </p>
                )}
                <p className="sr-only" aria-live="polite">
                  {t('testimonials_live', { current: index + 1, total: count, name: current.name })}
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
