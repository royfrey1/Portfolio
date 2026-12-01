import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'motion/react';
import FlowButton from '../FlowButton';
import useMediaQuery from '../../hooks/useMediaQuery';
import { getWhatsAppLinkProps } from '../../config/site';
import ServiceStage from './ServiceStage';
import IncludesMenu from './IncludesMenu';
import WebIcon from './icons/WebIcon';
import StoreIcon from './icons/StoreIcon';
import LandingIcon from './icons/LandingIcon';
import GearIcon from './icons/GearIcon';

const MotionDiv = motion.div;
const MotionSpan = motion.span;

const SERVICES = [
  { key: 'institutional', Icon: WebIcon },
  { key: 'store', Icon: StoreIcon },
  { key: 'landing', Icon: LandingIcon },
  { key: 'maintenance', Icon: GearIcon },
];

const EASE = [0.22, 1, 0.36, 1];
// Indicador de la pestaña activa: spring suave del lenguaje de movimiento (§4)
const SPRING = { type: 'spring', stiffness: 110, damping: 20 };

// Bloques del panel (mismo lenguaje que el mini menú "Incluye"): entran con fade + subida 8 → 0 px +
// blur 6 → 0 (0,33 s, escalonado de 60 ms) y salen en 0,17 s subiendo 6 px con blur 4.
// Reduced-motion: solo un fade corto.
const makeVariants = (reduced) => ({
  hidden: { opacity: 0, y: reduced ? 0 : 8, filter: reduced ? 'blur(0px)' : 'blur(6px)' },
  show: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transitionEnd: { filter: 'none' },
    transition: { duration: reduced ? 0.2 : 0.33, ease: EASE },
  },
  exit: {
    opacity: 0,
    y: reduced ? 0 : -6,
    filter: reduced ? 'blur(0px)' : 'blur(4px)',
    // Al terminar de salir vuelve (ya invisible) a la posición de entrada
    transitionEnd: { y: reduced ? 0 : 8 },
    transition: { duration: reduced ? 0.15 : 0.17, ease: EASE },
  },
});

function Panel({ service, active, reduced, allItems }) {
  const { t, i18n } = useTranslation();
  const { key, Icon } = service;
  const child = makeVariants(reduced);
  const title = t(`service_${key}_title`);
  const items = allItems[SERVICES.findIndex((x) => x.key === key)];
  // "Hola Roy, vi tu página y quiero consultar por: {servicio}" (sin número va a #contacto)
  const link = getWhatsAppLinkProps(
    i18n.resolvedLanguage || i18n.language,
    t('service_whatsapp_message', { service: title }),
    'servicios'
  );

  return (
    <MotionDiv
      role="tabpanel"
      id={`svc-panel-${key}`}
      aria-labelledby={`svc-tab-${key}`}
      aria-hidden={!active}
      tabIndex={0}
      // Los 4 paneles comparten la misma celda: la sección reserva el alto del más largo
      className="col-start-1 row-start-1 grid min-w-0 grid-cols-1 gap-8 rounded-2xl md:gap-10 grid-rows-[auto_1fr] lg:grid-cols-12 lg:grid-rows-1 lg:gap-8"
      initial={active ? false : { opacity: 0, visibility: 'hidden' }}
      animate={active ? 'show' : 'hide'}
      variants={{
        show: {
          opacity: 1,
          visibility: 'visible',
          transition: { duration: 0.01, delayChildren: reduced ? 0.15 : 0.2, staggerChildren: reduced ? 0 : 0.06 },
        },
        hide: {
          opacity: 0,
          transitionEnd: { visibility: 'hidden' },
          transition: { duration: 0.2, staggerChildren: 0 },
        },
      }}
    >
      {/* Escenario: arriba del texto en celular, a la derecha en escritorio */}
      <div className="order-first flex justify-center lg:order-none lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:self-center">
        <ServiceStage icon={Icon} active={active} />
      </div>

      <div className="flex min-w-0 flex-col lg:col-span-7 lg:col-start-1 lg:row-start-1 lg:self-stretch">
        <MotionDiv variants={child} animate={active ? 'show' : 'exit'} initial={active ? false : 'hidden'}>
          <h3 className="font-heading text-3xl font-bold leading-[1.05] tracking-tight text-ink-50 md:text-5xl lg:text-[length:clamp(1.75rem,4.4svh,3rem)]">
            {title}
          </h3>
        </MotionDiv>

        <MotionDiv variants={child} animate={active ? 'show' : 'exit'} initial={active ? false : 'hidden'}>
          <p className="mt-5 max-w-[52ch] leading-relaxed text-ink-300 md:text-lg lg:mt-3 lg:max-w-[56ch] lg:text-base">
            {t(`service_${key}_desc`)}
          </p>
        </MotionDiv>

        {/* Mini menú "Incluye": en escritorio queda pegado abajo junto al botón, así el botón no se
            mueve al cambiar de servicio ni de ítem */}
        <MotionDiv
          variants={child}
          animate={active ? 'show' : 'exit'}
          initial={active ? false : 'hidden'}
          className="mt-auto max-w-[60ch] pt-8 lg:max-w-none lg:pt-4"
        >
          <IncludesMenu serviceKey={key} items={items} allItems={allItems} active={active} reduced={reduced} />
        </MotionDiv>

        <MotionDiv variants={child} animate={active ? 'show' : 'exit'} initial={active ? false : 'hidden'} className="mt-8 lg:mt-5">
          <FlowButton size="sm" {...link}>
            {t('service_cta')}
          </FlowButton>
        </MotionDiv>
      </div>
    </MotionDiv>
  );
}

