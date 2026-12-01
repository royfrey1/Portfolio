import { motion } from 'motion/react';
import useHeaderMotion from '../hooks/useHeaderMotion';
import SectionLine from './SectionLine';
import WordPullUp, { TITLE_DELAY } from './WordPullUp';

const MotionP = motion.p;

// Encabezado común de sección: línea fina arriba (separador entre secciones) + h2 grande a la izquierda,
// e intro a la derecha alineada a la base del título (en escritorio). Sin kicker ni número (tarea 28b).
//
// Ritmo vertical (ESTRUCTURA §4): la línea va en el borde superior de la sección (la sección no tiene
// padding arriba) y de la línea al título hay 48 px (32 px en celular), igual en todas las secciones.
//
// Línea de transición: al entrar en pantalla se dibuja de izquierda a derecha con un punto de luz verde
// en la punta; el título entra por palabras (Word Pull Up, tarea 36) 150 ms después de que arranca la línea y el
// intro cuando la línea va por la mitad. Una sola vez, solo
// transform y opacity. Reduced-motion: línea completa y estática, sin punto de luz, contenido visible.
//   stacked (solo Servicios): el intro va debajo del título (en vez de a la derecha), alineado a la izquierda.
//   as: etiqueta del título (h2; h1 cuando el encabezado abre una página, como /demos).
export default function SectionHeader({ title, intro, id, stacked = false, as = 'h2' }) {
  const { ref, reduced, inView, lineDuration, enter } = useHeaderMotion();

  return (
    <header
      ref={ref}
      className={`relative grid grid-cols-1 gap-6 pt-8 md:pt-12 ${
        stacked ? 'lg:gap-0' : 'lg:grid-cols-12 lg:items-end lg:gap-8'
      }`}
    >
      {/* Línea separadora */}
      <SectionLine reduced={reduced} inView={inView} lineDuration={lineDuration} />

      {/* Sin intro (Sobre mí) el título usa todo el ancho: no se parte en dos líneas a 1024 px */}
      <div className={stacked ? '' : intro ? 'lg:col-span-7' : 'lg:col-span-12'}>
        <WordPullUp
          as={as}
          id={id}
          text={title}
          inView={inView}
          delay={TITLE_DELAY}
          className="text-4xl font-bold leading-[1.05] tracking-tight text-ink-50 md:text-6xl"
        />
      </div>

      {intro && (
        <MotionP
          {...enter(1)}
          className={`text-base leading-relaxed text-ink-300 md:text-lg ${
            stacked ? 'max-w-[56ch] lg:mt-3.5' : 'max-w-[60ch] lg:col-span-4 lg:col-start-9'
          }`}
        >
          {intro}
        </MotionP>
      )}
    </header>
  );
}
