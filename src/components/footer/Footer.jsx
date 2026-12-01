import { useTranslation } from 'react-i18next';
import { useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';
import SectionLink from '../SectionLink';
import { ArrowUp, Mail } from 'lucide-react';
import FooterWordmark from './FooterWordmark';
import FooterAurora from './FooterAurora';
import { WhatsAppIcon } from '../BrandIcons';
import { setLanguage } from '../../i18n';
import { CONTACT_EMAIL, PRIVACY_PAGE_ENABLED, WHATSAPP_DISPLAY, getWhatsAppLinkProps } from '../../config/site';

const LABEL = 'text-xs font-medium uppercase tracking-[0.2em] text-ink-50';

// Subrayado que crece desde la izquierda (200 ms). `hover:` de Tailwind 4 solo aplica con hover real.
const LINK =
  'relative inline-flex min-h-6 items-center rounded-sm text-ink-50 transition-colors duration-200 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-200 after:ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-selva-300 hover:after:scale-x-100 focus-visible:text-selva-300 focus-visible:after:scale-x-100';

const LANGS = [
  { code: 'es', short: 'ES', label: 'Español' },
  { code: 'en', short: 'EN', label: 'English' },
  { code: 'pt', short: 'PT', label: 'Português' },
];

// Footer: marca + frase · navegación a las 7 secciones · contacto; wordmark "SELVA CODE" (efecto protagonista)
// y fila inferior con ©, idioma y "Volver arriba". ≥1024: 3 bloques; 768–1023: 2 columnas; <768: apilado.
export default function Footer() {
  const { t, i18n } = useTranslation();
  const lang = (i18n.resolvedLanguage || i18n.language || 'es').slice(0, 2);
  const reduced = useReducedMotion();
  const year = new Date().getFullYear();

  // Mismo orden que la NavBar (tarea 41); Políticas y privacidad detrás de PRIVACY_PAGE_ENABLED
  const links = [
    { id: 'inicio', label: t('nav_inicio') },
    { id: 'proyectos', label: t('nav_proyectos') },
    { id: 'servicios', label: t('nav_servicios') },
    { id: 'proceso', label: t('nav_procesos') },
    { id: 'testimonios', label: t('nav_testimonios') },
    { id: 'preguntas-frecuentes', label: t('nav_faq') },
    { id: 'sobre-mi', label: t('nav_about'), route: '/sobre-mi' },
    { id: 'demos', label: t('nav_demos'), route: '/demos' },
    ...(PRIVACY_PAGE_ENABLED ? [{ id: 'privacidad', label: t('nav_privacy'), route: '/privacidad' }] : []),
    { id: 'contacto', label: t('nav_contacto') },
  ];

  const toTop = () => window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' });

  return (
    <footer className="relative isolate overflow-hidden border-t border-white/10 bg-ink-950 text-ink-50">
      {/* Aurora: cubre TODO el footer (z-0), nace en el borde inferior de la página y sube (tarea 28c) */}
      <FooterAurora />
      <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 gap-10 px-6 pt-14 md:grid-cols-2 md:gap-12 md:pt-20 lg:grid-cols-12 lg:gap-10">
        {/* 1. Marca */}
        <div className="md:col-span-2 lg:col-span-5">
          <SectionLink id="inicio" className="group inline-flex items-center gap-3 rounded-full pr-2">
            <picture>
              <source srcSet="/logo-selva-96.webp" type="image/webp" />
              <img
                src="/logo-selva-96.png"
                alt=""
                width="44"
                height="44"
                loading="lazy"
                decoding="async"
                className="h-11 w-11 rounded-full ring-2 ring-selva-500 shadow-[0_0_18px_rgba(62,189,0,0.3)] transition-transform duration-300 ease-out motion-safe:group-hover:rotate-[8deg]"
              />
            </picture>
            <span className="font-heading text-xl font-semibold tracking-tight text-ink-50">Selva Code</span>
          </SectionLink>
          <p className="mt-5 max-w-[38ch] text-base leading-relaxed text-ink-50">{t('footer_tagline')}</p>
        </div>

        {/* 2. Navegación */}
        <nav aria-label={t('footer_nav_label')} className="lg:col-span-4">
          <h2 className={LABEL}>{t('footer_nav_title')}</h2>
          {/* Dos columnas que se llenan de arriba abajo: 5 filas con 10 enlaces, 6 con Políticas y privacidad (11) */}
          <ul className={`mt-4 grid grid-flow-col grid-cols-2 ${links.length > 10 ? 'grid-rows-6' : 'grid-rows-5'} gap-x-6 gap-y-3 text-[15px]`}>
            {links.map((l) => (
              <li key={l.id}>
                {l.route ? (
                  <Link to={l.route} className={LINK}>
                    {l.label}
                  </Link>
                ) : (
                  <SectionLink id={l.id} className={LINK}>
                    {l.label}
                  </SectionLink>
                )}
              </li>
            ))}
          </ul>
        </nav>

        {/* 3. Contacto */}
        <div className="lg:col-span-3">
          <h2 className={LABEL}>{t('nav_contacto')}</h2>
          <ul className="mt-4 space-y-3 text-[15px]">
            <li>
              <a {...getWhatsAppLinkProps(lang, '', 'footer')} className={`${LINK} gap-2`}>
                <WhatsAppIcon className="h-4 w-4 text-selva-500" />
                <span className="sr-only">WhatsApp: </span>
                {WHATSAPP_DISPLAY}
              </a>
            </li>
            <li>
              <a href={`mailto:${CONTACT_EMAIL}`} className={`${LINK} gap-2 break-all`}>
                <Mail aria-hidden="true" className="h-4 w-4 shrink-0 text-selva-500" />
                <span className="sr-only">{t('contact_email_label')}: </span>
                {CONTACT_EMAIL}
              </a>
            </li>
          </ul>
          <p className="mt-5 text-sm text-ink-50">{t('footer_made_in')}</p>
        </div>
      </div>

      {/* Wordmark (decorativo) */}
      <div className="relative z-10 mt-14 md:mt-20">
        <FooterWordmark />
      </div>

      {/* Fila inferior */}
      <div className="relative z-10 mx-auto max-w-7xl px-6">
        <div className="flex flex-col items-start gap-4 border-t border-white/10 py-6 text-sm text-ink-50 sm:flex-row sm:items-center sm:justify-between">
          <p>{t('footer_rights', { year })}</p>
          <div className="flex w-full items-center justify-between gap-6 sm:w-auto">
            <div role="group" aria-label={t('nav_language')} className="flex items-center gap-1">
              {LANGS.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  lang={l.code}
                  title={l.label}
                  aria-label={`${l.short}, ${l.label}`}
                  aria-pressed={lang === l.code}
                  onClick={() => setLanguage(l.code)}
                  className={`inline-flex h-8 min-w-9 items-center justify-center rounded-full px-2 text-xs font-medium tracking-[0.1em] transition-colors duration-150 ${
                    lang === l.code ? 'bg-white/[0.06] text-ink-50' : 'text-ink-50 hover:bg-white/[0.06]'
                  }`}
                >
                  {l.short}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={toTop}
              className="group inline-flex h-8 items-center gap-1.5 rounded-full px-2 text-ink-50 transition-colors duration-200 hover:bg-white/[0.06]"
            >
              {t('footer_top')}
              <ArrowUp
                aria-hidden="true"
                className="h-4 w-4 transition-transform duration-200 motion-safe:group-hover:-translate-y-0.5"
              />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
