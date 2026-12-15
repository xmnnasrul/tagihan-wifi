'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { toast } from 'sonner';
import { Loader2, Search, ChevronRight, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CustomerCard } from '@/components/CustomerCard';
import AnimatedNumber from '@/components/AnimatedNumber';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/responsive-dialog';
import { useCurrentUser } from '@/components/CurrentUserProvider';
import { MONTH_NAMES as months, MONTHS_SHORT as monthShortNames } from '@/lib/months';
import { API_CACHE_TTL, cachedFetch, hasCachedFetch, invalidateApiCache } from '@/lib/api-cache.mjs';
import { useApiCacheSubscription } from '@/hooks/use-api-cache-subscription';
import { formatRupiah } from '@/lib/utils';
import { LedgerBackdrop } from '@/components/LedgerPage';

interface Stats {
  totalCustomers: number;
  archivedCustomers: number;
  unpaidCustomers: number;
  totalBillings: number;
  paidBillings: number;
  unpaidBillings: number;
  installmentBillings: number;
  totalDue: number;
  outstandingAmount: number;
  totalRevenue: number;
  billingStatuses: { customerId: string; status: string }[];
  currentMonth: string;
  currentYear: number;
}

interface DashboardCustomer {
  _id: string;
  name: string;
  address: string;
  packageId: { name: string; price: number; speed: string } | null;
  createdAt?: string;
  createdBy?: string;
}

function getCurrentStatsPeriod() {
  const now = new Date();
  return { month: months[now.getMonth()], year: String(now.getFullYear()) };
}

function getStatsUrl(month: string, year: string) {
  return `/api/stats?${new URLSearchParams({ month, year }).toString()}`;
}

