'use client';

import { useEffect, useState } from 'react';
import { animate, useMotionValue, useMotionValueEvent, useReducedMotion } from 'framer-motion';

type AnimatedNumberProps = {
  value: number;
  format: (value: number) => string;
};

/** Counts up to `value` instead of snapping, so a freshly loaded figure reads as a live entry. */
export default function AnimatedNumber({ value, format }: AnimatedNumberProps) {
  const prefersReducedMotion = useReducedMotion();
  const motionValue = useMotionValue(0);
  const [display, setDisplay] = useState(0);

  useMotionValueEvent(motionValue, 'change', (latest) => setDisplay(Math.round(latest)));

  useEffect(() => {
    const controls = animate(motionValue, value, {
      duration: prefersReducedMotion ? 0 : 0.9,
      ease: [0.16, 1, 0.3, 1],
    });
    return () => controls.stop();
  }, [motionValue, value, prefersReducedMotion]);

  return <>{format(display)}</>;
}
