import { trackAttrs } from '../lib/analytics';
import logoAnaFernandez from '../assets/clientes/ana-fernandez.webp';
import logoGustavoFernandez from '../assets/clientes/gustavo-fernandez.webp';
import logoHyspool from '../assets/clientes/hyspool.webp';
import logoMandioca from '../assets/clientes/mandioca.webp';
import logoPrismaImport from '../assets/clientes/prisma-import.webp';
import logoRoxsport from '../assets/clientes/roxsport.webp';

// Configuración general del sitio

// Página de Políticas y privacidad (/privacidad, tarea 42). Con false, el enlace no aparece
// en el desplegable de "Inicio" de la NavBar ni en el Footer (tarea 41).
export const PRIVACY_PAGE_ENABLED = true;
// Fecha de la última actualización de la política (se muestra en /privacidad). Cambiarla con cada cambio del texto.
export const PRIVACY_UPDATED = '2026-12-01';

// Número de WhatsApp en formato internacional, sin "+" ni espacios (ej. '5493757XXXXXX').
// Si quedara vacío, los botones de WhatsApp llevan al formulario de contacto (#contacto).
export const WHATSAPP_NUMBER = '5493757554313';
// El mismo número, como se muestra en pantalla (Contacto y Footer)
export const WHATSAPP_DISPLAY = '+54 9 3757 55-4313';

// Correo de contacto de la agencia (Contacto y Footer).
export const CONTACT_EMAIL = 'selvacode2026@gmail.com';

// Formulario de Contacto: endpoint de Formspree (el mismo de siempre)
export const FORMSPREE_ENDPOINT = 'https://formspree.io/f/xgopjelq';

// Mensaje precargado según el idioma
export const WHATSAPP_MESSAGE = {
  es: 'Hola Roy, vi tu página y quiero consultar por una web para mi negocio.',
  en: 'Hi Roy, I saw your website and I’d like to ask about a website for my business.',
  pt: 'Olá Roy, vi seu site e quero saber mais sobre um site para o meu negócio.',
};

// Clientes con trabajos terminados (tarea 37): los 6 con testimonio publicado en Supabase (tabla `testimonios`;
// `projectId` = id en la tabla `proyectos`). Sin demos ni plantillas ("Plantilla" / "no oficial").
// `logo`: null = logo pendiente (se muestra el nombre en texto). Si no, { src, width, height, scale }: WebP de 96 px de
// alto en src/assets/clientes/ (tarea 38, desde los originales de logos-clientes/, que no se publican) y `scale`
// (0,8–1,25) que ajusta el alto en la cinta para que todos tengan un peso visual parecido (recalibrado en la 38b).
export const CLIENTS = [
  { id: 'ana-fernandez', name: 'Dra. Ana Fernández', logo: { src: logoAnaFernandez, width: 96, height: 96, scale: 1.1 }, projectId: 9 },
  // Tarea 38c: fondo con degradado quitado por luminancia (versión A); falta una con fondo transparente (ESTRUCTURA §7)
  { id: 'gustavo-fernandez', name: 'Dr. Gustavo Fernández', logo: { src: logoGustavoFernandez, width: 87, height: 96, scale: 1 }, projectId: 11 },
  { id: 'mandioca', name: 'Mandioca Turismo', logo: { src: logoMandioca, width: 194, height: 96, scale: 1.1 }, projectId: 15 },
  { id: 'prisma-import', name: 'Prisma Import', logo: { src: logoPrismaImport, width: 153, height: 96, scale: 1.2 }, projectId: 12 },
  { id: 'hyspool', name: 'HySPool Piscinas', logo: { src: logoHyspool, width: 140, height: 96, scale: 1.15 } },
  { id: 'roxsport', name: 'Roxsport', logo: { src: logoRoxsport, width: 141, height: 96, scale: 1.25 }, projectId: 8 },
];

// Link de WhatsApp: wa.me con el mensaje del idioma, o '#contacto' si no hay número.
// `extra` (opcional): mensaje ya traducido que reemplaza al genérico, p. ej. el de un servicio
// ('Hola Roy, vi tu página y quiero consultar por: Landing pages').
export function getWhatsAppUrl(lang = 'es', extra = '') {
  const number = WHATSAPP_NUMBER.replace(/\D/g, '');
  if (!number) return '#contacto';
  const key = String(lang).slice(0, 2);
  const message = extra || (WHATSAPP_MESSAGE[key] ?? WHATSAPP_MESSAGE.es);
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

// Atributos para el <a>: pestaña nueva solo si es un link externo.
// `ubicacion` (tarea 43): suma el evento cta_whatsapp { ubicacion } de Vercel Analytics (solo si va a wa.me);
// `events`: otros eventos del mismo clic, p. ej. ['plan_elegido', { plan }] (ver src/lib/analytics.js).
export function getWhatsAppLinkProps(lang, extra = '', ubicacion = '', ...events) {
  const href = getWhatsAppUrl(lang, extra);
  if (!href.startsWith('http')) return events.length ? { href, ...trackAttrs(...events) } : { href };
  const all = ubicacion ? [['cta_whatsapp', { ubicacion }], ...events] : events;
  return { href, target: '_blank', rel: 'noopener noreferrer', ...(all.length ? trackAttrs(...all) : {}) };
}
