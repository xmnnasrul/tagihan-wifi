'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import { CustomerCard } from '@/components/CustomerCard';
import { ArrowLeft, Loader2, Search } from 'lucide-react';
import { getBillingPaidAmount, getBillingTotalDue } from '@/lib/billing-amounts';
import { MONTH_NAMES as months } from '@/lib/months';
import type { PaymentStatus } from '@/lib/models/Billing';

interface BillingListItem {
  _id: string; customerId: string; customerName: string; address: string;
  month: string; year: number; status: PaymentStatus; totalDue: number;
  packagePrice: number; carriedAmount: number; paidAmount: number; installmentAmount: number;
  paymentHistory?: Array<{ amount: number; method?: string; status?: string }>;
  packageId?: { name: string; price: number; speed: string; color?: string } | null;
}

function getMethodAmount(billing: BillingListItem, method: 'TF' | 'Cash') {
  if (billing.paymentHistory?.length) {
    return billing.paymentHistory.reduce((total, payment) =>
      (payment.method || payment.status) === method ? total + payment.amount : total, 0);
  }
  return billing.status === method ? getBillingPaidAmount(billing) : 0;
}

const Signal = () => (
  <svg viewBox="0 0 640 640" className="ledger-signal" aria-hidden="true" focusable="false">
    <circle cx="0" cy="640" r="540" className="ledger-arc ledger-arc-far" />
    <circle cx="0" cy="640" r="420" className="ledger-arc ledger-arc-soft" />
    <circle cx="0" cy="640" r="300" className="ledger-arc" />
  </svg>
);

export default function BillingListPage() {
  const params = useParams<{ type: string }>();
  const searchParams = useSearchParams();
  const monthlyRecapTitles: Record<string, string> = {
    pelanggan: 'Daftar Pelanggan',
    'total-tagihan': 'Target Pendapatan',
    'total-dibayar': 'Uang Terkumpul',
    transfer: 'Pembayaran Transfer',
    tunai: 'Pembayaran Tunai',
    'sisa-tagihan': 'Belum Bayar (Piutang)',
    'pelanggan-belum-bayar': 'Belum Lunas',
  };
  
  const type = params.type;
  const currentMonth = new Intl.DateTimeFormat('id-ID', { month: 'long' }).format(new Date());
  const requestedMonth = searchParams.get('month');
  const requestedYear = searchParams.get('year');
  const month = requestedMonth && months.includes(requestedMonth) ? requestedMonth : currentMonth;
  const year = requestedYear && /^\d{4}$/.test(requestedYear) ? requestedYear : String(new Date().getFullYear());
  
  const [billings, setBillings] = useState<BillingListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    let isCurrentRequest = true;
    async function fetchBillings() {
      setLoading(true);
      setError('');
      try {
        const query = new URLSearchParams({ month, year, activeOnly: 'true' });
        const response = await fetch(`/api/billings?${query.toString()}`);
        const data = await response.json();
        if (!response.ok || !Array.isArray(data)) throw new Error(data.error || 'Gagal mengambil data');

        const filtered = (data as BillingListItem[]).filter((billing) => {
          if (type === 'belum-bayar') return billing.status === 'Belum Bayar';
          if (type === 'transfer') return getMethodAmount(billing, 'TF') > 0;
          if (type === 'tunai') return getMethodAmount(billing, 'Cash') > 0;
          if (type === 'total-dibayar') return getBillingPaidAmount(billing) > 0;
          if (type === 'sisa-tagihan' || type === 'pelanggan-belum-bayar') return getBillingPaidAmount(billing) < getBillingTotalDue(billing);
          return true;
        });
        if (isCurrentRequest) setBillings(filtered);
      } catch (err) {
        if (isCurrentRequest) setError(err instanceof Error ? err.message : 'Gagal mengambil data');
      } finally {
        if (isCurrentRequest) setLoading(false);
      }
    }
    void fetchBillings();
    return () => { isCurrentRequest = false; };
  }, [type, month, year]);

  const filteredBillings = useMemo(() => {
    if (!searchQuery) return billings;
    const q = searchQuery.toLowerCase();
    return billings.filter(b => b.customerName.toLowerCase().includes(q) || b.address?.toLowerCase().includes(q));
  }, [billings, searchQuery]);

// formatRupiah kept for type compatibility if needed
// no unused formatRupiah needed

  const title = monthlyRecapTitles[type as string] || 'Daftar Pelanggan';

  return (
    <div className="ledger-page min-h-dvh theme-transition">
      <div className="ledger-grain" aria-hidden="true" />
      <div className="ledger-rules" aria-hidden="true" />
      <Signal />

      <main className="relative z-10 mx-auto flex max-w-[520px] flex-col p-5 pb-24">
        <header className="ledger-reveal pt-8" style={{ '--ledger-delay': '0s' } as any}>
          <Link href="/monthly-recap" className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest opacity-40 hover:opacity-100 transition-opacity">
            <ArrowLeft aria-hidden="true" className="h-3 w-3" /> Kembali ke Rekap
          </Link>
          <h1 className="ledger-title mt-4 text-[clamp(2rem,8vw,2.6rem)] font-medium leading-[0.98] tracking-[-0.045em]">
            {title}
          </h1>
          <p className="mt-2 text-sm opacity-60">Periode {month} {year}</p>

          <div className="mt-8 relative">
            <Search aria-hidden="true" className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 opacity-30" />
            <input
              type="text"
              aria-label="Cari nama atau alamat"
              placeholder="Cari nama atau alamat..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="ledger-field pl-11"
            />
          </div>
        </header>

        <section className="ledger-reveal mt-8" style={{ '--ledger-delay': '.12s' } as any}>
          {loading ? (
            <div role="status" className="flex flex-col items-center justify-center py-12 text-sm opacity-40">
              <Loader2 aria-hidden="true" className="h-6 w-6 animate-spin" />
              <p className="mt-4">Memuat daftar...</p>
            </div>
          ) : error ? (
            <div role="alert" className="rounded-2xl bg-[var(--ll-error-bg)] p-6 text-center text-[var(--ll-error-ink)]">
              <p className="text-sm font-medium">{error}</p>
            </div>
          ) : filteredBillings.length === 0 ? (
            <div className="py-12 text-center opacity-40">
              <p className="text-sm">Tidak ada data ditemukan.</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {filteredBillings.map((billing, i) => {
                const totalDue = getBillingTotalDue(billing);
                const paidAmount = getBillingPaidAmount(billing);
                const isPaid = paidAmount >= totalDue && totalDue > 0;
                
                const statusLabel = isPaid ? 'Lunas' : billing.status === 'Nyicil' ? 'Nyicil' : 'Belum Lunas';
                const statusClassName = isPaid
                  ? 'bg-emerald-500/10 text-emerald-500 dark:bg-emerald-500/20'
                  : billing.status === 'Nyicil'
                    ? 'bg-amber-500/10 text-amber-500 dark:bg-amber-500/20'
                    : 'bg-red-500/10 text-red-500 dark:bg-red-500/20';

                return (
                  <motion.li
                    key={billing._id}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                  >
                    <CustomerCard
                      customer={{
                        _id: billing.customerId,
                        name: billing.customerName,
                        address: billing.address,
                        packageId: billing.packageId ?? null,
                      }}
                      href={`/customers/${billing.customerId}?name=${encodeURIComponent(billing.customerName)}`}
                      status={{
                        label: statusLabel,
                        className: statusClassName,
                      }}
                    />
                  </motion.li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
