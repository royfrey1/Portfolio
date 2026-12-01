import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import i18next from 'i18next';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import SectionHeader from '../SectionHeader';
import Reveal from '../Reveal';
import FlowButton from '../FlowButton';
import { getWhatsAppLinkProps } from '../../config/site';
import { FAQ_CATEGORIES, FAQ_LINKS, PRICING, formatMoney } from '../../config/faq';
import PricePlans from './PricePlans';

const MotionUl = motion.ul;
const MotionLi = motion.li;
const EASE = [0.22, 1, 0.36, 1];
const CLOSE_MS = 300; // dura el barrido de salida de la tinta (280 ms) + margen

const LIST = {
  hidden: {},
  show: { transition: { staggerChildren: 0.04 } },
  exit: { opacity: 0, transition: { duration: 0.08 } },
};
const ROW = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.14, ease: EASE } },
};
const ROW_REDUCED = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0 } } };

// Textos de preguntas y respuestas: chunk aparte (faqTexts.js), cargado una sola vez y sumado a i18n.
let textsPromise = null;
const textsLoaded = () => i18next.exists('faq_precio-cuanto_q');
function loadTexts() {
  textsPromise ??= import('./faqTexts').then(({ default: texts }) => {
    for (const [lng, res] of Object.entries(texts)) i18next.addResourceBundle(lng, 'translation', res, true, false);
  });
  return textsPromise;
}

// "…<link>Servicios</link>…" → texto con un enlace interno (ancla de la home o ruta propia, como /sobre-mi)
function withLink(text, href) {
  const m = text.match(/^(.*?)<link>(.*?)<\/link>(.*)$/s);
  if (!m) return text;
  return (
    <>
      {m[1]}
      {href.startsWith('/') ? <Link to={href}>{m[2]}</Link> : <a href={href}>{m[2]}</a>}
      {m[3]}
    </>
  );
}

const findCategory = (qid) => FAQ_CATEGORIES.find((c) => c.questions.includes(qid));

function Plus() {
  return (
    <span className="faq-cell" aria-hidden="true">
      <svg className="faq-plus" viewBox="0 0 32 32" fill="none">
        <path d="M16 3v26M3 16h26" stroke="currentColor" strokeWidth="2.2" />
      </svg>
    </span>
  );
}

