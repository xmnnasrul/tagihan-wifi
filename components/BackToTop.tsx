'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowUp } from 'lucide-react';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';

const SCROLL_THRESHOLD = 360;
const RADIUS = 20;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function BackToTop() {
  const prefersReducedMotion = useReducedMotion();
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  // On mobile the tab panes scroll instead of the window, so remember which
  // element actually scrolled: the click and the progress ring follow it.
  const scrollTarget = useRef<HTMLElement | null>(null);
  const rawProgress = useMotionValue(0);
  const progress = useSpring(rawProgress, { stiffness: 220, damping: 32, restDelta: 0.001 });
  const dashOffset = useTransform(progress, [0, 1], [CIRCUMFERENCE, 0]);

  useEffect(() => {
    const handleScroll = (event: Event) => {
      const pane = event.target instanceof HTMLElement && event.target.matches('.tabs-pane') ? event.target : null;
      scrollTarget.current = pane;
      const top = pane ? pane.scrollTop : window.scrollY;
      const max = pane ? pane.scrollHeight - pane.clientHeight : document.documentElement.scrollHeight - window.innerHeight;
      rawProgress.set(max > 0 ? Math.min(1, top / max) : 0);
      setVisible(top > SCROLL_THRESHOLD);
    };
    // Scroll events don't bubble, so listen in the capture phase to also catch
    // the mobile tab panes.
    document.addEventListener('scroll', handleScroll, { capture: true, passive: true });
    return () => document.removeEventListener('scroll', handleScroll, { capture: true });
  }, [rawProgress]);

  // A tab swipe shows a fresh pane at its top: drop the previous pane's state.
  useEffect(() => {
    scrollTarget.current = null;
    rawProgress.set(0);
    setVisible(false);
  }, [pathname, rawProgress]);

  const handleClick = () => {
    const behavior = prefersReducedMotion ? 'auto' : 'smooth';
    if (scrollTarget.current) scrollTarget.current.scrollTo({ top: 0, behavior });
    else window.scrollTo({ top: 0, behavior });
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          aria-label="Kembali ke atas"
          title="Kembali ke atas"
          onClick={handleClick}
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.8, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.8, y: 14 }}
          transition={prefersReducedMotion
            ? { duration: 0.15, ease: 'easeOut' }
            : { type: 'spring', stiffness: 520, damping: 32, mass: 0.7 }}
          whileTap={prefersReducedMotion ? undefined : { scale: 0.9 }}
          className="fixed bottom-[calc(5.75rem+env(safe-area-inset-bottom))] right-3 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-background/90 text-primary shadow-lg backdrop-blur-md transition-colors hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background min-[60rem]:hidden"
        >
          <svg aria-hidden="true" viewBox="0 0 44 44" className="pointer-events-none absolute inset-0 -rotate-90 text-border" fill="none">
            <circle cx="22" cy="22" r={RADIUS} stroke="currentColor" strokeWidth="2" opacity="0.7" />
            <motion.circle
              cx="22"
              cy="22"
              r={RADIUS}
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              style={{ strokeDashoffset: dashOffset }}
              className="text-primary"
            />
          </svg>
          <ArrowUp className="relative h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
