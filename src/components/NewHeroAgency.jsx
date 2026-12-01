import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import RotatingText from './RotatingText';
import FlowButton from './FlowButton';
import LogoLoop from './LogoLoop';
import ShinyText from './ShinyText';
import useMediaQuery from '../hooks/useMediaQuery';
import { CLIENTS } from '../config/site';
import { countRows } from '../lib/supabaseRest';

const MotionSpan = motion.span;
const MotionDiv = motion.div;
const MotionP = motion.p;

// Color de los rayos de luz del fondo (cambialo acá)
const RAYS_COLOR = '#00ff01';

// El WebGL se carga aparte para no frenar la primera carga
const LightRays = lazy(() => import('./LightRays'));

// Configuración elegida en el playground de React Bits (reactbits.dev).
// "preset: cathedral" no existe como prop en el componente instalado,
// así que solo se aplican estos valores sobre los defaults del componente.
const RAYS_SETTINGS = {
  raysOrigin: 'top-right',
  lightSpread: 0.7,
  glow: 0.4,
  haze: 0.5,
  intensity: 1.2,
  raySharpness: 0.75,
  rayDensity: 1.8,
  tilt: 25,
  maxDevicePixelRatio: 1.5,
  clickPulse: false,
};

// En celular (< 768px) los rayos van más suaves para que el verde no tiña todo el fondo
const RAYS_MOBILE = {
  intensity: 0.9, // 0,75 × 1,2 de escritorio (bajar también opacity los dejaba casi invisibles)
};

const EASE = [0.22, 1, 0.36, 1];
// La entrada arranca después de que aparecen los rayos
const ENTER_DELAY = 0.35;
// Frase rotativa: RotatingText cuenta el intervalo desde el cambio de frase, que incluye
// la salida y la entrada (~1,2 s con el escalonado). Con 4 s cada frase queda quieta ~2,8 s.
const ROTATION_MS = 4000;

const hexToRgb = (hex) => {
  const value = hex.replace('#', '');
  const full = value.length === 3 ? value.replace(/./g, (c) => c + c) : value;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)).join(', ');
};
const RAYS_RGB = hexToRgb(RAYS_COLOR);

const hasWebGL2 = () => typeof window !== 'undefined' && 'WebGL2RenderingContext' in window;

