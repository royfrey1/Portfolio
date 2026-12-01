import { Bit, Slab } from '../Slab';

// Institucional: tres ventanas de navegador (46 × 32 u, ≈16:11) apiladas en Z.
// Reposo: separadas 4,5 u (~19 px en un escenario de 420). Explotado: 15,5 u (~65 px) y el
// conjunto rota como en la referencia (rotateX −28°, rotateY −43°, escala 1,1).
const W = 46;
const H = 32;

// Barra superior de la ventana: 3 puntos y un trazo debajo
function Bar() {
  return (
    <>
      <Bit kind="dot" round x={2.2} y={1.9} w={1.5} h={1.5} />
      <Bit kind="dot" round x={4.6} y={1.9} w={1.5} h={1.5} />
      <Bit kind="dot" round x={7} y={1.9} w={1.5} h={1.5} />
      <Bit kind="line" x={0} y={5.4} w={W - 1.3} h={0.5} />
    </>
  );
}

export default function WebIcon() {
  return (
    <div className="svc-obj" style={{ '--rx0': -18, '--ry0': -28, '--rx1': -28, '--ry1': -43, '--s0': 1.3 }}>
      {/* Trasera: solo el marco */}
      <Slab w={W} h={H} z={-4.5} dz={-11} index={0}>
        <Bar />
      </Slab>

      {/* Del medio: grilla simple */}
      <Slab w={W} h={H} index={1}>
        <Bar />
        <Bit x={3} y={8.2} w={19} h={8.5} />
        <Bit x={24} y={8.2} w={18.7} h={8.5} />
        <Bit x={3} y={18.4} w={19} h={8} />
        <Bit x={24} y={18.4} w={18.7} h={8} />
      </Slab>

      {/* Frontal: bloque "hero" y dos líneas de texto */}
      <Slab w={W} h={H} z={4.5} dz={11} index={2}>
        <Bar />
        <Bit kind="fill" x={3} y={8.5} w={38.7} h={10.5} />
        <Bit kind="line" x={3} y={21.6} w={28} h={1.2} />
        <Bit kind="line" x={3} y={24.6} w={19} h={1.2} />
      </Slab>
    </div>
  );
}
