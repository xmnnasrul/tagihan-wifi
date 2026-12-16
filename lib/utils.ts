import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: ['micro', 'mini', 'label', 'prose'] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });

export function formatRupiah(amount: number) {
  return rupiah.format(amount);
}

const groupedNumber = new Intl.NumberFormat('id-ID');

export function formatAmountInput(value: string) {
  const digits = value.replace(/\D/g, '');
  return digits ? groupedNumber.format(Number(digits)) : '';
}
