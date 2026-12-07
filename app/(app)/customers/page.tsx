'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  ChevronRight,
  Loader2,
  MapPin,
  Search,
  UserRound,
  Users,
  Wifi,
} from 'lucide-react';
import { API_CACHE_TTL, cachedFetch, hasCachedFetch, peekCachedJson } from '@/lib/api-cache.mjs';

interface Customer {
  _id: string;
  name: string;
  address: string;
  packageId: { _id: string; name: string; price: number; speed: string } | null;
  createdAt?: string;
  createdBy?: string;
}

interface BillingSummary {
  status: string;
}

interface BillingSummaryResponse extends BillingSummary {
  customerId: string;
}

function toBillingMap(data: BillingSummaryResponse[]) {
  const billingMap: Record<string, BillingSummary[]> = {};
  data.forEach((billing) => {
    (billingMap[billing.customerId] ||= []).push({ status: billing.status });
  });
  return billingMap;
}

const STATUS_BADGES = {
  lunas: 'border-[hsl(var(--status-positive)/0.3)] bg-[hsl(var(--status-positive)/0.12)] text-[hsl(var(--status-positive))]',
  nyicil: 'border-[hsl(var(--status-warning)/0.3)] bg-[hsl(var(--status-warning)/0.12)] text-[hsl(var(--status-warning))]',
  belum: 'border-[hsl(var(--status-negative)/0.3)] bg-[hsl(var(--status-negative)/0.12)] text-[hsl(var(--status-negative))]',
  baru: 'border-[var(--ll-line)] bg-[var(--ll-chip)] text-[var(--ll-muted)]',
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>(() => (peekCachedJson('/api/customers') as Customer[] | null) ?? []);
  const [billings, setBillings] = useState<Record<string, BillingSummary[]>>(() => toBillingMap((peekCachedJson('/api/billings?summary=true') as BillingSummaryResponse[] | null) ?? []));
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(() => !hasCachedFetch('/api/customers') || !hasCachedFetch('/api/billings?summary=true'));
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchCustomers() {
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

        setCustomers(customerData);
        setBillings(toBillingMap(billingData as BillingSummaryResponse[]));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal memuat data pelanggan');
      } finally {
        setLoading(false);
      }
    }
    void fetchCustomers();
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timeout);
  }, [search]);

  const filteredCustomers = useMemo(() => customers.filter((customer) => {
    const searchableText = `${customer.name} ${customer.address ?? ''} ${customer.packageId?.name ?? ''} ${customer.packageId?.speed ?? ''}`.toLowerCase();
    return searchableText.includes(debouncedSearch.toLowerCase());
  }), [customers, debouncedSearch]);

  const formatDateTime = (value?: string) => value
    ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
    : '-';

  return (
    <div className="ledger-page flex min-h-dvh flex-col">
      <div aria-hidden="true" className="ledger-rules" />
      <div aria-hidden="true" className="ledger-grain" />

      <svg
        aria-hidden="true"
        focusable="false"
        className="ledger-signal"
        viewBox="0 0 640 640"
        fill="none"
      >
        <path className="ledger-arc" d="M0 360A280 280 0 0 1 280 640" />
        <path className="ledger-arc ledger-arc-soft" d="M0 220A420 420 0 0 1 420 640" />
        <path className="ledger-arc ledger-arc-far" d="M0 80A560 560 0 0 1 560 640" />
      </svg>

      <header className="relative z-10 mx-auto flex w-full max-w-[520px] items-center justify-between px-5 pb-1 pt-[calc(env(safe-area-inset-top)+0.75rem)] sm:max-w-none sm:px-8">
        <p className="ledger-mono flex items-center gap-2 text-[var(--ll-ink)]">
          <Users aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.2} />
          Buku Pelanggan
        </p>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[var(--ll-muted)] transition-colors hover:bg-[var(--ll-chip)] hover:text-[var(--ll-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Dashboard
        </Link>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-[520px] flex-1 flex-col pb-10 sm:max-w-none sm:px-8">
        <section aria-labelledby="customers-title" className="px-5 pb-8 pt-6 sm:px-0">
          <h1
            id="customers-title"
            className="ledger-title ledger-reveal max-w-[12ch] text-[clamp(2.65rem,11.5vw,3.4rem)] font-medium leading-[0.98]"
            style={{ '--ledger-delay': '0.04s' } as React.CSSProperties}
          >
            Pelanggan Aktif.
          </h1>
          <p
            className="ledger-reveal mt-4 max-w-[34ch] text-[15px] leading-[1.55] text-[var(--ll-muted)]"
            style={{ '--ledger-delay': '0.12s' } as React.CSSProperties}
          >
            Daftar seluruh pelanggan aktif beserta ringkasan status pembayarannya.
          </p>
          <p
            className="ledger-mono ledger-reveal mt-7 flex flex-wrap items-center gap-x-2 gap-y-1 text-[var(--ll-muted)]"
            style={{ '--ledger-delay': '0.2s' } as React.CSSProperties}
          >
            <span>Pelanggan</span>
            <span aria-hidden="true" className="text-[var(--ll-line)]">/</span>
            <span>Pencarian</span>
            <span aria-hidden="true" className="text-[var(--ll-line)]">/</span>
            <span>Status</span>
          </p>
        </section>

        <section className="ledger-sheet mt-auto rounded-t-[26px] px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-6 sm:px-8 md:my-4 md:rounded-[26px] md:pb-8">
          <div className="mx-auto w-full max-w-3xl space-y-5">
            <div className="group">
              <label
                htmlFor="active-customer-search"
                className="mb-2 block text-[13px] font-medium text-[var(--ll-ink)] transition-colors group-focus-within:text-[var(--ll-accent)]"
              >
                Cari pelanggan
              </label>
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ll-placeholder)]"
                />
                <input
                  id="active-customer-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Nama, alamat, atau paket..."
                  aria-label="Cari pelanggan"
                  autoComplete="off"
                  className="ledger-field ledger-field-with-icon [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none"
                />
              </div>
            </div>

            {error ? (
              <div
                role="alert"
                className="ledger-error flex items-start gap-2.5 rounded-xl bg-[var(--ll-error-bg)] px-3.5 py-3 text-sm leading-5 text-[var(--ll-error-ink)]"
              >
                <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            ) : loading ? (
              <div className="space-y-3" role="status" aria-busy="true" aria-label="Memuat pelanggan">
                <p className="flex items-center gap-2 text-sm text-[var(--ll-muted)]">
                  <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> Memuat pelanggan...
                </p>
                {Array.from({ length: 4 }, (_, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-4 rounded-[22px] border border-[var(--ll-line)] bg-[var(--ll-field)]/40 p-4"
                  >
                    <div className="h-11 w-11 shrink-0 rounded-[16px] bg-[var(--ll-muted)]/20 motion-safe:animate-pulse" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-40 max-w-full rounded bg-[var(--ll-muted)]/20 motion-safe:animate-pulse" />
                      <div className="h-3 w-52 max-w-full rounded bg-[var(--ll-muted)]/15 motion-safe:animate-pulse" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <>
                <p className="text-xs text-[var(--ll-muted)]" aria-live="polite">
                  {debouncedSearch
                    ? `${filteredCustomers.length} hasil pencarian`
                    : `Menampilkan ${filteredCustomers.length} dari ${customers.length} pelanggan`}
                </p>

                {filteredCustomers.length === 0 ? (
                  <div className="rounded-[22px] border border-dashed border-[var(--ll-line)] px-4 py-14 text-center">
                    <Wifi aria-hidden="true" className="mx-auto mb-3 h-10 w-10 text-[var(--ll-muted)]/40" />
                    <p className="text-sm font-medium text-[var(--ll-ink)]">
                      {debouncedSearch ? 'Tidak ada pelanggan yang cocok.' : 'Belum ada pelanggan aktif.'}
                    </p>
                    <p className="mx-auto mt-1 max-w-[34ch] text-xs leading-relaxed text-[var(--ll-muted)]">
                      {debouncedSearch
                        ? 'Coba kata kunci lain: nama, alamat, atau nama paket.'
                        : 'Tambahkan pelanggan lewat menu tagihan untuk mulai mencatat.'}
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-3">
                    {filteredCustomers.map((customer, index) => {
                      const statuses = billings[customer._id] || [];
                      const hasPaid = statuses.some((billing) => billing.status === 'TF' || billing.status === 'Cash' || billing.status === 'Lunas');
                      const hasInstallment = statuses.some((billing) => billing.status === 'Nyicil');

                      return (
                        <li key={customer._id}>
                          <Link
                            href={`/customers/${customer._id}?name=${encodeURIComponent(customer.name)}`}
                            className="group flex items-start gap-4 rounded-[22px] border border-[var(--ll-line)] bg-[var(--ll-field)]/40 p-4 transition-colors hover:bg-[var(--ll-chip)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] motion-safe:animate-fade-in"
                            style={{ animationDelay: `${Math.min(index, 9) * 35}ms` }}
                          >
                            <div
                              aria-hidden="true"
                              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px] bg-[var(--ll-chip)] text-sm font-semibold text-[var(--ll-accent)]"
                            >
                              {customer.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[15px] font-medium text-[var(--ll-ink)]">{customer.name}</p>
                              <p className="mt-1 flex items-start gap-1.5 text-xs text-[var(--ll-muted)]">
                                <MapPin aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                <span className="truncate">{customer.address || 'Alamat belum diisi'}</span>
                              </p>
                              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--ll-muted)]">
                                <span className="inline-flex items-center gap-1">
                                  <CalendarDays aria-hidden="true" className="h-3 w-3" />
                                  {formatDateTime(customer.createdAt)}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <UserRound aria-hidden="true" className="h-3 w-3" />
                                  {customer.createdBy || 'Admin'}
                                </span>
                              </div>
                              <div className="mt-2.5 flex flex-wrap gap-1.5">
                                {hasPaid && (
                                  <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${STATUS_BADGES.lunas}`}>
                                    Lunas
                                  </span>
                                )}
                                {hasInstallment && (
                                  <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${STATUS_BADGES.nyicil}`}>
                                    Nyicil
                                  </span>
                                )}
                                {!hasPaid && !hasInstallment && statuses.length > 0 && (
                                  <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${STATUS_BADGES.belum}`}>
                                    Belum Bayar
                                  </span>
                                )}
                                {statuses.length === 0 && (
                                  <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${STATUS_BADGES.baru}`}>
                                    Baru
                                  </span>
                                )}
                              </div>
                            </div>
                            <ChevronRight
                              aria-hidden="true"
                              className="mt-1 h-4 w-4 shrink-0 text-[var(--ll-muted)] transition-colors group-hover:text-[var(--ll-accent)]"
                            />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
