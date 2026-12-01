import NavBar from '../components/NavBar';
import NewHeroAgency from '../components/NewHeroAgency';
import Projects from '../components/Projects';   // Proyectos (Supabase)
import Services from '../components/Services';   // Servicios
import OurProcess from '../components/Process';  // Proceso
import Testimonials from '../components/testimonials/Testimonials'; // Testimonios (Supabase)
import Faq from '../components/faq/Faq';         // Preguntas frecuentes
import Contact from '../components/contact/Contact'; // Contacto
import Footer from '../components/footer/Footer';

export default function HomeAgency() {
  return (
    <div className="bg-ink-950 min-h-screen text-ink-50">
      <NavBar />
      <main>
        <NewHeroAgency />
        <Projects />
        <Services />
        <OurProcess />
        <Testimonials />
        <Faq />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}
