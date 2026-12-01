import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import FlowButton from './FlowButton';
import ShinyText from './ShinyText';
import SectionLink from './SectionLink';
import useMediaQuery from '../hooks/useMediaQuery';
import { PRIVACY_PAGE_ENABLED, getWhatsAppLinkProps } from '../config/site';
import { setLanguage } from '../i18n';
import flagAr from '../assets/flags/ar.svg';
import flagUs from '../assets/flags/us.svg';
import flagBr from '../assets/flags/br.svg';

const MotionDiv = motion.div;
const MotionSpan = motion.span;

const IDIOMAS = [
  // Banderas locales (tarea 43; antes flagcdn.com): SVG livianos con la proporción real de cada bandera (ratio = alto/ancho)
  { code: 'es', flag: flagAr, ratio: 10 / 16, label: 'Español' },
  { code: 'en', flag: flagUs, ratio: 10 / 19, label: 'English' },
  { code: 'pt', flag: flagBr, ratio: 14 / 20, label: 'Português' },
];

// Secciones de la home que sigue el scroll-spy (tarea 41). Servicios y Proceso tienen enlace propio en la barra;
// el resto (hero, Proyectos, Testimonios, Preguntas frecuentes, Contacto) marcan "Inicio".
const SPY_IDS = ['inicio', 'proyectos', 'servicios', 'proceso', 'testimonios', 'preguntas-frecuentes', 'contacto'];
const TOP_LEVEL_SECTIONS = ['servicios', 'proceso'];

// Esconder / mostrar la píldora con el scroll
const HIDE_DELTA = 8; // px acumulados en una dirección antes de reaccionar (ignora micro-scrolls)
const ALWAYS_VISIBLE_Y = 80; // arriba de todo siempre se ve
const SOLID_BG_Y = 24; // pasado este scroll el fondo se vuelve más opaco

// Desplegable de "Inicio" con mouse: retardo de apertura y de cierre (no parpadea al ir del enlace al panel)
const HOVER_OPEN_MS = 80;
const HOVER_CLOSE_MS = 200;
const EASE = [0.22, 1, 0.36, 1];

// Brillo de los links (ShinyText): un barrido de 2 s + 3,5 s de espera = uno cada 5,5 s,
// con 0,4 s de desfase entre un link y el siguiente. Colores en hex (el componente los
// interpola en un canvas y no entiende var()).
const INK_300 = '#A9B3A9';
const INK_50 = '#F2F5F0';
const SHINE = '#E6F7DA'; // ink-50 con un toque de selva-300
const SHINE_SWEEP_S = 2;
const SHINE_WAIT_S = 3.5;
const SHINE_STAGGER_MS = 400;

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-selva-400';

// Sección que está en el centro de la pantalla (para marcar el link activo). Algunas secciones montan más tarde
// (contenido diferido): se reintenta buscarlas un rato hasta encontrarlas todas.
function useActiveSection(ids, enabled) {
  const [active, setActive] = useState('');
  useEffect(() => {
    if (!enabled) return undefined;
    const observed = new Set();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    const scan = () => {
      ids.forEach((id) => {
        const el = document.getElementById(id);
        if (el && !observed.has(el)) {
          observed.add(el);
          io.observe(el);
        }
      });
      return observed.size >= ids.length;
    };
    let tries = 0;
    const timer = scan() ? 0 : setInterval(() => (scan() || ++tries > 20) && clearInterval(timer), 500);
    return () => {
      clearInterval(timer);
      io.disconnect();
    };
  }, [ids, enabled]);
  return enabled ? active : '';
}

// Texto de un link del menú con brillo lento. Sigue siendo texto real (sin aria-hidden).
// - Activo: ink-50 fijo, sin brillo. Hover real (group-hover del <a>): ink-50.
// - `paused` (NavBar escondida o menú de celular cerrado): sin animación; al reanudar,
//   cada link arranca con su desfase para que no brillen todos a la vez.
// - Reduced-motion: ShinyText no anima (color estático).
function NavLabel({ children, index, active, paused }) {
  const [started, setStarted] = useState(false);
  useEffect(() => {
    if (paused) return undefined;
    const id = setTimeout(() => setStarted(true), index * SHINE_STAGGER_MS);
    return () => {
      clearTimeout(id);
      setStarted(false);
    };
  }, [paused, index]);

  return (
    <ShinyText
      color={active ? INK_50 : INK_300}
      shineColor={SHINE}
      speed={SHINE_SWEEP_S}
      delay={SHINE_WAIT_S}
      disabled={active || paused || !started}
      className="transition-[-webkit-text-fill-color] duration-200 group-hover:[-webkit-text-fill-color:var(--color-ink-50)]"
    >
      {children}
    </ShinyText>
  );
}

