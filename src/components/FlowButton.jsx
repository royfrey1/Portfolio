import { ArrowRight } from 'lucide-react';

// Botón base del sitio (adaptado de FlowButton de 21st.dev a la paleta verde y negro).
// Reposo: píldora verde con la flecha a la derecha. Hover / foco con teclado: un círculo
// blanco suave crece desde el centro, las esquinas pasan a 12 px, la flecha de la derecha
// sale y entra otra por la izquierda mientras el texto se corre. Presión: scale(0.95).
// El texto y las flechas son siempre ink-950 (no cambian de color: no hay parpadeo).
// Táctil: Tailwind 4 limita hover: a dispositivos con hover real → queda verde sólido.
// Reduced-motion: sin círculo ni cruce de flechas; solo cambia el fondo a ink-50.
const SIZES = {
  // Hero. Alto 55 px → radio de píldora 28 px
  md: {
    button: 'px-8 py-3.5 text-base [--flow-radius:28px]',
    arrow: 'h-4 w-4',
    left: 'left-4 -translate-x-10',
    right: 'right-4',
    rightOut: 'motion-safe:group-hover:translate-x-10 motion-safe:group-focus-visible:translate-x-10',
    text: '-translate-x-3 motion-safe:group-hover:translate-x-3 motion-safe:group-focus-visible:translate-x-3',
  },
  // Menú. Alto 39 px (entra en la píldora de 56 px) → radio 20 px
  sm: {
    button: 'px-5 py-2 text-sm [--flow-radius:20px]',
    arrow: 'h-3.5 w-3.5',
    left: 'left-2 -translate-x-8',
    right: 'right-2',
    rightOut: 'motion-safe:group-hover:translate-x-8 motion-safe:group-focus-visible:translate-x-8',
    text: '-translate-x-2 motion-safe:group-hover:translate-x-2 motion-safe:group-focus-visible:translate-x-2',
  },
};

const ARROW =
  'pointer-events-none absolute top-1/2 z-10 -translate-y-1/2 stroke-ink-950 transition-[translate] duration-[800ms] ease-[cubic-bezier(0.34,1.56,0.64,1)]';

// Polimórfico: <a> si recibe href, <button> si no. Acepta children o text y pasa el resto
// de las props (target, rel, aria-label, onClick…).
export default function FlowButton({ href, text, children, size = 'md', className = '', ...rest }) {
  const Tag = href ? 'a' : 'button';
  const s = SIZES[size] ?? SIZES.md;

  return (
    <Tag
      href={href}
      type={href ? undefined : 'button'}
      {...rest}
      className={`group relative isolate inline-flex cursor-pointer items-center justify-center overflow-hidden whitespace-nowrap rounded-[var(--flow-radius)] border-[1.5px] border-selva-500 bg-selva-500 font-semibold text-ink-950 transition-[border-radius,border-color,background-color,box-shadow,scale] duration-[600ms] ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-ink-50 focus-visible:border-ink-50 active:scale-95 motion-safe:hover:rounded-[12px] motion-safe:focus-visible:rounded-[12px] motion-reduce:duration-150! motion-reduce:hover:bg-ink-50 motion-reduce:focus-visible:bg-ink-50 ${s.button} ${className}`}
    >
      {/* Círculo que crece desde el centro: 150% del ancho del botón → siempre lo cubre entero */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 z-0 aspect-square w-[150%] -translate-x-1/2 -translate-y-1/2 scale-[0.08] rounded-full bg-ink-50 opacity-0 transition-[scale,opacity] duration-[800ms] ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100 motion-reduce:hidden"
      />
      {/* Flecha que entra por la izquierda */}
      <ArrowRight
        aria-hidden="true"
        className={`${ARROW} ${s.arrow} ${s.left} group-hover:translate-x-0 group-focus-visible:translate-x-0 motion-reduce:hidden`}
      />
      <span
        className={`relative z-10 transition-[translate] duration-[800ms] ease-out ${s.text}`}
      >
        {children ?? text}
      </span>
      {/* Flecha de reposo: sale por la derecha */}
      <ArrowRight aria-hidden="true" className={`${ARROW} ${s.arrow} ${s.right} ${s.rightOut}`} />
    </Tag>
  );
}
