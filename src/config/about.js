// Datos de la sección "Sobre mí" (ESTRUCTURA §3).
// Solo datos reales y publicables: nada de domicilio, teléfono, correo personal, empleadores ni referencias.

// Nombre completo (alt de la foto) y nombre corto
export const FOUNDER_NAME = 'Roy Frey';
export const FOUNDER_SHORT_NAME = 'Roy';
export const FOUNDER_LOCATION = 'Puerto Iguazú, Misiones';

// Perfil de LinkedIn: va SOLO en Sobre mí (no en Contacto ni en el Footer)
export const LINKEDIN_URL = 'https://www.linkedin.com/in/roy-walter-martinez-frey-bbaa461b8/';

// Mes y año en que arrancó Selva Code ({ year, month } con month 1–12). Si es null, el ítem "Selva Code" NO aparece en el trayecto.
// Con valor se agrega al final: "Mayo 2026 – hoy · Selva Code · …" (mes formateado con Intl según el idioma).
export const AGENCY_SINCE = { year: 2026, month: 5 };


// Idiomas: el nombre va en su propio idioma (atributo lang); el nivel se traduce.
export const LANGUAGES = [
  { name: 'Español', lang: 'es', level: 'native' },
  { name: 'Português', lang: 'pt', level: 'intermediate' },
  { name: 'English', lang: 'en', level: 'basic' },
];

// Trayecto: claves i18n `about_timeline_<key>_{period,title,desc}`
export const TIMELINE = ['study', 'retail', 'accounting'];
