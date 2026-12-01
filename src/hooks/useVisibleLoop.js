import { useCallback, useEffect, useRef } from 'react';

// requestAnimationFrame que corre SOLO con el elemento en vista (IntersectionObserver) y la pestaña visible.
// `frame(dt)` recibe segundos (máx. 50 ms, así al volver a la vista no salta) y, si devuelve false, el loop se detiene.
// `wake()` lo (re)arranca; si el elemento está fuera de vista, arranca solo cuando vuelve a entrar.
export default function useVisibleLoop(ref, frame, { enabled = true } = {}) {
  const frameRef = useRef(frame);
  useEffect(() => {
    frameRef.current = frame;
  });
  const st = useRef({ raf: 0, visible: false, wanted: false, last: 0, tick: null });

  const wake = useCallback(() => {
    const s = st.current;
    s.wanted = true;
    if (!s.raf && s.visible && !document.hidden && s.tick) s.raf = requestAnimationFrame(s.tick);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return undefined;
    const s = st.current;
    const tick = (now) => {
      s.raf = 0;
      if (!s.visible || document.hidden) {
        s.last = 0;
        return;
      }
      const dt = s.last ? Math.min(0.05, (now - s.last) / 1000) : 1 / 60;
      s.last = now;
      if (frameRef.current(dt) === false) {
        s.wanted = false;
        s.last = 0;
        return;
      }
      s.raf = requestAnimationFrame(tick);
    };
    s.tick = tick;
    const io = new IntersectionObserver(([e]) => {
      s.visible = e.isIntersecting;
      if (s.visible && s.wanted) wake();
    });
    io.observe(el);
    const onVis = () => {
      if (!document.hidden && s.wanted) wake();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.tick = null;
    };
  }, [enabled, ref, wake]);

  return wake;
}
