import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'motion/react';

const MotionSpan = motion.span;
const MotionP = motion.p;

const EASE = [0.22, 1, 0.36, 1];
// Indicador del chip activo: spring suave, único por panel (layoutId)
const SPRING = { type: 'spring', stiffness: 160, damping: 22 };

// Descripción: entra palabra por palabra (16 ms por palabra, con tope de 130 ms en total para no pasar
// de ~350 ms: 0,22 s por palabra) con fade + subida 8 → 0 px + blur 6 → 0; sale en 0,16 s subiendo 6 px con blur 4.
// Reduced-motion: solo un cambio de opacidad rápido (sin blur, desplazamiento ni escalonado).
function Description({ text, reduced }) {
  const words = text.split(' ');
  const stagger = Math.min(0.016, 0.13 / Math.max(words.length - 1, 1));

  if (reduced) {
    return (
      <MotionP
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: 0.15 } }}
        exit={{ opacity: 0, transition: { duration: 0.1 } }}
        className="col-start-1 row-start-1"
      >
        {text}
      </MotionP>
    );
  }

  return (
    <MotionP
      initial="hidden"
      animate="show"
      exit="exit"
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: stagger } },
        exit: {
          opacity: 0,
          y: -6,
          filter: 'blur(4px)',
          transition: { duration: 0.16, ease: EASE },
        },
      }}
      className="col-start-1 row-start-1"
    >
      {words.map((word, i) => (
        <span key={`${word}-${i}`}>
          <MotionSpan
            className="inline-block"
            variants={{
              hidden: { opacity: 0, y: 8, filter: 'blur(6px)' },
              show: {
                opacity: 1,
                y: 0,
                filter: 'blur(0px)',
                transitionEnd: { filter: 'none' },
                transition: { duration: 0.22, ease: EASE },
              },
            }}
          >
            {word}
          </MotionSpan>
          {i < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </MotionP>
  );
}

// Mini menú "Incluye": chips (un tablist anidado) + caja con la descripción del ítem elegido.
// - El primer ítem arranca elegido y vuelve a él cuando el servicio se desactiva.
// - Altura estable: la caja y la fila de chips reservan el alto del caso más largo de TODOS
//   los servicios (copias invisibles y aria-hidden apiladas en la misma celda de grilla).
// - ARIA: tablist anidado (aria-label "Incluye"), chips role="tab" con roving tabindex,
//   ← → Home End con activación automática; la caja es el tabpanel (aria-labelledby = chip activo).
export default function IncludesMenu({ serviceKey, items, allItems, active, reduced }) {
  const { t } = useTranslation();
  const [sel, setSel] = useState(0);
  const chipRefs = useRef([]);
  const n = items.length;
  const safeSel = Math.min(sel, n - 1);

  // Al cambiar de servicio, el ítem vuelve al primero (cuando el panel ya salió de pantalla)
  useEffect(() => {
    if (active) return undefined;
    const id = setTimeout(() => setSel(0), 400);
    return () => clearTimeout(id);
  }, [active]);

  const go = (index) => {
    const next = (index + n) % n;
    setSel(next);
    chipRefs.current[next]?.focus();
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') go(safeSel + 1);
    else if (e.key === 'ArrowLeft') go(safeSel - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(n - 1);
    else return;
    e.preventDefault();
  };

  const chipId = (i) => `svc-chip-${serviceKey}-${i}`;
  const panelId = `svc-chipanel-${serviceKey}`;
  const chipBase = 'inline-flex h-9 items-center rounded-full px-3.5 text-sm font-medium whitespace-nowrap';

  return (
    <div>
      <p id={`svc-incl-${serviceKey}`} className="text-xs font-medium uppercase tracking-[0.2em] text-ink-500">
        {t('services_includes_label')}
      </p>

      {/* Chips */}
      <div className="mt-2 grid">
        <div
          role="tablist"
          aria-label={t('services_includes_label')}
          onKeyDown={onKeyDown}
          className="col-start-1 row-start-1 flex flex-wrap gap-2"
        >
          {items.map((item, i) => {
            const selected = i === safeSel;
            return (
              <button
                key={item.title}
                ref={(el) => {
                  chipRefs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={chipId(i)}
                aria-selected={selected}
                aria-controls={panelId}
                tabIndex={selected ? 0 : -1}
                onClick={() => setSel(i)}
                className={`${chipBase} relative border border-white/10 bg-white/[0.04] transition-[color,scale,border-color] duration-150 active:scale-[0.97] ${
                  selected ? 'text-ink-50' : 'text-ink-300 hover:border-white/20 hover:text-ink-50'
                }`}
              >
                {selected && (
                  <MotionSpan
                    layoutId={`svc-chip-indicator-${serviceKey}`}
                    aria-hidden="true"
                    className="absolute -inset-px rounded-full border border-selva-500/70 bg-selva-500/15"
                    transition={reduced ? { duration: 0 } : SPRING}
                  />
                )}
                <span className="relative">{item.title}</span>
              </button>
            );
          })}
        </div>

        {/* Copias invisibles de los chips de cada servicio: la fila reserva el alto del caso más ancho */}
        {allItems.map((list, k) => (
          <div
            key={k}
            aria-hidden="true"
            className="pointer-events-none invisible col-start-1 row-start-1 flex flex-wrap gap-2"
          >
            {list.map((item) => (
              <span key={item.title} className={`${chipBase} border border-transparent`}>
                {item.title}
              </span>
            ))}
          </div>
        ))}
      </div>

      {/* Descripción del ítem elegido (tabpanel) */}
      <div
        role="tabpanel"
        id={panelId}
        aria-labelledby={chipId(safeSel)}
        className="mt-2.5 grid rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm leading-relaxed text-ink-300"
      >
        <AnimatePresence mode="wait" initial={false}>
          <Description
            key={`${serviceKey}-${safeSel}`}
            text={items[safeSel].desc}
            reduced={reduced}
          />
        </AnimatePresence>

        {/* Copias invisibles de TODAS las descripciones: la caja reserva el alto de la más larga */}
        {allItems.flat().map((item) => (
          <p key={item.title} aria-hidden="true" className="invisible col-start-1 row-start-1">
            {item.desc}
          </p>
        ))}
      </div>
    </div>
  );
}
