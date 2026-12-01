import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AnimatePresence,
  motion,
  useIsPresent,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react';
import useMediaQuery from '../../hooks/useMediaQuery';
import { imageLayoutId } from './geometry';
import { trackAttrs } from '../../lib/analytics';

const MotionDiv = motion.div;
const MotionImg = motion.img;
const MotionP = motion.p;
const MotionH2 = motion.h2;
const MotionUl = motion.ul;

const EASE = [0.22, 1, 0.36, 1];
const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
const TITLE_ID = 'project-modal-title';

// Imagen grande con inclinación 3D siguiendo el mouse (±6°) y brillo especular.
// Solo con hover real y sin reduced-motion.
function TiltImage({ projectId, text, reduced, canHover, navigated }) {
  const tilt = canHover && !reduced;
  const rotateX = useSpring(0, { stiffness: 180, damping: 18 });
  const rotateY = useSpring(0, { stiffness: 180, damping: 18 });
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);
  const glareOpacity = useSpring(0, { stiffness: 200, damping: 25 });
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(242, 245, 240, 0.16), transparent 55%)`;

  const onPointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    rotateY.set((px - 0.5) * 12);
    rotateX.set(-(py - 0.5) * 12);
    glareX.set(px * 100);
    glareY.set(py * 100);
    glareOpacity.set(1);
  };

  const onPointerLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
    glareOpacity.set(0);
  };

  // Primera apertura: vuela desde la tarjeta (layoutId) con una leve rotación.
  // Al navegar dentro del modal o con reduced-motion: fade simple.
  const fadeOnly = reduced || navigated;

  return (
    <div
      className="relative [perspective:1200px]"
      onPointerMove={tilt ? onPointerMove : undefined}
      onPointerLeave={tilt ? onPointerLeave : undefined}
    >
      <MotionDiv className="relative" style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}>
        {text.image ? (
          <MotionImg
            key={projectId}
            src={text.image}
            alt={text.title}
            width={1600}
            height={1000}
            decoding="async"
            layoutId={reduced ? undefined : imageLayoutId(projectId)}
            className="block aspect-[16/10] w-full rounded-2xl bg-ink-800 object-cover object-top"
            initial={fadeOnly ? { opacity: 0 } : { rotateX: 8, rotateY: -12 }}
            animate={{ opacity: 1, rotateX: 0, rotateY: 0 }}
            exit={reduced ? { opacity: 0 } : undefined}
            transition={{
              layout: { type: 'spring', stiffness: 160, damping: 24 },
              default: { duration: fadeOnly ? 0.25 : 0.6, ease: EASE },
            }}
          />
        ) : (
          <div className="aspect-[16/10] w-full rounded-2xl bg-ink-800" />
        )}
        {tilt && (
          <MotionDiv
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-2xl"
            style={{ background: glare, opacity: glareOpacity }}
          />
        )}
      </MotionDiv>
    </div>
  );
}

export default function ProjectModal({ project, text, onClose, onNavigate }) {
  const { t } = useTranslation();
  const reduced = !!useReducedMotion();
  const canHover = useMediaQuery('(hover: hover)');
  const isPresent = useIsPresent();
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  const [navigated, setNavigated] = useState(false);

  // Al abrir, el foco va al botón cerrar
  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, []);

  // Bloqueo del scroll de la página (html tiene scrollbar-gutter: stable → no salta el ancho)
  useEffect(() => {
    const html = document.documentElement;
    const previous = html.style.overflow;
    html.style.overflow = 'hidden';
    return () => {
      html.style.overflow = previous;
    };
  }, []);

  // Esc cierra, ← → navegan, Tab queda atrapado dentro del modal
  useEffect(() => {
    if (!isPresent) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        setNavigated(true);
        onNavigate(e.key === 'ArrowRight' ? 1 : -1);
      } else if (e.key === 'Tab') {
        const items = [...(panelRef.current?.querySelectorAll(FOCUSABLE) ?? [])];
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        const inside = panelRef.current.contains(document.activeElement);
        if (e.shiftKey && (document.activeElement === first || !inside)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !inside)) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isPresent, onClose, onNavigate]);

  const go = (dir) => {
    setNavigated(true);
    onNavigate(dir);
  };

  const closeOnBackdrop = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  const list = {
    hidden: {},
    show: { transition: { staggerChildren: 0.06, delayChildren: reduced || navigated ? 0 : 0.2 } },
    exit: { transition: { staggerChildren: 0.03, staggerDirection: -1 } },
  };
  const item = {
    hidden: { opacity: 0, y: reduced ? 0 : 14 },
    show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } },
    exit: { opacity: 0, y: reduced ? 0 : -8, transition: { duration: 0.15 } },
  };

  return (
    <div className="fixed inset-0 z-[100]">
      {/* Fondo */}
      <MotionDiv
        aria-hidden="true"
        className="absolute inset-0 bg-ink-950/80 backdrop-blur-md"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
      />

      {/* Contenedor con scroll (en celular el contenido puede ser más alto que la pantalla) */}
      <div className="absolute inset-0 overflow-y-auto overscroll-contain" onClick={closeOnBackdrop}>
        <div className="flex min-h-full items-center justify-center p-4 md:p-8" onClick={closeOnBackdrop}>
          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={TITLE_ID}
            className="relative w-full max-w-6xl"
          >
            {/* Fondo del panel aparte: si el panel tuviera opacidad, la imagen voladora también la heredaría */}
            <MotionDiv
              aria-hidden="true"
              className="absolute inset-0 rounded-3xl border border-ink-700 bg-ink-900"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            />

            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label={t('projects_close')}
              className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-ink-700 bg-ink-900/80 text-ink-50 transition-colors hover:border-selva-500 hover:text-selva-400 md:right-4 md:top-4"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="relative grid gap-6 p-4 pt-16 md:grid-cols-[3fr_2fr] md:gap-10 md:p-8 md:pt-8">
              <TiltImage
                projectId={project.id}
                text={text}
                reduced={reduced}
                canHover={canHover}
                navigated={navigated}
              />

              <div className="flex min-w-0 flex-col md:pr-8">
                <AnimatePresence mode="wait" propagate>
                  <MotionDiv key={project.id} variants={list} initial="hidden" animate="show" exit="exit">
                    {text.meta && (
                      <MotionP variants={item} className="text-xs font-medium uppercase tracking-[0.2em] text-selva-400">
                        {text.meta}
                      </MotionP>
                    )}
                    <MotionH2
                      id={TITLE_ID}
                      variants={item}
                      className="mt-3 text-3xl font-bold leading-[1.05] tracking-tight text-ink-50 md:text-5xl"
                    >
                      {text.title}
                    </MotionH2>
                    {text.description && (
                      <MotionP variants={item} className="mt-5 max-w-[60ch] leading-relaxed text-ink-300">
                        {text.description}
                      </MotionP>
                    )}
                    {text.technologies.length > 0 && (
                      <MotionUl
                        variants={item}
                        aria-label={t('projects_technologies')}
                        className="mt-5 text-sm leading-relaxed text-ink-500"
                      >
                        {text.technologies.map((tech, i) => (
                          <li key={tech} className="inline">
                            {i > 0 && <span aria-hidden="true"> · </span>}
                            {tech}
                          </li>
                        ))}
                      </MotionUl>
                    )}
                    {text.link && (
                      <MotionDiv variants={item} className="mt-8">
                        <a
                          href={text.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          {...trackAttrs(['proyecto_visitar', { proyecto: text.title }])}
                          className="group inline-flex items-center gap-2 rounded-xl bg-selva-500 px-6 py-3.5 text-sm font-semibold text-ink-950 shadow-md shadow-selva-500/20 transition-colors duration-200 hover:bg-selva-400 md:text-base"
                        >
                          {t('projects_visit')}
                          <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                        </a>
                      </MotionDiv>
                    )}
                  </MotionDiv>
                </AnimatePresence>

                {/* Navegación entre proyectos (fuera del bloque animado: el foco no se pierde) */}
                <MotionDiv
                  className="mt-10 flex items-center justify-between gap-4 border-t border-ink-700 pt-5 md:mt-auto"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3, delay: reduced ? 0 : 0.35 }}
                >
                  <button
                    type="button"
                    onClick={() => go(-1)}
                    className="inline-flex items-center gap-2 text-sm text-ink-300 transition-colors hover:text-ink-50"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    {t('projects_prev')}
                  </button>
                  <button
                    type="button"
                    onClick={() => go(1)}
                    className="inline-flex items-center gap-2 text-sm text-ink-300 transition-colors hover:text-ink-50"
                  >
                    {t('projects_next')}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </MotionDiv>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
