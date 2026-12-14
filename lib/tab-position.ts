import { motionValue } from 'framer-motion';

// Continuous position of the tab carousel in slide units (0 = first tab, 1 = second, ...).
// With looping the value wraps, so it can sit outside [0, count) - e.g. 3.9 or -0.1.
// The tabs page writes it while the carousel scrolls; the bottom nav reads it
// so its highlight travels with the page under the finger.
export const tabPosition = motionValue(0);

// Shortest distance between the carousel position and a tab index, wrapping at both ends.
export function tabDistance(position: number, index: number, count: number) {
  const distance = Math.abs(position - index) % count;
  return Math.min(distance, count - distance);
}
