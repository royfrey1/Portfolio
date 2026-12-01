import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import i18next from 'i18next';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { Languages, MapPin, MonitorSmartphone, UserRound, Globe2 } from 'lucide-react';
import NavBar from '../components/NavBar';
import Footer from '../components/footer/Footer';
import SectionHeader from '../components/SectionHeader';
import Reveal from '../components/Reveal';
import FlowButton from '../components/FlowButton';
import { LinkedInIcon, WhatsAppIcon } from '../components/BrandIcons';
import AboutPhoto from '../components/about/AboutPhoto';
import AboutTimeline from '../components/about/AboutTimeline';
import MagnetZone from '../components/about/MagnetZone';
import HowCards from '../components/about/HowCards';
import LogoLoop from '../components/LogoLoop';
import ToolItem from '../components/about/ToolItem';
import { TOOL_LOGOS } from '../components/about/toolLogos';
import aboutTexts from '../components/about/aboutTexts';
import usePageMeta from '../hooks/usePageMeta';
import { getWhatsAppLinkProps } from '../config/site';
import { AGENCY_SINCE, FOUNDER_LOCATION, FOUNDER_NAME, LANGUAGES, LINKEDIN_URL, TIMELINE } from '../config/about';

// Página /sobre-mi (tarea 31). Va en su propio chunk (React.lazy en App.jsx) junto con sus textos, que se suman a
// i18n al cargar el módulo. Solo datos reales y publicables (ver config/about.js y ESTRUCTURA §7).
for (const [lng, res] of Object.entries(aboutTexts)) i18next.addResourceBundle(lng, 'translation', res, true, false);

const MotionDiv = motion.div;
const MotionSpan = motion.span;
const MotionP = motion.p;
const EASE = [0.22, 1, 0.36, 1];
const URL = 'https://selva-code.vercel.app/sobre-mi';
const LABEL = 'text-xs font-medium uppercase tracking-[0.2em] text-ink-300';
const SECTION = 'scroll-mt-[104px] bg-ink-950 pb-16 md:pb-24';
// Secciones con fondo Magnet Lines (tarea 33): sin fondo propio, lo pone la zona (MagnetZone)
const SECTION_LINES = 'scroll-mt-[104px] pb-16 md:pb-24';

// Nombre (h1) con entrada por letras: blur + subida, escalonado corto, una vez. La lectura la da el texto sr-only.
function RevealName({ text }) {
  const reduced = useReducedMotion();
  if (reduced) return text;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {[...text].map((ch, i) =>
          ch === ' ' ? (
            ' '
          ) : (
            <MotionSpan
              key={i}
              className="inline-block"
              initial={{ opacity: 0, y: '0.35em', filter: 'blur(10px)' }}
              animate={{ opacity: 1, y: '0em', filter: 'blur(0px)' }}
              transition={{ duration: 0.7, ease: EASE, delay: 0.15 + i * 0.045 }}
            >
              {ch}
            </MotionSpan>
          )
        )}
      </span>
    </>
  );
}

// Párrafo cuya opacidad acompaña el scroll: 0,5 → 1 desde que entra por abajo hasta que su centro llega al medio de
// la pantalla (motion values, sin re-render). Mínimo 0,5 y no 0,35: con ink-50 al 50 % sobre ink-950 sigue dando
// ≥ 4,5:1 mientras está atenuado.
function ScrollParagraph({ children }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.95', 'center 0.55'] });
  const opacity = useTransform(scrollYProgress, [0, 1], [0.5, 1]);
  return (
    <MotionP ref={ref} style={reduced ? undefined : { opacity }}>
      {children}
    </MotionP>
  );
}

const HOW = [
  { key: 'direct', Icon: UserRound },
  { key: 'demo', Icon: MonitorSmartphone },
  { key: 'whatsapp', Icon: WhatsAppIcon, brand: true },
  { key: 'anywhere', Icon: Globe2 },
  { key: 'languages', Icon: Languages },
];

