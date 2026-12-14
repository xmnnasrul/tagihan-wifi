'use client';

import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { usePathname, useRouter } from 'next/navigation';

import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from '@/components/ui/carousel';
import ArrearsPage from '../arrears/page';
import CollectorPage from '../collector/page';
import AllCustomersPage from '../customers/all/page';
import DashboardPage from '../dashboard/page';

// Order matches the bottom nav and TAB_PATHS in middleware.ts.
const TABS = [
  { path: '/dashboard', Page: DashboardPage },
  { path: '/customers/all', Page: AllCustomersPage },
  { path: '/collector', Page: CollectorPage },
  { path: '/arrears', Page: ArrearsPage },
];

export default function TabsPage() {
  const pathname = usePathname();
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [api, setApi] = useState<CarouselApi>();
  const urlIndex = TABS.findIndex((tab) => tab.path === pathname);
  const activeIndex = urlIndex === -1 ? 0 : urlIndex;
  // Embla only reads startIndex on init, so keep the first one stable across re-renders.
  const [initialIndex] = useState(activeIndex);
  // Snap the URL-driven scroll is heading to. Its settle must not write the URL back.
  const pendingTarget = useRef<number | null>(null);

  // URL -> carousel: bottom nav, back/forward, deep link.
  useEffect(() => {
    if (!api || api.selectedScrollSnap() === activeIndex) return;
    pendingTarget.current = activeIndex;
    api.scrollTo(activeIndex, prefersReducedMotion === true);
  }, [api, activeIndex, prefersReducedMotion]);

  // Carousel -> URL once the swipe settles.
  useEffect(() => {
    if (!api) return;
    const syncUrl = () => {
      const current = api.selectedScrollSnap();
      if (pendingTarget.current !== null) {
        if (current === pendingTarget.current) pendingTarget.current = null;
        return;
      }
      const next = TABS[current]?.path;
      if (next && next !== window.location.pathname) router.replace(next, { scroll: false });
    };
    api.on('settle', syncUrl);
    return () => {
      api.off('settle', syncUrl);
    };
  }, [api, router]);

  return (
    <div data-tabs-page="true" className="h-full">
      <Carousel setApi={setApi} opts={{ startIndex: initialIndex }} className="h-full">
        <CarouselContent className="h-full">
          {TABS.map(({ path, Page }) => (
            <CarouselItem key={path} className="tabs-pane">
              <Page />
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
    </div>
  );
}
