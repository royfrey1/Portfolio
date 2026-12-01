import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { selectAll } from '../../lib/supabaseRest';
import { loadProjects } from '../projects/useProjects';

const KNOWN_CATEGORIES = ['turismo', 'legal', 'comercio', 'tienda', 'plantilla'];

// Testimonios desde Supabase (tabla `testimonios`, solo `visible = true`, por `orden`).
// El enlace "Ver sitio" sale del proyecto vinculado (`proyecto_id`), reutilizando la consulta
// de proyectos que ya hace la sección Proyectos. Si los proyectos fallan, los testimonios se
// muestran igual (sin enlace).
// status: 'loading' | 'ready' | 'error'. Con 'error' o sin filas la sección no se muestra.
export function useTestimonios() {
  const { t, i18n } = useTranslation();
  const lang = (i18n.resolvedLanguage || i18n.language || 'es').slice(0, 2);
  const [state, setState] = useState({ status: 'loading', rows: [] });
  // Los proyectos llegan aparte: las tarjetas aparecen apenas llegan los testimonios y el enlace
  // "Ver sitio" entra después (null = todavía no llegaron; [] = fallaron).
  const [projects, setProjects] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const rows = await selectAll('testimonios', 'visible=eq.true&order=orden.asc');
        if (active) setState({ status: 'ready', rows });
      } catch (error) {
        console.error('Error al obtener testimonios:', error.message);
        if (active) setState({ status: 'error', rows: [] });
      }
    })();
    loadProjects()
      .then((list) => active && setProjects(list))
      .catch(() => active && setProjects([]));
    return () => {
      active = false;
    };
  }, []);

  const items = useMemo(
    () =>
      state.rows.map((row) => {
        const project = row.proyecto_id
          ? (projects ?? []).find((p) => String(p.id) === String(row.proyecto_id))
          : null;
        const category = String(row.categoria ?? '').trim().toLowerCase();
        return {
          id: row.id,
          name: row.nombre || '',
          categoryLabel: KNOWN_CATEGORIES.includes(category) ? t(`category_${category}`) : String(row.categoria ?? '').trim(),
          // Texto según idioma; si falta la traducción, cae al original
          quote: (lang !== 'es' && row[`texto_${lang}`]) || row.texto || '',
          photo: row.foto_url || '',
          link: project?.link || '',
        };
      }),
    [state.rows, projects, lang, t]
  );

  return { status: state.status, items };
}
