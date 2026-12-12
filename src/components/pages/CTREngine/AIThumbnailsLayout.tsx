// src/components/pages/CTREngine/AIThumbnailsLayout.tsx
// AI Thumbnails layout with sidebar - inspired by CreatorHubNav design

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CTRUsageAccess } from '../../../types/ctr';
import AIThumbnailsSidebar from './components/AIThumbnailsSidebar';
import AIThumbnailsHeader from './components/AIThumbnailsHeader';
import HelpCard from './components/HelpCard';
import { StudioGenerationNotices } from './components/studio/StudioGenerationNotices';
import StudioWelcomeCard from './components/StudioWelcomeCard';
import './styles/aiStudio.css';

// Hook for responsive sidebar visibility
const useIsDesktop = () => {
  const [isDesktop, setIsDesktop] = useState(
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );

  useEffect(() => {
    const handleResize = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return isDesktop;
};

interface AIThumbnailsLayoutProps {
  children: React.ReactNode;
  usageAccess?: CTRUsageAccess | null;
  isLoadingQuota?: boolean;
}

export const AIThumbnailsLayout: React.FC<AIThumbnailsLayoutProps> = ({
  children,
  usageAccess,
  isLoadingQuota,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isNavOpen, setIsNavOpen] = useState(true);
  const isDesktop = useIsDesktop();

  return (
    <div className="ai-studio-shell min-h-screen bg-[#09090B]">
      {/* Mobile app bar / desktop utility bar. The studio brand lives in the rail. */}
      <header className="ai-studio-header fixed top-0 left-0 right-0 z-50 w-full md:left-auto md:w-auto">
        <div className="ai-studio-header-surface bg-black/95 backdrop-blur-md border-b border-white/5 md:bg-transparent md:border-0">
          <div className="px-3 sm:px-4">
            <AIThumbnailsHeader 
              isMobileMenuOpen={mobileMenuOpen}
              onToggleMobileMenu={() => setMobileMenuOpen((prev) => !prev)}
              isNavOpen={isNavOpen}
              onNavToggle={() => setIsNavOpen((prev) => !prev)}
            />
          </div>
        </div>
      </header>

      {/* Sidebar and Main Content */}
      <div className="ai-studio-body flex pt-16 md:pt-0">
        {/* Sidebar - visible on desktop only */}
        {isDesktop && (
          <AIThumbnailsSidebar 
            usageAccess={usageAccess} 
            isLoadingQuota={isLoadingQuota}
            isCollapsed={!isNavOpen}
            onToggle={() => setIsNavOpen((prev) => !prev)}
          />
        )}

        {/* Main area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Mobile navigation drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileMenuOpen(false)}
                className="md:hidden fixed inset-0 bg-black/60 z-40"
              />
              <motion.div
                initial={{ x: -300 }}
                animate={{ x: 0 }}
                exit={{ x: -300 }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                className="md:hidden fixed left-0 top-16 bottom-0 w-[280px] sm:w-72 z-50 overflow-hidden border-r border-white/[0.08]"
              >
                <AIThumbnailsSidebar 
                  usageAccess={usageAccess} 
                  isLoadingQuota={isLoadingQuota}
                  isCollapsed={false}
                  className="h-full"
                  onLinkClick={() => setMobileMenuOpen(false)}
                />
              </motion.div>
            </>
          )}
        </AnimatePresence>

          {/* Content Area - Main + Help Card */}
          <div className="ai-studio-workspace flex-1 flex flex-col px-4 sm:px-6 py-7 sm:py-10 lg:px-10 lg:py-12 overflow-x-hidden">
            {/* Main Content - closer to sidebar */}
            <main className="flex-1 min-w-0 w-full">
              <div className="ai-studio-content max-w-5xl mx-auto">
                {/* A new account from AI Thumbnails: its welcome, in place of base.tube's onboarding. */}
                <StudioWelcomeCard />
                <StudioGenerationNotices />
                {children}
              </div>
            </main>
          </div>
        </div>
      </div>

      {/* Floating helper (does not affect layout flow) */}
      <HelpCard />
      {/* The email gate is mounted once above the routes (StudioFunnelBridge in App):
          signing in replaces this layout, and the gate must survive it. */}
    </div>
  );
};

export default AIThumbnailsLayout;
