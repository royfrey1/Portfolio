import { track } from '@vercel/analytics';

// Eventos de Vercel Analytics (tarea 43). NUNCA datos personales en las propiedades (ni nombre, ni mensaje, ni
// contacto): solo ubicaciones, planes, nombres de proyecto o demo y el tipo de proyecto elegido.
//
// Clics: los elementos llevan `data-track` (con `trackAttrs`) y un único listener del documento los registra, así no
// hace falta tocar los onClick de cada componente (FlowButton, enlaces del menú…). Eventos:
//   cta_whatsapp { ubicacion }  — navbar, servicios, faq, sobre-mi, contacto, footer, demos, plan
//   plan_elegido { plan }       — "Elegir esta opción" de la FAQ de precios
//   proyecto_visitar { proyecto } — "Ver sitio" de proyectos y testimonios
//   demo_abrir { demo }         — tarjetas de /demos
//   formulario_enviado { tipo_proyecto? } — envío exitoso del formulario (se llama directo desde ContactForm)

export function trackEvent(name, props) {
  try {
    track(name, props);
  } catch {
    // Analytics nunca debe romper la página
  }
}

// Atributos para un elemento que dispara uno o más eventos al hacer clic: trackAttrs(['cta_whatsapp', { ubicacion }])
export const trackAttrs = (...events) => ({ 'data-track': JSON.stringify(events) });

// Los enlaces a WhatsApp los arma getWhatsAppLinkProps(lang, extra, ubicacion, ...eventos) en src/config/site.js.

let listening = false;
export function listenTrackedClicks() {
  if (listening || typeof document === 'undefined') return;
  listening = true;
  const onClick = (e) => {
    // Clic principal o del medio (abrir en otra pestaña)
    if (e.type === 'auxclick' && e.button !== 1) return;
    const el = e.target instanceof Element ? e.target.closest('[data-track]') : null;
    if (!el) return;
    let events;
    try {
      events = JSON.parse(el.getAttribute('data-track'));
    } catch {
      return;
    }
    events.forEach(([name, props]) => trackEvent(name, props));
  };
  document.addEventListener('click', onClick, { capture: true });
  document.addEventListener('auxclick', onClick, { capture: true });
}
