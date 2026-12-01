import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { selectAll } from '../../lib/supabaseRest';

const KNOWN_CATEGORIES = ['turismo', 'legal', 'comercio', 'tienda', 'plantilla'];

// "Turismo" / "turismo " / "Turísmo" → "turismo"
const normalizeCategory = (value) =>
  value
    ? String(value).normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase()
    : '';

// Orden: `orden` ascendente (nulls al final) y después `id`
const byOrder = (a, b) => {
  const oa = a.orden ?? Infinity;
  const ob = b.orden ?? Infinity;
  if (oa !== ob) return oa - ob;
  return (a.id ?? 0) - (b.id ?? 0);
};

const toTechList = (value) => {
  if (Array.isArray(value)) return value.filter(Boolean).map(String);
  if (typeof value === 'string') return value.split(',').map((s) => s.trim()).filter(Boolean);
  return [];
};

// Tarea 39: la columna `proyectos.tipo` ('cliente' | 'demo' | 'propio', por defecto 'demo') separa los trabajos
// para clientes de las demos y los proyectos propios. Se filtra en la consulta y se sigue ordenando en el cliente.
const ORDER = 'order=orden.asc.nullslast,id.asc';

// Una consulta por tipo, compartida (Proyectos y Testimonios piden los de cliente).
// Si falla, se descarta la caché para que el próximo montaje reintente.
const cache = new Map();
function loadByType(tipo, extra = '') {
  const key = `${tipo}|${extra}`;
  if (!cache.has(key)) {
    const query = `tipo=eq.${tipo}${extra ? `&${extra}` : ''}&${ORDER}`;
    const promise = selectAll('proyectos', query).then((data) => [...data].sort(byOrder));
    promise.catch(() => cache.delete(key));
    cache.set(key, promise);
  }
  return cache.get(key);
}

// Trabajos para clientes: los que muestra la sección Proyectos de la home (y los que enlazan los testimonios)
export const loadProjects = () => loadByType('cliente');

// Demos visibles (tarea 40, página /demos): `tipo = 'demo'` y `visible = true`, por `orden` y luego `id`
export const loadDemoProjects = () => loadByType('demo', 'visible=eq.true');

// Proyectos desde Supabase (tabla `proyectos`).
// Se pide `*` y se ordena en el cliente: así no se rompe si alguna columna nueva todavía no existe.
export function useProjects() {
  const [state, setState] = useState({ status: 'loading', projects: [] });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const projects = await loadProjects();
        if (active) setState({ status: 'ready', projects });
      } catch (error) {
        console.error('Error al obtener proyectos:', error.message);
        if (active) setState({ status: 'error', projects: [] });
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return state;
}

// Textos de un proyecto según el idioma actual, tolerando campos vacíos
export function useProjectText() {
  const { t, i18n } = useTranslation();
  const lang = (i18n.resolvedLanguage || i18n.language || 'es').slice(0, 2);

  return (project) => {
    if (!project) return null;
    const category = normalizeCategory(project.categoria);
    const categoryLabel = category
      ? KNOWN_CATEGORIES.includes(category)
        ? t(`category_${category}`)
        : String(project.categoria).trim()
      : '';
    const description =
      (lang !== 'es' && project[`descripcion_${lang}`]) || project.descripcion || '';

    return {
      title: project.titulo || '',
      description,
      // "Turismo · 2026" (sin separadores huérfanos si falta algo)
      meta: [categoryLabel, project.anio].filter(Boolean).join(' · '),
      technologies: toTechList(project.technologies),
      link: project.link || '',
      image: project.image_url || '',
    };
  };
}
