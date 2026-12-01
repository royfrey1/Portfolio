import { useTranslation } from 'react-i18next';
import SectionHeader from './SectionHeader';
import ServicesTabs from './services/ServicesTabs';

// Servicios: encabezado + menú de pestañas con un panel (texto + ícono 3D) por servicio.
// Ritmo vertical (ESTRUCTURA §4): sin padding arriba (la línea del encabezado es el borde superior).
export default function Services() {
  const { t } = useTranslation();

  return (
    <section
      id="servicios"
      aria-labelledby="servicios-title"
      className="scroll-mt-[104px] bg-ink-950 pb-16 md:pb-24"
    >
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeader
          stacked
          id="servicios-title"
          title={t('services_title', 'Lo que hacemos')}
          intro={t(
            'services_intro',
            'Sitios a medida, sin plantillas genéricas. Cada proyecto se diseña según el negocio y lo que necesita vender.'
          )}
        />

        <ServicesTabs />
      </div>
    </section>
  );
}
