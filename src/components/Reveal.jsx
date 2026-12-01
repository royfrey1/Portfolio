import { motion, useReducedMotion } from 'motion/react';

// Etiquetas animables que usamos en el sitio
const MOTION_TAGS = {
  div: motion.div,
  header: motion.header,
  li: motion.li,
  p: motion.p,
};

// Animación de entrada común: fade + subida de 16px, 0,6 s, una sola vez.
// Con prefers-reduced-motion se renderiza el contenido directo, sin animación.
export default function Reveal({ as = 'div', delay = 0, children, ...rest }) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    const Tag = as;
    return <Tag {...rest}>{children}</Tag>;
  }

  const MotionTag = MOTION_TAGS[as] ?? motion.div;
  return (
    <MotionTag
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -10% 0px' }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay }}
      {...rest}
    >
      {children}
    </MotionTag>
  );
}
