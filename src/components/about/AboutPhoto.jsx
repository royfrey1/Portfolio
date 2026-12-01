import { useTranslation } from 'react-i18next';
import { FOUNDER_NAME } from '../../config/about';

// La foto se detecta en build: si existe src/assets/sobre-mi/roy.{webp,jpg,jpeg,png,avif} se usa la
// primera que aparezca; si no, se muestra un marcador con el logo (sin texto visible de "foto pendiente").
const FOUND = import.meta.glob('../../assets/sobre-mi/roy.{webp,jpg,jpeg,png,avif}', {
  eager: true,
  query: '?url',
  import: 'default',
});
const PREFERENCE = ['webp', 'avif', 'jpg', 'jpeg', 'png'];
const PHOTO_URL =
  PREFERENCE.map((ext) => Object.entries(FOUND).find(([path]) => path.endsWith(`.${ext}`))?.[1]).find(Boolean) ??
  null;

const CORNERS = [
  '-left-1.5 -top-1.5 border-l-[1.5px] border-t-[1.5px]',
  '-right-1.5 -top-1.5 border-r-[1.5px] border-t-[1.5px]',
  '-bottom-1.5 -left-1.5 border-b-[1.5px] border-l-[1.5px]',
  '-bottom-1.5 -right-1.5 border-b-[1.5px] border-r-[1.5px]',
];

// Retrato 4:5, estático y sobrio: leve desaturación y degradado oscuro al pie. Sin efectos de mouse.
export default function AboutPhoto({ className = '', eager = false }) {
  const { t } = useTranslation();

  return (
    <div className={`relative ${className}`}>
      {/* Marcos de esquina (detalle de identidad, como el escenario de Servicios) */}
      {CORNERS.map((c) => (
        <span key={c} aria-hidden="true" className={`pointer-events-none absolute h-4 w-4 border-selva-500/70 ${c}`} />
      ))}
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
        {PHOTO_URL ? (
          <>
            <img
              src={PHOTO_URL}
              alt={t('about_photo_alt', 'Retrato de {{name}}', { name: FOUNDER_NAME })}
              width="900"
              height="1125"
              loading={eager ? 'eager' : 'lazy'}
              fetchPriority={eager ? 'high' : undefined}
              decoding="async"
              className="h-full w-full object-cover object-top [filter:grayscale(0.15)]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-ink-950/70 to-transparent"
            />
          </>
        ) : (
          <div
            aria-hidden="true"
            className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_50%_45%,rgb(62_189_0/0.08),transparent_65%)]"
          >
            <picture>
              <source srcSet="/logo-selva-128.webp" type="image/webp" />
              <img
                src="/logo-selva-128.png"
                alt=""
                width="128"
                height="128"
                loading={eager ? 'eager' : 'lazy'}
                decoding="async"
                className="h-20 w-20 rounded-full opacity-80 ring-[1.5px] ring-selva-500/70 lg:h-24 lg:w-24"
              />
            </picture>
          </div>
        )}
      </div>
    </div>
  );
}