export default function AboutPage() {
  const { t, i18n } = useTranslation();
  const lang = (i18n.resolvedLanguage || i18n.language || 'es').slice(0, 2);
  const reduced = useReducedMotion();

  usePageMeta({ title: t('aboutpage_meta_title'), description: t('aboutpage_meta_description'), url: URL });

  const timeline = TIMELINE.map((key) => ({
    key,
    period: t(`about_timeline_${key}_period`),
    title: t(`about_timeline_${key}_title`),
    desc: t(`about_timeline_${key}_desc`),
  }));
  if (AGENCY_SINCE) {
    const month = new Intl.DateTimeFormat(lang, { month: 'long' }).format(new Date(AGENCY_SINCE.year, AGENCY_SINCE.month - 1, 15));
    const date = `${month.charAt(0).toLocaleUpperCase(lang)}${month.slice(1)} ${AGENCY_SINCE.year}`;
    timeline.push({
      key: 'agency',
      period: t('about_timeline_agency_period', { date }),
      title: 'Selva Code',
      desc: t('about_timeline_agency_desc'),
    });
  }

  const whatsapp = (
    <FlowButton {...getWhatsAppLinkProps(lang, '', 'sobre-mi')}>{t('about_cta')}</FlowButton>
  );

  return (
    <div className="min-h-screen bg-ink-950 text-ink-50">
      <NavBar />
      <main>
        {/* Zona con Magnet Lines: inicio, Mi historia y Trayecto (un solo canvas) */}
        <MagnetZone>
          {/* 1. Inicio de la página: foto + nombre, rol, ubicación, frase y acciones */}
          <section aria-labelledby="about-name" className="pb-16 pt-28 md:pb-24 md:pt-36">
            <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-6 lg:grid-cols-12 lg:items-center lg:gap-14">
              <MotionDiv
                className="mx-auto w-full max-w-[300px] sm:max-w-[340px] lg:col-span-5 lg:mx-0 lg:max-w-[440px]"
                // Reveal de máscara de abajo hacia arriba (el inset negativo deja ver los marcos de esquina)
                initial={reduced ? false : { clipPath: 'inset(100% -12px -12px -12px)' }}
                animate={{ clipPath: 'inset(0% -12px -12px -12px)' }}
                transition={{ duration: 0.7, ease: EASE, delay: 0.1 }}
              >
                <AboutPhoto eager />
              </MotionDiv>

              <div className="lg:col-span-7">
                <h1
                  id="about-name"
                  className="font-heading text-5xl font-bold leading-[1.02] tracking-tight text-ink-50 sm:text-6xl lg:text-7xl"
                >
                  <RevealName text={FOUNDER_NAME} />
                </h1>
                <Reveal delay={0.35}>
                  <p className="mt-5 text-lg font-medium text-ink-50 md:text-xl">{t('aboutpage_role')}</p>
                  <p className="mt-2 flex items-center gap-2 text-base text-ink-300">
                    <MapPin aria-hidden="true" className="h-4 w-4 text-selva-500" />
                    {FOUNDER_LOCATION}
                  </p>
                  <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-ink-300 md:text-xl">{t('aboutpage_lead')}</p>
                  <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
                    {whatsapp}
                    <a
                      href={LINKEDIN_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-2 rounded-sm text-base text-ink-50 underline-offset-4 transition-colors duration-150 hover:text-selva-300 hover:underline"
                    >
                      <LinkedInIcon className="h-4 w-4" />
                      LinkedIn <span aria-hidden="true">↗</span>
                      <span className="sr-only"> ({t('about_linkedin_sr')})</span>
                    </a>
                  </div>
                </Reveal>
              </div>
            </div>
          </section>

          {/* 2. Mi historia */}
          <section aria-labelledby="about-story" className={SECTION_LINES}>
            <div className="mx-auto max-w-7xl px-6">
              <SectionHeader id="about-story" title={t('aboutpage_story_title')} />
              <Reveal className="mt-10 max-w-[60ch] space-y-6 text-lg leading-relaxed text-ink-50 md:mt-14 md:text-xl md:leading-relaxed">
                <ScrollParagraph>{t('aboutpage_story_1')}</ScrollParagraph>
                <ScrollParagraph>{t('aboutpage_story_2')}</ScrollParagraph>
                <ScrollParagraph>{t('aboutpage_story_3')}</ScrollParagraph>
              </Reveal>
            </div>
          </section>

          {/* 3. Trayecto */}
          <section aria-labelledby="about-timeline" className={SECTION_LINES}>
            <div className="mx-auto max-w-7xl px-6">
              <SectionHeader id="about-timeline" title={t('aboutpage_timeline_title')} />
              <div className="mt-10 max-w-3xl md:mt-14">
                <AboutTimeline items={timeline} roomy />
              </div>
            </div>
          </section>
        </MagnetZone>

        {/* 4. Cómo trabajo (negro mate plano, sin efecto) */}
        <section aria-labelledby="about-how" className={SECTION}>
          <div className="mx-auto max-w-7xl px-6">
            <SectionHeader id="about-how" title={t('aboutpage_how_title')} />
            {/* Tarjetas con fondo animado solo CSS (tarea 34) y telón (tarea 35): 2 arriba + 3 abajo en escritorio */}
            <HowCards
              items={HOW.map((item) => {
                const { key, brand } = item;
                const Icon = item.Icon;
                return {
                  key,
                  icon: brand ? <Icon className="h-5 w-5" /> : <Icon aria-hidden="true" className="h-5 w-5" />,
                  title: t(`aboutpage_how_${key}_title`),
                  text: t(`aboutpage_how_${key}_text`),
                };
              })}
            />
          </div>
        </section>

        {/* 5. Herramientas e idiomas (negro mate plano, sin efecto) */}
        <section aria-labelledby="about-skills" className={SECTION}>
          <div className="mx-auto max-w-7xl px-6">
            <SectionHeader id="about-skills" title={t('aboutpage_skills_title')} />
            <div className="mt-10 grid grid-cols-1 gap-10 md:mt-14">
              <Reveal>
                <h3 id="about-tools-label" className={`${LABEL} mb-4`}>{t('about_label_tools')}</h3>
                {/* Cinta de logos (tarea 34); con reduced-motion, fila estática que envuelve */}
                {reduced ? (
                  <ul aria-labelledby="about-tools-label" className="flex flex-wrap items-center justify-center gap-x-14 gap-y-6 py-3">
                    {TOOL_LOGOS.map((logo) => (
                      <ToolItem key={logo.id} logo={logo} brand />
                    ))}
                  </ul>
                ) : (
                  <LogoLoop
                    items={TOOL_LOGOS}
                    renderItem={(logo) => <ToolItem logo={logo} />}
                    label={t('about_label_tools')}
                  />
                )}
              </Reveal>
              <Reveal delay={0.08}>
                <h3 className={`${LABEL} mb-4`}>{t('about_label_languages')}</h3>
                <ul className="space-y-2 text-base text-ink-300 md:text-lg">
                  {LANGUAGES.map((l) => (
                    <li key={l.lang}>
                      <span lang={l.lang} className="font-medium text-ink-50">
                        {l.name}
                      </span>{' '}
                      — {t(`about_level_${l.level}`)}
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>
          </div>
        </section>

        {/* 6. Cierre, con Magnet Lines */}
        <MagnetZone>
          <section aria-labelledby="about-close" className={SECTION_LINES}>
            <div className="mx-auto max-w-7xl px-6">
              <SectionHeader id="about-close" title={t('aboutpage_close_title')} intro={t('aboutpage_close_text')} />
              <Reveal className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4 md:mt-14">
                {whatsapp}
                <Link
                  to={{ pathname: '/', hash: '#contacto' }}
                  className="inline-flex min-h-11 items-center gap-2 rounded-sm text-base text-ink-50 underline-offset-4 transition-colors duration-150 hover:text-selva-300 hover:underline"
                >
                  {t('aboutpage_close_more')} <span aria-hidden="true">→</span>
                </Link>
              </Reveal>
            </div>
          </section>
        </MagnetZone>
      </main>
      <Footer />
    </div>
  );
}
