import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import i18next from 'i18next';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react';
import NavBar from '../components/NavBar';
import Footer from '../components/footer/Footer';
import SectionHeader from '../components/SectionHeader';
import FlowButton from '../components/FlowButton';
import demosTexts from '../components/demos/demosTexts';
import { loadDemoProjects } from '../components/projects/useProjects';
import usePageMeta from '../hooks/usePageMeta';
import { getWhatsAppLinkProps } from '../config/site';
import { trackAttrs } from '../lib/analytics';

// Página /demos (tarea 40): catálogo de las demos (`proyectos.tipo = 'demo'` y `visible = true`) con filtros por
// rubro. Va en su propio chunk (React.lazy en App.jsx) con sus textos, que se suman a i18n al cargar el módulo.
for (const [lng, res] of Object.entries(demosTexts)) i18next.addResourceBundle(lng, 'translation', res, true, false);

const MotionLi = motion.li;
const EASE = [0.22, 1, 0.36, 1];
const URL = 'https://selva-code.vercel.app/demos';
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-selva-400';
const SKELETONS = 6;

// "Joyería " / "joyeria" → "joyeria" (es el valor de ?rubro= y la clave de traducción demos_rubro_{slug})
const slugify = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

// Demos desde Supabase; `attempt` vuelve a pedirlas (botón "Reintentar": la caché se descarta si la consulta falla)
function useDemos(attempt) {
  const [state, setState] = useState({ status: 'loading', demos: [] });
  useEffect(() => {
    let active = true;
    loadDemoProjects()
      .then((demos) => active && setState({ status: 'ready', demos }))
      .catch((error) => {
        console.error('Error al obtener demos:', error.message);
        if (active) setState({ status: 'error', demos: [] });
      });
    return () => {
      active = false;
    };
  }, [attempt]);
  return state;
}

function SkeletonCard() {
  return (
    <li aria-hidden="true" className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
      <div className="aspect-[16/10] bg-ink-800 motion-safe:animate-pulse" />
      <div className="space-y-3 p-5">
        <div className="h-5 w-2/3 rounded bg-ink-800 motion-safe:animate-pulse" />
        <div className="h-4 w-1/3 rounded bg-ink-800 motion-safe:animate-pulse" />
      </div>
    </li>
  );
}

// Tarjeta: UN solo enlace (toda la tarjeta) a la demo, en una pestaña nueva. Captura 16:10 sin CLS (caja con
// aspect-ratio + width/height). Hover (solo con mouse: la variante hover de Tailwind 4 va en @media (hover: hover)):
// zoom 1,04 de la captura en 400 ms y borde selva-500/40.
function DemoCard({ demo, index, inView, quick, reduced, t }) {
  const motionProps = reduced
    ? {}
    : {
        layout: true,
        initial: { opacity: 0, y: 16 },
        animate: inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 },
        exit: { opacity: 0, scale: 0.96, transition: { duration: 0.2, ease: 'easeOut' } },
        // Entrada escalonada 60 ms; al cambiar de filtro, más corta para no pasar de ~350 ms
        transition: { duration: 0.35, ease: EASE, delay: quick ? Math.min(index, 4) * 0.03 : index * 0.06, layout: { duration: 0.35, ease: EASE } },
      };

  return (
    <MotionLi {...motionProps} className="h-full">
      <a
        href={demo.link}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t('demos_card_aria', { title: demo.title })}
        {...trackAttrs(['demo_abrir', { demo: demo.title }])}
        className={`group/demo flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] shadow-[inset_0_1px_0_rgb(255_255_255/0.06)] backdrop-blur-md transition-colors duration-300 hover:border-selva-500/40 ${FOCUS}`}
      >
        <span className="relative block aspect-[16/10] overflow-hidden bg-ink-800">
          {demo.image && (
            <img
              src={demo.image}
              alt=""
              width="1152"
              height="720"
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover object-top transition-transform duration-[400ms] ease-out group-hover/demo:scale-[1.04] motion-reduce:transition-none"
            />
          )}
        </span>
        <span className="flex flex-1 flex-col gap-3 p-5">
          <span className="font-heading text-lg font-semibold leading-snug text-ink-50">{demo.title}</span>
          {demo.rubroLabel && (
            <span className="w-fit rounded-full border border-white/10 px-2.5 py-1 text-xs text-ink-300">{demo.rubroLabel}</span>
          )}
          <span className="mt-auto pt-1 text-sm font-medium text-selva-300">
            {t('demos_card_cta')} <span aria-hidden="true">↗</span>
          </span>
        </span>
      </a>
    </MotionLi>
  );
}

