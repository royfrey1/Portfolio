// Geometría del carrusel curvo (cilindro cóncavo visto desde adentro).
//
// Cada tarjeta a distancia d del centro se ubica sobre un arco de radio R:
//   θ = d · paso,  x = R·sin θ,  z = depth · R·(1 − cos θ),  rotateY = −θ
// Todo (ancho de tarjeta, radio y perspectiva) es proporcional al ancho del
// contenedor, así la composición se ve igual en cualquier pantalla del mismo rango.
// Los valores salieron de una búsqueda numérica proyectando los bordes de cada
// tarjeta con la perspectiva real (separación de ~18–21 px entre tarjetas):
//   escritorio (≥1024): 5 visibles; las de los extremos quedan cortadas por el borde
//   tablet (768–1023):  3 visibles; las laterales cortadas por el borde
//   celular (<768):     la central ocupa ~80% y se asoman las vecinas
// Composición amplia de la tarea 6 (restaurada en la tarea 10; la de 3 tarjetas con la
// central grande de la tarea 7 se descartó). `depth: 1` = cilindro cóncavo completo:
// las laterales quedan más cerca del observador y se ven más grandes que la central
// (~1,18× donde las corta la pantalla en escritorio). `depth` < 1 aplanaría el arco.

const MODES = {
  desktop: { cardRatio: 0.264, radiusFactor: 2.47, stepDeg: 24, depth: 1, visible: 5 },
  tablet: { cardRatio: 0.585, radiusFactor: 2.92, stepDeg: 20, depth: 1, visible: 3 },
  mobile: { cardRatio: 0.8, radiusFactor: 4.26, stepDeg: 14, depth: 1, visible: 3 },
};

// Proporción de la tarjeta 16:10
export const CARD_ASPECT = 10 / 16;

export function computeGeometry(width) {
  const mode = width >= 1024 ? 'desktop' : width >= 768 ? 'tablet' : 'mobile';
  const { cardRatio, radiusFactor, stepDeg, depth, visible } = MODES[mode];
  const W = Math.round(width * cardRatio);
  const H = Math.round(W * CARD_ASPECT);
  return {
    mode,
    width,
    // Tarjetas que se ven a la vez (para el esqueleto de carga)
    visible,
    W,
    H,
    R: W * radiusFactor,
    step: (stepDeg * Math.PI) / 180,
    depth,
    perspective: Math.round(width * 0.972), // ~1400px en 1440
    // Distancia aparente entre centros de tarjetas (para el arrastre)
    unit: W * 1.1,
    // Alto de la escena: las laterales se ven más grandes (están más cerca)
    // 0,12 arriba (lo que crecen las laterales) + tarjeta + 0,34 para el reflejo
    sceneH: Math.round(H * 1.46),
    cardTop: Math.round(H * 0.12),
  };
}

// Posición de una tarjeta a distancia (fraccional) d del centro.
// spread (0→1) se usa para la entrada: las tarjetas se despliegan desde el centro.
export function cardTransform(d, g, { flat = false, spread = 1 } = {}) {
  if (flat) {
    const x = d * (g.W + 24) * spread;
    return `translate3d(${x}px, 0px, 0px)`;
  }
  const theta = d * g.step;
  const x = g.R * Math.sin(theta) * spread;
  const z = g.R * (1 - Math.cos(theta)) * g.depth * spread;
  const rot = (-theta * 180 * spread) / Math.PI;
  return `translate3d(${x}px, 0px, ${z}px) rotateY(${rot}deg)`;
}

// layoutId compartido entre la imagen de la tarjeta central y la del modal
export const imageLayoutId = (id) => `project-image-${id}`;

// Módulo que siempre devuelve un índice positivo (para el loop infinito)
export const mod = (n, m) => ((n % m) + m) % m;