// Fondo estático que imita la luz: se usa con reduced-motion, sin WebGL y mientras carga el chunk.
// Tarea 32: antes llevaba un repeating-conic-gradient que dibujaba rayos rectos y duros; ahora es solo resplandor:
// el foco en la esquina superior derecha y un haz difuso inclinado como el del shader (tilt 25°), sin bordes.
function StaticRays() {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(70% 60% at 100% 0%, rgba(${RAYS_RGB}, 0.34) 0%, rgba(${RAYS_RGB}, 0.12) 40%, transparent 75%)`,
        }}
      />
      {/* Haz: elipse larga desenfocada que baja desde la esquina hacia el centro */}
      <div
        className="absolute right-[-12%] top-[-30%] h-[115%] w-[34%] origin-top rotate-[32deg] rounded-[50%] blur-[60px]"
        style={{
          background: `linear-gradient(to bottom, rgba(${RAYS_RGB}, 0.32), rgba(${RAYS_RGB}, 0.08) 60%, transparent)`,
        }}
      />
    </div>
  );
}

// Tarea 32: los rayos WebGL se montan solo con el hero cerca de la pantalla. Al alejarse se desmontan y LightRays
// libera su contexto (WEBGL_lose_context); al volver se recrea sin repetir la intro.
// Devuelve { near, left }: `left` queda en true una vez que el hero salió de vista (para no repetir la intro).
function useNearViewport(ref, margin = '200px 0px') {
  const [state, setState] = useState({ near: true, left: false }); // el hero arranca visible
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        const near = entries.some((e) => e.isIntersecting);
        setState((prev) => (prev.near === near ? prev : { near, left: prev.left || !near }));
      },
      { rootMargin: margin }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin]);
  return state;
}

// Cliente en la cinta del hero (tareas 37, 38 y 38c): <figure> con el logo y el nombre debajo (<figcaption>).
// Logo: imagen monocromo clara (brightness(0) invert(1), opacidad 0,55) que pasa a sus colores y opacidad 1 con hover.
// Alto: base 28 px (38 px ≥768) × `scale` del logo, apoyado sobre la base de una caja de alto fijo (base × 1,25 =
// el factor máximo), así todos los logos comparten la base y los nombres quedan a la misma altura.
// El nombre es visible: la imagen va con alt="" (sin duplicar la lectura). `copy` 0 = lista real (imágenes eager);
// las copias duplicadas van aria-hidden y con carga diferida. Sin logo: el nombre solo, en Bricolage, en la caja.
function ClientItem({ client, copy = 0 }) {
  const hidden = copy > 0;
  return (
    <li className="flex shrink-0" {...(hidden ? { 'aria-hidden': true } : null)}>
      <figure className="group/client m-0 flex flex-col items-center [--logo-h:28px] md:[--logo-h:38px]">
        <div className="flex h-[calc(var(--logo-h)*1.25)] items-end justify-center">
          {client.logo ? (
            <img
              src={client.logo.src}
              width={client.logo.width}
              height={client.logo.height}
              alt=""
              loading={hidden ? 'lazy' : 'eager'}
              decoding="async"
              style={{ height: `calc(var(--logo-h) * ${client.logo.scale ?? 1})` }}
              className="w-auto max-w-[160px] object-contain opacity-55 [filter:brightness(0)_invert(1)] transition-[filter,opacity] duration-200 group-hover/client:opacity-100 group-hover/client:[filter:none]"
            />
          ) : (
            <span className="whitespace-nowrap font-heading text-lg font-semibold leading-none tracking-tight text-ink-50 opacity-55 transition-opacity duration-200 group-hover/client:opacity-100 md:text-xl">
              {client.name}
            </span>
          )}
        </div>
        {client.logo && (
          <figcaption className="mt-2 whitespace-nowrap text-[11px] leading-4 text-ink-300 transition-colors duration-200 group-hover/client:text-ink-50 md:text-xs">
            {client.name}
          </figcaption>
        )}
      </figure>
    </li>
  );
}

// Hero estilo SaaS: titular centrado (sans + serif cursiva rotativa), bajada, un botón
// y la franja de clientes al pie. Rayos de fondo.
export default function NewHeroAgency() {
  const { t } = useTranslation();
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const noHover = useMediaQuery('(hover: none)');
  const isMobile = useMediaQuery('(max-width: 767px)');
  const [webglFailed, setWebglFailed] = useState(() => !hasWebGL2());
  const [delivered, setDelivered] = useState(null);
  const heroRef = useRef(null);
  // La intro de los rayos (crecen desde la esquina) se ve una sola vez; al recrearlos tras volver arriba, ya encendidos
  const { near, left } = useNearViewport(heroRef);

  const showWebGL = !reducedMotion && !webglFailed;

  // Cantidad real de proyectos entregados a clientes (tipo = 'cliente', tarea 39; va en el aria-label de la cinta)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const count = await countRows('proyectos', 'tipo=eq.cliente');
        if (active && count > 0) setDelivered(count);
      } catch (error) {
        console.error('Error al contar proyectos:', error.message);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const clientsLabel = delivered
    ? t('hero_clients_aria', { count: delivered })
    : t('hero_clients_aria_fallback', 'Clientes de Selva Code: proyectos entregados en Misiones y todo el país');

  const line1 = t('hero_title_line1', 'Webs que se ven distintas');
  const phrases = [
    t('hero_rotating_1', 'y venden más.'),
    t('hero_rotating_2', 'y te representan.'),
    t('hero_rotating_3', 'y atraen clientes.'),
  ];

  // Entrada: fade + leve subida + blur → nítido (sin animación con reduced-motion)
  const enter = (delay) =>
    reducedMotion
      ? { initial: false }
      : {
          initial: { opacity: 0, y: 14, filter: 'blur(8px)' },
          // Al terminar se saca el filtro: un `filter: blur(0px)` que queda puesto hace que
          // Chrome deje de pintar la frase rotativa (recorta lo que se mueve adentro)
          animate: { opacity: 1, y: 0, filter: 'blur(0px)', transitionEnd: { filter: 'none' } },
          transition: { duration: 0.8, ease: EASE, delay },
        };

  return (
    <section
      ref={heroRef}
      id="inicio"
      className="relative isolate flex min-h-[100svh] flex-col items-center overflow-hidden bg-ink-950 px-4"
    >
      {/* Fondo: rayos WebGL o respaldo estático */}
      <div className="absolute inset-0 -z-10">
        {showWebGL ? (
          near && (
          <Suspense fallback={<StaticRays />}>
            <LightRays
              key={`rays-${noHover}-${isMobile}`}
              {...RAYS_SETTINGS}
              intro={!left}
              {...(isMobile ? RAYS_MOBILE : null)}
              raysColor={RAYS_COLOR}
              followMouse={!noHover}
              cursorShadow={!noHover}
              onUnsupported={() => setWebglFailed(true)}
              className="absolute inset-0"
            />
          </Suspense>
          )
        ) : (
          <StaticRays />
        )}
      </div>

      {/* Sombra radial muy suave detrás del bloque central (no es un recuadro) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_55%_42%_at_50%_48%,rgb(5_7_5/0.55),transparent_75%)]"
      />

      {/* Tarea 38d: hero en columna y en flujo (antes la cinta iba `absolute` al fondo y el bloque se centraba en todo
          el alto: en pantallas bajas chocaban). El bloque central ocupa el espacio libre (flex-1) y se centra ahí; la
          cinta va debajo con una separación mínima garantizada. Si no entra, el hero crece: nunca se superponen.
          El padding de arriba deja lugar a la NavBar flotante. */}
      <div className="flex w-full max-w-5xl flex-1 flex-col items-center justify-center pt-24 text-center [@media(max-height:700px)]:pt-[4.25rem]">
        <h1 className="text-[length:clamp(2.5rem,6vw,5.5rem)] font-bold leading-[1.02] tracking-tight text-ink-50">
          <MotionSpan className="block" {...enter(ENTER_DELAY)}>
            {line1}
          </MotionSpan>{' '}
          <MotionSpan
            // Tamaño: 8% más grande que la línea 1; en celulares angostos baja con el ancho
            // (11.2vw) para que la frase más larga ("and win new clients.") entre en una línea
            className="block pt-[0.04em] font-serif-accent text-[length:min(1.08em,11.2vw)] font-normal italic leading-[1.05] tracking-normal text-selva-300"
            {...enter(ENTER_DELAY + 0.15)}
          >
            {reducedMotion ? (
              // Reduced-motion: frase fija
              phrases[0]
            ) : (
              <>
                {/* El h1 se lee completo con la primera frase; la parte animada va oculta */}
                <span className="sr-only">{phrases[0]}</span>
                {/* Ventana "tragamonedas": alto fijo de UNA línea (más 0,14em arriba y abajo para
                    ascendentes y descendentes de la cursiva) con recorte solo vertical. La frase
                    que sale y la que entra van en una sola línea, apiladas en el mismo lugar. */}
                <span
                  aria-hidden="true"
                  className="relative -my-[0.14em] inline-grid overflow-y-clip whitespace-nowrap py-[0.14em]"
                >
                  {/* Medidor invisible: ancho de la frase más ancha → el titular no cambia de ancho */}
                  {phrases.map((phrase) => (
                    <span key={phrase} className="invisible col-start-1 row-start-1 whitespace-nowrap px-[0.08em]">
                      {phrase}
                    </span>
                  ))}
                  <RotatingText
                    texts={phrases}
                    rotationInterval={ROTATION_MS}
                    staggerDuration={0.025}
                    staggerFrom="first"
                    // sync: la saliente y la entrante conviven (se cruzan); las dos son capas
                    // absolutas del ancho de la ventana, centradas sobre el mismo eje
                    animatePresenceMode="sync"
                    disableLayout
                    initial={{ y: '125%', opacity: 0 }}
                    // Tarea 32: la saliente se desvanece en 0,14 s mientras sube (antes tardaba lo mismo que el
                    // resorte y las dos frases se leían superpuestas ~0,3–0,4 s); la entrada no cambia
                    exit={{
                      y: '-125%',
                      opacity: 0,
                      transition: { type: 'spring', damping: 28, stiffness: 220, opacity: { duration: 0.14, ease: 'easeOut' } },
                    }}
                    transition={{ type: 'spring', damping: 28, stiffness: 220 }}
                    mainClassName="col-start-1 row-start-1 flex-nowrap! whitespace-nowrap!"
                    phraseClassName="absolute inset-x-0 top-0 flex flex-nowrap justify-center whitespace-nowrap"
                    splitLevelClassName="shrink-0 whitespace-nowrap"
                  />
                </span>
              </>
            )}
          </MotionSpan>
        </h1>

        <MotionP
          {...enter(ENTER_DELAY + 0.35)}
          className="mt-6 max-w-[60ch] text-base leading-relaxed text-ink-300 md:mt-8 md:text-lg"
        >
          {t('hero_subtitle', 'Diseñamos y desarrollamos sitios web a medida para negocios que quieren destacarse.')}
        </MotionP>

        <MotionDiv {...enter(ENTER_DELAY + 0.5)} className="mt-9 md:mt-10">
          {/* FlowButton con halo verde debajo (en hover / foco se intensifica levemente) */}
          <FlowButton
            href="#proyectos"
            size="md"
            className="shadow-[0_14px_36px_-10px_rgb(62_189_0/0.55),0_4px_14px_-6px_rgb(62_189_0/0.3)] hover:shadow-[0_18px_44px_-8px_rgb(62_189_0/0.7),0_6px_18px_-6px_rgb(62_189_0/0.4)] focus-visible:shadow-[0_18px_44px_-8px_rgb(62_189_0/0.7),0_6px_18px_-6px_rgb(62_189_0/0.4)]"
          >
            {t('hero_cta_projects', 'Ver proyectos')}
          </FlowButton>
        </MotionDiv>
      </div>

      {/* Pie del hero: cinta de clientes (tarea 37). En flujo desde la 38d: separación mínima con el botón
          clamp(56 px, 6vw, 72 px) y margen inferior 24 px (celular) / 36 px (≥768) */}
      <MotionDiv
        {...enter(ENTER_DELAY + 0.75)}
        className="mt-[clamp(56px,6vw,72px)] flex w-full justify-center pb-6 md:pb-9"
      >
        <div className="w-full max-w-[820px]">
          {/* Etiqueta de la cinta (no es encabezado: única excepción a "sin kicker", ESTRUCTURA §3) con brillo
              ShinyText: barrido de 3 s cada 5 s; pausado fuera de pantalla; estático con reduced-motion */}
          <p className="mb-3 text-center font-sans text-xs uppercase tracking-[0.2em] md:mb-4 md:text-sm">
            <ShinyText color="#A9B3A9" shineColor="#8BE05C" speed={3} delay={2}>
              {t('hero_clients_title', 'Nuestros clientes')}
            </ShinyText>
          </p>
          {reducedMotion ? (
            <ul aria-label={clientsLabel} className="flex flex-wrap items-end justify-center gap-x-11 gap-y-4 md:gap-x-16">
              {CLIENTS.map((client) => (
                <ClientItem key={client.id} client={client} />
              ))}
            </ul>
          ) : (
            <LogoLoop
              items={CLIENTS}
              renderItem={(client, copy) => <ClientItem client={client} copy={copy} />}
              label={clientsLabel}
              duration={42}
              gap={isMobile ? 44 : 64}
              fadeWidth="12%"
              className="py-1"
            />
          )}
        </div>
      </MotionDiv>
    </section>
  );
}
