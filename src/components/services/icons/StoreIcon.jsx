import { Bit, Pivot, Slab } from '../Slab';

// Tiendas y catálogos: una caja (cubo de 5 caras con Slab) con la tapa como pieza aparte.
// Reposo: tapa cerrada y las tarjetas de producto escondidas dentro.
// Explotado: la tapa se levanta 13 u y se abre (gira 20° y se inclina 8°), y suben 3
// tarjetas escalonadas a distintas alturas.
const BW = 38; // ancho de la caja
const BD = 28; // profundidad
const BH = 20; // alto
const CY = 5; // centro vertical del cuerpo (Y hacia abajo)

// Tarjeta de producto: cuadrado de imagen y dos líneas
function Card({ x, z, rise, index }) {
  return (
    <Slab w={14} h={15} x={x} y={CY + 1} z={z} dy={-rise} index={index}>
      <Bit kind="fill" x={1.2} y={1.2} w={10.2} h={6.8} />
      <Bit kind="line" x={1.2} y={9.6} w={9} h={1} />
      <Bit kind="line" x={1.2} y={11.8} w={6} h={1} />
    </Slab>
  );
}

export default function StoreIcon() {
  return (
    <div className="svc-obj" style={{ '--rx0': -22, '--ry0': -32, '--rx1': -28, '--ry1': -40, '--s0': 1.25 }}>
      {/* Cuerpo de la caja; la cara frontal lleva una etiqueta */}
      <Slab w={BW} h={BH} y={CY} z={BD / 2} index={0}>
        <Bit kind="line" x={4} y={4.5} w={13} h={1.2} />
        <Bit kind="line" x={4} y={8} w={8} h={1.2} />
        <Bit kind="fill" x={BW - 13} y={4} w={9} h={9} />
      </Slab>
      <Slab w={BW} h={BH} y={CY} z={-BD / 2} index={0} />
      <Slab w={BD} h={BH} x={-BW / 2} y={CY} ry={90} index={0} />
      <Slab w={BD} h={BH} x={BW / 2} y={CY} ry={90} index={0} />
      <Slab w={BW} h={BD} y={CY + BH / 2} rx={90} index={0} />

      {/* Tarjetas (dentro de la caja en reposo) */}
      <Card x={-10} z={-3} rise={19} index={1} />
      <Card x={0} z={0} rise={27} index={2} />
      <Card x={10} z={3} rise={35} index={3} />

      {/* Tapa: se levanta, gira y se inclina para quedar a la vista desde arriba */}
      <Pivot y={CY - BH / 2} dy={-13} drx={8} dry={20} index={4}>
        <Slab w={BW + 2} h={BD + 2} rx={90} />
      </Pivot>
    </div>
  );
}
