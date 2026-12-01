import { useTranslation } from 'react-i18next';
import SectionHeader from '../SectionHeader';
import Reveal from '../Reveal';
import ContactChannels from './ContactChannels';
import ContactForm from './ContactForm';

// Contacto. ≥1024: grilla de 12 (canales directos en 5 | formulario en 7).
// 768–1023: canales arriba (WhatsApp y correo lado a lado) y el formulario debajo. <768: una columna.
// Entrada con Reveal escalonado: canales (0 / 80 / 160 ms) y después el formulario (240 ms). Sin fondo animado.
export default function Contact() {
  const { t } = useTranslation();

  return (
    <section id="contacto" aria-labelledby="contacto-title" className="scroll-mt-[104px] bg-ink-950 pb-16 md:pb-24">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeader
          id="contacto-title"
          title={t('contact_title')}
          intro={t('contact_intro')}
        />

        <div className="mt-10 grid grid-cols-1 gap-6 md:mt-14 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <ContactChannels />
          </div>
          <Reveal delay={0.24} className="lg:col-span-7">
            <ContactForm />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
