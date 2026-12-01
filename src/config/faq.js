// Datos de la sección "Preguntas frecuentes" (ESTRUCTURA §3).

// Precios reales (pago único por el desarrollo). Todo en pesos argentinos salvo el mantenimiento (USD por mes).
// Los textos de FAQ toman los valores de acá: nunca se escriben a mano en las traducciones.
// Nombre de cada plan en i18n: `faq_tier_<id>` (completo, faqTexts.js) y `faq_tier_<id>_short` (corto, en src/i18n.js porque
// también lo usa el formulario de Contacto; chips del submenú, mensaje de WhatsApp y select del formulario).
export const PRICING = {
  currency: 'ARS',
  tiers: [
    { id: 'landing', amount: 120000 },
    { id: 'catalogo-estatico', amount: 200000 },
    { id: 'catalogo-panel', amount: 300000, maintenanceUsd: 30 },
    { id: 'tienda-online', amount: 800000, maintenanceUsd: 30 },
  ],
  domainArs: 8500, // dominio en NIC Argentina, se abona aparte
  changeFeeArs: 50000, // por cada cambio, ajuste o rediseño de una sección
};

// Compatibilidad: el precio base de la landing es el primer plan.
export const LANDING_BASE_PRICE = { amount: PRICING.tiers[0].amount, currency: PRICING.currency };

// Categorías (botones del menú) y preguntas de cada una, en orden. Los ids son estables:
// el ancla de cada pregunta es `#faq-<id>` y los textos están en i18n como `faq_<id>_q` / `faq_<id>_a`.
export const FAQ_CATEGORIES = [
  { id: 'precios', questions: ['precio-cuanto', 'precio-incluye', 'precio-pago', 'precio-despues'] },
  { id: 'proceso', questions: ['proceso-empezar', 'proceso-plazo', 'proceso-demo', 'proceso-necesito'] },
  { id: 'web', questions: ['web-celular', 'web-cambios', 'web-google', 'web-idiomas'] },
  { id: 'conmigo', questions: ['conmigo-quien', 'conmigo-zona', 'conmigo-rubros', 'conmigo-contacto'] },
];

// Respuestas con un enlace interno: el texto marca el enlace con <link>…</link>
export const FAQ_LINKS = {
  'precio-incluye': '#servicios',
  'conmigo-rubros': '#proyectos',
  'conmigo-contacto': '#contacto',
  'conmigo-quien': '/sobre-mi', // página propia (tarea 31)
};

// Formato de precios por idioma (Intl.NumberFormat, sin decimales)
export const PRICE_LOCALES = { es: 'es-AR', en: 'en', pt: 'pt-BR' };

export function formatMoney(amount, currency, lang = 'es') {
  return new Intl.NumberFormat(PRICE_LOCALES[lang] ?? 'es-AR', {
    style: 'currency',
    currency,
    currencyDisplay: currency === 'USD' ? 'code' : 'symbol', // "USD 30"
    maximumFractionDigits: 0,
  }).format(amount);
}
