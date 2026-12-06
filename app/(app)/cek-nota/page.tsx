'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Loader2, RotateCcw, ScanLine, Search } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';

interface Customer {
  _id: string;
  name: string;
  address: string;
  packageId: { name: string; price: number } | null;
}

function formatRupiah(amount: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function CekNotaPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 150);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;

    async function fetchCustomers() {
      setLoading(true);
      setError('');
      try {
        const response = await fetch('/api/customers', { cache: 'no-store' });
        const data = await response.json();
        if (!response.ok || !Array.isArray(data)) {
          throw new Error(data.error || 'Gagal memuat data pelanggan');
        }
        if (active) setCustomers(data as Customer[]);
      } catch (fetchError) {
        if (active) {
          setError(fetchError instanceof Error ? fetchError.message : 'Gagal memuat data pelanggan');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchCustomers();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const visibleCustomers = useMemo(() => {
    const villageSearch = debouncedSearch.trim().toLocaleLowerCase('id-ID');
    if (!villageSearch) return [];
    return customers.filter((customer) => (customer.address || '').toLocaleLowerCase('id-ID').includes(villageSearch));
  }, [customers, debouncedSearch]);

  const orderedCustomers = useMemo(() => {
    const selectionOrder = new Map(Array.from(selectedIds, (customerId, index) => [customerId, index]));
    return visibleCustomers
      .map((customer, originalIndex) => ({ customer, originalIndex }))
      .sort((left, right) => {
        const leftSelection = selectionOrder.get(left.customer._id);
        const rightSelection = selectionOrder.get(right.customer._id);
        if (leftSelection !== undefined && rightSelection !== undefined) return rightSelection - leftSelection;
        if (leftSelection !== undefined) return -1;
        if (rightSelection !== undefined) return 1;
        return left.originalIndex - right.originalIndex;
      })
      .map(({ customer }) => customer);
  }, [visibleCustomers, selectedIds]);

  const checkedCustomers = visibleCustomers.filter((customer) => selectedIds.has(customer._id));
  const totalAmount = checkedCustomers.reduce((total, customer) => total + (Number(customer.packageId?.price) || 0), 0);
  const enterAnimation = prefersReducedMotion ? false : { opacity: 0, y: 8 };

  const toggleCustomer = (customerId: string, checked: boolean) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (checked) next.add(customerId);
      else next.delete(customerId);
      return next;
    });
  };

  const updateSearch = (value: string) => {
    setSearch(value);
    setSelectedIds(new Set());
  };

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

      <header className="relative z-10 mx-auto flex w-full max-w-[520px] items-center justify-between px-5 pb-1 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <p className="ledger-mono flex items-center gap-2 text-[var(--ll-ink)]">
          <ScanLine aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.2} />
          Pencocokan Nota
        </p>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-[520px] flex-1 flex-col pb-6">
        <section aria-labelledby="cek-nota-title" className="px-5 pb-6 pt-5">
          <h1
            id="cek-nota-title"
            className="ledger-title ledger-reveal max-w-[11ch] text-[clamp(2.2rem,9vw,3rem)] font-medium leading-[1.02]"
            style={{ '--ledger-delay': '0.04s' } as React.CSSProperties}
          >
            Cek Nota.
          </h1>
          <p
            className="ledger-reveal mt-4 max-w-[31ch] text-[15px] leading-[1.55] text-[var(--ll-muted)]"
            style={{ '--ledger-delay': '0.12s' } as React.CSSProperties}
          >
            Pencocokan nota pembayaran pelanggan dengan data lapangan secara presisi.
          </p>
          <p
            className="ledger-mono ledger-reveal mt-7 flex flex-wrap items-center gap-x-2 gap-y-1 text-[var(--ll-muted)]"
            style={{ '--ledger-delay': '0.2s' } as React.CSSProperties}
          >
            <span>Alamat</span>
            <span aria-hidden="true" className="text-[var(--ll-line)]">/</span>
            <span>Pelanggan</span>
            <span aria-hidden="true" className="text-[var(--ll-line)]">/</span>
            <span>Total</span>
          </p>
        </section>

        <section className="ledger-sheet mt-auto rounded-t-[26px] px-5 pb-6 pt-6 md:mb-10 md:mt-8 md:rounded-[26px] md:pb-7">
          <div className="space-y-5">
            <div className="group">
              <label
                htmlFor="address-search"
                className="mb-2 block text-[13px] font-medium text-[var(--ll-ink)] transition-colors group-focus-within:text-[var(--ll-accent)]"
              >
                Cari alamat
              </label>
              <div className="relative">
                <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ll-placeholder)]" />
                <input
                  id="address-search"
                  type="text"
                  value={search}
                  onChange={(event) => updateSearch(event.target.value)}
                  placeholder="Masukkan alamat pelanggan"
                  className="ledger-field !pl-10"
                  autoComplete="off"
                  spellCheck={false}
                />
              </div>
            </div>

            <section
              aria-label="Ringkasan pencocokan"
              aria-live="polite"
              className="grid grid-cols-3 gap-2.5"
            >
              <div className="relative overflow-hidden rounded-xl border border-[var(--ll-line)] bg-[var(--ll-field)] px-3 py-2.5">
                <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-[var(--ll-accent)]" />
                <p className="text-[10px] uppercase tracking-wider text-[var(--ll-muted)]">Ditemukan</p>
                <motion.p key={visibleCustomers.length} initial={enterAnimation} animate={{ opacity: 1, y: 0 }} className="mt-1 truncate text-base font-semibold tabular-nums text-[var(--ll-ink)] sm:text-lg">
                  {loading ? '–' : visibleCustomers.length}
                </motion.p>
              </div>
              <div className="relative overflow-hidden rounded-xl border border-[var(--ll-line)] bg-[var(--ll-field)] px-3 py-2.5">
                <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-emerald-600 dark:bg-emerald-400" />
                <p className="text-[10px] uppercase tracking-wider text-[var(--ll-muted)]">Dicentang</p>
                <motion.p key={checkedCustomers.length} initial={enterAnimation} animate={{ opacity: 1, y: 0 }} className="mt-1 truncate text-base font-semibold tabular-nums text-[var(--ll-ink)] sm:text-lg">
                  {checkedCustomers.length}
                </motion.p>
              </div>
              <div className="relative overflow-hidden rounded-xl border border-[var(--ll-line)] bg-[var(--ll-field)] px-3 py-2.5">
                <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-orange-600 dark:bg-orange-400" />
                <p className="text-[10px] uppercase tracking-wider text-[var(--ll-muted)]">Total</p>
                <motion.p key={totalAmount} initial={enterAnimation} animate={{ opacity: 1, y: 0 }} className="mt-1 truncate text-xs font-semibold tabular-nums text-[var(--ll-ink)] sm:text-sm">
                  {formatRupiah(totalAmount)}
                </motion.p>
              </div>
            </section>

            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium text-[var(--ll-ink)]">Daftar pelanggan</h2>
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  disabled={checkedCustomers.length === 0}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[var(--ll-muted)] transition-colors hover:bg-[var(--ll-chip)] hover:text-[var(--ll-ink)] disabled:opacity-40"
                >
                  <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                  Reset centang
                </button>
              </div>

              <div className="overflow-hidden rounded-xl border border-[var(--ll-line)] bg-[var(--ll-field)]/45">
                <div className="grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-2 border-b border-[var(--ll-line)] bg-[var(--ll-field)] px-3 py-2.5 text-[11px] font-medium text-[var(--ll-muted)]">
                  <span className="text-center">Cek</span>
                  <span>Nama & Alamat</span>
                  <span className="text-right">Nominal</span>
                </div>

                {!search.trim() ? (
                  <div className="px-4 py-10 text-center">
                    <Search aria-hidden="true" className="mx-auto h-5 w-5 text-[var(--ll-placeholder)]" />
                    <p className="mt-2.5 text-sm font-medium text-[var(--ll-ink)]">Cari alamat untuk mulai</p>
                    <p className="mt-1 text-xs text-[var(--ll-muted)]">Pelanggan akan dicocokkan berdasarkan alamatnya.</p>
                  </div>
                ) : loading ? (
                  <div className="flex min-h-36 items-center justify-center gap-2 text-sm text-[var(--ll-muted)]" role="status">
                    <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> Memuat pelanggan...
                  </div>
                ) : error ? (
                  <div role="alert" className="flex min-h-36 flex-col items-center justify-center gap-3 px-4 text-center">
                    <p className="text-sm text-[var(--ll-error-ink)]">{error}</p>
                    <button
                      type="button"
                      onClick={() => setReloadKey((key) => key + 1)}
                      className="inline-flex h-9 items-center justify-center rounded-lg bg-[var(--ll-field)] px-3 text-xs font-medium text-[var(--ll-ink)] hover:bg-[var(--ll-field-active)]"
                    >
                      Coba lagi
                    </button>
                  </div>
                ) : visibleCustomers.length === 0 ? (
                  <div className="px-4 py-10 text-center">
                    <p className="text-sm font-medium text-[var(--ll-ink)]">Tidak ada pelanggan ditemukan</p>
                    <p className="mt-1 text-xs text-[var(--ll-muted)]">Periksa ejaan alamat atau coba kata lain.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--ll-line)]">
                    {orderedCustomers.map((customer, index) => {
                      const isChecked = selectedIds.has(customer._id);
                      return (
                        <motion.div
                          key={customer._id}
                          layout={!prefersReducedMotion}
                          initial={enterAnimation}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            layout: { duration: prefersReducedMotion ? 0 : 0.28, ease: 'easeInOut' },
                            opacity: { duration: prefersReducedMotion ? 0 : 0.18, delay: prefersReducedMotion ? 0 : Math.min(index, 6) * 0.025 },
                          }}
                          className={cn(
                            'grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-2 px-3 py-3 transition-colors',
                            isChecked && 'bg-[var(--ll-accent)]/[0.06]'
                          )}
                        >
                          <div className="flex justify-center">
                            <Checkbox
                              id={`receipt-${customer._id}`}
                              checked={isChecked}
                              onCheckedChange={(checked) => toggleCustomer(customer._id, checked === true)}
                              aria-label={`Tandai ${customer.name}`}
                            />
                          </div>
                          <label htmlFor={`receipt-${customer._id}`} className="min-w-0 cursor-pointer pr-2">
                            <span className="block truncate text-sm font-medium text-[var(--ll-ink)]">{customer.name}</span>
                            <span className="mt-0.5 block truncate text-xs text-[var(--ll-muted)]">{customer.address || 'Alamat belum diisi'}</span>
                          </label>
                          <span className="text-right text-sm font-medium tabular-nums text-[var(--ll-ink)]">
                            {formatRupiah(Number(customer.packageId?.price) || 0)}
                          </span>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