export default function DemosPage() {
  const { t, i18n } = useTranslation();
  const lang = (i18n.resolvedLanguage || i18n.language || 'es').slice(0, 2);
  const reduced = useReducedMotion();
  const [attempt, setAttempt] = useState(0);
  const { status, demos: rows } = useDemos(attempt);
  const [params, setParams] = useSearchParams();
  const selected = params.get('rubro') || '';
  // Después del primer cambio de filtro, las entradas van más rápido
  const [quick, setQuick] = useState(false);
  const gridRef = useRef(null);
  const inView = useInView(gridRef, { once: true, margin: '0px 0px -10% 0px' });

  usePageMeta({ title: t('demos_meta_title'), description: t('demos_meta_description'), url: URL });

  // Título: el nombre solo con autorización (`mostrar_nombre`); si no, "{Rubro} — Demo", o "Demo" sin rubro
  const demos = useMemo(
    () =>
      rows.map((row) => {
        const slug = slugify(row.rubro);
        const key = `demos_rubro_${slug}`;
        const rubroLabel = slug ? (i18n.exists(key) ? t(key) : String(row.rubro).trim()) : '';
        const title = row.mostrar_nombre && row.titulo
          ? row.titulo
          : rubroLabel
            ? t('demos_card_title', { rubro: rubroLabel })
            : t('demos_card_untitled');
        return { id: row.id, link: row.link || '', image: row.image_url || '', slug, rubroLabel, title };
      }),
    [rows, t, i18n]
  );

  // Un filtro por rubro presente (con su cantidad), en orden alfabético según el idioma
  const filters = useMemo(() => {
    const map = new Map();
    demos.forEach((d) => {
      if (!d.slug) return;
      const f = map.get(d.slug) ?? { slug: d.slug, label: d.rubroLabel, count: 0 };
      f.count += 1;
      map.set(d.slug, f);
    });
    return [...map.values()].sort((a, b) => a.label.localeCompare(b.label, lang));
  }, [demos, lang]);

  const visible = selected ? demos.filter((d) => d.slug === selected) : demos;

  // El filtro va en la URL (?rubro=joyeria) para poder compartirlo; reemplaza la entrada del historial
  const choose = (slug) => {
    setQuick(true);
    setParams(slug ? { rubro: slug } : {}, { replace: true, preventScrollReset: true });
  };

  const filterButton = (slug, label, count) => {
    const pressed = selected === slug;
    return (
      <li key={slug || 'all'}>
        <button
          type="button"
          aria-pressed={pressed}
          onClick={() => choose(slug)}
          className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors duration-200 ${FOCUS} ${
            pressed ? 'border-selva-500 bg-selva-500 text-ink-950' : 'border-white/10 text-ink-50 hover:border-white/25'
          }`}
        >
          {label}
          <span className={`tabular-nums ${pressed ? 'text-ink-950/70' : 'text-ink-300'}`}>
            {count}
            <span className="sr-only"> ({t('demos_count_sr', { count })})</span>
          </span>
        </button>
      </li>
    );
  };

  return (
    <div className="min-h-screen bg-ink-950 text-ink-50">
      <NavBar />
      <main>
        <section aria-labelledby="demos-title" className="pb-16 pt-28 md:pb-24 md:pt-36">
          <div className="mx-auto max-w-7xl px-6">
            <SectionHeader as="h1" id="demos-title" title={t('demos_title')} intro={t('demos_intro')} />

            {/* Sin rubros cargados no hay nada que filtrar: no se muestra un "Todos" solo */}
            {status === 'ready' && filters.length > 0 && (
              <ul aria-label={t('demos_filter_label')} className="mt-10 flex flex-wrap gap-2.5 md:mt-14">
                {filterButton('', t('demos_filter_all'), demos.length)}
                {filters.map((f) => filterButton(f.slug, f.label, f.count))}
              </ul>
            )}

            {/* El ref va en este contenedor (siempre montado): en la grilla no existe todavía mientras carga y
                useInView no la observaría nunca */}
            <div ref={gridRef} className="mt-8 md:mt-10">
              {status === 'loading' && (
                <>
                  <p className="sr-only" role="status">{t('demos_loading')}</p>
                  <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: SKELETONS }, (_, i) => (
                      <SkeletonCard key={i} />
                    ))}
                  </ul>
                </>
              )}

              {status === 'error' && (
                <div role="alert" className="flex flex-col items-start gap-4">
                  <p className="text-ink-300">{t('demos_error')}</p>
                  <button
                    type="button"
                    onClick={() => setAttempt((a) => a + 1)}
                    className={`inline-flex min-h-11 items-center rounded-full border border-white/10 px-5 text-sm font-medium text-ink-50 transition-colors duration-200 hover:border-selva-500/60 ${FOCUS}`}
                  >
                    {t('demos_retry')}
                  </button>
                </div>
              )}

              {status === 'ready' && (
                <>
                  <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    <AnimatePresence mode="popLayout" initial={!reduced}>
                      {visible.map((demo, i) => (
                        <DemoCard key={demo.id} demo={demo} index={i} inView={inView} quick={quick} reduced={reduced} t={t} />
                      ))}
                    </AnimatePresence>
                  </ul>
                  {visible.length === 0 && (
                    <p role="status" className="py-10 text-center text-ink-300">
                      {t('demos_empty')}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        </section>

        {/* Cierre */}
        <section aria-labelledby="demos-cta" className="pb-20 md:pb-28">
          <div className="mx-auto flex max-w-7xl flex-col items-center gap-7 px-6 text-center">
            <h2 id="demos-cta" className="max-w-[22ch] text-3xl font-bold leading-tight tracking-tight text-ink-50 md:text-4xl">
              {t('demos_cta_title')}
            </h2>
            <FlowButton {...getWhatsAppLinkProps(lang, t('demos_whatsapp_message'), 'demos')}>{t('demos_cta_button')}</FlowButton>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
