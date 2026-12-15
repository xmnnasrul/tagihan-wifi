'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { usePathname } from 'next/navigation';

// On mobile the four tab routes render one carousel page, so they share a key:
// switching tabs is animated by the carousel, not by a page fade.
const TABS = ['/dashboard', '/customers/all', '/collector', '/arrears'];

export default function PageTransition({ children, mobile }: { children: React.ReactNode; mobile: boolean }) {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const transitionKey = mobile && TABS.includes(pathname) ? 'tabs' : pathname;

  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.div
        key={transitionKey}
        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
