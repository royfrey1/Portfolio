import { lazy, Suspense, useEffect, useRef, useState } from 'react';

// El efecto va en su propio chunk (como la aurora) y se carga cuando el footer está a ≤ 600 px de la pantalla.
const StrokeDrawType = lazy(() => import('./StrokeDrawType'));

// Wordmark final del footer (efecto protagonista, tarea 30a): "SELVA CODE" con el efecto "Stroke Draw Type": el contorno
// de cada letra se dibuja con una chispa selva-300 en la punta y, a mitad del dibujo, la letra se llena desde abajo como
// un líquido (con hover de mouse el líquido baja y vuelve a subir). Arranca al entrar en vista (35 %), una sola vez.
// Mismo tamaño que el wordmark anterior: Bricolage bold, mayúsculas, tracking −0,045 em,
// font-size clamp(2.75rem, calc(19.5vw − 9px), 18vw) y caja de 1 em con −0,1 em de margen arriba y abajo.
// Mientras carga, un marcador de 1 em de alto reserva el lugar (el alto del footer no cambia).
// Decorativo (aria-hidden). Reduced-motion: letras rellenas y estáticas.
const SIZE = '-my-[0.1em] [font-size:clamp(2.75rem,calc(19.5vw-9px),18vw)]';
const TYPE = 'whitespace-nowrap font-heading font-bold uppercase leading-none tracking-[-0.045em]';

export default function FooterWordmark() {
  const ref = useRef(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: '600px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const placeholder = <div className="h-[1em]" />;

  return (
    <div ref={ref} aria-hidden="true" className="footer-wordmark select-none px-4 pb-3 md:px-6 md:pb-4">
      <div className={SIZE}>
        {near ? (
          <Suspense fallback={placeholder}>
            <StrokeDrawType
              text="SELVA CODE"
              measureClassName={TYPE}
              duration={2.6}
              fillDuration={1.6}
              stagger={0.16}
              delay={0.2}
            />
          </Suspense>
        ) : (
          placeholder
        )}
      </div>
    </div>
  );
}
