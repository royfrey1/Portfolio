import { Slab } from '../Slab';

// Landing pages: 4 anillos concéntricos apilados en Z (un "túnel") hacia un punto central
// relleno selva-300, con un cursor apuntando al centro sobre el anillo exterior.
// Reposo: anillos a 4,5 u. Explotado: a 9 u y el punto pulsa (1 → 1,25 → 1).
const RINGS = [50, 40, 30, 20];
// Z de la pieza i: (1,5 − i) × (4,5 + 4,5·e) → centrado en 0 en reposo y explotado
const zOf = (i) => (1.5 - i) * 4.5;

export default function LandingIcon() {
  return (
    <div className="svc-obj" style={{ '--rx0': -10, '--ry0': -16, '--rx1': -14, '--ry1': -22, '--s0': 1.1 }}>
      {RINGS.map((size, i) => (
        <Slab
          key={size}
          bare
          round
          w={size}
          h={size}
          z={zOf(i)}
          dz={zOf(i)}
          index={i}
          className="border-2 border-selva-500"
        />
      ))}

      {/* Punto central */}
      <Slab bare round w={6} h={6} z={zOf(4)} dz={zOf(4)} index={4}>
        <span aria-hidden="true" className="svc-pulse absolute inset-0 rounded-full bg-selva-300" />
      </Slab>

      {/* Cursor sobre el anillo exterior, apuntando al centro */}
      <Slab bare w={8} h={10} x={19} y={19} z={zOf(0) + 1} dz={zOf(0)} index={0}>
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-selva-500"
          style={{ clipPath: 'polygon(0 0, 0 85%, 22% 65%, 38% 100%, 54% 92%, 38% 60%, 68% 58%)' }}
        />
      </Slab>
    </div>
  );
}
