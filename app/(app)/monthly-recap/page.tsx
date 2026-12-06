'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Loader2, Wallet, CreditCard, Banknote, Users, ChevronDown } from 'lucide-react';
import { MONTH_NAMES as months, MONTHS_SHORT as shortMonths } from '@/lib/months';

interface MonthlyRecap {
  month: string;
  year: number;
  customerCount: number;
  billingCount: number;
  totalDue: number;
  totalPaid: number;
  transferPaid: number;
  cashPaid: number;
  outstanding: number;
  unpaidCustomers: number;
}

type Category = 'pelanggan' | 'total-tagihan' | 'total-dibayar' | 'transfer' | 'tunai' | 'sisa-tagihan' | 'pelanggan-belum-bayar';

const categories: Array<{
  key: Category;
  label: string;
  description: string;
  icon: typeof Wallet;
  value: (row: MonthlyRecap) => number;
  format?: 'currency';
}> = [
  { key: 'total-tagihan', label: 'Total Uang', description: '', icon: Wallet, value: (row) => row.totalDue, format: 'currency' },
  { key: 'total-dibayar', label: 'Uang Terkumpul', description: '', icon: Wallet, value: (row) => row.totalPaid, format: 'currency' },
  { key: 'transfer', label: 'Transfer', description: '', icon: CreditCard, value: (row) => row.transferPaid, format: 'currency' },
  { key: 'tunai', label: 'Tunai', description: '', icon: Banknote, value: (row) => row.cashPaid, format: 'currency' },
  { key: 'sisa-tagihan', label: 'Belum Bayar (Piutang)', description: '', icon: Wallet, value: (row) => row.outstanding, format: 'currency' },
  { key: 'pelanggan', label: 'Total Pelanggan', description: '', icon: Users, value: (row) => row.customerCount },
  { key: 'pelanggan-belum-bayar', label: 'Belum Lunas', description: '', icon: Users, value: (row) => row.unpaidCustomers },
];

const currentYear = () => Number(new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
}).format(new Date()));

const currentMonth = () => new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  month: 'long',
}).format(new Date());

const formatRupiah = (amount: number) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(amount);

function emptyMonth(month: string, year: number): MonthlyRecap {
  return {
    month, year, customerCount: 0, billingCount: 0, totalDue: 0, totalPaid: 0, transferPaid: 0, cashPaid: 0, outstanding: 0, unpaidCustomers: 0,
  };
}

const Signal = () => (
  <svg viewBox="0 0 640 640" className="ledger-signal" aria-hidden="true" focusable="false">
    <circle cx="0" cy="640" r="540" className="ledger-arc ledger-arc-far" />
    <circle cx="0" cy="640" r="420" className="ledger-arc ledger-arc-soft" />
    <circle cx="0" cy="640" r="300" className="ledger-arc" />
  </svg>
);

