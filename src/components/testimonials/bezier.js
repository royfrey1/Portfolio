// Curva cubic-bezier(x1, y1, x2, y2) como función de progreso: t (0–1) → valor (0–1).
// Es la misma que usa el navegador, y sirve para calcular en qué instante se cruzan las dos tarjetas.
export function cubicBezier(x1, y1, x2, y2) {
  const sx = (s) => 3 * (1 - s) * (1 - s) * s * x1 + 3 * (1 - s) * s * s * x2 + s * s * s;
  const sy = (s) => 3 * (1 - s) * (1 - s) * s * y1 + 3 * (1 - s) * s * s * y2 + s * s * s;
  return (t) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 40; i += 1) {
      const mid = (lo + hi) / 2;
      if (sx(mid) < t) lo = mid;
      else hi = mid;
    }
    return sy((lo + hi) / 2);
  };
}

// Instante (s) en que la tarjeta que llega pasa a estar más cerca del frente que la que se va.
// Las dos viajan por el mismo rayo hacia el punto de fuga: la saliente tiene profundidad
// |z| = Z·outEase(t / outDuration) y la entrante |z| = Z·(1 − inEase((t − delay) / inDuration)).
// Se cruzan cuando outEase(t/Do) + inEase((t − delay)/Di) = 1.
export function crossingTime({ outEase, outDuration, inEase, inDuration, delay }) {
  const sum = (t) => outEase(t / outDuration) + inEase((t - delay) / inDuration);
  let lo = delay;
  let hi = delay + inDuration;
  if (sum(lo) >= 1) return lo;
  for (let i = 0; i < 40; i += 1) {
    const mid = (lo + hi) / 2;
    if (sum(mid) < 1) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
