'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { Loader2, Search, ChevronRight, UserPlus, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CustomerCard } from '@/components/CustomerCard';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/responsive-dialog';
import { useCurrentUser } from '@/components/CurrentUserProvider';
import { MONTH_NAMES as months, MONTHS_SHORT as monthShortNames } from '@/lib/months';
import { API_CACHE_TTL, cachedFetch, hasCachedFetch, invalidateApiCache, peekCachedJson } from '@/lib/api-cache.mjs';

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
  const [stats, setStats] = useState<Stats | null>(() => {
    const period = getCurrentStatsPeriod();
    return peekCachedJson(getStatsUrl(period.month, period.year)) as Stats | null;
  });
  const [_error, setError] = useState('');
  const [statsMonth, setStatsMonth] = useState<string | null>(() => getCurrentStatsPeriod().month);
  const [statsMonthPickerOpen, setStatsMonthPickerOpen] = useState(false);
  const [statsYear, setStatsYear] = useState<string | null>(() => getCurrentStatsPeriod().year);
  const [statsLoading, setStatsLoading] = useState(() => {
    const period = getCurrentStatsPeriod();
    return !hasCachedFetch(getStatsUrl(period.month, period.year));
  });
  const [statsRefreshVersion, setStatsRefreshVersion] = useState(0);
  const [customers, setCustomers] = useState<DashboardCustomer[]>(() => (peekCachedJson('/api/customers') as DashboardCustomer[] | null) ?? []);
  const [customerSearch, setCustomerSearch] = useState('');
  const [customersLoading, setCustomersLoading] = useState(() => !hasCachedFetch('/api/customers'));
  const [customersRefreshVersion, setCustomersRefreshVersion] = useState(0);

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
        if (isCurrentRequest) setError(err instanceof Error ? err.message : 'Gagal membuat tagihan bulan ini');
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
      setError('');
      try {
        const response = await cachedFetch(url, API_CACHE_TTL.SHORT_MS);
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Gagal memuat statistik');
        if (isCurrentRequest) setStats(data);
      } catch (err) {
        if (isCurrentRequest) setError(err instanceof Error ? err.message : 'Gagal memuat statistik');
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
  }, [customersRefreshVersion]);

  const formatRupiah = (amount: number) => new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount);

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
  const dashboardRefreshing = statsLoading || customersLoading;

  const refreshDashboard = () => {
    invalidateApiCache(['/api/stats', '/api/customers']);
    setStatsRefreshVersion((version) => version + 1);
    setCustomersRefreshVersion((version) => version + 1);
  };

  return (
    <div className="ledger-page min-h-dvh">
      <div className="ledger-grain" aria-hidden="true" />
      <div className="ledger-rules" aria-hidden="true" />
      <svg className="ledger-signal" viewBox="0 0 640 640" aria-hidden="true" focusable="false">
        <circle className="ledger-arc" cx="0" cy="640" r="180" />
        <circle className="ledger-arc ledger-arc-soft" cx="0" cy="640" r="320" />
        <circle className="ledger-arc ledger-arc-far" cx="0" cy="640" r="500" />
      </svg>

      <div className="relative z-10 mx-auto max-w-[520px] px-4 py-8 pb-32 sm:px-6">
        <motion.header
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col gap-6"
        >
          <div className="flex items-start justify-between">
            <div className="ledger-reveal" style={{ '--ledger-delay': '0.05s' } as any}>
              <p className="ledger-mono text-[#0c6d66] dark:text-[#62d8c9]">Ringkasan</p>
              <h1 className="ledger-title mt-2 text-[clamp(2.2rem,10vw,2.8rem)] font-medium leading-[0.98] tracking-[-0.045em]">
                Buku<br />Tagihan
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-11 w-11 rounded-full border border-primary/10"
                aria-label="Muat ulang dashboard"
                disabled={dashboardRefreshing}
                onClick={refreshDashboard}
              >
                <RefreshCw className={`h-4 w-4 ${dashboardRefreshing ? 'animate-spin' : ''}`} />
              </Button>
              <Button asChild className="h-11 w-11 rounded-full p-0">
                <Link href="/billing/add" aria-label="Tambah pelanggan">
                  <UserPlus className="h-5 w-5" />
                </Link>
              </Button>
            </div>
          </div>

          <div className="ledger-reveal flex flex-wrap items-center gap-2" style={{ '--ledger-delay': '0.12s' } as any}>
            <Button
              type="button"
              variant="outline"
              className="h-10 rounded-full bg-background/50 px-4 text-xs font-medium backdrop-blur-sm"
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
              {Array.from({ length: 3 }, (_, i) => 2026 + i).map((year) => (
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
          className="mt-8 space-y-6"
        >
          <Link
            href={recapHref}
            className="group block overflow-hidden rounded-[26px] border border-[#102e2e]/10 bg-[#f8f8f0] p-6 shadow-sm transition-all hover:shadow-md dark:border-[#eef4ec]/10 dark:bg-[#102728] sm:p-8"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="ledger-mono text-muted-foreground">Terkumpul</p>
                <h2 className="mt-2 text-4xl font-medium tracking-tight tabular-nums">
                  {statsLoading ? '...' : stats ? formatRupiah(stats.totalRevenue).replace('Rp', '').trim() : '0'}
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

            <div className="mt-8 grid grid-cols-2 gap-4 border-t border-[#102e2e]/5 pt-6 dark:border-[#eef4ec]/5">
              <div>
                <p className="ledger-mono text-[10px] text-muted-foreground">Target</p>
                <p className="mt-1 font-medium tabular-nums">
                  {statsLoading ? '...' : stats ? formatRupiah(stats.totalDue) : '-'}
                </p>
              </div>
              <div>
                <p className="ledger-mono text-[10px] text-muted-foreground">Belum bayar</p>
                <p className="mt-1 font-medium tabular-nums text-destructive">
                  {statsLoading ? '...' : stats ? stats.unpaidBillings : '-'}
                </p>
              </div>
            </div>
          </Link>

          <div className="grid grid-cols-2 gap-3">
            <Link
              href="/customers/all"
              className="flex flex-col rounded-[22px] border border-border/50 bg-background/40 p-5 backdrop-blur-sm transition-colors hover:bg-background/60"
            >
              <p className="ledger-mono text-[10px] text-muted-foreground">Aktif</p>
              <p className="mt-2 text-2xl font-medium">{statsLoading ? '-' : stats?.totalCustomers ?? '0'}</p>
            </Link>
            <Link
              href={unpaidCustomersHref}
              className="flex flex-col rounded-[22px] border border-border/50 bg-background/40 p-5 backdrop-blur-sm transition-colors hover:bg-background/60"
            >
              <p className="ledger-mono text-[10px] text-muted-foreground">Nunggak</p>
              <p className="mt-2 text-2xl font-medium">{statsLoading ? '-' : stats?.unpaidCustomers ?? '0'}</p>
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

          <section className="space-y-5 pt-4">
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
                  className="h-9 w-32 rounded-full border-none bg-muted/50 pl-8 text-xs focus-visible:ring-1 focus-visible:ring-primary sm:w-48"
                />
              </div>
            </div>

            {customersLoading ? (
              <div role="status" aria-label="Memuat pelanggan" className="flex py-12 justify-center">
                <Loader2 aria-hidden="true" className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : visibleCustomers.length === 0 ? (
              <div className="rounded-[22px] border border-dashed border-border/60 py-12 text-center text-xs text-muted-foreground">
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
                  <Link
                    href="/customers/all"
                    className="flex h-12 items-center justify-center rounded-[18px] border border-border/40 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/30"
                  >
                    Lihat semua ({customers.length})
                  </Link>
                )}
              </ul>
            )}
          </section>
        </motion.div>
      </div>
    </div>
  );
}
