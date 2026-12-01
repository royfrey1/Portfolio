import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';

// Scroll entre páginas (tarea 31), sin dependencias:
//  - al cambiar de ruta (PUSH/REPLACE) sin hash: arriba de todo;
//  - al llegar a otra ruta con hash (p. ej. desde /sobre-mi a /#servicios): scroll a la sección (respeta su
//    scroll-margin) reintentando por cuadros mientras el contenido termina de montarse;
//  - atrás/adelante (POP): restaura la posición guardada de esa entrada del historial, si la hay;
//  - compatibilidad: /#sobre-mi → /sobre-mi (la sección pasó a ser una página).
// Dentro de la misma página no interviene: los anclas nativos (#proyectos…) siguen con su scroll suave, y las
// preguntas de FAQ (#faq-…) las abre y centra Faq.jsx.
const RETRY_MS = 1500;

export default function ScrollManager() {
  const location = useLocation();
  const navType = useNavigationType();
  const navigate = useNavigate();
  const positions = useRef(new Map());
  const prevPath = useRef(null);
  const keyRef = useRef(location.key);

  // El navegador no puede restaurar el scroll de una SPA (el contenido aún no existe): lo hacemos acá
  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
  }, []);

  // Posición actual de cada entrada del historial (la clave se actualiza en el layout effect de abajo, ANTES del
  // primer scroll de la página nueva, para no guardar ese scroll en la entrada anterior)
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        positions.current.set(keyRef.current, window.scrollY);
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  useLayoutEffect(() => {
    const { pathname, hash, key } = location;
    keyRef.current = key;
    const samePage = prevPath.current === pathname;
    prevPath.current = pathname;

    if (pathname === '/' && hash === '#sobre-mi') return undefined; // lo redirige el efecto de abajo
    if (samePage) return undefined; // anclas dentro de la misma página: los maneja el navegador

    let raf = 0;
    const t0 = performance.now();
    const retry = (fn) => {
      const step = () => {
        if (fn() || performance.now() - t0 > RETRY_MS) return;
        raf = requestAnimationFrame(step);
      };
      step();
    };

    const saved = positions.current.get(key);
    if (navType === 'POP' && saved != null) {
      // Restaurar: la página se vuelve a montar con esqueletos (proyectos, testimonios) y, al llegar los datos, el
      // navegador corre el scroll para compensar. Se re-aplica la posición guardada durante 1,5 s, salvo que la
      // persona haga scroll por su cuenta.
      let user = false;
      const stop = () => (user = true);
      const evs = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
      evs.forEach((ev) => window.addEventListener(ev, stop, { passive: true, once: true }));
      retry(() => {
        if (user) return true;
        if (Math.abs(window.scrollY - saved) > 1) window.scrollTo({ top: saved, behavior: 'instant' });
        return false;
      });
      const cleanup = setTimeout(() => evs.forEach((ev) => window.removeEventListener(ev, stop)), RETRY_MS + 100);
      return () => {
        cancelAnimationFrame(raf);
        clearTimeout(cleanup);
        evs.forEach((ev) => window.removeEventListener(ev, stop));
      };
    } else if (hash && !hash.startsWith('#faq-')) {
      // Sección: alinear varias veces mientras arriba se carga contenido (proyectos, testimonios)
      let aligned = 0;
      retry(() => {
        const el = document.getElementById(decodeURIComponent(hash.slice(1)));
        if (!el) return false;
        el.scrollIntoView({ behavior: 'instant', block: 'start' });
        aligned += 1;
        return aligned > 40; // ~0,7 s de reajustes
      });
    } else if (navType !== 'POP') {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    return () => cancelAnimationFrame(raf);
  }, [location, navType]);

  // Compatibilidad /#sobre-mi → /sobre-mi. En un useEffect (no de layout): en la primera carga los efectos de layout
  // de los hijos corren antes de que BrowserRouter se suscriba al historial y la navegación quedaba a medias.
  useEffect(() => {
    if (location.pathname === '/' && location.hash === '#sobre-mi') navigate('/sobre-mi', { replace: true });
  }, [location, navigate]);

  return null;
}