// Indicador del enlace activo (escritorio): subrayado selva-500 que se desliza entre enlaces con layoutId.
// El contenedor de los enlaces es `layoutRoot` (la NavBar es fixed y se traslada al esconderse: así la medición no
// arrastra ese desplazamiento). Solo se re-renderiza cuando cambia el activo.
function ActiveBar({ reduced }) {
  return (
    <MotionSpan
      layoutId="nav-active"
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -bottom-1.5 h-0.5 rounded-full bg-selva-500"
      transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 36 }}
    />
  );
}

// Un enlace del menú: ruta propia (/sobre-mi, /demos) o sección de la home (funciona también desde otras páginas).
// Componente de módulo (no definido dentro del render, que lo remontaría en cada render).
function NavItem({ item, isActive, children, ...props }) {
  return item.route ? (
    <Link to={item.route} aria-current={isActive ? 'page' : undefined} {...props}>
      {children}
    </Link>
  ) : (
    <SectionLink id={item.section} aria-current={isActive ? 'true' : undefined} {...props}>
      {children}
    </SectionLink>
  );
}

// Menú flotante: píldora glass fija y centrada, separada del borde de arriba.
// Se esconde al bajar y vuelve al subir (solo translate + opacity, no cambia de tamaño).
export default function Navbar() {
  const { t, i18n } = useTranslation();
  const reduced = useReducedMotion();
  const canHover = useMediaQuery('(hover: hover) and (pointer: fine)');
  const [isOpen, setIsOpen] = useState(false); // menú de celular
  const [homeOpen, setHomeOpen] = useState(false); // desplegable de "Inicio" (escritorio)
  const [homeAccordion, setHomeAccordion] = useState(false); // subítems de "Inicio" (celular)
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const headerRef = useRef(null);
  const homeWrapRef = useRef(null);
  const chevronRef = useRef(null);
  const panelRef = useRef(null);
  const hoverTimer = useRef(0);
  const openedByHover = useRef(false);
  const isOpenRef = useRef(false);
  const panelId = useId();
  const accordionId = useId();
  const { pathname } = useLocation();
  const spy = useActiveSection(SPY_IDS, pathname === '/');
  const lang = (i18n.resolvedLanguage || i18n.language || 'es').slice(0, 2);

  // Activo: en la home según la sección en pantalla; en las páginas, la suya
  let active = '';
  let activeSub = '';
  if (pathname === '/') {
    if (TOP_LEVEL_SECTIONS.includes(spy)) active = spy;
    else {
      active = 'inicio';
      activeSub = spy === 'inicio' ? '' : spy;
    }
  } else if (pathname === '/sobre-mi') active = 'about';
  else if (pathname === '/demos') active = 'demos';
  else if (pathname === '/privacidad') {
    active = 'inicio';
    activeSub = 'privacidad';
  }

  const homeItem = { id: 'inicio', section: 'inicio', label: t('nav_inicio', 'Inicio') };
  const homeSubItems = [
    { id: 'proyectos', section: 'proyectos', label: t('nav_proyectos', 'Proyectos') },
    { id: 'testimonios', section: 'testimonios', label: t('nav_testimonios', 'Testimonios') },
    { id: 'preguntas-frecuentes', section: 'preguntas-frecuentes', label: t('nav_faq', 'Preguntas frecuentes') },
    ...(PRIVACY_PAGE_ENABLED ? [{ id: 'privacidad', route: '/privacidad', label: t('nav_privacy', 'Políticas y privacidad') }] : []),
    { id: 'contacto', section: 'contacto', label: t('nav_contacto', 'Contacto') },
  ];
  const restItems = [
    { id: 'servicios', section: 'servicios', label: t('nav_servicios', 'Servicios') },
    { id: 'proceso', section: 'proceso', label: t('nav_procesos', 'Procesos') },
    { id: 'about', route: '/sobre-mi', label: t('nav_about', 'Sobre nosotros') },
    { id: 'demos', route: '/demos', label: t('nav_demos', 'Demos') },
  ];

  const changeLanguage = (code) => {
    setLanguage(code);
    setIsOpen(false);
  };
  const close = () => setIsOpen(false);

  // ---- Desplegable de "Inicio" (escritorio) ----
  const clearHover = () => clearTimeout(hoverTimer.current);
  const closeHome = useCallback((focusChevron = false) => {
    clearTimeout(hoverTimer.current);
    openedByHover.current = false;
    setHomeOpen(false);
    if (focusChevron) chevronRef.current?.focus();
  }, []);
  const openHome = (byHover) => {
    clearHover();
    openedByHover.current = byHover;
    setHomeOpen(true);
  };
  // Con mouse: abre al pasar (80 ms) y cierra al salir (200 ms), solo si lo abrió el hover. Táctil/lápiz: nada.
  const onHomePointerEnter = (e) => {
    if (!canHover || e.pointerType !== 'mouse') return;
    clearHover();
    if (!homeOpen) hoverTimer.current = setTimeout(() => openHome(true), HOVER_OPEN_MS);
  };
  const onHomePointerLeave = (e) => {
    if (!canHover || e.pointerType !== 'mouse') return;
    clearHover();
    if (homeOpen ? openedByHover.current : true) hoverTimer.current = setTimeout(() => closeHome(), HOVER_CLOSE_MS);
  };
  const panelItems = () => [...(panelRef.current?.querySelectorAll('a') ?? [])];
  const onChevronKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!homeOpen) openHome(false);
      requestAnimationFrame(() => panelItems()[0]?.focus());
    } else if (e.key === 'Escape' && homeOpen) {
      e.preventDefault();
      closeHome(true);
    }
  };
  const onPanelKeyDown = (e) => {
    const items = panelItems();
    const i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
      items[next]?.focus();
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      items[e.key === 'Home' ? 0 : items.length - 1]?.focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeHome(true);
    }
  };
  // Tab fuera del enlace, el chevron y el panel → se cierra
  const onHomeBlur = (e) => {
    const next = e.relatedTarget;
    if (!next) return; // clic en un lugar sin foco: lo resuelve el pointerdown de afuera
    if (homeWrapRef.current?.contains(next) || panelRef.current?.contains(next)) return;
    closeHome();
  };
  // Clic / toque fuera → se cierra
  useEffect(() => {
    if (!homeOpen) return undefined;
    const onDown = (e) => {
      if (homeWrapRef.current?.contains(e.target) || panelRef.current?.contains(e.target)) return;
      closeHome();
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [homeOpen, closeHome]);
  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  // Bloqueo de scroll con el menú de celular abierto (html tiene scrollbar-gutter: stable)
  useEffect(() => {
    isOpenRef.current = isOpen;
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Esc cierra el menú de celular
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setIsOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen]);

  // Scroll: fondo más opaco pasado el umbral + esconder al bajar / mostrar al subir.
  // Un solo cálculo por frame (requestAnimationFrame); el estado solo cambia cuando la
  // píldora realmente pasa de visible a escondida, no en cada píxel.
  useEffect(() => {
    let lastY = window.scrollY;
    let travelled = 0; // px acumulados en la dirección actual
    let frame = 0;

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const delta = y - lastY;
      lastY = y;
      setScrolled(y > SOLID_BG_Y);

      if (y < ALWAYS_VISIBLE_Y) {
        travelled = 0;
        setHidden(false);
        return;
      }
      if (delta === 0) return;
      if (Math.sign(delta) !== Math.sign(travelled)) travelled = 0;
      travelled += delta;

      if (travelled <= -HIDE_DELTA) {
        setHidden(false);
      } else if (travelled >= HIDE_DELTA) {
        // Nunca se esconde con el menú de celular abierto ni con el foco del teclado adentro.
        // (:focus-visible y no :focus-within: después de un clic con el mouse el link queda
        // con foco, y ahí sí tiene que esconderse mientras baja hacia la sección)
        const keyboardInside = headerRef.current?.querySelector(':focus-visible');
        if (!isOpenRef.current && !keyboardInside) setHidden(true);
      }
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  // Si el foco del teclado entra a la NavBar estando escondida (Tab), vuelve a mostrarse
  const onFocusCapture = (e) => {
    if (e.target.matches(':focus-visible')) setHidden(false);
  };

  const talkLink = getWhatsAppLinkProps(lang, '', 'navbar');
  const isWhatsApp = Boolean(talkLink.target);
  const isHidden = hidden && !isOpen;
  const showPanel = homeOpen && !isHidden;

  const glass =
    'border border-white/10 shadow-[inset_0_1px_0_rgb(255_255_255/0.1)] backdrop-blur-[14px] transition-colors duration-300';
  const desktopLink = `group relative rounded-sm text-sm font-medium ${FOCUS}`;

  return (
    <header
      ref={headerRef}
      onFocusCapture={onFocusCapture}
      // Escondida: sube hasta salir de la pantalla + fade (reduced-motion: solo un fade corto)
      className={`pointer-events-none fixed inset-x-0 top-3 z-50 px-4 transition-[translate,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:duration-150! md:top-4 ${
        isHidden ? '-translate-y-24 opacity-0 motion-reduce:translate-y-0' : 'translate-y-0 opacity-100'
      }`}
    >
      <nav
        aria-label={t('nav_label', 'Principal')}
        className={`${isHidden ? '' : 'pointer-events-auto'} relative mx-auto flex h-14 max-w-[880px] items-center justify-between gap-3 rounded-2xl pl-3 pr-2 ${glass} ${
          scrolled || isOpen ? 'bg-ink-950/70' : 'bg-white/[0.06]'
        }`}
      >
        {/* Logo: solo el ícono (el nombre lo da el aria-label del link) */}
        <SectionLink id="inicio" aria-label="Selva Code, inicio" onClick={close} className="group flex shrink-0 items-center rounded-full">
          <picture>
            <source srcSet="/logo-selva-96.webp" type="image/webp" />
            <img
              src="/logo-selva-96.png"
              alt=""
              width="36"
              height="36"
              className="h-[34px] w-[34px] rounded-full shadow-[0_0_14px_rgba(62,189,0,0.3)] ring-[1.5px] ring-selva-500 transition-transform duration-300 ease-out motion-safe:group-hover:rotate-[8deg] motion-safe:group-hover:scale-105 md:h-9 md:w-9"
            />
          </picture>
        </SectionLink>

        {/* Links (escritorio). layoutRoot: el indicador se mide relativo a este contenedor */}
        <MotionDiv layoutRoot className="hidden items-center gap-6 lg:flex">
          {/* "Inicio": enlace + chevron que abre el desplegable */}
          <div
            ref={homeWrapRef}
            className="relative flex items-center gap-0.5"
            onPointerEnter={onHomePointerEnter}
            onPointerLeave={onHomePointerLeave}
            onBlur={onHomeBlur}
          >
            <NavItem item={homeItem} isActive={active === 'inicio'} className={desktopLink} onClick={() => closeHome()}>
              <NavLabel index={0} active={active === 'inicio'} paused={isHidden}>
                {homeItem.label}
              </NavLabel>
              {active === 'inicio' && <ActiveBar reduced={reduced} />}
            </NavItem>
            <button
              ref={chevronRef}
              type="button"
              aria-expanded={homeOpen}
              aria-controls={panelId}
              aria-label={t('nav_home_menu', 'Abrir menú de Inicio')}
              onClick={() => (homeOpen ? closeHome() : openHome(false))}
              onKeyDown={onChevronKeyDown}
              className={`-mr-1 flex h-7 w-6 items-center justify-center rounded-md text-ink-300 transition-colors duration-200 hover:text-ink-50 ${FOCUS}`}
            >
              <ChevronDown
                aria-hidden="true"
                className={`h-3.5 w-3.5 transition-transform duration-200 motion-reduce:transition-none ${homeOpen ? 'rotate-180' : ''}`}
              />
            </button>
            {/* Desplegable (tarea 41): dentro del bloque de "Inicio" para que el orden de Tab sea enlace → chevron → ítems.
                12 px debajo de la píldora, alineado con el texto de "Inicio". Glass sin desenfoque propio: un backdrop-filter
                dentro de otro (la píldora) no desenfoca lo que hay debajo, así que el fondo va más opaco (ink-950/90).
                Entrada 180 ms (opacidad, y −6 → 0, escala 0,98 → 1 desde arriba), salida 120 ms; reduced-motion: sin animación */}
            <AnimatePresence>
              {showPanel && (
                <MotionDiv
                  key="home-panel"
                  ref={panelRef}
                  id={panelId}
                  onKeyDown={onPanelKeyDown}
                  initial={reduced ? false : { opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1, transition: reduced ? { duration: 0 } : { duration: 0.18, ease: EASE } }}
                  exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -6, scale: 0.98, transition: { duration: 0.12, ease: 'easeIn' } }}
                  className="absolute -left-3 top-[calc(100%+26px)] w-[220px] origin-top rounded-2xl border border-white/10 bg-ink-950/90 p-1.5 shadow-[inset_0_1px_0_rgb(255_255_255/0.1),0_18px_40px_-12px_rgb(0_0_0/0.6)]"
                >
                  <ul>
                    {homeSubItems.map((item) => (
                      <li key={item.id}>
                        <NavItem
                          item={item}
                          isActive={activeSub === item.id}
                          onClick={() => closeHome()}
                          className={`flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-medium transition-colors duration-150 hover:bg-white/5 hover:text-ink-50 focus-visible:bg-white/5 focus-visible:text-ink-50 focus-visible:outline-none ${
                            activeSub === item.id ? 'text-ink-50' : 'text-ink-300'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`h-1 w-1 shrink-0 rounded-full ${activeSub === item.id ? 'bg-selva-500' : 'bg-transparent'}`}
                          />
                          {item.label}
                        </NavItem>
                      </li>
                    ))}
                  </ul>
                </MotionDiv>
              )}
            </AnimatePresence>
          </div>

          {restItems.map((item, index) =>
            <NavItem key={item.id} item={item} isActive={active === item.id} className={desktopLink}>
              <NavLabel index={index + 1} active={active === item.id} paused={isHidden}>
                {item.label}
              </NavLabel>
              {active === item.id && <ActiveBar reduced={reduced} />}
            </NavItem>
          )}
        </MotionDiv>

        <div className="flex items-center gap-2 lg:gap-3">
          {/* Idioma compacto (escritorio) */}
          <div className="hidden items-center gap-1.5 lg:flex" role="group" aria-label={t('nav_language', 'Idioma')}>
            {IDIOMAS.map((idioma) => (
              <button
                key={idioma.code}
                type="button"
                onClick={() => changeLanguage(idioma.code)}
                title={idioma.label}
                aria-pressed={lang === idioma.code}
                className="rounded-sm p-0.5 transition-transform hover:scale-110"
              >
                <img
                  src={idioma.flag}
                  alt={idioma.label}
                  width="20"
                  height={Math.round(20 * idioma.ratio)}
                  className={`h-auto w-5 rounded-[3px] transition-all ${
                    lang === idioma.code ? 'opacity-100' : 'opacity-40 grayscale hover:opacity-100 hover:grayscale-0'
                  }`}
                />
              </button>
            ))}
          </div>

          {/* "Hablemos": WhatsApp (o #contacto mientras no haya número) */}
          <FlowButton
            size="sm"
            {...talkLink}
            onClick={close}
            // Con WhatsApp se aclara a dónde lleva (el nombre visible queda incluido en la etiqueta)
            aria-label={isWhatsApp ? t('cta_talk_aria') : undefined}
          >
            {t('cta_talk', 'Hablemos')}
          </FlowButton>

          {/* Botón de menú (celular) */}
          <button
            type="button"
            onClick={() => setIsOpen((open) => !open)}
            aria-label={t(isOpen ? 'nav_close_menu' : 'nav_open_menu', isOpen ? 'Cerrar menú' : 'Abrir menú')}
            aria-expanded={isOpen}
            aria-controls="menu-celular"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-ink-50 transition-colors hover:bg-white/10 lg:hidden"
          >
            <span className="relative flex h-4 w-5 flex-col justify-between">
              <span
                className={`h-0.5 w-full rounded-full bg-ink-50 transition-transform duration-300 ${
                  isOpen ? 'translate-y-[7px] rotate-45' : ''
                }`}
              />
              <span className={`h-0.5 w-full rounded-full bg-ink-50 transition-opacity duration-200 ${isOpen ? 'opacity-0' : ''}`} />
              <span
                className={`h-0.5 w-full rounded-full bg-ink-50 transition-transform duration-300 ${
                  isOpen ? '-translate-y-[7px] -rotate-45' : ''
                }`}
              />
            </span>
          </button>
        </div>
      </nav>

      {/* Menú de celular: sale DEBAJO de la píldora, con el mismo vidrio */}
      <div
        id="menu-celular"
        className={`mx-auto mt-2 max-w-[880px] rounded-2xl bg-ink-950/80 px-6 py-5 lg:hidden ${glass} transition-[opacity,translate,visibility] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isOpen ? 'pointer-events-auto translate-y-0 opacity-100' : 'invisible -translate-y-2 opacity-0'
        }`}
      >
        <ul className="flex flex-col">
          {/* "Inicio" + botón de acordeón con sus subítems (altura animada 200 ms) */}
          <li>
            <div className="flex items-center justify-between">
              <NavItem
                item={homeItem}
                isActive={active === 'inicio'}
                onClick={close}
                className={`group flex min-h-11 flex-1 items-center rounded-sm text-base font-semibold ${FOCUS}`}
              >
                <NavLabel index={0} active={active === 'inicio'} paused={!isOpen}>
                  {homeItem.label}
                </NavLabel>
              </NavItem>
              <button
                type="button"
                aria-expanded={homeAccordion}
                aria-controls={accordionId}
                aria-label={t('nav_home_menu', 'Abrir menú de Inicio')}
                onClick={() => setHomeAccordion((v) => !v)}
                className={`flex h-11 w-11 items-center justify-center rounded-xl text-ink-300 ${FOCUS}`}
              >
                <ChevronDown
                  aria-hidden="true"
                  className={`h-4 w-4 transition-transform duration-200 motion-reduce:transition-none ${homeAccordion ? 'rotate-180' : ''}`}
                />
              </button>
            </div>
            <AnimatePresence initial={false}>
              {homeAccordion && (
                <MotionDiv
                  key="home-accordion"
                  id={accordionId}
                  initial={reduced ? false : { height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1, transition: reduced ? { duration: 0 } : { duration: 0.2, ease: EASE } }}
                  exit={reduced ? { height: 0, opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0, transition: { duration: 0.2, ease: EASE } }}
                  className="overflow-hidden"
                >
                  <ul className="border-l border-white/10 pb-1 pl-4">
                    {homeSubItems.map((item) => (
                      <li key={item.id}>
                        <NavItem
                          item={item}
                          isActive={activeSub === item.id}
                          onClick={close}
                          className={`flex min-h-10 items-center rounded-sm text-[15px] font-medium ${FOCUS} ${
                            activeSub === item.id ? 'text-ink-50' : 'text-ink-300'
                          }`}
                        >
                          {item.label}
                        </NavItem>
                      </li>
                    ))}
                  </ul>
                </MotionDiv>
              )}
            </AnimatePresence>
          </li>
          {restItems.map((item, index) => (
            <li key={item.id}>
              <NavItem
                item={item}
                isActive={active === item.id}
                onClick={close}
                className={`group flex min-h-11 items-center rounded-sm text-base font-semibold ${FOCUS}`}
              >
                <NavLabel index={index + 1} active={active === item.id} paused={!isOpen}>
                  {item.label}
                </NavLabel>
              </NavItem>
            </li>
          ))}
        </ul>

        <div className="my-4 h-px w-16 bg-white/10" />

        <div className="flex items-center gap-5" role="group" aria-label={t('nav_language', 'Idioma')}>
          {IDIOMAS.map((idioma) => (
            <button
              key={idioma.code}
              type="button"
              onClick={() => changeLanguage(idioma.code)}
              aria-pressed={lang === idioma.code}
              className="rounded-sm transition-transform active:scale-95"
            >
              <img
                src={idioma.flag}
                alt={idioma.label}
                width="28"
                height={Math.round(28 * idioma.ratio)}
                className={`h-auto w-7 rounded-sm transition-all ${
                  lang === idioma.code ? 'scale-110 ring-1 ring-selva-500' : 'opacity-40 grayscale'
                }`}
              />
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
