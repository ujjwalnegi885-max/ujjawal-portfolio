import React, { useEffect, useState } from 'react';
import {
  AboutSection,
  ServicesSection,
  SoftwareSection,
} from './components/AboutServicesSection';
import { AdminStudio } from './components/AdminStudio';
import {
  ContactSection,
  FooterSection,
  PrivacyPolicyModal,
  WhatsAppFloat,
} from './components/ContactFooter';
import { FeaturedShowcase } from './components/FeaturedShowcase';
import { FloatingTextEditor } from './components/FloatingTextEditor';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import { PortfolioSection } from './components/PortfolioSection';
import { ProjectDetailModal } from './components/ProjectDetailModal';
import { UploadVideoModal } from './components/UploadVideoModal';
import { VideoLightbox } from './components/VideoLightbox';
import { PortfolioProvider, usePortfolio } from './context/PortfolioContext';
import type { SectionId } from './types/portfolio';

const PublicPortfolio: React.FC<{ onOpenAdmin: () => void }> = ({ onOpenAdmin }) => {
  const { state } = usePortfolio();

  const renderSection = (id: SectionId) => {
    switch (id) {
      case 'work':
        return <PortfolioSection key={id} />;
      case 'featured':
        return <FeaturedShowcase key={id} />;
      case 'about':
        return <AboutSection key={id} />;
      case 'services':
        return <ServicesSection key={id} />;
      case 'software':
        return <SoftwareSection key={id} />;
      case 'contact':
        return <ContactSection key={id} />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] relative">
      <Navbar onOpenAdmin={onOpenAdmin} />

      <main>
        <HeroSection />
        {state.sections.filter((s) => s.visible).map((sec) => renderSection(sec.id))}
      </main>

      <FooterSection />
      <WhatsAppFloat />
      <PrivacyPolicyModal />
    </div>
  );
};

const RouterShell: React.FC = () => {
  const [isAdminRoute, setIsAdminRoute] = useState(
    () => window.location.hash.startsWith('#/admin')
  );

  useEffect(() => {
    const syncHash = () => setIsAdminRoute(window.location.hash.startsWith('#/admin'));
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  const openAdmin = () => {
    window.location.hash = '#/admin';
    setIsAdminRoute(true);
    window.scrollTo({ top: 0 });
  };

  const exitAdmin = () => {
    window.location.hash = '';
    setIsAdminRoute(false);
    window.scrollTo({ top: 0 });
  };

  return (
    <>
      {/* Subtle global SVG film grain overlay */}
      <div className="film-grain-overlay" aria-hidden="true" />

      {isAdminRoute ? (
        <AdminStudio onExit={exitAdmin} />
      ) : (
        <PublicPortfolio onOpenAdmin={openAdmin} />
      )}

      {/* Global Overlays accessible from both public portfolio and Admin Studio */}
      <UploadVideoModal />
      <ProjectDetailModal />
      <VideoLightbox />
      <FloatingTextEditor />
    </>
  );
};

export default function App() {
  return (
    <PortfolioProvider>
      <RouterShell />
    </PortfolioProvider>
  );
}
