import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, CheckCircle2, ChevronDown, Loader2 } from 'lucide-react';
import FlowButton from '../FlowButton';
import { PRICING } from '../../config/faq';
import { FORMSPREE_ENDPOINT, getWhatsAppLinkProps } from '../../config/site';
import { trackEvent } from '../../lib/analytics';

const EMPTY = { name: '', contact: '', plan: '', message: '', company: '' };
const FIELDS = ['name', 'contact', 'message']; // orden para enfocar el primero inválido
const PLAN_OTHER = 'otro';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[\d\s().-]+$/;
const MIN_MESSAGE = 10;

function validate(v) {
  const errors = {};
  if (!v.name.trim()) errors.name = 'contact_err_name';
  const c = v.contact.trim();
  if (!c) errors.contact = 'contact_err_contact';
  else if (!EMAIL_RE.test(c) && !(PHONE_RE.test(c) && c.replace(/\D/g, '').length >= 8)) {
    errors.contact = 'contact_err_contact_format';
  }
  const m = v.message.trim();
  if (!m) errors.message = 'contact_err_message';
  else if (m.length < MIN_MESSAGE) errors.message = 'contact_err_message_short';
  return errors;
}

const FIELD =
  'block w-full min-h-12 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-base text-ink-50 transition-[border-color,box-shadow] duration-150 placeholder:text-ink-300/80 hover:border-white/20 focus:border-selva-500 focus:ring-[3px] focus:ring-selva-500/30 aria-[invalid=true]:border-rose-300/70 aria-[invalid=true]:focus:border-selva-500 contact-field';
const LABEL = 'mb-2 block text-sm font-medium text-ink-50';

