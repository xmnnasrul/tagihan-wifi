'use client';

import type { CSSProperties } from 'react';
import Link from 'next/link';
import { ChevronRight, MapPin } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { getPackageColorTextClass } from '@/lib/package-colors.mjs';

export interface CustomerCardData {
  _id: string;
  name: string;
  address: string;
  packageId: { name: string; price: number; speed: string; color?: string } | null;
  createdAt?: string;
  createdBy?: string;
}

interface CustomerCardProps {
  customer: CustomerCardData;
  href: string;
  status?: { label: string; className?: string };
  className?: string;
  style?: CSSProperties;
}

export function CustomerCard({ customer, href, status, className, style }: CustomerCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const createdAt = customer.createdAt
    ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(customer.createdAt))
    : '-';
  const packageDetails = customer.packageId
    ? `${customer.packageId.name} · ${customer.packageId.speed} · ${new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
      }).format(customer.packageId.price)}`
    : 'Belum ada paket';
  const packageTextClass = getPackageColorTextClass(customer.packageId?.color);

  return (
    <motion.div
      whileHover={prefersReducedMotion ? undefined : { y: -2, scale: 1.01 }}
      whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      <Link
        href={href}
        className={`group block overflow-hidden rounded-[22px] border border-border/40 bg-card/60 p-4 shadow-sm backdrop-blur-md transition-all hover:border-primary/40 hover:bg-card/90 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${className ?? ''}`}
        style={style}
      >
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px] bg-primary/10 text-sm font-semibold text-primary shadow-inner dark:bg-primary/20">
            {customer.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-[15px] font-medium tracking-tight text-foreground transition-colors group-hover:text-primary">{customer.name}</p>
              {status && (
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wide ${status.className}`}>
                  {status.label}
                </span>
              )}
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="h-3 w-3 shrink-0 text-primary/60" aria-hidden="true" />
              <span className="truncate">{customer.address || 'Alamat tidak ada'}</span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/30 pt-2.5">
              <p className={`ledger-mono truncate text-[10px] font-medium ${packageTextClass}`}>
                {customer.packageId ? `${customer.packageId.name} · ${customer.packageId.speed} · ${new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(customer.packageId.price)}` : 'Belum ada paket'}
              </p>
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/5 text-primary transition-all group-hover:bg-primary group-hover:text-primary-foreground">
                <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
