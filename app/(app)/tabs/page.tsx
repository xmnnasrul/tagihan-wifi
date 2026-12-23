'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useTransform } from 'framer-motion';
import { usePathname, useRouter } from 'next/navigation';

import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from '@/components/ui/carousel';
import { tabDistance, tabPosition } from '@/lib/tab-position';
import ArrearsPage from '../arrears/page';
import CollectorPage from '../collector/page';
import AllCustomersPage from '../customers/all/page';
import DashboardPage from '../dashboard/page';

const TABS = [
  { path: '/dashboard', Page: DashboardPage },
  { path: '/customers/all', Page: AllCustomersPage },
  { path: '/collector', Page: CollectorPage },
  { path: '/arrears', Page: ArrearsPage },
];

const positionToIndex = (position: number) => ((Math.round(position) % TABS.length) + TABS.length) % TABS.length;

function TabPane({ index, children }: { index: number; children: React.ReactNode }) {
  const distance = useTransform(tabPosition, (position) => Math.min(1, tabDistance(position, index, TABS.length)));
  const opacity = useTransform(distance, [0, 1], [1, 0.6]);
  const scale = useTransform(distance, [0, 1], [1, 0.97]);
  // tabPosition lives outside React, so its value can differ between server HTML and the client's first render.
  const [isHydrated, setIsHydrated] = useState(false);
  useEffect(() => setIsHydrated(true), []);

  return (
    <motion.div data-tab-depth="true" style={isHydrated ? { opacity, scale } : undefined} className="h-full">
      {children}
    </motion.div>
  );
}

export default function TabsPage() {
  const pathname = usePathname();
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [api, setApi] = useState<CarouselApi>();
  const urlIndex = TABS.findIndex((tab) => tab.path === pathname);
  const activeIndex = urlIndex === -1 ? 0 : urlIndex;
  const [initialIndex] = useState(activeIndex);
  const pendingTarget = useRef<number | null>(null);

  useEffect(() => {
    if (!api) return;
    const syncPosition = () => {
      const position = api.scrollProgress() * TABS.length;
      tabPosition.set(position);
      if (pendingTarget.current !== null && tabDistance(position, pendingTarget.current, TABS.length) < 0.02) {
        pendingTarget.current = null;
      }
    };
    syncPosition();
    api.on('scroll', syncPosition);
    api.on('reInit', syncPosition);
    return () => {
      api.off('scroll', syncPosition);
      api.off('reInit', syncPosition);
    };
  }, [api]);

  useEffect(() => {
    if (!api || positionToIndex(tabPosition.get()) === activeIndex) return;
    pendingTarget.current = activeIndex;
    api.scrollTo(activeIndex, prefersReducedMotion === true);
  }, [api, activeIndex, prefersReducedMotion]);

  useEffect(() => {
    if (!api) return;
    const syncUrl = () => {
      const current = positionToIndex(tabPosition.get());
      if (pendingTarget.current !== null) {
        const reachedTarget = current === pendingTarget.current;
        pendingTarget.current = null;
        if (reachedTarget) return;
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
      <Carousel setApi={setApi} opts={{ startIndex: initialIndex, loop: true }} className="h-full">
        <CarouselContent className="h-full">
          {TABS.map(({ path, Page }, index) => (
            <CarouselItem key={path} className="tabs-pane">
              <TabPane index={index}>
                <Page />
              </TabPane>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
    </div>
  );
}
