import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { AnimatePresence, useInView } from 'motion/react';
import SectionHeader from './SectionHeader';
import CurvedCarousel from './projects/CurvedCarousel';
import CarouselSkeleton from './projects/CarouselSkeleton';
import { useProjects, useProjectText } from './projects/useProjects';
import { mod } from './projects/geometry';

// El modal va en un chunk aparte (import dinámico). No se usa React.lazy + Suspense a
// propósito: lazy suspende un instante en el primer render aunque el chunk ya esté
// bajado, y en ese instante la imagen de la tarjeta ya se desmontó → el vuelo con
// layoutId no tendría de dónde salir. Guardando el componente en el estado, el modal
// se monta en el mismo render en que se oculta la imagen de la tarjeta.
let modalPromise = null;
const loadModal = () => {
  modalPromise ??= import('./projects/ProjectModal').then((m) => m.default);
  // Si falla la descarga, el próximo intento vuelve a pedir el chunk
  modalPromise.catch(() => {
    modalPromise = null;
  });
  return modalPromise;
};

export default function Projects() {
  const { t } = useTranslation();
  const { status, projects } = useProjects();
  const getText = useProjectText();

  // `slot` es la posición virtual del carrusel (sin módulo): el loop sale de mod(slot, n)
  const [slot, setSlot] = useState(0);
  const [open, setOpen] = useState(false);
  const [Modal, setModal] = useState(null);
  const centerRef = useRef(null);
  const sectionRef = useRef(null);

  const n = projects.length;
  const active = n ? projects[mod(slot, n)] : null;

  // Precarga del chunk del modal cuando la sección está por entrar en pantalla:
  // el primer clic abre sin demora
  const near = useInView(sectionRef, { once: true, margin: '300px 0px' });
  useEffect(() => {
    if (!near && !open) return undefined;
    let alive = true;
    loadModal()
      .then((component) => alive && setModal(() => component))
      .catch((error) => {
        console.error('Error al cargar el detalle del proyecto:', error.message);
        if (alive) setOpen(false);
      });
    return () => {
      alive = false;
    };
  }, [near, open]);

  const openModal = useCallback(() => setOpen(true), []);
  const closeModal = useCallback(() => {
    setOpen(false);
    // El foco vuelve a la tarjeta central (la que abrió el modal)
    centerRef.current?.focus({ preventScroll: true });
  }, []);
  const navigate = useCallback((dir) => setSlot((s) => s + dir), []);

  // Abierto de verdad: pedido por el usuario y con el chunk ya disponible
  const showModal = open && !!Modal;

  return (
    <section
      ref={sectionRef}
      id="proyectos"
      aria-labelledby="proyectos-title"
      // overflow-x-clip: el carrusel es full-bleed y no debe generar scroll horizontal
      className="relative scroll-mt-[104px] overflow-x-clip bg-ink-950 pb-16 md:pb-24"
    >
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeader
          id="proyectos-title"
          title={t('projects_title', 'Resultados reales para clientes reales')}
          intro={t(
            'projects_intro',
            'Algunos de los sitios que diseñamos y desarrollamos para negocios de Misiones y de todo el país.'
          )}
        />
      </div>

      <div className="mt-10 md:mt-14">
        {status === 'loading' && <CarouselSkeleton label={t('project_loading')} />}

        {(status === 'error' || (status === 'ready' && n === 0)) && (
          <p className="mx-auto max-w-7xl px-6 text-ink-300">{t('projects_error')}</p>
        )}

        {status === 'ready' && n > 0 && (
          <CurvedCarousel
            projects={projects}
            getText={getText}
            slot={slot}
            onSlotChange={setSlot}
            onOpen={openModal}
            open={showModal}
            centerRef={centerRef}
          />
        )}
      </div>

      {/* Enlace discreto a /demos (tarea 40): subrayado que crece y flecha que se corre 4 px con mouse o foco */}
      <div className="mt-8 flex justify-center px-6 md:mt-10">
        <Link
          to="/demos"
          className="group/demos inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm text-ink-300 transition-colors duration-200 hover:text-ink-50 focus-visible:text-ink-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-selva-400"
        >
          <span className="relative after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-300 after:ease-out group-hover/demos:after:scale-x-100 group-focus-visible/demos:after:scale-x-100 motion-reduce:after:transition-none">
            {t('projects_view_demos', 'Ver demos')}
          </span>
          <span aria-hidden="true" className="transition-transform duration-300 ease-out group-hover/demos:translate-x-1 group-focus-visible/demos:translate-x-1 motion-reduce:transition-none">
            →
          </span>
        </Link>
      </div>

      {createPortal(
        <AnimatePresence>
          {showModal && active && (
            <Modal
              key="project-modal"
              project={active}
              text={getText(active)}
              onClose={closeModal}
              onNavigate={navigate}
            />
          )}
        </AnimatePresence>,
        document.body
      )}
    </section>
  );
}
