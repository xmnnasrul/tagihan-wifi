'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, Loader2, Search, Users } from 'lucide-react';
import { CustomerCard } from '@/components/CustomerCard';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { API_CACHE_TTL, cachedFetch, hasCachedFetch } from '@/lib/api-cache.mjs';
import { useApiCacheSubscription } from '@/hooks/use-api-cache-subscription';
import LedgerPage, { LedgerPageIntro } from '@/components/LedgerPage';

interface Customer {
  _id: string;
  name: string;
  address: string;
  packageId: { _id: string; name: string; price: number; speed: string } | null;
  status: 'active' | 'inactive';
  archivedAt: string | null;
  createdAt?: string;
  createdBy?: string;
}

interface BillingSummary {
  customerId: string;
  status: string;
  month: string;
  year: number;
  createdAt: string;
}

type StatusFilter = 'all' | 'belum-bayar' | 'lunas-cash' | 'lunas-tf' | 'nyicil';

function toBillingMap(data: BillingSummary[]) {
  const billingMap: Record<string, Omit<BillingSummary, 'customerId'>[]> = {};
  data.forEach((billing) => {
    (billingMap[billing.customerId] ||= []).push({
      status: billing.status,
      month: billing.month,
      year: billing.year,
      createdAt: billing.createdAt,
    });
  });
  return billingMap;
}

const STATUS_BADGES = {
  lunas: 'border-[hsl(var(--status-positive)/0.3)] bg-[hsl(var(--status-positive)/0.12)] text-[hsl(var(--status-positive))]',
  nyicil: 'border-[hsl(var(--status-warning)/0.3)] bg-[hsl(var(--status-warning)/0.12)] text-[hsl(var(--status-warning))]',
  belum: 'border-[hsl(var(--status-negative)/0.3)] bg-[hsl(var(--status-negative)/0.12)] text-[hsl(var(--status-negative))]',
  baru: 'border-[var(--ll-line)] bg-[var(--ll-chip)] text-[var(--ll-muted)]',
};

