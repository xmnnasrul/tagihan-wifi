'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  Loader2,
  MapPin,
  Search,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/responsive-dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useCurrentUser } from '@/components/CurrentUserProvider';
import { getArrearsPeriodIndex } from '@/lib/arrears-periods';
import {
  buildArrearsView,
  formatArrearsPercent,
  sortArrearsCustomers,
  type ArrearsCustomerInput,
  type ArrearsPeriodSlice,
  type ArrearsSortDirection,
  type ArrearsSortKey,
  type ArrearsStatusFilter,
} from '@/lib/arrears-summary';
import { API_CACHE_TTL, cachedFetch, hasCachedFetch, invalidateApiCache, peekCachedJson } from '@/lib/api-cache.mjs';
import { useApiCacheSubscription } from '@/hooks/use-api-cache-subscription';
import { formatAmountInput, formatRupiah } from '@/lib/utils';
import LedgerPage, { LedgerPageIntro } from '@/components/LedgerPage';

const sortLabels: Record<ArrearsSortKey, string> = {
  name: 'nama pelanggan',
  age: 'umur tunggakan',
  amount: 'sisa tagihan',
};

function PeriodList({ periods }: { periods: ArrearsPeriodSlice[] }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {periods.map((period) => (
        <li
          key={`${period.year}-${period.month}`}
          className="rounded-card border border-[var(--ll-line)] bg-[var(--ll-field)] px-3.5 py-3 transition-colors hover:bg-[var(--ll-field-active)]"
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-medium text-[var(--ll-ink)]">{period.month} {period.year}</span>
            <span className="text-xs font-semibold tabular-nums text-[var(--ll-ink)]">Sisa {formatRupiah(period.outstandingAmount)}</span>
          </div>
          <p className="mt-1 text-mini leading-4 text-[var(--ll-muted)]">
            Tagihan {formatRupiah(period.billedAmount)} · dibayar {formatRupiah(period.paidAmount)} · <span className="font-medium text-[var(--ll-ink)]">{period.status}</span>
          </p>
        </li>
      ))}
    </ul>
  );
}

