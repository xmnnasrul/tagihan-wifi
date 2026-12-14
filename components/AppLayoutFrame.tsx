import { headers } from 'next/headers';

import BackToTop from '@/components/BackToTop';
import { LedgerBackdrop } from '@/components/LedgerPage';
import NavSidebar from '@/components/NavSidebar';
import PageTransition from '@/components/PageTransition';
import { isMobileRequestHeaders } from '@/lib/mobile';

export default async function AppLayoutFrame({ children }: { children: React.ReactNode }) {
  const isMobile = isMobileRequestHeaders(await headers());
  return (
    <div className="ledger-chrome min-h-dvh bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-background focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-foreground focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-ring"
      >
        Langsung ke konten
      </a>
      <NavSidebar />
      <main id="main-content" tabIndex={-1} className="min-w-0 overflow-x-clip bg-[hsl(var(--chrome))] pb-[calc(5rem+env(safe-area-inset-bottom))] pt-14 min-[60rem]:min-h-dvh min-[60rem]:pb-2 min-[60rem]:pt-20 focus:outline-none">
        <div className="app-page relative mx-auto w-full min-w-0 max-w-[1800px] bg-background min-[60rem]:min-h-[calc(100dvh-5rem)] min-[60rem]:rounded-panel min-[60rem]:border min-[60rem]:border-border min-[60rem]:bg-card">
          <div aria-hidden="true" className="ledger-ground">
            <LedgerBackdrop />
          </div>
          <PageTransition mobile={isMobile}>{children}</PageTransition>
        </div>
      </main>
      <BackToTop />
    </div>
  );
}
