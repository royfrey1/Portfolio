import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import i18next from 'i18next';
import { Mail } from 'lucide-react';
import NavBar from '../components/NavBar';
import Footer from '../components/footer/Footer';
import WordPullUp from '../components/WordPullUp';
import Reveal from '../components/Reveal';
import { WhatsAppIcon } from '../components/BrandIcons';
import privacyTexts from '../components/privacy/privacyTexts';
import usePageMeta from '../hooks/usePageMeta';
import { CONTACT_EMAIL, PRIVACY_UPDATED, WHATSAPP_DISPLAY, getWhatsAppLinkProps } from '../config/site';

// Página /privacidad (tarea 42): Políticas y privacidad. Chunk propio (React.lazy en App.jsx) con sus textos, que se
// suman a i18n al cargar el módulo. Diseño sobrio: título, fecha, intro; índice lateral fijo con scroll-spy en ≥1024 px
// (lista al inicio por debajo) y apartados de lectura (Geist, 68ch, interlineado 1,7; h2 en Bricolage).
for (const [lng, res] of Object.entries(privacyTexts)) i18next.addResourceBundle(lng, 'translation', res, true, false);

const URL = 'https://selva-code.vercel.app/privacidad';
const AAIP_URL = 'https://www.argentina.gob.ar/aaip';
const LOCALES = { es: 'es-AR', en: 'en-US', pt: 'pt-BR' };
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-selva-400';
const TEXT_LINK = `rounded-sm text-selva-300 underline decoration-selva-300/40 underline-offset-4 transition-colors duration-200 hover:decoration-selva-300 ${FOCUS}`;
// Un apartado queda "activo" cuando su borde superior pasa el 30 % de la pantalla
const SPY_LINE = 0.3;

