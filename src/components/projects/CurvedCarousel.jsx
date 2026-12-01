import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AnimatePresence,
  animate,
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import useElementWidth from '../../hooks/useElementWidth';
import { cardTransform, computeGeometry, imageLayoutId, mod } from './geometry';

const MotionDiv = motion.div;
const MotionImg = motion.img;
const MotionSpan = motion.span;

// Spring suave, sin rebote exagerado
const SPRING = { type: 'spring', stiffness: 110, damping: 20 };
// Solo se renderizan las tarjetas con |d| <= 3
const VISIBLE = 3;

// Movimiento automático: avanza solo hacia el proyecto siguiente, a velocidad constante
const AUTO_MS_PER_CARD = 6000; // una tarjeta cada 6 s
const AUTO_RAMP_MS = 600; // al retomar acelera de 0 a la velocidad normal en 0,6 s
// Esperas antes de retomar (ms)
const RESUME = {
  hover: 1000, // después de sacar el mouse
  pointer: 3000, // después de soltar un arrastre o un toque
  nav: 4000, // después de usar las flechas, el teclado o elegir una tarjeta lateral
  modal: 1000, // después de cerrar el modal
  enter: 1200, // después de la animación de entrada
};
const ROUND_BUTTON =
  'flex items-center justify-center rounded-full border border-ink-700 text-ink-50 transition-colors duration-200 hover:border-selva-500 hover:text-selva-400';
const pad = (n) => String(n).padStart(2, '0');

// Una tarjeta del arco. `k` es su posición virtual (sin módulo) y `pos` la posición
// animada del carrusel: d = k − pos (fraccional durante el spring y el arrastre).
function Card({
  k,
  pos,
  g,
  flat,
  entered,
  entranceDelay,
  text,
  layoutId,
  isCenter,
  hideImage,
  eager,
  centerRef,
  openLabel,
  detailsLabel,
  onClick,
}) {
  // Entrada: 0 = todas apiladas en el centro, 1 = desplegadas sobre el arco
  const spread = useMotionValue(entered ? 1 : 0);

  useEffect(() => {
    if (!entered || spread.get() === 1) return undefined;
    const controls = animate(spread, 1, {
      duration: 0.5,
      delay: entranceDelay,
      ease: [0.22, 1, 0.36, 1],
    });
    return () => controls.stop();
  }, [entered, entranceDelay, spread]);

  const transform = useTransform(() => cardTransform(k - pos.get(), g, { flat, spread: spread.get() }));
  // Las laterales se oscurecen según |d|
  const shade = useTransform(() => Math.min(Math.abs(k - pos.get()) * 0.22, 0.6));
  const zIndex = useTransform(() => 10 - Math.round(Math.abs(k - pos.get())));

  const Tag = isCenter ? 'button' : 'div';
  const imgProps = {
    src: text.image,
    alt: '',
    width: 1600,
    height: 1000,
    draggable: false,
    loading: eager ? 'eager' : 'lazy',
    decoding: 'async',
    className: 'absolute inset-0 size-full object-cover object-top',
  };

  return (
    <MotionDiv
      className="absolute left-1/2 [transform-style:preserve-3d]"
      style={{
        top: g.cardTop,
        width: g.W,
        height: g.H,
        marginLeft: -g.W / 2,
        transform,
        zIndex,
        willChange: 'transform',
      }}
    >
      <Tag
        ref={isCenter ? centerRef : undefined}
        type={isCenter ? 'button' : undefined}
        aria-label={isCenter ? openLabel : undefined}
        aria-hidden={isCenter ? undefined : true}
        onClick={onClick}
        className={`group/card relative block size-full cursor-pointer rounded-2xl text-left ${
          isCenter ? 'transition-transform duration-300 ease-out hover:-translate-y-1.5 focus-visible:-translate-y-1.5' : ''
        }`}
      >
        {/* Sin resplandor ni aro verde: la central se distingue por estar de frente y sin oscurecer */}
        <span className="absolute inset-0 overflow-hidden rounded-2xl bg-ink-800">
          {text.image && !hideImage &&
            (layoutId ? (
              // Solo la central lleva layoutId: es la que "vuela" al modal
              <MotionImg {...imgProps} layoutId={layoutId} />
            ) : (
              <img {...imgProps} />
            ))}

          <MotionSpan aria-hidden="true" className="pointer-events-none absolute inset-0 bg-ink-950" style={{ opacity: shade }} />

          {isCenter && (
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-300 group-hover/card:opacity-100 group-focus-visible/card:opacity-100">
              <span className="rounded-full bg-ink-950/80 px-4 py-2 text-sm font-medium text-ink-50 ring-1 ring-ink-700 backdrop-blur-sm">
                {detailsLabel}
              </span>
            </span>
          )}
        </span>
      </Tag>

      {/* Reflejo: copia invertida que se desvanece rápido (sin -webkit-box-reflect) */}
      {!flat && text.image && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-full mt-3 block w-full overflow-hidden rounded-2xl opacity-[0.12]"
          style={{
            height: g.H,
            maskImage: 'linear-gradient(to bottom, #000 0%, transparent 34%)',
            WebkitMaskImage: 'linear-gradient(to bottom, #000 0%, transparent 34%)',
          }}
        >
          <img {...imgProps} loading="lazy" className="size-full -scale-y-100 object-cover object-top" />
        </span>
      )}
    </MotionDiv>
  );
}

