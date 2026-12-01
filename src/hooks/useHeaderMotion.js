import { useRef } from 'react';
import { useInView, useReducedMotion } from 'motion/react';
import useMediaQuery from './useMediaQuery';

const EASE = [0.22, 1, 0.36, 1];

// Movimiento común de los encabezados de sección: la línea se dibuja al entrar en pantalla y,
// cuando va por la mitad, entran el título y el intro escalonados (fade + subida de 16 px).
// Lo usan SectionHeader y las secciones con encabezado propio (Testimonios).
export default function useHeaderMotion() {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const isMobile = useMediaQuery('(max-width: 767px)');
  const inView = useInView(ref, { once: true, margin: '0px 0px -10% 0px' });

  const lineDuration = isMobile ? 0.7 : 0.9;
  // El contenido arranca cuando la línea va por la mitad del tiempo
  const contentDelay = lineDuration * 0.5;

  const enter = (order) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          animate: inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 },
          transition: { duration: 0.6, ease: EASE, delay: contentDelay + order * 0.08 },
        };

  return { ref, reduced, inView, lineDuration, enter };
}
