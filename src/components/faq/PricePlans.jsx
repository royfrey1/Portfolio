import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { getWhatsAppLinkProps } from '../../config/site';
import { PRICING, formatMoney } from '../../config/faq';

const MotionDiv = motion.div;

// Sobre la burbuja negra de la respuesta (tarea 27d): textos claros, precio selva-500, botón selva-500.
// Contenido de un plan: nombre, precio grande + "pago único", mantenimiento (si tiene) y botón a WhatsApp
function PlanBody({ tier, lang, t }) {
  const price = formatMoney(tier.amount, PRICING.currency, lang);
  const message = t('faq_plan_whatsapp', { plan: t(`faq_tier_${tier.id}_short`), precio: price });
  return (
    <>
      <p className="font-heading text-lg font-semibold leading-snug text-ink-50 md:text-xl">{t(`faq_tier_${tier.id}`)}</p>
      <p className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-heading text-3xl font-bold tabular-nums tracking-tight text-selva-500 md:text-4xl">{price}</span>
        <span className="text-sm text-ink-300">{t('faq_plan_once')}</span>
      </p>
      {tier.maintenanceUsd ? (
        <p className="mt-1 text-sm leading-snug text-ink-300">
          {t('faq_tier_maintenance', { usd: formatMoney(tier.maintenanceUsd, 'USD', lang) })}
        </p>
      ) : null}
      <a
        {...getWhatsAppLinkProps(lang, message, 'plan', ['plan_elegido', { plan: tier.id }])}
        className="faq-plan-cta mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-selva-500 px-6 text-base font-semibold text-ink-950 transition-[scale,background-color] duration-150 active:scale-95 sm:w-auto"
      >
        {t('faq_plan_cta')}
        <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
      </a>
    </>
  );
}

// Submenú de planes dentro de "¿Cuánto cuesta una página web?": 4 chips (tablist) y el plan elegido.
// `active`: la pregunta está abierta. Al reabrirla vuelve al primer plan.
export default function PricePlans({ active }) {
  const { t, i18n } = useTranslation();
  const lang = (i18n.resolvedLanguage || i18n.language || 'es').slice(0, 2);
  const reduced = useReducedMotion();
  const [sel, setSel] = useState(0);
  const [wasActive, setWasActive] = useState(active);
  const chipRefs = useRef([]);

  // Reapertura → primer plan (ajuste de estado durante el render, sin efecto)
  if (active !== wasActive) {
    setWasActive(active);
    if (active) setSel(0);
  }

  const tiers = PRICING.tiers;
  const tier = tiers[sel];

  const onKey = (e, i) => {
    const n = tiers.length;
    const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setSel(to);
    chipRefs.current[to]?.focus();
  };

  const fade = reduced
    ? { initial: false, animate: { opacity: 1 }, exit: { opacity: 1, transition: { duration: 0 } } }
    : {
        initial: { opacity: 0, y: 6 },
        animate: { opacity: 1, y: 0, transition: { duration: 0.12, ease: [0.22, 1, 0.36, 1] } },
        exit: { opacity: 0, y: -6, transition: { duration: 0.1 } },
      };

  return (
    <div className="my-4">
      <div
        role="tablist"
        aria-label={t('faq_plans_label')}
        className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"
      >
        {tiers.map((tr, i) => {
          const selected = i === sel;
          return (
            <button
              key={tr.id}
              ref={(el) => {
                chipRefs.current[i] = el;
              }}
              id={`faq-plan-tab-${tr.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="faq-plan-panel"
              tabIndex={selected ? 0 : -1}
              onClick={() => setSel(i)}
              onKeyDown={(e) => onKey(e, i)}
              className={`inline-flex min-h-10 items-center justify-center whitespace-nowrap rounded-full border px-2.5 text-[13px] font-semibold sm:px-4 sm:text-sm transition-[background-color,border-color,color] duration-150 ${
                selected ? 'border-selva-500 bg-selva-500 text-ink-950' : 'border-white/25 text-ink-50 hover:border-selva-500'
              }`}
            >
              {t(`faq_tier_${tr.id}_short`)}
            </button>
          );
        })}
      </div>

      <div
        id="faq-plan-panel"
        role="tabpanel"
        aria-labelledby={`faq-plan-tab-${tier.id}`}
        className="mt-5 grid"
      >
        {/* Copias invisibles de los 4 planes en la misma celda: la caja reserva el alto del más alto */}
        {tiers.map((tr) => (
          <div key={tr.id} aria-hidden="true" inert className="invisible col-start-1 row-start-1">
            <PlanBody tier={tr} lang={lang} t={t} />
          </div>
        ))}
        <AnimatePresence mode="wait" initial={false}>
          <MotionDiv key={tier.id} className="col-start-1 row-start-1" {...fade}>
            <PlanBody tier={tier} lang={lang} t={t} />
          </MotionDiv>
        </AnimatePresence>
      </div>
    </div>
  );
}