// Formulario de Contacto (segunda opción después de WhatsApp). Envío por Formspree con fetch (sin salir del sitio),
// validación propia accesible, honeypot y estados enviando / éxito / error.
export default function ContactForm() {
  const { t, i18n } = useTranslation();
  const lang = (i18n.resolvedLanguage || i18n.language || 'es').slice(0, 2);
  const uid = useId();
  const id = (name) => `${uid}-${name}`;

  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [tried, setTried] = useState(false);
  const [status, setStatus] = useState('idle'); // idle | sending | success | error
  const formRef = useRef(null);
  const successRef = useRef(null);
  const focusAfterReset = useRef(false);
  // El éxito conserva el alto del formulario: sin salto de layout
  const panelRef = useRef(null);
  const [lockHeight, setLockHeight] = useState(0);
  const succeed = () => {
    setLockHeight(panelRef.current?.offsetHeight || 0);
    setStatus('success');
  };

  useEffect(() => {
    if (status === 'success') successRef.current?.focus();
    if (status === 'idle' && focusAfterReset.current) {
      focusAfterReset.current = false;
      formRef.current?.elements.namedItem('name')?.focus();
    }
  }, [status]);

  const onChange = (e) => {
    const next = { ...values, [e.target.name]: e.target.value };
    setValues(next);
    if (tried) setErrors(validate(next)); // después del primer intento, los errores se corrigen al escribir
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (status === 'sending') return;
    setTried(true);
    const found = validate(values);
    setErrors(found);
    const first = FIELDS.find((f) => found[f]);
    if (first) {
      formRef.current?.elements.namedItem(first)?.focus();
      return;
    }

    setStatus('sending');
    // Honeypot: si un bot lo completó, se simula el éxito sin enviar nada
    if (values.company) {
      succeed();
      return;
    }

    // Nombre legible del plan, siempre en español (lo lee Roy), y el idioma de la persona
    const es = i18n.getFixedT('es');
    const plan = values.plan
      ? values.plan === PLAN_OTHER
        ? es('contact_plan_other')
        : es(`faq_tier_${values.plan}_short`)
      : es('contact_plan_none');
    const contact = values.contact.trim();
    const payload = {
      nombre: values.name.trim(),
      contacto: contact,
      tipo_de_proyecto: plan,
      mensaje: values.message.trim(),
      idioma: lang,
      _subject: `Nuevo mensaje desde la web — ${values.name.trim()}`,
      _gotcha: values.company,
    };
    if (EMAIL_RE.test(contact)) payload.email = contact; // Formspree lo usa como "responder a"

    try {
      const res = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      // Solo el tipo de proyecto (clave del plan), nunca nombre, mensaje ni contacto
      trackEvent('formulario_enviado', values.plan ? { tipo_proyecto: values.plan } : undefined);
      succeed();
    } catch {
      setStatus('error');
    }
  };

  const reset = () => {
    setValues(EMPTY);
    setErrors({});
    setTried(false);
    focusAfterReset.current = true;
    setLockHeight(0);
    setStatus('idle');
  };

  const fieldProps = (name) => ({
    id: id(name),
    name,
    value: values[name],
    onChange,
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? id(`${name}-error`) : undefined,
  });

  const errorText = (name) =>
    errors[name] ? (
      <p id={id(`${name}-error`)} className="mt-2 flex items-start gap-1.5 text-sm text-rose-300">
        <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{t(errors[name], { min: MIN_MESSAGE })}</span>
      </p>
    ) : null;

  return (
    <div
      ref={panelRef}
      style={lockHeight ? { minHeight: lockHeight } : undefined}
      className="relative flex flex-col rounded-3xl border border-white/10 bg-white/[0.03] p-6 shadow-[inset_0_1px_0_rgb(255_255_255/0.06)] md:p-8"
    >
      {status === 'success' ? (
        <div className="flex min-h-[320px] flex-1 flex-col items-start justify-center">
          <CheckCircle2 aria-hidden="true" className="h-10 w-10 text-selva-500" />
          <h3
            ref={successRef}
            tabIndex={-1}
            className="mt-5 font-heading text-2xl font-semibold text-ink-50 md:text-3xl"
          >
            {t('contact_success_title')}
          </h3>
          <p className="mt-2 text-base leading-relaxed text-ink-300">{t('contact_success_text')}</p>
          <button
            type="button"
            onClick={reset}
            className="mt-6 inline-flex h-11 items-center rounded-full border border-white/15 px-5 text-sm font-medium text-ink-50 transition-[border-color,scale] duration-150 hover:border-selva-500/60 active:scale-95"
          >
            {t('contact_success_again')}
          </button>
        </div>
      ) : (
        <form ref={formRef} noValidate onSubmit={onSubmit} aria-labelledby={id('title')}>
          <h3 id={id('title')} className="font-heading text-xl font-semibold text-ink-50 md:text-2xl">
            {t('contact_form_title')}
          </h3>
          <p className="mt-1.5 text-sm text-ink-300">{t('contact_form_required')}</p>

          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor={id('name')} className={LABEL}>
                {t('contact_name')} <span aria-hidden="true" className="text-selva-300">*</span>
              </label>
              <input
                {...fieldProps('name')}
                type="text"
                autoComplete="name"
                aria-required="true"
                placeholder={t('contact_name_ph')}
                className={FIELD}
              />
              {errorText('name')}
            </div>

            <div>
              <label htmlFor={id('contact')} className={LABEL}>
                {t('contact_contact')} <span aria-hidden="true" className="text-selva-300">*</span>
              </label>
              <input
                {...fieldProps('contact')}
                type="text"
                inputMode="email"
                autoComplete="email"
                aria-required="true"
                placeholder={t('contact_contact_ph')}
                className={FIELD}
              />
              {errorText('contact')}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor={id('plan')} className={LABEL}>
                {t('contact_plan')} <span className="font-normal text-ink-300">{t('contact_optional')}</span>
              </label>
              <div className="relative">
                <select {...fieldProps('plan')} className={`${FIELD} cursor-pointer appearance-none pr-11`}>
                  <option value="" className="bg-ink-900">{t('contact_plan_ph')}</option>
                  {PRICING.tiers.map((tier) => (
                    <option key={tier.id} value={tier.id} className="bg-ink-900">
                      {t(`faq_tier_${tier.id}_short`)}
                    </option>
                  ))}
                  <option value={PLAN_OTHER} className="bg-ink-900">{t('contact_plan_other')}</option>
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor={id('message')} className={LABEL}>
                {t('contact_message')} <span aria-hidden="true" className="text-selva-300">*</span>
              </label>
              <textarea
                {...fieldProps('message')}
                rows={4}
                aria-required="true"
                placeholder={t('contact_message_ph')}
                className={`${FIELD} resize-y`}
              />
              {errorText('message')}
            </div>
          </div>

          {/* Honeypot: invisible para personas y lectores de pantalla */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label htmlFor={id('company')}>Empresa</label>
            <input
              id={id('company')}
              name="company"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={values.company}
              onChange={onChange}
            />
          </div>

          {status === 'error' && (
            <p role="alert" className="mt-6 flex items-start gap-2 rounded-xl border border-rose-300/30 bg-rose-300/[0.06] p-4 text-sm leading-relaxed text-rose-200">
              <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {t('contact_error_text')}{' '}
                <a
                  {...getWhatsAppLinkProps(lang, '', 'contacto')}
                  className="rounded-sm font-medium text-ink-50 underline underline-offset-4 hover:text-selva-300"
                >
                  {t('contact_error_link')}
                </a>
              </span>
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <FlowButton
              type="submit"
              disabled={status === 'sending'}
              aria-disabled={status === 'sending' || undefined}
              className="w-full disabled:cursor-wait disabled:opacity-80 sm:w-auto"
            >
              <span className="inline-flex items-center gap-2">
                {status === 'sending' && (
                  <Loader2 aria-hidden="true" className="h-4 w-4 motion-safe:animate-spin" />
                )}
                {status === 'sending' ? t('contact_sending') : t('contact_submit')}
              </span>
            </FlowButton>
          </div>
          <p className="sr-only" aria-live="polite">
            {status === 'sending' ? t('contact_sending') : ''}
          </p>
        </form>
      )}
    </div>
  );
}
