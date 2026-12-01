import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useReducedMotion } from 'motion/react';
import { Check, Copy, Mail, MapPin } from 'lucide-react';
import BorderGlow from '../BorderGlow';
import FlowButton from '../FlowButton';
import Reveal from '../Reveal';
import { WhatsAppIcon } from '../BrandIcons';
import { CARD_SOLID } from '../testimonials/cardStyle';
import useMediaQuery from '../../hooks/useMediaQuery';
import { CONTACT_EMAIL, WHATSAPP_DISPLAY, getWhatsAppLinkProps } from '../../config/site';

const LABEL = 'text-xs font-medium uppercase tracking-[0.2em] text-ink-300';

// Copia al portapapeles con caída a execCommand (http sin contexto seguro, navegadores viejos)
async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // sigue con la alternativa
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

// Canales directos de Contacto: tarjeta de WhatsApp (principal, con BorderGlow), fila de correo con
// "Copiar" y la línea de ubicación. ≥1024 apilados en la columna izquierda; 768–1023 WhatsApp y correo
// lado a lado; <768 una columna.
export default function ContactChannels() {
  const { t, i18n } = useTranslation();
  const lang = (i18n.resolvedLanguage || i18n.language || 'es').slice(0, 2);
  const reduced = useReducedMotion();
  const finePointer = useMediaQuery('(hover: hover) and (pointer: fine)');

  const [copy, setCopy] = useState('idle'); // idle | done | error
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const onCopy = async () => {
    const ok = await copyText(CONTACT_EMAIL);
    setCopy(ok ? 'done' : 'error');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopy('idle'), 1800);
  };

  return (
    <div className="grid grid-cols-1 content-start gap-4 md:grid-cols-2 lg:grid-cols-1">
      {/* WhatsApp: la tarjeta no es un enlace, solo el botón */}
      <Reveal>
        <BorderGlow background={CARD_SOLID} follow={finePointer && !reduced}>
          <div className="flex flex-1 flex-col items-start p-6 md:p-8">
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-selva-500/30 bg-selva-500/10 text-selva-300">
              <WhatsAppIcon className="h-5 w-5" />
            </span>
            <h3 className="mt-5 font-heading text-xl font-semibold text-ink-50">WhatsApp</h3>
            <p className="mt-1.5 text-base leading-relaxed text-ink-300">{t('contact_wa_text')}</p>
            <p className="mt-4 font-heading text-lg font-medium tracking-tight text-ink-50 md:text-xl">
              {WHATSAPP_DISPLAY}
            </p>
            <FlowButton {...getWhatsAppLinkProps(lang, '', 'contacto')} className="mt-6 w-full sm:w-auto md:w-full xl:w-auto">
              {t('contact_wa_cta')}
            </FlowButton>
          </div>
        </BorderGlow>
      </Reveal>

      {/* Correo: secundario, más discreto */}
      <Reveal delay={0.08}>
        <div className="flex h-full flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5 shadow-[inset_0_1px_0_rgb(255_255_255/0.06)] md:flex-col md:items-start md:justify-center xl:flex-row xl:items-center">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-selva-300">
            <Mail aria-hidden="true" className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-[12rem] flex-1 md:flex-none xl:flex-1">
            <h3 className={LABEL}>{t('contact_email_label')}</h3>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="mt-1 inline-block break-words rounded-sm text-base font-medium text-ink-50 underline decoration-white/20 underline-offset-4 transition-colors duration-150 hover:text-selva-300 hover:decoration-selva-300"
            >
              {CONTACT_EMAIL}
            </a>
          </div>
          <button
            type="button"
            onClick={onCopy}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-white/15 px-4 text-sm font-medium text-ink-50 transition-[border-color,color,scale] duration-150 hover:border-selva-500/60 active:scale-95"
          >
            {copy === 'done' ? (
              <Check aria-hidden="true" className="h-4 w-4 text-selva-300" />
            ) : (
              <Copy aria-hidden="true" className="h-4 w-4" />
            )}
            {copy === 'done' ? t('contact_copied') : t('contact_copy')}
            <span className="sr-only"> {t('contact_copy_sr')}</span>
          </button>
          <span className="sr-only" aria-live="polite">
            {copy === 'done' ? t('contact_copied_sr') : copy === 'error' ? t('contact_copy_error') : ''}
          </span>
        </div>
      </Reveal>

      {/* Ubicación (sin domicilio) */}
      <Reveal delay={0.16} className="md:col-span-2 lg:col-span-1">
        <p className="flex items-start gap-2 text-sm leading-relaxed text-ink-300">
          <MapPin aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-selva-500" />
          <span>{t('contact_location')}</span>
        </p>
      </Reveal>
    </div>
  );
}
