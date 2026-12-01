import { useRef, useCallback, useState } from 'react';
import { motion } from 'motion/react';
import { CARD_GRADIENT, CARD_HIGHLIGHT, FOG_BORDER } from './testimonials/cardStyle';

// BorderGlow de React Bits (https://reactbits.dev/components/border-glow, variante JS + Tailwind),
// instalado con `npx shadcn@latest add @react-bits/BorderGlow-JS-TW` (sin dependencias) y adaptado:
//  - sin la sombra oscura grande en reposo ni el borde del 15 %: el borde queda como el del sitio (white/10);
//  - resplandor exterior chico y flojo (el fuerte se descartó antes en Proyectos);
//  - se quitó el barrido automático `animated` (peso y setState en efecto);
//  - `follow`: false = sin seguimiento (táctil / reduced-motion) → acento estático sutil;
//  - `paused`: mientras la tarjeta se mueve en 3D la posición del mouse no es fiable: se apaga el brillo;
//  - decoraciones (degradado de la cara, brillo superior, anillo y resplandor): se apagan (opacidad → 0 y luego display: none) mientras la tarjeta se mueve en 3D; un ancestro con `group/tm` y data-moving="true" lo indica por CSS (así lo ven también las tarjetas que se están yendo);
//  - `background`: fondo propio del contenedor (glass del sitio); el anillo del borde se recorta con máscara (antes se tapaba el interior con un color plano, que cambiaba el fondo de la tarjeta junto al puntero: ese era el origen de la franja central).

// Apagado en movimiento: opacidad 0 en ≤75 ms y después display: none (el compositor no resuelve máscaras ni capas extra).
// En reposo: display vuelve de inmediato y la opacidad sube con un fade corto (el degradado parte de 0 con @starting-style).
const MOVING_OFF = 'group-data-[moving=true]/tm:hidden group-data-[moving=true]/tm:opacity-0! group-data-[moving=true]/tm:duration-[60ms]!';
const DECO_TRANSITION = 'transition-[opacity,display] transition-discrete duration-[220ms] ease-out';

const MotionDiv = motion.div;
const STATIC_ANGLE = 200; // acento estático: tramo del borde abajo a la izquierda
const STATIC_BORDER_OPACITY = 0.4;

function parseHSL(hslStr) {
  const match = hslStr.match(/([\d.]+)\s*([\d.]+)%?\s*([\d.]+)%?/);
  if (!match) return { h: 100, s: 70, l: 63 };
  return { h: parseFloat(match[1]), s: parseFloat(match[2]), l: parseFloat(match[3]) };
}

function buildBoxShadow(glowColor, intensity) {
  const { h, s, l } = parseHSL(glowColor);
  const base = `${h}deg ${s}% ${l}%`;
  const layers = [
    [0, 0, 0, 1, 100, true], [0, 0, 1, 0, 60, true], [0, 0, 3, 0, 50, true],
    [0, 0, 6, 0, 40, true], [0, 0, 15, 0, 30, true],
    // (se quitaron los halos interiores de 25 y 50 px: aclaraban el centro de la tarjeta)
    [0, 0, 1, 0, 60, false], [0, 0, 3, 0, 50, false], [0, 0, 6, 0, 40, false],
    [0, 0, 15, 0, 30, false], [0, 0, 25, 2, 20, false], [0, 0, 50, 2, 10, false],
  ];
  return layers
    .map(([x, y, blur, spread, alpha, inset]) => {
      const a = Math.min(alpha * intensity, 100);
      return `${inset ? 'inset ' : ''}${x}px ${y}px ${blur}px ${spread}px hsl(${base} / ${a}%)`;
    })
    .join(', ');
}

const GRADIENT_POSITIONS = ['80% 55%', '69% 34%', '8% 6%', '41% 38%', '86% 85%', '82% 18%', '51% 4%'];
const COLOR_MAP = [0, 1, 2, 0, 1, 2, 1];

function buildMeshGradients(colors) {
  const gradients = GRADIENT_POSITIONS.map((pos, i) => {
    const c = colors[Math.min(COLOR_MAP[i], colors.length - 1)];
    return `radial-gradient(at ${pos}, ${c} 0px, transparent 50%)`;
  });
  gradients.push(`linear-gradient(${colors[0]} 0 100%)`);
  return gradients;
}

