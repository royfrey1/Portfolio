import { useTranslation } from 'react-i18next';

import { motion } from 'motion/react';
import { CARD_FRAME, CARD_LAYOUT, CARD_STYLE } from './cardStyle';
import { trackAttrs } from '../../lib/analytics';

const MotionA = motion.a;

const initials = (name) =>
  name
    .replace(/^(dra?|sra?|lic|ing)\.?\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

// Contenido de una tarjeta: comilla decorativa, cita, y al pie avatar + autor + "Ver sitio ↗".
// `interactive` en false se usa para la pila invisible que reserva la altura (sin enlace enfocable).
export default function TestimonialCard({ item, interactive = true, framed = true }) {
  const { t } = useTranslation();

  return (
    <figure className={`${CARD_LAYOUT} ${framed ? `h-full ${CARD_FRAME}` : ""}`} style={framed ? CARD_STYLE : undefined}>
      <span
        aria-hidden="true"
        className="block h-8 select-none font-serif-accent text-[4.5rem] leading-[0.9] text-selva-500/40"
      >
        “
      </span>
      <blockquote className="mt-1">
        <p className="font-serif-accent text-[length:clamp(1.25rem,0.8rem+1.1vw,1.75rem)] italic leading-snug text-ink-50/90">
          {item.quote}
        </p>
      </blockquote>
      <figcaption className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
        {item.photo ? (
          <img
            src={item.photo}
            alt=""
            width="44"
            height="44"
            loading="lazy"
            decoding="async"
            className="h-11 w-11 shrink-0 rounded-full border border-white/10 object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-selva-500/10 font-heading text-sm font-semibold text-selva-300"
          >
            {initials(item.name)}
          </span>
        )}
        <span className="min-w-0">
          <span className="block font-heading font-semibold text-ink-50">{item.name}</span>
          {item.categoryLabel && <span className="block text-sm text-ink-300">{item.categoryLabel}</span>}
        </span>
        {item.link ? (
          <MotionA
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25 }}
            href={item.link}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={interactive ? undefined : -1}
            {...(interactive ? trackAttrs(['proyecto_visitar', { proyecto: item.name }]) : {})}
            className="ml-auto rounded-sm text-sm text-ink-300 underline-offset-4 transition-colors duration-150 hover:text-selva-300 hover:underline focus-visible:text-selva-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-selva-400"
          >
            {t('testimonials_visit')} <span aria-hidden="true">↗</span>
            <span className="sr-only"> — {item.name}</span>
          </MotionA>
        ) : (
          // Hueco reservado: el enlace entra con un fade cuando llegan los proyectos, sin mover el layout
          <span aria-hidden="true" className="invisible ml-auto text-sm">
            {t("testimonials_visit")} ↗
          </span>
        )}
      </figcaption>
    </figure>
  );
}