export default function CurvedCarousel({ projects, getText, slot, onSlotChange, onOpen, open, centerRef }) {
  const { t } = useTranslation();
  const flat = !!useReducedMotion();
  const sceneRef = useRef(null);
  const width = useElementWidth(sceneRef);
  const g = width ? computeGeometry(width) : null;
  const n = projects.length;
  const activeIndex = mod(slot, n);
  const active = getText(projects[activeIndex]);

  // Posición animada (en "tarjetas"). Sin límites: el loop sale del módulo.
  const pos = useMotionValue(slot);
  const trackOpacity = useMotionValue(1);

  // Entrada: se despliegan desde el centro la primera vez que el carrusel aparece
  const inView = useInView(sceneRef, { once: true, amount: 0.35 });
  const entered = flat || inView;

  // --- Movimiento automático ---
  // Todo vive en refs y en el valor animado `pos`: no hay re-render de React por frame.
  // El estado solo cambia cuando arranca o frena (para aria-live) y con el botón de pausa.
  const rootRef = useRef(null);
  const visible = useInView(sceneRef); // carrusel en pantalla
  const [userPaused, setUserPaused] = useState(false);
  const [autoMoving, setAutoMoving] = useState(false);
  const spring = useRef(null); // animación de acomodo en curso
  const auto = useRef({
    enabled: false, // condiciones "lentas" (estado de React), ver el effect de abajo
    driving: false, // el movimiento automático está moviendo `pos` ahora
    ramp: 0, // 0→1 aceleración al retomar
    hover: false,
    pointer: false, // arrastre o toque en curso
    focus: false, // foco del teclado adentro
    holdUntil: 0, // no retoma antes de este instante
    slot,
  });

  // Acomoda `pos` en una tarjeta con el spring habitual
  const settle = useCallback(
    (target) => {
      spring.current?.stop();
      spring.current = animate(pos, target, SPRING);
    },
    [pos]
  );

  const hold = useCallback((ms) => {
    auto.current.holdUntil = Math.max(auto.current.holdUntil, performance.now() + ms);
  }, []);

  // Frena el movimiento automático; la tarjeta más cercana se acomoda al centro
  const stopAuto = useCallback(() => {
    const a = auto.current;
    if (!a.driving) return;
    a.driving = false;
    setAutoMoving(false);
    settle(Math.round(pos.get()));
  }, [pos, settle]);

  const ready = !!g && n > 1;
  useEffect(() => {
    const a = auto.current;
    a.slot = slot;
    // Si deja de estar habilitado, el ciclo de frames lo frena en el frame siguiente
    a.enabled = !flat && ready && entered && visible && !open && !userPaused;
  }, [slot, flat, ready, entered, visible, open, userPaused]);

  // Esperas: después de la entrada y al cerrar el modal
  useEffect(() => {
    if (entered) hold(RESUME.enter);
  }, [entered, hold]);
  useEffect(() => {
    if (!open) hold(RESUME.modal);
  }, [open, hold]);

  useAnimationFrame((_, delta) => {
    const a = auto.current;
    const blocked =
      !a.enabled || a.hover || a.pointer || a.focus || document.hidden || performance.now() < a.holdUntil;
    if (blocked) {
      if (a.driving) stopAuto();
      return;
    }
    if (!a.driving) {
      a.driving = true;
      a.ramp = 0;
      spring.current?.stop();
      setAutoMoving(true);
    }
    // Arranque suave (smoothstep) y después velocidad constante. El delta se limita
    // para que no pegue un salto al volver de una pestaña en segundo plano.
    a.ramp = Math.min(1, a.ramp + delta / AUTO_RAMP_MS);
    const eased = a.ramp * a.ramp * (3 - 2 * a.ramp);
    const next = pos.get() + (Math.min(delta, 50) / AUTO_MS_PER_CARD) * eased;
    pos.set(next);
    // Título, categoría y contador cambian cuando cambia la tarjeta más cercana al centro
    const nearest = Math.round(next);
    if (nearest !== a.slot) {
      a.slot = nearest;
      onSlotChange(nearest);
    }
  });

  // Cambio hecho por el usuario (flechas, teclado, tarjeta lateral)
  const userGo = (target) => {
    const a = auto.current;
    if (a.driving) {
      a.driving = false;
      setAutoMoving(false);
    }
    hold(RESUME.nav);
    onSlotChange(target);
  };

  useEffect(() => {
    if (flat) {
      // Reduced-motion: salto directo + fade corto
      spring.current?.stop();
      pos.jump(slot);
      trackOpacity.jump(0.25);
      const controls = animate(trackOpacity, 1, { duration: 0.25 });
      return () => controls.stop();
    }
    // Si el cambio de tarjeta lo hizo el movimiento automático, `pos` ya va solo
    if (!auto.current.driving) settle(slot);
    return undefined;
  }, [slot, flat, pos, trackOpacity, settle]);

  useEffect(() => () => spring.current?.stop(), []);

  // Mouse encima (escena, título o flechas): frena y centra; al salir espera y retoma
  const onRootPointerEnter = (e) => {
    if (e.pointerType !== 'mouse') return;
    auto.current.hover = true;
    stopAuto();
  };
  const onRootPointerLeave = (e) => {
    if (e.pointerType !== 'mouse') return;
    auto.current.hover = false;
    hold(RESUME.hover);
  };

  // Toque o botón apretado: frena hasta soltar (aunque se suelte fuera del carrusel)
  const onRootPointerDown = () => {
    const a = auto.current;
    if (a.pointer) return;
    a.pointer = true;
    stopAuto();
    const release = () => {
      a.pointer = false;
      hold(RESUME.pointer);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
  };

  // Última forma de interacción: teclado (Tab o flechas) o puntero. Esc, Enter y espacio
  // no cuentan: cerrar con Esc un modal abierto con el mouse no es "navegar con teclado".
  const keyboardNav = useRef(false);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Tab' || e.key.startsWith('Arrow')) keyboardNav.current = true;
    };
    const onPointer = () => {
      keyboardNav.current = false;
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('pointerdown', onPointer, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('pointerdown', onPointer, true);
    };
  }, []);

  // Foco adentro: pausa solo si se viene navegando con teclado. Si el foco vuelve a la
  // tarjeta al cerrar un modal abierto con el mouse o el dedo, el carrusel retoma igual.
  const onRootFocus = () => {
    auto.current.focus = keyboardNav.current;
    if (auto.current.focus) stopAuto();
  };

  // Botón de pausa / reproducir. Al reanudar arranca enseguida (con la aceleración
  // suave), sin las esperas del toque ni del mouse que está sobre el botón.
  const togglePause = () => {
    if (userPaused) {
      const a = auto.current;
      a.holdUntil = 0;
      a.hover = false;
    }
    setUserPaused(!userPaused);
  };
  const onRootBlur = (e) => {
    if (rootRef.current?.contains(e.relatedTarget) || !auto.current.focus) return;
    auto.current.focus = false;
    hold(RESUME.hover);
  };

  // Precarga de la imagen anterior y siguiente (además de las vecinas renderizadas en eager)
  useEffect(() => {
    [slot - 1, slot + 1].forEach((k) => {
      const src = projects[mod(k, n)]?.image_url;
      if (src) new Image().src = src;
    });
  }, [slot, projects, n]);

  // --- Arrastre / swipe con pointer events ---
  const drag = useRef(null);
  const suppressClick = useRef(false);

  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY, active: false };
  };

  const onPointerMove = (e) => {
    const state = drag.current;
    if (!state || !g) return;
    const dx = e.clientX - state.x;
    const dy = e.clientY - state.y;
    if (!state.active) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        state.active = true;
        // Arranca desde donde esté `pos` (puede venir acomodándose): sin salto
        spring.current?.stop();
        state.base = pos.get() + dx / g.unit;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // El puntero ya no está activo: se sigue sin captura
        }
      } else if (Math.abs(dy) > 8) {
        // Gesto vertical: se deja scrollear la página
        drag.current = null;
      }
      return;
    }
    // Se mueve en vivo, como máximo una tarjeta
    pos.set(state.base - Math.max(-1, Math.min(1, dx / g.unit)));
  };

  const onPointerEnd = (e) => {
    const state = drag.current;
    drag.current = null;
    if (!state?.active || !g) return;
    suppressClick.current = true;
    setTimeout(() => {
      suppressClick.current = false;
    }, 0);
    const dx = e.type === 'pointercancel' ? 0 : e.clientX - state.x;
    const threshold = Math.min(60, g.unit * 0.15);
    if (dx <= -threshold) onSlotChange(slot + 1);
    else if (dx >= threshold) onSlotChange(slot - 1);
    else if (flat) pos.jump(slot);
    else settle(slot);
  };

  // Teclado: ← y → con el foco en el carrusel (la tarjeta central)
  const onKeyDown = (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    userGo(slot + (e.key === 'ArrowRight' ? 1 : -1));
    // La tarjeta central cambia de elemento: el foco pasa a la nueva central
    requestAnimationFrame(() => centerRef.current?.focus({ preventScroll: true }));
  };

  const handleCardClick = (k) => {
    if (suppressClick.current) return;
    if (k === slot) onOpen();
    else userGo(k);
  };

  // Tarjetas visibles, de afuera hacia adentro (la central queda arriba al apilarse)
  const ks = [];
  for (let k = slot - VISIBLE; k <= slot + VISIBLE; k++) ks.push(k);
  ks.sort((a, b) => Math.abs(b - slot) - Math.abs(a - slot));

  return (
    <div
      ref={rootRef}
      onPointerEnter={onRootPointerEnter}
      onPointerLeave={onRootPointerLeave}
      onPointerDown={onRootPointerDown}
      onFocus={onRootFocus}
      onBlur={onRootBlur}
    >
      <div
        ref={sceneRef}
        role="group"
        aria-roledescription={t('projects_carousel_roledesc')}
        aria-label={t('projects_carousel_label')}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        className="relative w-full select-none"
        style={{
          height: g ? g.sceneH : undefined,
          perspective: g ? `${g.perspective}px` : undefined,
          touchAction: 'pan-y',
        }}
      >
        {g && n > 0 && (
          <MotionDiv
            // La geometría queda fija dentro de cada instancia: se rearma al cambiar de tamaño
            key={`${g.mode}-${g.width}-${flat}`}
            className="absolute inset-0 [transform-style:preserve-3d]"
            style={{ opacity: trackOpacity }}
          >
            {ks.map((k) => {
              const project = projects[mod(k, n)];
              const text = getText(project);
              const isCenter = k === slot;
              return (
                <Card
                  key={k}
                  k={k}
                  pos={pos}
                  g={g}
                  flat={flat}
                  entered={entered}
                  entranceDelay={Math.abs(k - slot) * 0.1}
                  text={text}
                  layoutId={isCenter && !flat ? imageLayoutId(project.id) : undefined}
                  isCenter={isCenter}
                  hideImage={isCenter && open}
                  eager={Math.abs(k - slot) <= 1}
                  centerRef={centerRef}
                  openLabel={t('projects_open_aria', { title: text.title })}
                  detailsLabel={t('projects_view_details')}
                  onClick={() => handleCardClick(k)}
                />
              );
            })}
          </MotionDiv>
        )}
      </div>

      {/* Título y categoría · año del proyecto central */}
      <div className="mx-auto mt-4 min-h-[4.75rem] max-w-3xl px-6 text-center md:mt-6">
        <AnimatePresence mode="wait" initial={false}>
          <MotionDiv
            key={activeIndex}
            initial={{ opacity: 0, filter: flat ? 'blur(0px)' : 'blur(8px)' }}
            animate={{ opacity: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, filter: flat ? 'blur(0px)' : 'blur(8px)' }}
            transition={{ duration: 0.18 }}
          >
            <h3 className="text-2xl font-bold tracking-tight text-ink-50 md:text-3xl">{active.title}</h3>
            {active.meta && <p className="mt-2 text-sm text-ink-300">{active.meta}</p>}
          </MotionDiv>
        </AnimatePresence>
      </div>

      {/* Flechas + contador + pausa */}
      <div className="mt-8 flex items-center justify-center gap-4 md:gap-6">
        {/* Contrapeso del botón de pausa: el contador queda centrado */}
        {!flat && <span aria-hidden="true" className="w-9" />}

        <button
          type="button"
          onClick={() => userGo(slot - 1)}
          aria-label={t('projects_prev_aria')}
          className={`h-12 w-12 ${ROUND_BUTTON}`}
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        {/* Mientras se mueve solo no se anuncia cada cambio; los del usuario sí */}
        <p
          className="flex items-center gap-2 text-lg font-medium tabular-nums"
          role="status"
          aria-live={autoMoving ? 'off' : 'polite'}
        >
          <span className="sr-only">{t('projects_counter', { current: activeIndex + 1, total: n })}</span>
          <span aria-hidden="true" className="relative inline-flex h-7 overflow-hidden">
            <AnimatePresence mode="popLayout" initial={false}>
              <MotionSpan
                key={activeIndex}
                className="block leading-7 text-ink-50"
                initial={{ y: flat ? 0 : '100%', opacity: flat ? 0 : 1 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: flat ? 0 : '-100%', opacity: flat ? 0 : 1 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              >
                {pad(activeIndex + 1)}
              </MotionSpan>
            </AnimatePresence>
          </span>
          <span aria-hidden="true" className="text-ink-500">
            / {pad(n)}
          </span>
        </p>

        <button
          type="button"
          onClick={() => userGo(slot + 1)}
          aria-label={t('projects_next_aria')}
          className={`h-12 w-12 ${ROUND_BUTTON}`}
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        {/* Pausa / reproducir el movimiento automático (no existe con reduced-motion).
            Si el usuario lo pausa, queda pausado hasta que lo reanude. */}
        {!flat && (
          <button
            type="button"
            onClick={togglePause}
            aria-pressed={userPaused}
            aria-label={t(userPaused ? 'projects_play_aria' : 'projects_pause_aria')}
            className={`h-9 w-9 text-ink-300 ${ROUND_BUTTON}`}
          >
            {userPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>
    </div>
  );
}