export default function MonthlyRecapPage() {
  const [recaps, setRecaps] = useState<MonthlyRecap[]>([]);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [selectedMonth, setSelectedMonth] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedMonth = params.get('month');
    const requestedYear = params.get('year');
    if (requestedMonth && months.includes(requestedMonth)) setSelectedMonth(requestedMonth);
    if (requestedYear && /^\d{4}$/.test(requestedYear)) {
      const year = Number(requestedYear);
      if (year >= 2000 && year <= 2100) setSelectedYear(year);
    }
  }, []);

  const fetchRecaps = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/monthly-recap');
      const data = await response.json();
      if (!response.ok || !Array.isArray(data)) throw new Error(data.error || 'Gagal memuat rekap.');

      const sorted = (data as MonthlyRecap[]).sort((a, b) => b.year - a.year || months.indexOf(b.month) - months.indexOf(a.month));
      const initialYear = sorted.some((row) => row.year === currentYear()) ? currentYear() : sorted[0]?.year ?? currentYear();
      setRecaps(sorted);
      setSelectedYear((year) => year ?? initialYear);
      setSelectedMonth((month) => month || (sorted.some((row) => row.year === initialYear && row.month === currentMonth()) ? currentMonth() : sorted.find((row) => row.year === initialYear)?.month ?? months[0]));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat rekap.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void fetchRecaps(); }, [fetchRecaps]);

  const [yearDropdownOpen, setYearDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setYearDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  const availableYears = useMemo(() => {
    const years = [...new Set(recaps.map((row) => row.year))].sort((a, b) => b - a);
    return years.length > 0 ? years : [currentYear()];
  }, [recaps]);

  const visibleMonths = useMemo(() => {
    if (selectedYear === null) return [];
    return months.map((month) => recaps.find((row) => row.month === month && row.year === selectedYear) || emptyMonth(month, selectedYear));
  }, [recaps, selectedYear]);

  const selectedRecap = visibleMonths.find((row) => row.month === selectedMonth) || visibleMonths[0] || emptyMonth(selectedMonth || currentMonth(), selectedYear ?? currentYear());

  const getCategoryHref = (category: Category, row: MonthlyRecap) => {
    const query = new URLSearchParams({ month: row.month, year: String(row.year) });
    return `/dashboard/billings/${category}?${query.toString()}`;
  };

  return (
    <div className="ledger-page min-h-dvh theme-transition">
      <div className="ledger-grain" aria-hidden="true" />
      <div className="ledger-rules" aria-hidden="true" />
      <Signal />

      <main className="relative z-10 mx-auto flex max-w-[520px] flex-col p-5 pb-24">
        <header className="ledger-reveal flex items-center justify-between pt-8" style={{ '--ledger-delay': '0s' } as any}>
          <div>
            <p className="ledger-mono opacity-60">Laporan Keuangan</p>
            <h1 className="ledger-title mt-2 text-[clamp(2.2rem,9vw,2.8rem)] font-medium leading-[0.98] tracking-[-0.045em]">
              Rekap Bulanan
            </h1>
          </div>
          
          <div className="flex items-center gap-2" ref={dropdownRef}>
            {loading && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin opacity-40" />}
            <div className="relative">
              <button
                type="button"
                aria-expanded={yearDropdownOpen}
                aria-controls="year-dropdown"
                onClick={() => setYearDropdownOpen((prev) => !prev)}
                className="flex h-10 items-center gap-2 rounded-xl border border-[var(--ll-line)] bg-[var(--ll-field)] px-4 text-sm font-semibold tracking-wide backdrop-blur-md focus:ring-2 focus:ring-[var(--ll-accent)] outline-none transition-colors hover:bg-[var(--ll-field-active)]"
              >
                <span>{selectedYear ?? 'Pilih Tahun'}</span>
                <ChevronDown aria-hidden="true" className={`h-4 w-4 opacity-50 transition-transform duration-200 ${yearDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {yearDropdownOpen && (
                  <motion.div
                    id="year-dropdown"
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.96 }}
                    transition={{ duration: 0.16, ease: 'easeOut' }}
                    className="absolute right-0 z-50 mt-2 w-36 overflow-hidden rounded-2xl border border-[var(--ll-line)] bg-[var(--ll-sheet)] p-1.5 shadow-xl backdrop-blur-xl"
                  >
                    {availableYears.map((year) => {
                      const isSelected = year === selectedYear;
                      return (
                        <button
                          key={year}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => {
                            setSelectedYear(year);
                            setYearDropdownOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors ${
                            isSelected
                              ? 'bg-[var(--ll-accent)] text-[var(--ll-cta-ink)]'
                              : 'hover:bg-black/5 dark:hover:bg-white/10'
                          }`}
                        >
                          <span>{year}</span>
                          {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <nav aria-label="Pilih bulan" className="ledger-reveal mt-8 flex gap-2 overflow-x-auto pb-4 scrollbar-hidden" style={{ '--ledger-delay': '.12s' } as any}>
          {visibleMonths.map((row, idx) => {
            const isSelected = row.month === selectedMonth;
            return (
              <button
                key={row.month}
                type="button"
                aria-pressed={isSelected}
                aria-label={`${row.month} ${row.year}: ${row.customerCount} pelanggan`}
                onClick={() => setSelectedMonth(row.month)}
                className={`relative min-w-[72px] shrink-0 rounded-2xl border px-3 py-4 text-left transition-all ${
                  isSelected ? 'border-[var(--ll-accent)] bg-[var(--ll-accent)] text-[var(--ll-cta-ink)]' : 'border-[var(--ll-line)] bg-white/5 hover:bg-white/10'
                }`}
              >
                <span className="ledger-mono block opacity-60">{shortMonths[idx]}</span>
                <span className="mt-1 block text-sm font-semibold">{row.customerCount}</span>
              </button>
            );
          })}
        </nav>

        <AnimatePresence mode="wait">
          <motion.section
            key={`${selectedYear}-${selectedMonth}`}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="mt-4 space-y-6"
          >
            {/* 1. Card Utama: Status Koleksi */}
            <div className="ledger-sheet rounded-[26px] p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="ledger-mono opacity-60">Status Koleksi</span>
                <span className="rounded-full bg-[var(--ll-accent)]/10 px-3 py-1 text-xs font-medium text-[var(--ll-accent)]">
                  {selectedRecap.month} {selectedRecap.year}
                </span>
              </div>
              
              <div className="mt-5 flex flex-wrap items-baseline justify-between gap-4">
                <div>
                  <div className="text-xs uppercase tracking-wider opacity-50">Uang Terkumpul</div>
                  <div className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
                    {formatRupiah(selectedRecap.totalPaid)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold tabular-nums">
                    {Math.min(100, Math.round((selectedRecap.totalPaid / (selectedRecap.totalDue || 1)) * 100))}%
                  </div>
                  <div className="text-xs opacity-50">tercapai</div>
                </div>
              </div>
              
              <div className="mt-6 space-y-2">
                <div
                  role="progressbar"
                  aria-label="Persentase uang terkumpul"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.min(100, Math.round((selectedRecap.totalPaid / (selectedRecap.totalDue || 1)) * 100))}
                  className="h-2.5 w-full overflow-hidden rounded-full bg-black/5 dark:bg-white/5"
                >
                  <motion.div
                    className="h-full bg-[var(--ll-accent)] rounded-full"
                    initial={prefersReducedMotion ? false : { width: 0 }}
                    animate={{ width: `${Math.min(100, (selectedRecap.totalPaid / (selectedRecap.totalDue || 1)) * 100)}%` }}
                    transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                  />
                </div>
                <div className="flex justify-between text-xs font-medium opacity-70">
                  <span>Target: {formatRupiah(selectedRecap.totalDue)}</span>
                  <span>Sisa: {formatRupiah(selectedRecap.outstanding)}</span>
                </div>
              </div>
            </div>

            {/* 2. Rincian Nominal (Ledger Style) */}
            <div className="grid gap-3">
              <h2 className="ledger-mono px-1 opacity-50">Rincian Nominal</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { ...categories[1], badge: 'Non-Tunai' },
                  { ...categories[2], badge: 'Langsung' },
                  { ...categories[3], badge: 'Piutang' },
                  { ...categories[0], badge: 'Total' }
                ].map((cat) => (
                  <Link
                    key={cat.key}
                    href={getCategoryHref(cat.key, selectedRecap)}
                    className="ledger-sheet flex items-center justify-between rounded-[22px] p-5 transition-all active:scale-[0.98] hover:bg-white/5"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-black/5 dark:bg-white/5">
                        <cat.icon aria-hidden="true" className="h-5 w-5 opacity-60" />
                      </div>
                      <div>
                        <div className="text-sm font-bold">{cat.label}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-base font-bold tabular-nums">
                        {formatRupiah(cat.value(selectedRecap))}
                      </div>
                      <ArrowUpRight aria-hidden="true" className="ml-auto mt-1 h-4 w-4 opacity-30" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* 3. Status Pelanggan */}
            <div className="grid gap-3">
              <h2 className="ledger-mono px-1 opacity-50">Status Pelanggan</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Lunas */}
                <Link
                  href={getCategoryHref('pelanggan', selectedRecap)}
                  className="ledger-sheet flex items-center justify-between rounded-[22px] p-5 border-l-4 border-l-[var(--ll-accent)] transition-all active:scale-[0.98] hover:bg-white/5"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--ll-accent)]/10 text-[var(--ll-accent)]">
                      <Users aria-hidden="true" className="h-5 w-5" />
                    </div>
                    <div className="text-sm font-bold">Sudah Lunas</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-xl font-bold tabular-nums">
                        {selectedRecap.customerCount - selectedRecap.unpaidCustomers} <span className="text-xs font-normal opacity-50">org</span>
                      </div>
                    </div>
                    <ArrowUpRight aria-hidden="true" className="h-5 w-5 opacity-30" />
                  </div>
                </Link>

                {/* Belum Lunas / Nyicil */}
                <Link
                  href={getCategoryHref('pelanggan-belum-bayar', selectedRecap)}
                  className="ledger-sheet flex items-center justify-between rounded-[22px] p-5 border-l-4 border-l-red-500/50 transition-all active:scale-[0.98] hover:bg-white/5"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-500/10 text-red-500">
                      <Users aria-hidden="true" className="h-5 w-5" />
                    </div>
                    <div className="text-sm font-bold">Belum Lunas</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-xl font-bold tabular-nums text-red-500">
                        {selectedRecap.unpaidCustomers} <span className="text-xs font-normal opacity-50">org</span>
                      </div>
                    </div>
                    <ArrowUpRight aria-hidden="true" className="h-5 w-5 opacity-30" />
                  </div>
                </Link>
              </div>
            </div>
          </motion.section>
        </AnimatePresence>

        {error && (
          <div role="alert" className="ledger-error mt-6 rounded-2xl bg-[var(--ll-error-bg)] p-4 text-center text-[var(--ll-error-ink)]">
            <p className="text-sm font-medium">{error}</p>
            <button onClick={() => void fetchRecaps()} className="mt-2 text-xs underline underline-offset-4">Coba lagi</button>
          </div>
        )}
      </main>
    </div>
  );
}
