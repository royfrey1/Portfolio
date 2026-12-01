// Lectura de tablas públicas de Supabase por su API REST (PostgREST), con fetch.
// Reemplaza a @supabase/supabase-js: el sitio solo LEE tablas públicas, y la librería
// sumaba ~50 kB gzip para eso. Si algún día hace falta auth, storage, realtime o
// escribir, hay que volver a instalarla.

// Proyecto y clave pública (publishable / anon): los mismos que usaba supabaseClient.js
const SUPABASE_URL = 'https://mpyqiqhffmecbpibmggt.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_z68h1uetA1Rb3_NXj0XmrQ_NA3akayA';

// `query` opcional con filtros/orden de PostgREST, ej. 'visible=eq.true&order=orden.asc'
const endpoint = (table, query = '') =>
  `${SUPABASE_URL}/rest/v1/${encodeURIComponent(table)}?select=*${query ? `&${query}` : ''}`;

const HEADERS = {
  apikey: SUPABASE_ANON_KEY,
  Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
};

async function request(table, options, query) {
  let response;
  try {
    response = await fetch(endpoint(table, query), options);
  } catch (cause) {
    throw new Error(`No se pudo conectar con Supabase (tabla "${table}"): ${cause.message}`, { cause });
  }
  if (!response.ok) {
    // PostgREST devuelve { message, code, hint } en el cuerpo del error
    let detail = '';
    try {
      detail = (await response.json())?.message ?? '';
    } catch {
      // Sin cuerpo JSON (por ejemplo en HEAD): alcanza con el código
    }
    throw new Error(`Supabase respondió ${response.status} al leer "${table}"${detail ? `: ${detail}` : ''}`);
  }
  return response;
}

// Todas las filas de una tabla: GET /rest/v1/{tabla}?select=* (con filtro/orden opcional)
export async function selectAll(table, query) {
  const response = await request(table, { headers: HEADERS }, query);
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error(`Supabase devolvió una respuesta inesperada al leer "${table}"`);
  return rows;
}

// Cantidad de filas, sin traer datos: HEAD con Prefer: count=exact.
// El total viene en el header Content-Range ("0-11/12" o "*/12").
// `query` opcional con filtros de PostgREST, ej. 'tipo=eq.cliente'
export async function countRows(table, query) {
  const response = await request(table, { method: 'HEAD', headers: { ...HEADERS, Prefer: 'count=exact' } }, query);
  const total = Number(response.headers.get('content-range')?.split('/')[1]);
  if (!Number.isFinite(total)) throw new Error(`Supabase no informó la cantidad de filas de "${table}"`);
  return total;
}
