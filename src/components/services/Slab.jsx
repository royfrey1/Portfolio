import { u } from './units';

// Piezas base de los íconos 3D de Servicios (CSS 3D puro).
//
// Coordenadas en "u" (1u = 1/100 del escenario). Eje X → derecha, Y → abajo, Z → hacia
// el observador. Cada pose tiene un valor de reposo (x, y, z, rx, ry, rz) y un
// desplazamiento extra para el estado "explotado" (dx, dy, dz, drx, dry, drz): la pose
// final es reposo + extra × --e (--e: 0 = reposo, 1 = explotado; lo define el escenario).
// Como --e cambia en el contenedor, las transiciones de transform las resuelve el navegador.


const mix = (base = 0, extra = 0) => (extra ? `(${base} + ${extra} * var(--e))` : `${base}`);
const len = (base, extra) => `calc(var(--u) * ${mix(base, extra)})`;
const ang = (base, extra) => `calc(1deg * ${mix(base, extra)})`;

function pose({ x, y, z, dx, dy, dz, rx, ry, rz, drx, dry, drz }) {
  return `translate3d(${len(x, dx)}, ${len(y, dy)}, ${len(z, dz)}) rotateX(${ang(rx, drx)}) rotateY(${ang(ry, dry)}) rotateZ(${ang(rz, drz)})`;
}

// Plano de w × h unidades. `index` ordena el escalonado de la entrada.
// bare: sin borde ni fondo (solo posiciona). round: círculo.
export function Slab({
  w,
  h,
  index = 0,
  bare = false,
  round = false,
  className = '',
  style,
  children,
  x,
  y,
  z,
  dx,
  dy,
  dz,
  rx,
  ry,
  rz,
  drx,
  dry,
  drz,
}) {
  return (
    <div
      className={`svc-slab ${bare ? '' : 'svc-face'} ${round ? 'rounded-full' : 'rounded-[2px]'} ${className}`}
      style={{
        width: u(w),
        height: u(h),
        marginLeft: u(-w / 2),
        marginTop: u(-h / 2),
        transform: pose({ x, y, z, dx, dy, dz, rx, ry, rz, drx, dry, drz }),
        '--i': index,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

// Eje de giro sin tamaño ni dibujo: agrupa piezas que se mueven juntas (tapa, engranaje)
export function Pivot({ index = 0, children, x, y, z, dx, dy, dz, rx, ry, rz, drx, dry, drz }) {
  return (
    <div
      className="svc-slab"
      style={{ width: 0, height: 0, transform: pose({ x, y, z, dx, dy, dz, rx, ry, rz, drx, dry, drz }), '--i': index }}
    >
      {children}
    </div>
  );
}

// Detalle plano dentro de una pieza (posición y tamaño en u).
// line: trazo lleno · box: recuadro · fill: recuadro con relleno suave · dot: punto de acento (selva-300)
const KINDS = {
  line: 'bg-selva-500',
  box: 'border-2 border-selva-500',
  fill: 'border-2 border-selva-500 bg-selva-300/20',
  dot: 'bg-selva-300',
};

export function Bit({ x, y, w, h, kind = 'box', round = false, className = '', style, children }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute box-border ${KINDS[kind]} ${round ? 'rounded-full' : 'rounded-[1px]'} ${className}`}
      style={{ left: u(x), top: u(y), width: u(w), height: u(h), ...style }}
    >
      {children}
    </span>
  );
}