export default function DashboardPage() {
  const currentUser = useCurrentUser();
  const prefersReducedMotion = useReducedMotion();
  const [stats, setStats] = useState<Stats | null>(null);
  const [statsMonth, setStatsMonth] = useState<string | null>(() => getCurrentStatsPeriod().month);
  const [statsMonthPickerOpen, setStatsMonthPickerOpen] = useState(false);
  const [statsYear, setStatsYear] = useState<string | null>(() => getCurrentStatsPeriod().year);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsRefreshVersion, setStatsRefreshVersion] = useState(0);
  const [customers, setCustomers] = useState<DashboardCustomer[]>([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [customersLoading, setCustomersLoading] = useState(true);

  const statsCacheUrl = statsMonth && statsYear ? getStatsUrl(statsMonth, statsYear) : '';
  useApiCacheSubscription(statsCacheUrl, (json) => {
    if (json && typeof json === 'object') setStats(json as Stats);
  });
  useApiCacheSubscription('/api/customers', (json) => {
    if (Array.isArray(json)) setCustomers(json as DashboardCustomer[]);
  });

  useEffect(() => {
    if (!currentUser) return;
    if (!currentUser.roles.some((role) => role === 'admin' || role === 'superadmin')) return;

    let isCurrentRequest = true;
    async function ensureCurrentMonthBillings() {
      try {
        const response = await fetch('/api/billings/generate-month', { method: 'POST' });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Gagal membuat tagihan bulan ini');
        if (data.created > 0) {
          invalidateApiCache(['/api/billings', '/api/stats', '/api/arrears']);
          if (isCurrentRequest) {
            setStatsRefreshVersion((version) => version + 1);
          }
        }
      } catch (err) {
        if (isCurrentRequest) toast.error(err instanceof Error ? err.message : 'Gagal membuat tagihan bulan ini');
      }
    }
    void ensureCurrentMonthBillings();
    return () => {
      isCurrentRequest = false;
    };
  }, [currentUser]);

  useEffect(() => {
    const month = statsMonth;
    const year = statsYear;
    if (!month || !year) return;
    const url = getStatsUrl(month, year);
    let isCurrentRequest = true;
    async function fetchStats() {
      if (!hasCachedFetch(url)) {
        setStatsLoading(true);
        setStats(null);
      }
      try {
        const response = await cachedFetch(url, API_CACHE_TTL.SHORT_MS);
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Gagal memuat statistik');
        if (isCurrentRequest) setStats(data);
      } catch (err) {
        if (isCurrentRequest) toast.error(err instanceof Error ? err.message : 'Gagal memuat statistik');
      } finally {
        if (isCurrentRequest) setStatsLoading(false);
      }
    }
    void fetchStats();
    return () => {
      isCurrentRequest = false;
    };
  }, [statsMonth, statsYear, statsRefreshVersion]);

  useEffect(() => {
    let isCurrentRequest = true;
    async function fetchCustomers() {
      if (!hasCachedFetch('/api/customers')) setCustomersLoading(true);
      try {
        const response = await cachedFetch('/api/customers', API_CACHE_TTL.LONG_MS);
        const data = await response.json();
        if (!response.ok || !Array.isArray(data)) {
          throw new Error(data.error || 'Gagal memuat data pelanggan');
        }
        if (isCurrentRequest) setCustomers(data);
      } catch {
        // silent fail, keep previous list
      } finally {
        if (isCurrentRequest) setCustomersLoading(false);
      }
    }
    void fetchCustomers();
    return () => {
      isCurrentRequest = false;
    };
  }, []);

  const normalizedCustomerSearch = customerSearch.trim().toLocaleLowerCase('id-ID');
  const matchingCustomers = customers.filter((customer) =>
    `${customer.name} ${customer.address || ''}`.toLocaleLowerCase('id-ID').includes(normalizedCustomerSearch)
  );
  const visibleCustomers = normalizedCustomerSearch ? matchingCustomers : matchingCustomers.slice(0, 6);
  const collectedPercent = stats && stats.totalDue > 0
    ? Math.min(100, Math.round((stats.totalRevenue / stats.totalDue) * 100))
    : 0;
  const periodQuery = new URLSearchParams({
    month: statsMonth ?? '',
    year: statsYear ?? '',
  }).toString();
  const unpaidCustomersHref = `/dashboard/billings/belum-bayar?${periodQuery}`;
  const recapHref = `/monthly-recap?${periodQuery}`;
  const billingStatusByCustomer = new Map(
    (stats?.billingStatuses ?? []).map((billing) => [billing.customerId, billing.status])
  );
  return (
    <div className="ledger-page min-h-dvh">
      <LedgerBackdrop />

      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-5 py-8 pb-32 sm:px-8">
        <motion.header
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col gap-6"
        >
          <div className="flex items-start justify-between">
            <div className="ledger-reveal" style={{ '--ledger-delay': '0.05s' } as React.CSSProperties}>
              <p className="ledger-mono text-[var(--ll-accent)]">Ringkasan</p>
              <h1 className="ledger-title mt-2 ledger-hero text-balance font-medium">
                Catatan<br />Tagihan
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <Button asChild className="h-11 w-11 rounded-full p-0">
                <Link href="/billing/add" aria-label="Tambah pelanggan">
                  <UserPlus className="h-5 w-5" />
                </Link>
              </Button>
            </div>
          </div>

          <div className="ledger-reveal flex flex-wrap items-center gap-2" style={{ '--ledger-delay': '0.12s' } as React.CSSProperties}>
            <Button
              type="button"
              variant="outline"
              className="h-11 rounded-full bg-background/50 px-4 text-xs font-medium backdrop-blur-sm"
              onClick={() => setStatsMonthPickerOpen(true)}
            >
              {statsMonth} {statsYear}
            </Button>
          </div>
        </motion.header>

        <Dialog open={statsMonthPickerOpen} onOpenChange={setStatsMonthPickerOpen}>
          <DialogContent className="ledger-sheet md:max-w-sm">
            <DialogHeader>
              <DialogTitle className="ledger-title text-xl">Pilih Periode</DialogTitle>
              <DialogDescription>Pilih bulan dan tahun ringkasan.</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-3 gap-2 py-4">
              {months.map((month, index) => (
                <Button
                  key={month}
                  variant={statsMonth === month ? 'default' : 'outline'}
                  className="h-11 rounded-xl text-xs"
                  onClick={() => {
                    setStatsMonth(month);
                    setStatsMonthPickerOpen(false);
                  }}
                >
                  {monthShortNames[index]}
                </Button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2 border-t border-border/50 pt-4">
              {Array.from({ length: 3 }, (_, i) => new Date().getFullYear() - 1 + i).map((year) => (
                <Button
                  key={year}
                  variant={statsYear === String(year) ? 'default' : 'outline'}
                  className="h-11 rounded-xl text-xs"
                  onClick={() => setStatsYear(String(year))}
                >
                  {year}
                </Button>
              ))}
            </div>
          </DialogContent>
        </Dialog>

        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
          className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:items-start"
        >
          <div className="min-w-0 space-y-6">
            <Link
              href={recapHref}
              className="group block overflow-hidden rounded-sheet border border-[var(--ll-line)] bg-[var(--ll-sheet)] p-6 shadow-sm transition-all hover:shadow-md motion-safe:hover:-translate-y-0.5 motion-safe:active:scale-[0.99] sm:p-8"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="ledger-mono text-muted-foreground">Terkumpul</p>
                  <h2 className="mt-2 text-4xl font-medium tracking-tight tabular-nums md:text-5xl">
                    {statsLoading ? '...' : stats
                      ? <AnimatedNumber value={stats.totalRevenue} format={(amount) => formatRupiah(amount).replace('Rp', '').trim()} />
                      : '0'}
                  </h2>
                </div>
                <div className="text-right">
                  <p className="ledger-mono text-primary">{collectedPercent}%</p>
                  <div className="mt-2 h-1.5 w-16 overflow-hidden rounded-full bg-primary/10">
                    <motion.div
                      className="h-full bg-primary"
                      initial={prefersReducedMotion ? false : { scaleX: 0 }}
                      animate={{ scaleX: collectedPercent / 100 }}
                      transition={{ duration: prefersReducedMotion ? 0 : 1, ease: 'easeOut' }}
                      style={{ originX: 0 }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-8 grid grid-cols-2 gap-4 border-t border-[var(--ll-line)] pt-6">
                <div>
                  <p className="ledger-mono text-micro text-muted-foreground">Target</p>
                  <p className="mt-1 font-medium tabular-nums">
                    {statsLoading ? '...' : stats ? formatRupiah(stats.totalDue) : '-'}
                  </p>
                </div>
                <div>
                  <p className="ledger-mono text-micro text-muted-foreground">Belum bayar</p>
                  <p className="mt-1 font-medium tabular-nums text-destructive">
                    {statsLoading ? '...' : stats ? stats.unpaidBillings : '-'}
                  </p>
                </div>
              </div>
            </Link>

            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/customers/all"
                className="flex flex-col rounded-card border border-[var(--ll-line)] bg-[var(--ll-sheet)] p-5 transition-[background-color,transform,box-shadow] hover:bg-[var(--ll-field)] motion-safe:hover:-translate-y-0.5 hover:shadow-sm"
              >
                <p className="ledger-mono text-micro text-muted-foreground">Aktif</p>
                <p className="mt-2 text-2xl font-medium tabular-nums">{statsLoading ? '-' : stats?.totalCustomers ?? '0'}</p>
              </Link>
              <Link
                href={unpaidCustomersHref}
                className="flex flex-col rounded-card border border-[var(--ll-line)] bg-[var(--ll-sheet)] p-5 transition-[background-color,transform,box-shadow] hover:bg-[var(--ll-field)] motion-safe:hover:-translate-y-0.5 hover:shadow-sm"
              >
                <p className="ledger-mono text-micro text-muted-foreground">Nunggak</p>
                <p className="mt-2 text-2xl font-medium tabular-nums">{statsLoading ? '-' : stats?.unpaidCustomers ?? '0'}</p>
              </Link>
            </div>

            <div className="flex justify-end px-1">
              <Link
                href="/monthly-recap"
                className="ledger-mono inline-flex items-center gap-1.5 text-xs text-primary transition-colors hover:underline"
              >
                Lihat Rekap Bulanan <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <section className="min-w-0 space-y-5 lg:pt-0">
            <div className="flex items-end justify-between px-1">
              <div>
                <h3 className="ledger-title text-xl font-medium">Pelanggan</h3>
                <p className="text-xs text-muted-foreground">Cari atau pilih profil</p>
              </div>
              <div className="relative">
                <Search aria-hidden="true" className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="search"
                  value={customerSearch}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCustomerSearch(e.target.value)}
                  placeholder="Cari..."
                  aria-label="Cari pelanggan"
                  className="h-11 w-32 rounded-full border-none bg-muted/50 pl-8 text-xs focus-visible:ring-1 focus-visible:ring-primary sm:h-9 sm:w-48"
                />
              </div>
            </div>

            {customersLoading ? (
              <div role="status" aria-label="Memuat pelanggan" className="flex py-12 justify-center">
                <Loader2 aria-hidden="true" className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : visibleCustomers.length === 0 ? (
              <div className="rounded-panel border border-dashed border-border/60 py-12 text-center text-xs text-muted-foreground">
                Tidak ada data
              </div>
            ) : (
              <ul className="space-y-2">
                {visibleCustomers.map((customer) => {
                  const billingStatus = billingStatusByCustomer.get(customer._id);
                  const isPaid = ['TF', 'Cash', 'Lunas'].includes(billingStatus ?? '');
                  const statusLabel = !stats ? null : billingStatus
                    ? isPaid ? 'Lunas' : billingStatus === 'Nyicil' ? 'Nyicil' : 'Belum bayar'
                    : 'Baru';

                  return (
                    <li key={customer._id} className="ledger-reveal">
                      <CustomerCard
                        customer={customer}
                        href={`/customers/${customer._id}?name=${encodeURIComponent(customer.name)}`}
                        status={statusLabel ? {
                          label: statusLabel,
                          className: isPaid
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-none'
                            : billingStatus === 'Nyicil'
                              ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-none'
                              : 'bg-destructive/10 text-destructive border-none'
                        } : undefined}
                      />
                    </li>
                  );
                })}
                {!normalizedCustomerSearch && customers.length > 6 && (
                  <li>
                    <Link
                      href="/customers/all"
                      className="flex h-12 items-center justify-center rounded-card border border-[var(--ll-line)] text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/30"
                    >
                      Lihat semua ({customers.length})
                    </Link>
                  </li>
                )}
              </ul>
            )}
          </section>
        </motion.div>
      </div>
    </div>
  );
}
