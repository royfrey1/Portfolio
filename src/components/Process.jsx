import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useInView, useReducedMotion } from 'motion/react';
import SectionHeader from './SectionHeader';
import Reveal from './Reveal';
import ScrollPortal from './process/ScrollPortal';

const MotionSpan = motion.span;

const STEPS = [
  {
    title: 'Charla inicial',
    desc: 'Conocemos tu negocio, qué querés lograr y a quién le hablás. Con eso armamos la propuesta.',
  },
  {
    title: 'Diseño',
    desc: 'Te mostramos cómo se va a ver tu sitio antes de programarlo, y lo ajustamos con vos.',
  },
  {
    title: 'Desarrollo',
    desc: 'Construimos el sitio rápido, adaptado a celulares y listo para aparecer en Google.',
  },
  {
    title: 'Lanzamiento y soporte',
    desc: 'Lo publicamos, te enseñamos a usarlo y seguimos disponibles para lo que necesites.',
  },
];

// Un paso: línea fina con indicador verde que se llena de izquierda a derecha
// cuando el paso entra en pantalla (una sola vez). En escritorio los 4 entran juntos
// y el delay por índice da el escalonado; en celular cada uno se llena al llegar a él.
function Step({ index, title, desc }) {
  const reduceMotion = useReducedMotion();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });

  return (
    <Reveal as="li" delay={index * 0.1}>
      <div ref={ref} aria-hidden="true" className="relative mb-8 h-px w-full bg-ink-700">
        {reduceMotion ? (
          <span className="absolute inset-0 bg-selva-500" />
        ) : (
          <MotionSpan
            className="absolute inset-0 origin-left bg-selva-500"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: inView ? 1 : 0 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.2 + index * 0.18 }}
          />
        )}
      </div>

      <span className="block font-heading text-5xl font-bold tracking-tight text-selva-500">
        {String(index + 1).padStart(2, '0')}
      </span>
      <h3 className="mt-6 text-xl font-bold tracking-tight text-ink-50 md:text-2xl">{title}</h3>
      <p className="mt-3 max-w-[40ch] leading-relaxed text-ink-300">{desc}</p>
    </Reveal>
  );
}

// Proceso (tarea 29): con movimiento, el "scroll portal" (marcos anidados por los que avanza la cámara al scrollear).
// Los pasos siguen en el DOM como <ol>/<li> en orden: con el túnel, esa lista es solo para lectores de pantalla (sr-only)
// y los marcos son una copia visual aria-hidden. Reduced-motion: la lista visible de siempre, sin túnel ni sticky.
export default function OurProcess() {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const steps = STEPS.map((step, i) => ({
    title: t(`process_step${i + 1}_title`, step.title),
    desc: t(`process_step${i + 1}_desc`, step.desc),
  }));

  return (
    <section
      id="proceso"
      aria-labelledby="proceso-title"
      className="scroll-mt-[104px] bg-ink-950 pb-16 md:pb-24"
    >
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeader
          id="proceso-title"
          title={t('process_title', 'Cómo trabajamos')}
          intro={t(
            'process_intro',
            'Un proceso simple y claro, para que sepas en todo momento en qué etapa está tu proyecto.'
          )}
        />

        {reduceMotion ? (
          <ol className="mt-10 grid grid-cols-1 gap-14 md:mt-14 md:grid-cols-2 md:gap-x-10 lg:grid-cols-4 lg:gap-x-8">
            {steps.map((step, i) => (
              <Step key={i} index={i} title={step.title} desc={step.desc} />
            ))}
          </ol>
        ) : (
          <ol className="sr-only">
            {steps.map((step, i) => (
              <li key={i}>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
      {!reduceMotion && <ScrollPortal steps={steps} />}
    </section>
  );
}
