import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import HomeAgency from './pages/HomeAgency';
import ScrollManager from './components/ScrollManager';

// /sobre-mi (tarea 31) en su propio chunk; mientras carga, un fondo ink-950 de pantalla completa (sin saltos de color)
const AboutPage = lazy(() => import('./pages/AboutPage'));
// /demos (tarea 40): catálogo de demos, también en su propio chunk
const DemosPage = lazy(() => import('./pages/DemosPage'));
// /privacidad (tarea 42): Políticas y privacidad, con sus textos en el mismo chunk
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'));

export default function App() {
  return (
    <>
      <ScrollManager />
      <Suspense fallback={<div className="min-h-screen bg-ink-950" />}>
        <Routes>
          <Route path="/" element={<HomeAgency />} />
          <Route path="/sobre-mi" element={<AboutPage />} />
          <Route path="/demos" element={<DemosPage />} />
          <Route path="/privacidad" element={<PrivacyPage />} />
        </Routes>
      </Suspense>
    </>
  );
}