export default function BorderGlow({
  children,
  className = '',
  edgeSensitivity = 30,
  glowColor = '101 70 63', // selva-300, el punto más caliente
  background,
  borderRadius = 24,
  glowRadius = 16,
  glowIntensity = 0.35,
  coneSpread = 25,
  colors = ['#3EBD00', '#8BE05C', '#3EBD00'], // selva-500 principal, selva-300 caliente
  follow = true,
  paused = false,
  variants, // variantes de motion (heredan las etiquetas del padre): anima --fog de la cara
}) {
  const cardRef = useRef(null);
  const [hovered, setHovered] = useState(false);
  const [cursorAngle, setCursorAngle] = useState(45);
  const [edgeProximity, setEdgeProximity] = useState(0);

  const handlePointerMove = useCallback(
    (e) => {
      const card = cardRef.current;
      if (!card || paused || !follow) return;
      const rect = card.getBoundingClientRect();
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const dx = e.clientX - rect.left - cx;
      const dy = e.clientY - rect.top - cy;
      const kx = dx !== 0 ? cx / Math.abs(dx) : Infinity;
      const ky = dy !== 0 ? cy / Math.abs(dy) : Infinity;
      setEdgeProximity(Math.min(Math.max(1 / Math.min(kx, ky), 0), 1));
      let degrees = dx === 0 && dy === 0 ? 0 : Math.atan2(dy, dx) * (180 / Math.PI) + 90;
      if (degrees < 0) degrees += 360;
      setCursorAngle(degrees);
      setHovered(true);
    },
    [paused, follow]
  );

  const tracking = follow && !paused && hovered;
  const colorSensitivity = edgeSensitivity + 20;
  const borderOpacity = follow
    ? tracking
      ? Math.max(0, (edgeProximity * 100 - colorSensitivity) / (100 - colorSensitivity))
      : 0
    : STATIC_BORDER_OPACITY;
  const glowOpacity = tracking
    ? Math.max(0, (edgeProximity * 100 - edgeSensitivity) / (100 - edgeSensitivity))
    : 0;
  const angleDeg = `${(follow ? cursorAngle : STATIC_ANGLE).toFixed(3)}deg`;
  // Aparece en 0,25 s y se apaga en 0,18 s
  const fadeStyle = { transitionDuration: tracking ? '0.25s' : '0.18s' };

  const meshGradients = buildMeshGradients(colors);
  const cone = `conic-gradient(from ${angleDeg} at center, black ${coneSpread}%, transparent ${coneSpread + 15}%, transparent ${100 - coneSpread - 15}%, black ${100 - coneSpread}%)`;

  return (
    <MotionDiv
      ref={cardRef}
      variants={variants}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setHovered(false)}
      className={`relative isolate grid h-full border ${className}`}
      style={{
        background,
        borderColor: FOG_BORDER, // opaco: sigue a la niebla (--fog); a niebla 1 es igual al fondo
        borderRadius: `${borderRadius}px`,
      }}
    >
      {/* borde de malla: solo el anillo de 1 px y solo el tramo cercano al puntero. El anillo se recorta con
          una máscara (no tapando el interior con un color): así el fondo de la tarjeta no cambia nunca */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-px -z-[1] rounded-[inherit] ${DECO_TRANSITION} ${MOVING_OFF}`}
        style={{ opacity: borderOpacity, maskImage: cone, WebkitMaskImage: cone, ...fadeStyle }}
      >
        <div
          className="absolute inset-0 rounded-[inherit]"
          style={{
            padding: 1,
            background: meshGradients.join(', '),
            WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
            WebkitMaskComposite: 'xor',
            maskComposite: 'exclude',
          }}
        />
      </div>

      {/* resplandor exterior (chico y flojo) */}
      {follow && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute z-[1] rounded-[inherit] ${DECO_TRANSITION} ${MOVING_OFF}`}
          style={{
            inset: `${-glowRadius}px`,
            maskImage: `conic-gradient(from ${angleDeg} at center, black 2.5%, transparent 10%, transparent 90%, black 97.5%)`,
            WebkitMaskImage: `conic-gradient(from ${angleDeg} at center, black 2.5%, transparent 10%, transparent 90%, black 97.5%)`,
            opacity: glowOpacity,
            mixBlendMode: 'plus-lighter',
            ...fadeStyle,
          }}
        >
          <span
            className="absolute rounded-[inherit]"
            style={{ inset: `${glowRadius}px`, boxShadow: buildBoxShadow(glowColor, glowIntensity) }}
          />
        </span>
      )}

      {/* cara decorativa: degradado + brillo superior; capa propia debajo del contenido, se enciende en reposo */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 rounded-[inherit] starting:opacity-0 ${DECO_TRANSITION} ${MOVING_OFF}`}
        style={{ background: CARD_GRADIENT, boxShadow: CARD_HIGHLIGHT }}
      />


      <div className="relative z-[1] flex min-h-0 flex-col">{children}</div>
    </MotionDiv>
  );
}