// Preguntas frecuentes: menú de 4 temas (tablist) + acordeón con relleno de tinta (ver §4).
export default function Faq() {
  const { t, i18n } = useTranslation();
  const lang = (i18n.resolvedLanguage || i18n.language || 'es').slice(0, 2);
  const reduced = useReducedMotion();

  const [cat, setCat] = useState(FAQ_CATEGORIES[0].id);
  const [open, setOpen] = useState(null);
  const [closing, setClosing] = useState(null);
  const [lockH, setLockH] = useState(null);
  const [ready, setReady] = useState(textsLoaded);
  const tabRefs = useRef([]);
  const btnRefs = useRef([]);
  const panelRef = useRef(null);
  const closeTimer = useRef(0);

  // Carga de los textos: de inmediato si la URL trae #faq-…; si no, cuando el navegador está ocioso
  // o la sección está a ≤ 800 px de entrar (lo que pase primero).
  useEffect(() => {
    if (ready) return undefined;
    let alive = true;
    const go = () => loadTexts().then(() => alive && setReady(true));
    if (window.location.hash.startsWith('#faq-')) {
      go();
      return () => {
        alive = false;
      };
    }
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(go, { timeout: 2500 })
      : window.setTimeout(go, 1200);
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && go(), {
      rootMargin: '800px 0px',
    });
    if (panelRef.current) io.observe(panelRef.current);
    return () => {
      alive = false;
      io.disconnect();
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    };
  }, [ready]);

  const category = FAQ_CATEGORIES.find((c) => c.id === cat);

  const startClosing = useCallback(
    (id) => {
      window.clearTimeout(closeTimer.current);
      if (!id || reduced) return setClosing(null);
      setClosing(id);
      closeTimer.current = window.setTimeout(() => setClosing(null), CLOSE_MS);
    },
    [reduced]
  );
  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const toggle = (id) => {
    if (open === id) {
      setOpen(null);
      startClosing(id);
    } else {
      startClosing(open);
      if (closing === id) setClosing(null);
      setOpen(id);
    }
  };

  // Cambio de tema: se cierra la abierta y se fija la altura actual hasta que entran las filas nuevas
  const selectCategory = useCallback(
    (id) => {
      if (id === cat) return;
      if (panelRef.current) setLockH(panelRef.current.offsetHeight);
      window.clearTimeout(closeTimer.current);
      setClosing(null);
      setOpen(null);
      setCat(id);
    },
    [cat]
  );

  // Ancla #faq-<id>: abre esa pregunta (y su tema) y la lleva a la vista. No se escribe el hash al abrir.
  useEffect(() => {
    if (!ready) return undefined;
    const fromHash = () => {
      const h = decodeURIComponent(window.location.hash.replace(/^#/, ''));
      if (!h.startsWith('faq-')) return;
      const qid = h.slice(4);
      const c = findCategory(qid);
      if (!c) return;
      setCat(c.id);
      setOpen(qid);
      window.setTimeout(() => {
        document.getElementById(h)?.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
      }, 120);
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, [reduced, ready]);

  const onTabKey = (e, i) => {
    const n = FAQ_CATEGORIES.length;
    const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    tabRefs.current[to]?.focus();
    selectCategory(FAQ_CATEGORIES[to].id);
  };

  const onQuestionKey = (e, i) => {
    const n = category.questions.length;
    const to = { ArrowDown: (i + 1) % n, ArrowUp: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    btnRefs.current[to]?.focus();
  };

  // Valores que se interpolan en las respuestas: salen de PRICING, nunca escritos en los textos
  const money = (amount, currency = PRICING.currency) => formatMoney(amount, currency, lang);
  const maintenanceUsd = PRICING.tiers.find((tier) => tier.maintenanceUsd)?.maintenanceUsd ?? 0;
  const values = {
    dominio: money(PRICING.domainArs),
    cambio: money(PRICING.changeFeeArs),
    usd: money(maintenanceUsd, 'USD'),
  };

  // Devuelve bloques (<p>, <ul>) para el contenedor de la respuesta
  const answer = (qid, isOpen) => {
    if (qid === 'precio-cuanto') {
      return (
        <>
          <p>{t('faq_precio-cuanto_a_intro')}</p>
          {/* Submenú de planes (tarea 27c): un plan por vez con su botón a WhatsApp */}
          <PricePlans active={isOpen} />
          <p>{t('faq_precio-cuanto_a_outro')}</p>
        </>
      );
    }
    const text = t(`faq_${qid}_a`, values);
    return <p>{FAQ_LINKS[qid] ? withLink(text, FAQ_LINKS[qid]) : text}</p>;
  };

  return (
    <section
      id="preguntas-frecuentes"
      aria-labelledby="preguntas-frecuentes-title"
      className="scroll-mt-[104px] overflow-x-clip bg-ink-950 pb-16 md:pb-24"
    >
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeader
          id="preguntas-frecuentes-title"
          title={t('faq_title', 'Lo que más me preguntan')}
          intro={t('faq_intro', 'Respuestas directas antes de escribirme.')}
        />

        <Reveal className="mt-10 md:mt-14">
          <div
            role="tablist"
            aria-label={t('faq_tabs_label', 'Temas de las preguntas')}
            className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"
          >
            {FAQ_CATEGORIES.map((c, i) => {
              const selected = c.id === cat;
              return (
                <button
                  key={c.id}
                  ref={(el) => {
                    tabRefs.current[i] = el;
                  }}
                  id={`faq-tab-${c.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls="faq-panel"
                  tabIndex={selected ? 0 : -1}
                  onClick={() => selectCategory(c.id)}
                  onKeyDown={(e) => onTabKey(e, i)}
                  className={`inline-flex min-h-11 items-center justify-center rounded-full border px-4 text-sm font-medium transition-[background-color,border-color,color] duration-200 sm:px-5 sm:text-base ${
                    selected
                      ? 'border-selva-500 bg-selva-500 text-ink-950'
                      : 'border-white/10 text-ink-50 hover:border-selva-500/60'
                  }`}
                >
                  {t(`faq_cat_${c.id}`)}
                </button>
              );
            })}
          </div>

          <div
            ref={panelRef}
            id="faq-panel"
            role="tabpanel"
            aria-labelledby={`faq-tab-${cat}`}
            className="mt-8 min-h-[256px] md:mt-10"
            style={lockH ? { minHeight: lockH } : undefined}
          >
            {ready && (
            <AnimatePresence mode="wait" initial={false}>
              <MotionUl
                key={cat}
                className="faq-list"
                variants={LIST}
                initial="hidden"
                animate="show"
                exit="exit"
                onAnimationComplete={(def) => def === 'show' && setLockH(null)}
              >
                {category.questions.map((qid, i) => {
                  const state = open === qid ? 'open' : closing === qid ? 'closing' : 'closed';
                  const question = t(`faq_${qid}_q`);
                  const row = (inv) => (
                    <span className={`faq-row${inv ? ' faq-row-inv' : ''}`} aria-hidden={inv ? 'true' : undefined}>
                      <span className="faq-label">{question}</span>
                      <Plus />
                    </span>
                  );
                  return (
                    <MotionLi
                      key={qid}
                      id={`faq-${qid}`}
                      className="faq-item scroll-mt-[120px]"
                      data-state={state}
                      variants={reduced ? ROW_REDUCED : ROW}
                    >
                      <span className="faq-fill" aria-hidden="true" />
                      <h3 className="m-0">
                        <button
                          ref={(el) => {
                            btnRefs.current[i] = el;
                          }}
                          id={`faq-q-${qid}`}
                          type="button"
                          className="faq-btn"
                          aria-expanded={state === 'open'}
                          aria-controls={`faq-a-${qid}`}
                          onClick={() => toggle(qid)}
                          onKeyDown={(e) => onQuestionKey(e, i)}
                        >
                          {row(false)}
                          {row(true)}
                        </button>
                      </h3>
                      <div className="faq-panel" id={`faq-a-${qid}`} role="region" aria-labelledby={`faq-q-${qid}`}>
                        <div className="faq-panel-in">
                          {/* Respuesta como burbuja de chat (tarea 27d): la secuencia es solo visual (CSS);
                              el texto está en el DOM y accesible desde el inicio de la apertura */}
                          <div className="faq-answer">
                            <span className="faq-typing" aria-hidden="true">
                              <i />
                              <i />
                              <i />
                            </span>
                            <div className={`faq-abubble${qid === 'precio-cuanto' ? ' faq-abubble-wide' : ''}`}>
                              <div className="max-w-[58ch] text-base font-medium leading-relaxed md:text-lg">
                                {answer(qid, state === 'open')}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </MotionLi>
                  );
                })}
              </MotionUl>
            </AnimatePresence>
            )}
          </div>
        </Reveal>

        <Reveal className="mt-10 flex flex-wrap items-center justify-between gap-x-8 gap-y-5 md:mt-14">
          <p className="font-heading text-2xl font-semibold tracking-tight text-ink-50 md:text-3xl">
            {t('faq_more', '¿No encontrás tu pregunta?')}
          </p>
          <FlowButton {...getWhatsAppLinkProps(lang, '', 'faq')}>{t('faq_cta_button')}</FlowButton>
        </Reveal>
      </div>
    </section>
  );
}