export default function AllCustomersPage() {
  const [isMounted, setIsMounted] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [billings, setBillings] = useState<Record<string, Omit<BillingSummary, 'customerId'>[]>>({});
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [loading, setLoading] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [error, setError] = useState('');
  const hasSearchCriteria = Boolean(search.trim()) || statusFilter !== 'all';

  useApiCacheSubscription('/api/customers', (json) => {
    if (Array.isArray(json)) setCustomers(json as Customer[]);
  });
  useApiCacheSubscription('/api/billings?summary=true', (json) => {
    if (Array.isArray(json)) setBillings(toBillingMap(json as BillingSummary[]));
  });

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!hasSearchCriteria || dataLoaded) return;

    let isCurrentRequest = true;
    async function fetchCustomers() {
      if (!hasCachedFetch('/api/customers') || !hasCachedFetch('/api/billings?summary=true')) setLoading(true);
      setError('');
      try {
        const [customersResponse, billingsResponse] = await Promise.all([
          cachedFetch('/api/customers', API_CACHE_TTL.LONG_MS),
          cachedFetch('/api/billings?summary=true', API_CACHE_TTL.SHORT_MS),
        ]);
        const [customerData, billingData] = await Promise.all([
          customersResponse.json(),
          billingsResponse.json(),
        ]);
        if (!customersResponse.ok || !Array.isArray(customerData)) {
          throw new Error(customerData.error || 'Gagal memuat data pelanggan');
        }
        if (!billingsResponse.ok || !Array.isArray(billingData)) {
          throw new Error(billingData.error || 'Gagal memuat ringkasan tagihan');
        }
        if (isCurrentRequest) {
          setCustomers(customerData);
          setDataLoaded(true);
          setBillings(toBillingMap(billingData as BillingSummary[]));
        }
      } catch (fetchError) {
        if (isCurrentRequest) {
          setError(fetchError instanceof Error ? fetchError.message : 'Gagal memuat data pelanggan');
        }
      } finally {
        if (isCurrentRequest) setLoading(false);
      }
    }
    void fetchCustomers();
    return () => {
      isCurrentRequest = false;
    };
  }, [hasSearchCriteria, dataLoaded]);

  const filteredCustomers = useMemo(() => customers.filter((customer) => {
    const normalizedSearch = search.trim().toLocaleLowerCase('id-ID');
    const searchableText = `${customer.name} ${customer.address || ''} ${customer.packageId?.name || ''} ${customer.packageId?.speed || ''}`;
    const matchesSearch = searchableText.toLocaleLowerCase('id-ID').includes(normalizedSearch);
    const matchingBillings = billings[customer._id] || [];
    const hasPaidCash = matchingBillings.some((billing) => billing.status === 'Cash');
    const hasPaidTf = matchingBillings.some((billing) => billing.status === 'TF');
    const hasInstallment = matchingBillings.some((billing) => billing.status === 'Nyicil');
    const hasUnpaid = matchingBillings.some((billing) => billing.status === 'Belum Bayar');
    const matchesStatus = statusFilter === 'all'
      || (statusFilter === 'belum-bayar' && hasUnpaid)
      || (statusFilter === 'lunas-cash' && hasPaidCash)
      || (statusFilter === 'lunas-tf' && hasPaidTf)
      || (statusFilter === 'nyicil' && hasInstallment);

    return matchesSearch && matchesStatus;
  }), [customers, billings, search, statusFilter]);

  return (
    <LedgerPage
      header={
        <p className="ledger-mono flex items-center gap-2 text-[var(--ll-ink)]">
          <Users aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.2} />
          Buku Pelanggan
        </p>
      }
      headerRight={
        <Link
          href="/dashboard"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[var(--ll-muted)] transition-colors hover:bg-[var(--ll-chip)] hover:text-[var(--ll-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Dashboard
        </Link>
      }
    >
      <LedgerPageIntro
        id="all-customers-title"
        title="Semua Pelanggan."
        description="Telusuri seluruh pelanggan aktif, lalu saring menurut status pembayaran terakhirnya."
        breadcrumb={['Pelanggan', 'Pencarian', 'Status']}
      />

        <section className="ledger-sheet mt-auto rounded-t-sheet px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-6 sm:px-8 md:my-4 md:rounded-sheet md:pb-8">
          <div className="mx-auto w-full max-w-5xl space-y-6">
            <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_220px] md:items-end">
              <div className="group">
                <label
                  htmlFor="customer-search"
                  className="mb-2 block text-label font-medium text-[var(--ll-ink)] transition-colors group-focus-within:text-[var(--ll-accent)]"
                >
                  Cari pelanggan
                </label>
                <div className="relative">
                  <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ll-placeholder)]" />
                  <input
                    id="customer-search"
                    type="text"
                    inputMode="search"
                    enterKeyHint="search"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Nama, alamat, atau paket..."
                    aria-label="Cari pelanggan berdasarkan nama, alamat, atau paket"
                    className="ledger-field ledger-field-with-icon"
                  />
                </div>
              </div>

              <div className="group">
                <label
                  htmlFor="customer-status"
                  className="mb-2 block text-label font-medium text-[var(--ll-ink)] transition-colors group-focus-within:text-[var(--ll-accent)]"
                >
                  Status pembayaran
                </label>
                {isMounted ? (
                  <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as StatusFilter)}>
                    <SelectTrigger
                      id="customer-status"
                      aria-label="Status pembayaran"
                      className="h-14 w-full rounded-field border-[var(--ll-line)] bg-[var(--ll-field)] px-4 text-base text-[var(--ll-ink)] shadow-none focus:ring-2 focus:ring-[var(--ll-accent)] focus:ring-offset-0"
                    >
                      <SelectValue placeholder="Semua status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Semua status</SelectItem>
                      <SelectItem value="belum-bayar">Belum Bayar</SelectItem>
                      <SelectItem value="lunas-cash">Lunas Cash</SelectItem>
                      <SelectItem value="lunas-tf">Lunas TF</SelectItem>
                      <SelectItem value="nyicil">Nyicil</SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <div className="flex h-14 w-full items-center justify-between rounded-field border border-[var(--ll-line)] bg-[var(--ll-field)] px-4 text-base text-[var(--ll-muted)]">
                    <span>Semua status</span>
                  </div>
                )}
              </div>
            </div>

            {error ? (
              <div
                role="alert"
                className="ledger-error flex items-start gap-2.5 rounded-card bg-[var(--ll-error-bg)] px-3.5 py-3 text-sm leading-5 text-[var(--ll-error-ink)]"
              >
                <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            ) : (
              <>
                <p className="text-xs text-[var(--ll-muted)]" aria-live="polite">
                  {!hasSearchCriteria
                    ? 'Ketik nama, alamat, atau pilih status untuk mulai mencari'
                    : loading
                      ? 'Mencari pelanggan...'
                      : `Menampilkan ${filteredCustomers.length} dari ${customers.length} pelanggan`}
                </p>

                {!hasSearchCriteria ? (
                  <div className="flex flex-col items-center justify-center gap-3 rounded-panel border border-dashed border-[var(--ll-line)] px-4 py-12 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-field bg-[var(--ll-chip)] text-[var(--ll-accent)]">
                      <Users aria-hidden="true" className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[var(--ll-ink)]">Pencarian pelanggan</p>
                      <p className="mx-auto mt-1 max-w-[32ch] text-xs leading-relaxed text-[var(--ll-muted)]">
                        Ketik nama, alamat, atau pilih status di atas untuk mulai mencari data.
                      </p>
                    </div>
                  </div>
                ) : loading ? (
                  <div className="space-y-3" role="status" aria-busy="true" aria-label="Memuat data pelanggan">
                    <p className="flex items-center gap-2 text-sm text-[var(--ll-muted)]">
                      <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> Memuat data pelanggan...
                    </p>
                    {Array.from({ length: 4 }, (_, index) => (
                      <div key={index} className="flex items-center gap-4 rounded-panel border border-[var(--ll-line)] bg-[var(--ll-field)] p-4">
                        <div className="h-11 w-11 shrink-0 rounded-field bg-[var(--ll-muted)]/20 motion-safe:animate-pulse" />
                        <div className="flex-1 space-y-2">
                          <div className="h-4 w-40 max-w-full rounded bg-[var(--ll-muted)]/20 motion-safe:animate-pulse" />
                          <div className="h-3 w-52 max-w-full rounded bg-[var(--ll-muted)]/15 motion-safe:animate-pulse" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : filteredCustomers.length === 0 ? (
                  <div className="rounded-panel border border-dashed border-[var(--ll-line)] px-4 py-12 text-center">
                    <p className="text-sm font-medium text-[var(--ll-ink)]">
                      {customers.length ? 'Tidak ada pelanggan yang cocok.' : 'Belum ada data pelanggan.'}
                    </p>
                    <p className="mx-auto mt-1 max-w-[34ch] text-xs leading-relaxed text-[var(--ll-muted)]">
                      {customers.length
                        ? 'Coba kata kunci lain atau ubah filter status pembayaran.'
                        : 'Tambahkan pelanggan lewat menu tagihan untuk mulai mencatat.'}
                    </p>
                  </div>
                ) : (
                  <section aria-labelledby="customer-list-heading" className="space-y-3">
                    <div className="flex items-baseline justify-between gap-3 border-b border-[var(--ll-line)] pb-3">
                      <h2 id="customer-list-heading" className="text-sm font-semibold uppercase tracking-wider text-[var(--ll-ink)]">
                        Daftar pelanggan ({filteredCustomers.length})
                      </h2>
                      <span className="ledger-mono text-[var(--ll-muted)]">dari {customers.length}</span>
                    </div>
                    <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                      {filteredCustomers.map((customer, index) => {
                        const matchingBillings = billings[customer._id] || [];
                        const hasPaidCash = matchingBillings.some((b) => b.status === 'Cash');
                        const hasPaidTf = matchingBillings.some((b) => b.status === 'TF');
                        const hasInstallment = matchingBillings.some((b) => b.status === 'Nyicil');
                        const hasUnpaid = matchingBillings.some((b) => b.status === 'Belum Bayar');

                        let badgeLabel = 'Baru';
                        let badgeClass = STATUS_BADGES.baru;
                        if (hasPaidCash || hasPaidTf) {
                          badgeLabel = hasPaidCash ? 'Lunas Cash' : 'Lunas TF';
                          badgeClass = STATUS_BADGES.lunas;
                        } else if (hasInstallment) {
                          badgeLabel = 'Nyicil';
                          badgeClass = STATUS_BADGES.nyicil;
                        } else if (hasUnpaid) {
                          badgeLabel = 'Belum Bayar';
                          badgeClass = STATUS_BADGES.belum;
                        }

                        return (
                          <CustomerCard
                            key={customer._id}
                            customer={customer}
                            href={`/customers/${customer._id}?name=${encodeURIComponent(customer.name)}`}
                            status={{ label: badgeLabel, className: badgeClass }}
                            className="animate-fade-in"
                            style={{ animationDelay: `${Math.min(index, 9) * 35}ms` }}
                          />
                        );
                      })}
                    </ul>
                  </section>
                )}
              </>
            )}
          </div>
        </section>
    </LedgerPage>
  );
}
