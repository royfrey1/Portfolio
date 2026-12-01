import { Slab } from '../Slab';
import { u } from '../units';

// Mantenimiento: dos engranajes entrelazados. Cada uno tiene 3 capas (±1,4 u en reposo,
// ±4 u explotado) y cada capa es un disco con 8 dientes y un agujero central.
// Giran en sentidos opuestos (14 s por vuelta, el doble de rápido al abrirse: lo cambia
// ServiceStage con playbackRate, sin saltos). El segundo engranaje arranca 22,5° girado
// y gira al revés a la misma velocidad: los dientes de uno entran en los huecos del otro.
const R = 13; // radio del disco
const TOOTH_W = 6.2;
const TOOTH_H = 5;
const DIST = 31.8; // distancia entre centros (punta de un diente a 0,8 u de la raíz del otro)

function GearLayer({ cx, z, dz, index, reverse, phase }) {
  return (
    <Slab bare w={R * 2} h={R * 2} x={cx} z={z} dz={dz} index={index}>
      <span className="svc-spin" data-rev={reverse ? '' : undefined} aria-hidden="true">
        {/* Disco */}
        <span className="absolute inset-0 box-border rounded-full border-2 border-selva-500 bg-ink-950/90" />
        {/* 8 dientes cada 45° */}
        {Array.from({ length: 8 }, (_, k) => (
          <span
            key={k}
            className="absolute box-border rounded-[1px] border-2 border-selva-500 bg-ink-950/90"
            style={{
              left: '50%',
              top: '50%',
              width: u(TOOTH_W),
              height: u(TOOTH_H),
              marginLeft: u(-TOOTH_W / 2),
              marginTop: u(-TOOTH_H / 2),
              transform: `rotate(${phase + k * 45}deg) translateY(${u(-(R + TOOTH_H / 2 - 0.2))})`,
            }}
          />
        ))}
        {/* Agujero central */}
        <span
          className="absolute box-border rounded-full border-2 border-selva-500 bg-ink-950"
          style={{ left: '50%', top: '50%', width: u(9), height: u(9), marginLeft: u(-4.5), marginTop: u(-4.5) }}
        />
      </span>
    </Slab>
  );
}

export default function GearIcon() {
  const layers = [-1, 0, 1];
  return (
    <div className="svc-obj" style={{ '--rx0': -10, '--ry0': -16, '--rx1': -20, '--ry1': -30, '--s0': 1.15 }}>
      {layers.map((k, i) => (
        <GearLayer key={`a${k}`} cx={-DIST / 2} z={k * 1.4} dz={k * 2.6} index={i} phase={0} />
      ))}
      {layers.map((k, i) => (
        <GearLayer key={`b${k}`} cx={DIST / 2} z={k * 1.4} dz={k * 2.6} index={i} phase={22.5} reverse />
      ))}
    </div>
  );
}
