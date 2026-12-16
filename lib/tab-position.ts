import { motionValue } from 'framer-motion';

export const tabPosition = motionValue(0);

export function tabDistance(position: number, index: number, count: number) {
  const distance = Math.abs(position - index) % count;
  return Math.min(distance, count - distance);
}