// Apartado visible: el último cuyo borde superior ya pasó la línea. Un cálculo por frame, solo al cambiar.
// `idsKey`: los ids unidos con '|' (un string: el efecto no se re-suscribe en cada render).
function useActiveId(idsKey) {
  const [active, setActive] = useState(idsKey.split('|')[0]);
  useEffect(() => {
    const ids = idsKey.split('|');
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * SPY_LINE;
      let current = ids[0] ?? '';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [idsKey]);
  return active;
}

function ContactBlock({ t, lang }) {
  const item = 'inline-flex min-h-11 items-center gap-2.5 font-medium text-ink-50 transition-colors duration-200 hover:text-selva-300';
  return (
    <ul className="space-y-1">
      <li>
        <a href={`mailto:${CONTACT_EMAIL}`} className={`${item} break-all rounded-sm ${FOCUS}`}>
          <Mail aria-hidden="true" className="h-4 w-4 shrink-0 text-selva-500" />
          <span className="sr-only">{t('privacy_email_label')}: </span>
          {CONTACT_EMAIL}
        </a>
      </li>
      <li>
        <a {...getWhatsAppLinkProps(lang)} className={`${item} rounded-sm ${FOCUS}`}>
          <WhatsAppIcon className="h-4 w-4 shrink-0 text-selva-500" />
          <span className="sr-only">{t('privacy_whatsapp_label')}: </span>
          {WHATSAPP_DISPLAY}
          <span className="sr-only"> {t('privacy_new_tab')}</span>
        </a>
      </li>
    </ul>
  );
}

// Recuadro destacado con la leyenda obligatoria de la Ley 25.326 (en en/pt, traducción con aclaración)
function LegalBlock({ t }) {
  const note = t('privacy_legal_note');
  return (
    <aside
      aria-labelledby="privacy-legal-title"
      className="rounded-2xl border border-selva-500/35 bg-selva-500/[0.06] p-5 shadow-[inset_0_1px_0_rgb(255_255_255/0.06)] md:p-7"
    >
      <h3 id="privacy-legal-title" className="font-heading text-lg font-semibold leading-snug text-ink-50">
        {t('privacy_legal_title')}
      </h3>
      {note && <p className="mt-2 text-sm italic leading-relaxed text-ink-300">{note}</p>}
      <p className="mt-4">{t('privacy_legal_access')}</p>
      <p className="mt-4">{t('privacy_legal_aaip')}</p>
      <p className="mt-4">
        <a href={AAIP_URL} target="_blank" rel="noopener noreferrer" className={TEXT_LINK}>
          {t('privacy_legal_link')}
          <span aria-hidden="true"> ↗</span>
          <span className="sr-only"> {t('privacy_new_tab')}</span>
        </a>
      </p>
    </aside>
  );
}

function Block({ block, t, lang }) {
  if (block.contact) return <ContactBlock t={t} lang={lang} />;
  if (block.legal) return <LegalBlock t={t} />;
  if (block.list) {
    return (
      <ul className="space-y-3">
        {block.list.map((item) => (
          <li key={item.term} className="relative pl-5">
            <span aria-hidden="true" className="absolute left-0 top-[0.75em] h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-selva-500" />
            <strong className="font-semibold text-ink-50">{item.term}</strong> {item.text}
          </li>
        ))}
      </ul>
    );
  }
  return <p>{block.p}</p>;
}

export default function PrivacyPage() {
  const { t, i18n } = useTranslation();
  const lang = (i18n.resolvedLanguage || i18n.language || 'es').slice(0, 2);

  usePageMeta({ title: t('privacy_meta_title'), description: t('privacy_meta_description'), url: URL });

  const sections = t('privacy_sections', { returnObjects: true, email: CONTACT_EMAIL, whatsapp: WHATSAPP_DISPLAY });
  const list = Array.isArray(sections) ? sections : [];
  const active = useActiveId(list.map((s) => s.id).join('|'));

  const date = new Intl.DateTimeFormat(LOCALES[lang] ?? 'es-AR', { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(`${PRIVACY_UPDATED}T00:00:00Z`)
  );

  return (
    <div className="min-h-screen bg-ink-950 text-ink-50">
      <NavBar />
      <main className="mx-auto max-w-7xl px-6 pb-20 pt-28 md:pb-28 md:pt-36">
        <header className="max-w-[68ch]">
          <WordPullUp
            as="h1"
            id="privacy-title"
            text={t('privacy_title')}
            className="text-4xl font-bold leading-[1.05] tracking-tight text-ink-50 md:text-6xl"
          />
          <Reveal delay={0.15}>
            <p className="mt-6 text-sm text-ink-300">
              <time dateTime={PRIVACY_UPDATED}>{t('privacy_updated', { date })}</time>
            </p>
            <p className="mt-4 text-base leading-[1.7] text-ink-300 md:text-[17px]">{t('privacy_intro')}</p>
          </Reveal>
        </header>

        <div className="mt-12 lg:mt-16 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-16">
          {/* Índice: lista al inicio por debajo de 1024 px; columna fija (sticky) con scroll-spy desde 1024 */}
          <nav aria-labelledby="privacy-toc" className="mb-12 lg:mb-0">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 lg:sticky lg:top-28 lg:border-0 lg:bg-transparent lg:p-0">
              <h2 id="privacy-toc" className="text-sm font-medium text-ink-50">
                {t('privacy_toc')}
              </h2>
              <ol className="mt-3 space-y-0.5 lg:border-l lg:border-white/10">
                {list.map((s) => {
                  const isActive = active === s.id;
                  return (
                    <li key={s.id}>
                      <a
                        href={`#${s.id}`}
                        aria-current={isActive ? 'location' : undefined}
                        className={`relative flex min-h-10 items-center rounded-sm text-[15px] leading-snug transition-colors duration-200 hover:text-ink-50 lg:-ml-px lg:min-h-9 lg:border-l-2 lg:pl-4 lg:text-sm ${FOCUS} ${
                          isActive ? 'text-ink-300 lg:border-selva-500 lg:text-ink-50' : 'text-ink-300 lg:border-transparent'
                        }`}
                      >
                        {s.title}
                      </a>
                    </li>
                  );
                })}
              </ol>
            </div>
          </nav>

          {/* Apartados */}
          <div className="max-w-[68ch]">
            {list.map((s, i) => (
              <section
                key={s.id}
                id={s.id}
                aria-labelledby={`${s.id}-title`}
                className={`scroll-mt-28 ${i > 0 ? 'mt-12 border-t border-white/10 pt-12' : ''}`}
              >
                <Reveal>
                  <h2 id={`${s.id}-title`} className="font-heading text-2xl font-semibold leading-tight tracking-tight text-ink-50 md:text-[28px]">
                    {s.title}
                  </h2>
                  <div className="mt-5 space-y-5 text-base leading-[1.7] text-ink-300 md:text-[17px]">
                    {s.blocks.map((block, j) => (
                      <Block key={j} block={block} t={t} lang={lang} />
                    ))}
                  </div>
                </Reveal>
              </section>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
