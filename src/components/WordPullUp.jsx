import { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';

const MotionSpan = motion.span;
const EASE = [0.22, 1, 0.36, 1];
// Retardo del título en los encabezados con línea animada: arranca 150 ms después que la línea (línea → título → intro)
export const TITLE_DELAY = 0.15;

// Títulos de sección con "Word Pull Up" (tarea 36; basado en el componente de 21st.dev, reescrito con motion/react).
// Cada palabra sube de y 20 px → 0 con opacidad 0 → 1 (0,5 s, EASE), escalonadas 0,08 s. Una sola vez.
//  - Disparo: si el padre pasa `inView` (SectionHeader / Testimonios, sincronizado con la línea animada) se usa ese,
//    con `delay`; si no, el propio título al estar ~50 % visible.
//  - Palabras en `inline-block` + `nowrap` separadas por ESPACIOS REALES: el corte de línea y el alto son los mismos
//    que con el texto plano.
//  - Lectores de pantalla: el texto completo va en un span `sr-only` y las palabras animadas son `aria-hidden`; el `id`
//    queda en el encabezado (lo usan los `aria-labelledby` de las secciones).
//  - Reduced-motion: texto plano, visible desde el inicio.
export default function WordPullUp({ text, as = 'h2', id, className, inView: inViewProp, delay = 0, stagger = 0.08 }) {
  const Tag = as;
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const ownInView = useInView(ref, { once: true, amount: 0.5 });
  const show = inViewProp ?? ownInView;

  if (reduced) {
    return (
      <Tag id={id} className={className}>
        {text}
      </Tag>
    );
  }

  const words = text.split(' ').filter(Boolean);
  return (
    <Tag ref={ref} id={id} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, i) => (
          <span key={`${word}-${i}`}>
            <MotionSpan
              className="inline-block whitespace-nowrap"
              initial={{ y: 20, opacity: 0 }}
              animate={show ? { y: 0, opacity: 1 } : { y: 20, opacity: 0 }}
              transition={{ duration: 0.5, ease: EASE, delay: delay + i * stagger }}
            >
              {word}
            </MotionSpan>
            {i < words.length - 1 ? ' ' : null}
          </span>
        ))}
      </span>
    </Tag>
  );
}
