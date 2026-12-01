import { useEffect, useRef } from 'react';
import { useInView, useReducedMotion } from 'motion/react';
import useMediaQuery from '../../hooks/useMediaQuery';

// Escenario 3D de un servicio: marco de 4 esquinas + el ícono (CSS 3D puro, ver index.css).
//
// El estado vive en atributos de datos que se cambian directo en el DOM (sin re-render):
//   data-phase  hidden → entering → idle → leaving → hidden   (static con reduced-motion)
//   data-open   explotado (capas separadas) o en reposo
//   data-hover  el mouse está encima
//   data-paused fuera de pantalla o pestaña del navegador oculta
// Las transiciones y las keyframes las resuelve el CSS.

const ENTER_DELAY = 200; // espera a que termine de salir el ícono anterior (0,2 s)
const ENTER_MS = 900; // duración de "armarse" (0,35 s + 3 × 60 ms de escalonado + margen)
const LEAVE_MS = 260;
const TOGGLE_MS = 5000; // celular: alterna cerrado/abierto cada ~5 s
const TILT_DEG = 10; // inclinación máxima con el mouse

// Cambia cerrado/abierto y ajusta la velocidad de los engranajes (playbackRate: sin saltos)
function setOpen(el, open) {
  el.dataset.open = String(open);
  el.getAnimations({ subtree: true }).forEach((animation) => {
    if (animation.animationName?.startsWith('svc-spin')) animation.updatePlaybackRate(open ? 2 : 1);
  });
}

const CORNERS = ['tl', 'tr', 'bl', 'br'];

export default function ServiceStage({ icon, active }) {
  const Icon = icon;
  const ref = useRef(null);
  const frame = useRef(0);
  const reduced = !!useReducedMotion();
  const canHover = useMediaQuery('(hover: hover)');
  // Se arma la primera vez que la sección se ve; las animaciones infinitas se pausan fuera de pantalla
  const seen = useInView(ref, { once: true, amount: 0.3 });
  const visible = useInView(ref, { amount: 0.05 });

  // Fases: entrada al activarse, salida al desactivarse, alternancia en celular
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));

    if (reduced) {
      // Quieto en posición "armada", con la rotación base para que se note la profundidad
      el.dataset.phase = active ? 'static' : 'hidden';
      setOpen(el, !active);
      return undefined;
    }

    if (active) {
      if (!seen) return undefined;
      later(() => {
        el.dataset.phase = 'entering';
        setOpen(el, el.dataset.hover === 'true');
        later(() => {
          el.dataset.phase = 'idle';
        }, ENTER_MS);
        // Sin hover real (celular): después de armarse alterna abierto/cerrado solo
        if (!canHover) {
          let first = true;
          const toggle = () => {
            if (el.dataset.paused !== 'true') setOpen(el, el.dataset.open !== 'true');
            later(toggle, first ? TOGGLE_MS * 0.6 : TOGGLE_MS);
            first = false;
          };
          later(toggle, ENTER_MS + 1200);
        }
      }, ENTER_DELAY);
    } else if (el.dataset.phase !== 'hidden') {
      el.dataset.phase = 'leaving';
      setOpen(el, false); // se cierra mientras se desvanece
      later(() => {
        el.dataset.phase = 'hidden';
        setOpen(el, true); // listo para volver a armarse desde la posición abierta
      }, LEAVE_MS);
    }

    return () => timers.forEach(clearTimeout);
  }, [active, seen, reduced, canHover]);

  // Pausa las animaciones infinitas fuera de pantalla o con la pestaña del navegador oculta
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const apply = () => {
      el.dataset.paused = String(!visible || document.hidden);
    };
    apply();
    document.addEventListener('visibilitychange', apply);
    return () => document.removeEventListener('visibilitychange', apply);
  }, [visible]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  // Hover real: separa las capas y el conjunto sigue al mouse (±10°) vía --rx / --ry
  const hoverOn = canHover && !reduced && active;
  const onPointerEnter = (e) => {
    if (!hoverOn || e.pointerType !== 'mouse') return;
    const el = ref.current;
    el.dataset.hover = 'true';
    setOpen(el, true);
  };
  const onPointerMove = (e) => {
    if (!hoverOn || e.pointerType !== 'mouse') return;
    const el = ref.current;
    const { clientX, clientY } = e;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();
      const px = (clientX - r.left) / r.width - 0.5;
      const py = (clientY - r.top) / r.height - 0.5;
      el.style.setProperty('--ry', (px * 2 * TILT_DEG).toFixed(2));
      el.style.setProperty('--rx', (-py * 2 * TILT_DEG).toFixed(2));
    });
  };
  const onPointerLeave = (e) => {
    if (e.pointerType !== 'mouse') return;
    const el = ref.current;
    cancelAnimationFrame(frame.current);
    el.dataset.hover = 'false';
    el.style.setProperty('--rx', '0');
    el.style.setProperty('--ry', '0');
    if (el.dataset.phase === 'idle' || el.dataset.phase === 'entering') setOpen(el, false);
  };

  return (
    // Decorativo: el panel ya describe el servicio con texto
    <div
      ref={ref}
      aria-hidden="true"
      className="svc-stage"
      data-phase="hidden"
      data-open="true"
      data-hover="false"
      data-paused="true"
      onPointerEnter={onPointerEnter}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      {CORNERS.map((c) => (
        <span key={c} className="svc-corner" data-c={c} />
      ))}
      <div className="svc-tilt">
        <div className="svc-sway">
          <Icon />
        </div>
      </div>
    </div>
  );
}