// Menú de pestañas (píldora de vidrio) + paneles. Patrón ARIA tabs con activación automática.
export default function ServicesTabs() {
  const { t } = useTranslation();
  const reduced = !!useReducedMotion();
  const isGrid = useMediaQuery('(max-width: 767px)'); // celular: grilla 2×2
  const [active, setActive] = useState(0);
  const tabRefs = useRef([]);
  const n = SERVICES.length;
  // Ítems { title, desc } de cada servicio en el idioma actual
  const allItems = SERVICES.map(({ key }) => {
    const items = t(`service_${key}_items`, { returnObjects: true });
    return Array.isArray(items) ? items : [];
  });

  const go = (index) => {
    const next = (index + n) % n;
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  const onKeyDown = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 };
    // En la grilla 2×2 de celular, ↑ ↓ saltan de fila
    if (isGrid) Object.assign(step, { ArrowDown: 2, ArrowUp: -2 });
    if (e.key in step) {
      e.preventDefault();
      go(active + step[e.key]);
    } else if (e.key === 'Home') {
      e.preventDefault();
      go(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      go(n - 1);
    }
  };

  return (
    <div>
      {/* Menú: vidrio como la NavBar (§4) */}
      <div
        role="tablist"
        aria-label={t('services_tabs_label')}
        onKeyDown={onKeyDown}
        className="mt-10 grid w-full grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-white/[0.06] p-1.5 shadow-[inset_0_1px_0_rgb(255_255_255/0.1)] backdrop-blur-[14px] md:mx-auto md:mt-14 md:flex md:w-fit lg:mt-[clamp(20px,3.2svh,40px)]"
      >
        {SERVICES.map(({ key }, i) => {
          const selected = i === active;
          return (
            <button
              key={key}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`svc-tab-${key}`}
              aria-selected={selected}
              aria-controls={`svc-panel-${key}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(i)}
              className={`relative flex min-h-11 items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition-[color,scale] duration-200 active:scale-[0.97] md:px-6 ${
                selected ? 'text-ink-950' : 'text-ink-300 hover:text-ink-50'
              }`}
            >
              {selected && (
                <MotionSpan
                  layoutId="svc-tab-indicator"
                  aria-hidden="true"
                  className="absolute inset-0 rounded-xl bg-selva-500"
                  transition={reduced ? { duration: 0 } : SPRING}
                />
              )}
              <span className="relative">{t(`service_${key}_tab`)}</span>
            </button>
          );
        })}
      </div>

      {/* Paneles apilados en la misma celda: el alto lo marca el más largo */}
      <div className="mt-10 grid md:mt-14 lg:mt-[clamp(20px,3.2svh,40px)]">
        {SERVICES.map((service, i) => (
          <Panel key={service.key} service={service} active={i === active} reduced={reduced} allItems={allItems} />
        ))}
      </div>
    </div>
  );
}