function SummarySkeleton() {
  return (
    <div className="grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]" aria-hidden="true">
      <div className="space-y-3 p-4 sm:p-6 lg:p-7">
        <div className="h-4 w-28 rounded-sm bg-[var(--ll-muted)]/20 motion-safe:animate-pulse" />
        <div className="h-10 w-56 max-w-full rounded-sm bg-[var(--ll-muted)]/20 motion-safe:animate-pulse" />
        <div className="h-3 w-44 max-w-full rounded-sm bg-[var(--ll-muted)]/15 motion-safe:animate-pulse" />
        <div className="h-3 w-72 max-w-full rounded-sm bg-[var(--ll-muted)]/10 motion-safe:animate-pulse" />
      </div>
      <div className="space-y-5 border-t border-[var(--ll-line)] p-4 sm:p-6 lg:border-l lg:border-t-0 lg:p-7">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="h-3 w-16 rounded-sm bg-[var(--ll-muted)]/20 motion-safe:animate-pulse" />
              <div className="h-3 w-20 rounded-sm bg-[var(--ll-muted)]/20 motion-safe:animate-pulse" />
            </div>
            <div className="h-1.5 rounded-full bg-[var(--ll-muted)]/20 motion-safe:animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ArrearsPage() {
  const [report, setReport] = useState<ArrearsCustomerInput[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [monthFilter, setMonthFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<ArrearsStatusFilter>('all');
  const [sortKey, setSortKey] = useState<ArrearsSortKey>('age');
  const [sortDirection, setSortDirection] = useState<ArrearsSortDirection>('desc');
  const [hasSorted, setHasSorted] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [paymentCustomer, setPaymentCustomer] = useState<ArrearsCustomerInput | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'TF'>('Cash');
  const [paymentNote, setPaymentNote] = useState('');
  const [savingPayment, setSavingPayment] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const currentUser = useCurrentUser();
  const canRecordPayment = currentUser?.roles.some((role) => role === 'admin' || role === 'superadmin') ?? false;

  useApiCacheSubscription('/api/arrears', (json) => {
    if (Array.isArray(json)) setReport(json as ArrearsCustomerInput[]);
  });

  useEffect(() => {
    let isCurrentRequest = true;
    async function fetchReport() {
      if (!hasCachedFetch('/api/arrears')) setLoading(true);
      setError('');
      const peeked = peekCachedJson('/api/arrears');
      try {
        const response = await cachedFetch('/api/arrears', API_CACHE_TTL.SHORT_MS);
        const data = await response.json();
        if (!response.ok || !Array.isArray(data)) {
          throw new Error(data.error || 'Gagal memuat laporan tunggakan');
        }
        if (isCurrentRequest && (!peeked || JSON.stringify(data) !== JSON.stringify(peeked))) {
          setReport(data);
        }
      } catch (fetchError) {
        if (isCurrentRequest) setError(fetchError instanceof Error ? fetchError.message : 'Gagal memuat laporan tunggakan');
      } finally {
        if (isCurrentRequest) setLoading(false);
      }
    }
    void fetchReport();
    return () => {
      isCurrentRequest = false;
    };
  }, [reloadKey]);

  const monthCutoff = useMemo(() => {
    if (monthFilter === 'all') return null;
    const [yearText, month] = monthFilter.split('-', 2);
    const year = Number(yearText);
    return Number.isInteger(year) && month ? { year, month } : null;
  }, [monthFilter]);

  const monthOptions = useMemo(() => {
    const periods = new Map<string, ArrearsPeriodSlice>();
    report.forEach((customer) => customer.outstandingPeriods.forEach((period) => {
      periods.set(`${period.year}-${period.month}`, period);
    }));

    return Array.from(periods.values())
      .sort((a, b) => (getArrearsPeriodIndex(b) ?? 0) - (getArrearsPeriodIndex(a) ?? 0))
      .map((period) => ({ value: `${period.year}-${period.month}`, label: `${period.month} ${period.year}` }));
  }, [report]);

  const baseView = useMemo(
    () => buildArrearsView(report, { cutoff: monthCutoff, status: statusFilter }),
    [report, monthCutoff, statusFilter],
  );

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('id-ID');
    if (!q) return baseView.customers;
    return baseView.customers.filter(
      (c) => c.customerName.toLocaleLowerCase('id-ID').includes(q) || (c.address || '').toLocaleLowerCase('id-ID').includes(q)
    );
  }, [baseView.customers, searchQuery]);

  const view = useMemo(() => {
    const totalOutstanding = filteredCustomers.reduce((sum, c) => sum + c.totalOutstanding, 0);
    const periodCount = filteredCustomers.reduce((sum, c) => sum + c.outstandingPeriods.length, 0);
    return {
      ...baseView,
      customers: filteredCustomers,
      totalOutstanding,
      periodCount,
    };
  }, [baseView, filteredCustomers]);

  const sortedCustomers = useMemo(
    () => sortArrearsCustomers(view.customers, sortKey, sortDirection),
    [view.customers, sortKey, sortDirection],
  );

  const isFiltered = monthFilter !== 'all' || statusFilter !== 'all' || searchQuery.trim() !== '';
  const isInitialLoading = loading && report.length === 0;
  const sortStatus = `Diurutkan berdasarkan ${sortLabels[sortKey]}, ${sortDirection === 'asc' ? 'naik' : 'turun'}.`;

  const earliestPeriod = useMemo(() => {
    const periods = view.customers.flatMap((customer) => customer.outstandingPeriods[0] ?? []);
    return periods.reduce<ArrearsPeriodSlice | null>((earliest, period) => {
      if (!earliest) return period;
      return (getArrearsPeriodIndex(period) ?? 0) < (getArrearsPeriodIndex(earliest) ?? 0) ? period : earliest;
    }, null);
  }, [view.customers]);

  const resetFilters = () => {
    setStatusFilter('all');
    setMonthFilter('all');
    setSearchQuery('');
  };

  const toggleDetails = (customerId: string) => {
    setExpandedId((current) => (current === customerId ? null : customerId));
  };

  const paymentTargetPeriod = paymentCustomer?.outstandingPeriods[paymentCustomer.outstandingPeriods.length - 1] ?? null;

  const openPaymentDialog = (customerId: string) => {
    const fullCustomer = report.find((item) => item.customerId === customerId);
    if (!fullCustomer) return;
    setPaymentCustomer(fullCustomer);
    setPaymentAmount('');
    setPaymentMethod('Cash');
    setPaymentNote('');
  };

  const handlePaymentSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!paymentCustomer || !paymentTargetPeriod || savingPayment) return;

    const amount = Number(paymentAmount.replace(/\D/g, ''));
    if (amount <= 0) {
      toast.error('Nominal pembayaran harus lebih dari 0.');
      return;
    }
    if (amount > paymentCustomer.totalOutstanding) {
      toast.error(`Nominal tidak boleh melebihi sisa tagihan ${formatRupiah(paymentCustomer.totalOutstanding)}.`);
      return;
    }

    setSavingPayment(true);
    try {
      const response = await fetch('/api/billings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: paymentCustomer.customerId,
          month: paymentTargetPeriod.month,
          year: paymentTargetPeriod.year,
          status: paymentMethod,
          method: paymentMethod,
          paidAmount: amount,
          note: paymentNote,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal mencatat pembayaran');
      invalidateApiCache(['/api/billings', '/api/stats', '/api/arrears']);
      toast.success(`Pembayaran ${paymentCustomer.customerName} berhasil dicatat`);
      setPaymentCustomer(null);
      setReloadKey((key) => key + 1);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal mencatat pembayaran');
    } finally {
      setSavingPayment(false);
    }
  };

  return (
    <LedgerPage
      header={
        <p className="ledger-mono flex items-center gap-2 text-[var(--ll-ink)]">
          <ArrowUp aria-hidden="true" className="h-3.5 w-3.5 rotate-180" strokeWidth={2.2} />
          Buku Tunggakan
        </p>
      }
      headerRight={
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[var(--ll-muted)] transition-colors hover:bg-[var(--ll-chip)] hover:text-[var(--ll-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Dashboard
        </Link>
      }
    >
      <LedgerPageIntro
        id="arrears-title"
        title="Tunggakan."
        description="Pantau dan telusuri sisa tagihan pelanggan WiFi secara presisi per periode lapangan."
        breadcrumb={['Pelanggan', 'Umur Tagihan', 'Sisa']}
      />

        <section className="ledger-sheet mt-auto rounded-t-sheet px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-6 sm:px-8 md:my-4 md:rounded-sheet md:pb-8">
          <div className="space-y-6">
            {!error && (isInitialLoading || view.customers.length > 0) && (
              <div
                aria-label="Ringkasan tunggakan"
                aria-busy={isInitialLoading}
                className="overflow-hidden rounded-panel border border-[var(--ll-line)] bg-[var(--ll-field)]"
              >
                {isInitialLoading ? (
                  <SummarySkeleton />
                ) : (
                  <div className="grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
                    <div className="p-5 sm:p-6">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--ll-muted)]">Sisa tunggakan aktif</h2>
                        {isFiltered && <span className="text-mini text-[var(--ll-muted)]">Mengikuti filter</span>}
                      </div>
                      <p className="mt-1.5 break-words text-3xl font-semibold leading-none tracking-tight tabular-nums text-[var(--ll-ink)] sm:text-4xl">
                        {formatRupiah(view.totalOutstanding)}
                      </p>
                      <p className="mt-2 text-sm text-[var(--ll-muted)]">
                        {view.customers.length} pelanggan · {view.periodCount} periode belum lunas
                      </p>
                      <div className="mt-4 border-t border-[var(--ll-line)] pt-3">
                        <p className="text-xs text-[var(--ll-muted)]">Tunggakan tertua</p>
                        <p className="mt-0.5 text-sm font-medium text-[var(--ll-ink)]">
                          {earliestPeriod ? `${earliestPeriod.month} ${earliestPeriod.year}` : '—'}
                        </p>
                      </div>
                    </div>

                    <div className="border-t border-[var(--ll-line)] p-5 sm:p-6 lg:border-l lg:border-t-0">
                      <div className="flex items-baseline justify-between gap-3">
                        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--ll-muted)]">Umur tunggakan</h2>
                        <span className="text-xs text-[var(--ll-muted)]">Porsi sisa</span>
                      </div>
                      <ul className="mt-3.5 space-y-3.5">
                        {view.buckets.map((bucket) => {
                          const isOlder = bucket.key === '3+' && bucket.customerCount > 0;
                          return (
                            <li key={bucket.key}>
                              <div className="flex items-baseline justify-between gap-3">
                                <span className={`text-xs font-medium ${isOlder ? 'text-destructive font-semibold' : 'text-[var(--ll-ink)]'}`}>{bucket.label}</span>
                                <span className="text-xs tabular-nums text-[var(--ll-muted)]">{bucket.customerCount} pelanggan</span>
                              </div>
                              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--ll-line)]">
                                <motion.div
                                  className={`h-full origin-left rounded-full ${isOlder ? 'bg-destructive' : 'bg-[var(--ll-accent)]'}`}
                                  initial={prefersReducedMotion ? false : { scaleX: 0 }}
                                  animate={{ scaleX: bucket.share }}
                                  transition={{ duration: prefersReducedMotion ? 0 : 0.5, ease: 'easeOut' }}
                                />
                              </div>
                              <div className="mt-1 flex items-baseline justify-between gap-3 text-mini tabular-nums text-[var(--ll-muted)]">
                                <span>{formatRupiah(bucket.totalOutstanding)}</span>
                                <span>{formatArrearsPercent(bucket)}</span>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="sticky top-2 z-20 space-y-3 rounded-panel border border-[var(--ll-line)] bg-[var(--ll-sheet)] p-3 shadow-xl backdrop-blur-xl">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="relative sm:col-span-1">
                  <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ll-placeholder)]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama / alamat..."
                    aria-label="Cari pelanggan berdasarkan nama atau alamat"
                    className="ledger-field ledger-field-with-icon ledger-field-sm w-full font-medium"
                    autoComplete="off"
                    spellCheck={false}
                  />
                </div>
                <div className="sm:col-span-1">
                  <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as ArrearsStatusFilter)}>
                    <SelectTrigger aria-label="Status tunggakan" className="h-11 w-full rounded-field border-0 bg-[var(--ll-field)] px-3.5 text-sm font-medium text-[var(--ll-ink)] hover:bg-[var(--ll-field-active)] focus:ring-2 focus:ring-inset focus:ring-[var(--ll-accent)] focus:ring-offset-0">
                      <SelectValue placeholder="Semua status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" className="py-2 pl-8 pr-3 text-sm font-medium focus:bg-[var(--ll-accent)] focus:text-[var(--ll-cta-ink)] data-[highlighted]:bg-[var(--ll-accent)] data-[highlighted]:text-[var(--ll-cta-ink)]">Semua status</SelectItem>
                      <SelectItem value="Belum Bayar" className="py-2 pl-8 pr-3 text-sm font-medium focus:bg-[var(--ll-accent)] focus:text-[var(--ll-cta-ink)] data-[highlighted]:bg-[var(--ll-accent)] data-[highlighted]:text-[var(--ll-cta-ink)]">Belum Bayar</SelectItem>
                      <SelectItem value="Nyicil" className="py-2 pl-8 pr-3 text-sm font-medium focus:bg-[var(--ll-accent)] focus:text-[var(--ll-cta-ink)] data-[highlighted]:bg-[var(--ll-accent)] data-[highlighted]:text-[var(--ll-cta-ink)]">Nyicil</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="sm:col-span-1">
                  <Select value={monthFilter} onValueChange={setMonthFilter}>
                    <SelectTrigger aria-label="Sampai bulan" className="h-11 w-full rounded-field border-0 bg-[var(--ll-field)] px-3.5 text-sm font-medium text-[var(--ll-ink)] hover:bg-[var(--ll-field-active)] focus:ring-2 focus:ring-inset focus:ring-[var(--ll-accent)] focus:ring-offset-0">
                      <SelectValue placeholder="Semua bulan" />
                    </SelectTrigger>
                    <SelectContent className="max-h-60">
                      <SelectItem value="all" className="py-2 pl-8 pr-3 text-sm font-medium focus:bg-[var(--ll-accent)] focus:text-[var(--ll-cta-ink)] data-[highlighted]:bg-[var(--ll-accent)] data-[highlighted]:text-[var(--ll-cta-ink)]">Semua bulan</SelectItem>
                      {monthOptions.map((month) => (
                        <SelectItem key={month.value} value={month.value} className="py-2 pl-8 pr-3 text-sm font-medium focus:bg-[var(--ll-accent)] focus:text-[var(--ll-cta-ink)] data-[highlighted]:bg-[var(--ll-accent)] data-[highlighted]:text-[var(--ll-cta-ink)]">{month.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {isFiltered && (
                <div className="flex items-center justify-between pt-1">
                  <p className="text-xs text-[var(--ll-muted)]">Menampilkan hasil filter aktif</p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[var(--ll-muted)] transition-colors hover:bg-[var(--ll-chip)] hover:text-[var(--ll-ink)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reset filter
                  </button>
                </div>
              )}
            </div>

            <section aria-labelledby="arrears-list-heading" aria-busy={loading} className="space-y-3">
              <div className="flex items-baseline justify-between gap-3 border-b border-[var(--ll-line)] pb-3">
                <h2 id="arrears-list-heading" className="text-sm font-semibold uppercase tracking-wider text-[var(--ll-ink)]">
                  Pelanggan menunggak ({view.customers.length})
                </h2>
                {!loading && !error && sortedCustomers.length > 0 && (
                  <div className="hidden sm:block">
                    <Select
                      value={`${sortKey}:${sortDirection}`}
                      onValueChange={(value) => {
                        const [key, direction] = value.split(':');
                        setSortKey(key as ArrearsSortKey);
                        setSortDirection(direction as ArrearsSortDirection);
                        setHasSorted(true);
                      }}
                    >
                      <SelectTrigger aria-label="Urutkan daftar pelanggan" className="h-9 border-none bg-transparent px-2 text-xs font-medium text-[var(--ll-muted)] shadow-none hover:text-[var(--ll-ink)]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="age:desc" className="focus:bg-[var(--ll-chip)] focus:text-[var(--ll-ink)]">Terlama</SelectItem>
                        <SelectItem value="age:asc" className="focus:bg-[var(--ll-chip)] focus:text-[var(--ll-ink)]">Terbaru</SelectItem>
                        <SelectItem value="amount:desc" className="focus:bg-[var(--ll-chip)] focus:text-[var(--ll-ink)]">Sisa terbesar</SelectItem>
                        <SelectItem value="amount:asc" className="focus:bg-[var(--ll-chip)] focus:text-[var(--ll-ink)]">Sisa terkecil</SelectItem>
                        <SelectItem value="name:asc" className="focus:bg-[var(--ll-chip)] focus:text-[var(--ll-ink)]">Nama A-Z</SelectItem>
                        <SelectItem value="name:desc" className="focus:bg-[var(--ll-chip)] focus:text-[var(--ll-ink)]">Nama Z-A</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              <p className="sr-only" role="status">
                {hasSorted ? sortStatus : ''}
              </p>

              {loading ? (
                <div className="space-y-3 py-6" role="status" aria-label="Memuat laporan tunggakan">
                  {Array.from({ length: 4 }, (_, index) => (
                    <div key={index} className="flex items-center justify-between gap-4 rounded-card border border-[var(--ll-line)] bg-[var(--ll-field)]/30 p-4">
                      <div className="space-y-2">
                        <div className="h-4 w-40 rounded bg-[var(--ll-muted)]/20 motion-safe:animate-pulse" />
                        <div className="h-3 w-56 rounded bg-[var(--ll-muted)]/15 motion-safe:animate-pulse" />
                      </div>
                      <div className="h-5 w-24 rounded bg-[var(--ll-muted)]/20 motion-safe:animate-pulse" />
                    </div>
                  ))}
                </div>
              ) : error ? (
                <Alert variant="destructive" className="flex flex-wrap items-center justify-between gap-3">
                  <AlertDescription>{error}</AlertDescription>
                  <Button type="button" variant="outline" size="sm" onClick={() => setReloadKey((key) => key + 1)}>
                    Coba lagi
                  </Button>
                </Alert>
              ) : sortedCustomers.length === 0 ? (
                <div className="rounded-panel border border-dashed border-[var(--ll-line)] px-4 py-12 text-center">
                  <p className="text-sm font-medium text-[var(--ll-ink)]">
                    {report.length === 0 ? 'Tidak ada tagihan yang menunggak.' : 'Tidak ada pelanggan yang cocok dengan pencarian / filter ini.'}
                  </p>
                  <p className="mx-auto mt-1 max-w-sm text-xs text-[var(--ll-muted)]">
                    {report.length === 0 ? 'Semua tagihan pelanggan aktif sudah lunas.' : 'Coba sesuaikan kata kunci pencarian atau reset filter.'}
                  </p>
                  {isFiltered && (
                    <Button type="button" variant="outline" size="sm" className="mt-4" onClick={resetFilters}>
                      Reset filter
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {sortedCustomers.map((customer) => {
                    const oldestPeriod = customer.outstandingPeriods[0];
                    const paidTotal = customer.outstandingPeriods.reduce((sum, period) => sum + period.paidAmount, 0);
                    const isOld = customer.arrearsMonthCount >= 3;
                    const isExpanded = expandedId === customer.customerId;
                    const detailsId = `arrears-detail-${customer.customerId}`;
                    const customerHref = `/customers/${encodeURIComponent(customer.customerId)}?name=${encodeURIComponent(customer.customerName)}`;

                    return (
                      <motion.article
                        key={customer.customerId}
                        initial={false}
                        animate={{ opacity: 1, y: 0 }}
                        className="overflow-hidden rounded-panel border border-[var(--ll-line)] bg-[var(--ll-field)] transition-colors hover:bg-[var(--ll-field)]"
                      >
                        <div className="p-4 sm:p-5">
                          <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0">
                              <Link
                                href={customerHref}
                                className="font-semibold text-[var(--ll-ink)] hover:text-[var(--ll-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
                              >
                                {customer.customerName}
                              </Link>
                              <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--ll-muted)]">
                                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span className="truncate">{customer.address || 'Alamat belum diisi'}</span>
                              </p>
                            </div>
                            <div className="shrink-0 text-right">
                              <p className="text-base font-semibold tabular-nums text-[var(--ll-ink)]">{formatRupiah(customer.totalOutstanding)}</p>
                              {paidTotal > 0 && (
                                <p className="text-mini tabular-nums text-[var(--ll-muted)]">dibayar {formatRupiah(paidTotal)}</p>
                              )}
                            </div>
                          </div>

                          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ll-line)] pt-3">
                            <p className="text-xs text-[var(--ll-muted)]">
                              <span className={`font-semibold ${isOld ? 'text-destructive' : 'text-[var(--ll-ink)]'}`}>
                                {customer.arrearsMonthCount} bulan
                              </span>{' '}
                              · tunggakan sejak {oldestPeriod?.month} {oldestPeriod?.year}
                            </p>
                            <div className="flex items-center gap-2">
                              {canRecordPayment && (
                                <button
                                  type="button"
                                  onClick={() => openPaymentDialog(customer.customerId)}
                                  className="ledger-cta inline-flex h-9 items-center rounded-full px-4 text-xs font-medium"
                                >
                                  Catat
                                </button>
                              )}
                              <button
                                type="button"
                                aria-expanded={isExpanded}
                                aria-controls={detailsId}
                                onClick={() => toggleDetails(customer.customerId)}
                                className="inline-flex h-9 items-center gap-1 rounded-lg px-3 text-xs font-medium text-[var(--ll-muted)] transition-colors hover:bg-[var(--ll-chip)] hover:text-[var(--ll-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
                              >
                                <span>{isExpanded ? 'Sembunyikan Rincian' : 'Rincian Periode'}</span>
                                <ChevronDown
                                  className={`h-3.5 w-3.5 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                                  aria-hidden="true"
                                />
                              </button>
                            </div>
                          </div>
                        </div>

                        <details id={detailsId} open={isExpanded} className="ledger-details border-t border-[var(--ll-line)] bg-[var(--ll-field)]/60">
                          <summary className="sr-only">Rincian periode {customer.customerName}</summary>
                          <div className="p-4 sm:p-5">
                            <PeriodList periods={customer.outstandingPeriods} />
                          </div>
                        </details>
                      </motion.article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </section>

      <Dialog
        open={Boolean(paymentCustomer)}
        onOpenChange={(open) => {
          if (!open && !savingPayment) setPaymentCustomer(null);
        }}
      >
        <DialogContent
          className="ledger-sheet rounded-sheet border-0 p-6 md:max-w-lg"
          onOpenAutoFocus={(event) => {
            // Mobile sheet: keep the keyboard closed until the user taps a field.
            if (window.matchMedia('(max-width: 767px)').matches) event.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle className="ledger-mono text-[var(--ll-muted)]">Catat Pembayaran</DialogTitle>
            <DialogDescription className="text-[var(--ll-ink)]">
              {paymentCustomer?.customerName}
              {paymentTargetPeriod ? ` · ${paymentTargetPeriod.month} ${paymentTargetPeriod.year}` : ''}. Pembayaran dialokasikan ke tagihan tertua lebih dulu.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePaymentSubmit} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-[var(--ll-field)] px-4 py-3">
              <div className="min-w-0">
                <p className="text-xs text-[var(--ll-muted)]">Sisa tagihan</p>
                <p className="mt-1 text-base font-semibold tabular-nums text-[var(--ll-ink)]">
                  {formatRupiah(paymentCustomer?.totalOutstanding || 0)}
                </p>
              </div>
              <button
                type="button"
                className="inline-flex min-h-10 items-center rounded-full border border-[var(--ll-line)] px-3.5 text-xs font-medium text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-chip)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] disabled:pointer-events-none disabled:opacity-50"
                disabled={!paymentCustomer || paymentCustomer.totalOutstanding <= 0}
                onClick={() => paymentCustomer && setPaymentAmount(String(paymentCustomer.totalOutstanding))}
              >
                Isi sisa
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_180px] sm:items-end">
              <div className="min-w-0 space-y-2">
                <Label htmlFor="arrears-payment-amount" className="text-label font-medium text-[var(--ll-ink)]">Nominal diterima</Label>
                <input
                  id="arrears-payment-amount"
                  inputMode="numeric"
                  className="ledger-field tabular-nums"
                  value={formatAmountInput(paymentAmount)}
                  onChange={(event) => setPaymentAmount(event.target.value.replace(/\D/g, ''))}
                  placeholder="Masukkan nominal"
                  required
                />
              </div>
              <div className="min-w-0 space-y-2">
                <Label htmlFor="arrears-payment-method" className="text-label font-medium text-[var(--ll-ink)]">Metode pembayaran</Label>
                <div className="grid grid-cols-2 gap-2 md:hidden" role="group" aria-label="Metode pembayaran">
                  {([{ value: 'Cash', label: 'Tunai' }, { value: 'TF', label: 'Transfer' }] as const).map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={paymentMethod === option.value}
                      onClick={() => setPaymentMethod(option.value)}
                      className={paymentMethod === option.value
                        ? 'ledger-cta h-14 rounded-full text-label font-medium'
                        : 'h-14 rounded-full border border-[var(--ll-line)] text-label font-medium text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-chip)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]'}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                <div className="hidden md:block">
                  <Select value={paymentMethod} onValueChange={(value) => setPaymentMethod(value as 'Cash' | 'TF')}>
                    <SelectTrigger id="arrears-payment-method" className="h-14 w-full rounded-field border-[var(--ll-line)] bg-[var(--ll-field)] text-base text-[var(--ll-ink)] shadow-none focus:ring-2 focus:ring-[var(--ll-accent)] focus:ring-offset-0"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Cash">Tunai</SelectItem>
                      <SelectItem value="TF">Transfer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="arrears-payment-note" className="text-label font-medium text-[var(--ll-ink)]">Catatan</Label>
              <Textarea id="arrears-payment-note" className="ledger-field ledger-textarea" value={paymentNote} onChange={(event) => setPaymentNote(event.target.value)} placeholder="Catatan pembayaran (opsional)" maxLength={500} rows={2} />
            </div>
            <DialogFooter className="flex-row justify-end gap-2 sm:space-x-0">
              <button
                type="button"
                onClick={() => setPaymentCustomer(null)}
                disabled={savingPayment}
                className="h-12 flex-1 rounded-full border border-[var(--ll-line)] bg-transparent px-5 text-label font-medium text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-chip)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] sm:flex-none"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingPayment || !paymentAmount}
                aria-busy={savingPayment}
                className="ledger-cta flex h-12 flex-1 items-center justify-center rounded-full px-5 text-label font-medium sm:flex-none"
              >
                {savingPayment ? <><Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />Menyimpan...</> : 'Simpan'}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </LedgerPage>
  );
}
