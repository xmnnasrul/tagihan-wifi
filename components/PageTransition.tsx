'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useDragControls, useReducedMotion } from 'framer-motion';
import { usePathname, useRouter } from 'next/navigation';

// Order matches the mobile bottom nav.
const TABS = ['/dashboard', '/customers/all', '/collector', '/arrears'];
const SWIPE_DISTANCE = 56;
const SWIPE_VELOCITY = 350;
const DRAG_RANGE = 240;
const MOBILE_QUERY = '(max-width: 959px)';

// Range/colour/file inputs use horizontal drags themselves, and a focused text field owns the caret and selection.
const SWIPE_BLOCKING = 'textarea, select, [contenteditable="true"], input[type="range"], input[type="color"], input[type="file"], input[type="checkbox"], input[type="radio"], [data-swipe-ignore]';

function startsInHorizontalScroller(target: EventTarget | null): boolean {
  let element = target instanceof Element ? target : null;
  const active = target instanceof Element ? target.ownerDocument.activeElement : null;
  for (let depth = 0; element && depth < 8; depth += 1, element = element.parentElement) {
    if (element.matches(SWIPE_BLOCKING)) return true;
    if (element.matches('input') && element === active) return true;
    const style = getComputedStyle(element);
    if ((style.overflowX === 'auto' || style.overflowX === 'scroll') && element.scrollWidth > element.clientWidth) {
      return true;
    }
  }
  return false;
}

export default function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const dragControls = useDragControls();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [isMobile, setIsMobile] = useState(false);
  // A drag that ends over a link still fires its click, which would open the link instead of just swiping.
  const suppressClick = useRef(false);
  const suppressTimer = useRef<number | null>(null);
  const prevPath = useRef(pathname);

  useEffect(() => {
    const query = window.matchMedia(MOBILE_QUERY);
    const sync = () => setIsMobile(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  const tabIndex = TABS.indexOf(pathname);
  const swipable = isMobile && tabIndex >= 0;

  useEffect(() => {
    if (!swipable) return;
    TABS.forEach((tab) => router.prefetch(tab));
  }, [swipable, router]);

  // Native link/image dragging would steal the horizontal gesture.
  useEffect(() => {
    const element = wrapperRef.current;
    if (!element || !swipable) return;
    const blockNativeDrag = (event: DragEvent) => event.preventDefault();
    element.addEventListener('dragstart', blockNativeDrag, true);
    return () => element.removeEventListener('dragstart', blockNativeDrag, true);
  }, [swipable]);

  // Derived before the ref is updated, so the incoming page knows the swap direction.
  const prevIndex = TABS.indexOf(prevPath.current);
  const direction = prevIndex >= 0 && tabIndex >= 0 ? Math.sign(tabIndex - prevIndex) : 0;
  useEffect(() => {
    prevPath.current = pathname;
  }, [pathname]);

  return (
    <motion.div
      ref={wrapperRef}
      drag={swipable ? 'x' : false}
      dragListener={false}
      dragControls={dragControls}
      dragConstraints={{
        left: tabIndex < TABS.length - 1 ? -DRAG_RANGE : 0,
        right: tabIndex > 0 ? DRAG_RANGE : 0,
      }}
      dragElastic={0.12}
      dragMomentum={false}
      dragSnapToOrigin
      dragTransition={{ bounceStiffness: 500, bounceDamping: 45 }}
      onPointerDownCapture={(event) => {
        if (!swipable || startsInHorizontalScroller(event.target)) return;
        dragControls.start(event);
      }}
      onClickCapture={(event) => {
        if (!suppressClick.current) return;
        suppressClick.current = false;
        event.preventDefault();
        event.stopPropagation();
      }}
      onDragEnd={(_, info) => {
        if (Math.abs(info.offset.x) > 8 || Math.abs(info.offset.y) > 8) {
          suppressClick.current = true;
          if (suppressTimer.current !== null) window.clearTimeout(suppressTimer.current);
          suppressTimer.current = window.setTimeout(() => {
            suppressClick.current = false;
          }, 400);
        }
        const step =
          info.offset.x < -SWIPE_DISTANCE || info.velocity.x < -SWIPE_VELOCITY
            ? 1
            : info.offset.x > SWIPE_DISTANCE || info.velocity.x > SWIPE_VELOCITY
              ? -1
              : 0;
        const next = tabIndex + step;
        if (step !== 0 && next >= 0 && next < TABS.length) router.push(TABS[next]);
      }}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={pathname}
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: prefersReducedMotion ? 1 : 0 }}
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className={isMobile && direction !== 0 ? (direction > 0 ? 'swap-in-from-right' : 'swap-in-from-left') : undefined}>
            {children}
          </div>
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}
