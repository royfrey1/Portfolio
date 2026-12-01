import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import useMediaQuery from '../hooks/useMediaQuery';

// Cinta infinita de logos (tarea 34; compartida desde la tarea 37: herramientas de /sobre-mi y clientes del hero). Basada en "Logo Loop" de React Bits (https://reactbits.dev, leído con
// `npx shadcn@latest view @react-bits/LogoLoop-JS-TW`): de su motor se toma solo el modo "line" (offset que avanza
// con una velocidad que se suaviza exponencialmente hacia la velocidad objetivo, wrap por período, rAF parado fuera de
// pantalla y con la pestaña oculta, pausa con el mouse). Se dejaron afuera los modos 3D, arrastre, lupa y pasos (el
// original pesa ~39 kB de fuente). Solo `transform: translate3d` en la pista.
//  - La primera copia es la lista real (<ul>); las demás son `aria-hidden` y alcanzan para cubrir el ancho.
//  - Con mouse (`hover: hover`): al entrar a la cinta la velocidad cae a 0 con τ = 0,35 s y vuelve al salir.
//  - Táctil: sin hover; mientras el dedo está apoyado, la cinta frena igual (al soltar retoma).
//  - Reduced-motion: no se usa este componente (cada lugar muestra una fila estática).
//  - Genérica: `items` + `renderItem(item, copy)` devuelve el <li> (copy 0 = lista real; las demás van aria-hidden).
const TAU = 0.35;

export default function LogoLoop({ items, renderItem, getKey = (item) => item.id, duration = 35, gap = 56, fadeWidth = '10%', label, className = 'py-3' }) {
  const rootRef = useRef(null);
  const trackRef = useRef(null);
  const listRef = useRef(null);
  const [copies, setCopies] = useState(2);
  const mouse = useMediaQuery('(hover: hover) and (pointer: fine)');

  // Copias necesarias: la cinta tiene que cubrir el ancho visible + un período
  useLayoutEffect(() => {
    const root = rootRef.current;
    const list = listRef.current;
    if (!root || !list) return undefined;
    const measure = () => {
      const period = list.offsetWidth + gap;
      if (period > gap) setCopies(Math.max(2, Math.ceil(root.offsetWidth / period) + 1));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    ro.observe(list);
    return () => ro.disconnect();
  }, [gap]);

  useEffect(() => {
    const root = rootRef.current;
    const track = trackRef.current;
    const list = listRef.current;
    if (!root || !track || !list) return undefined;
    const st = { offset: 0, velocity: 0, last: 0, raf: 0, visible: false, hovered: false, held: false };
    const period = () => list.offsetWidth + gap;

    const frame = (now) => {
      st.raf = 0;
      const dt = st.last ? Math.min(0.05, (now - st.last) / 1000) : 0;
      st.last = now;
      const P = period();
      const speed = P / duration; // px/s: un ciclo completo en `duration` segundos
      const target = st.hovered || st.held ? 0 : speed;
      st.velocity += (target - st.velocity) * (1 - Math.exp(-dt / TAU));
      if (Math.abs(st.velocity - target) < 0.5) st.velocity = target;
      st.offset = (((st.offset + st.velocity * dt) % P) + P) % P;
      track.style.transform = `translate3d(${-st.offset}px, 0, 0)`;
      // Se sigue mientras haya movimiento; detenida del todo (hover), no se piden más cuadros
      if (st.visible && !document.hidden && (st.velocity !== 0 || target !== 0)) st.raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (st.raf || !st.visible || document.hidden) return;
      st.last = 0;
      st.raf = requestAnimationFrame(frame);
    };
    const sleep = () => {
      cancelAnimationFrame(st.raf);
      st.raf = 0;
    };

    const io = new IntersectionObserver((entries) => {
      st.visible = entries.some((e) => e.isIntersecting);
      if (st.visible) wake();
      else sleep();
    });
    io.observe(root);
    const onVisibility = () => (document.hidden ? sleep() : wake());
    document.addEventListener('visibilitychange', onVisibility);

    const onEnter = (e) => {
      if (e.pointerType !== 'mouse' || !mouse) return;
      st.hovered = true;
      wake();
    };
    const onLeave = () => {
      st.hovered = false;
      wake();
    };
    const onDown = (e) => {
      if (e.pointerType !== 'touch') return;
      st.held = true;
      wake();
    };
    const onUp = () => {
      if (!st.held) return;
      st.held = false;
      wake();
    };
    root.addEventListener('pointerenter', onEnter);
    root.addEventListener('pointerleave', onLeave);
    root.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });

    return () => {
      sleep();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      root.removeEventListener('pointerenter', onEnter);
      root.removeEventListener('pointerleave', onLeave);
      root.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [duration, gap, mouse]);

  const fade = `linear-gradient(to right, transparent, #000 ${fadeWidth}, #000 calc(100% - ${fadeWidth}), transparent)`;
  const listClass = 'flex shrink-0 items-center';

  return (
    <div ref={rootRef} className={`relative overflow-hidden ${className}`} style={{ maskImage: fade, WebkitMaskImage: fade }}>
      <div ref={trackRef} className="flex w-max will-change-transform" style={{ gap }}>
        <ul ref={listRef} aria-label={label} className={listClass} style={{ gap }}>
          {items.map((item) => (
            <Fragment key={getKey(item)}>{renderItem(item, 0)}</Fragment>
          ))}
        </ul>
        {Array.from({ length: copies - 1 }, (_, c) => (
          <ul key={c} aria-hidden="true" className={listClass} style={{ gap }}>
            {items.map((item) => (
              <Fragment key={getKey(item)}>{renderItem(item, c + 1)}</Fragment>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
