'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Loader2, RotateCcw, ScanLine, Search } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { cn, formatRupiah } from '@/lib/utils';
import LedgerPage, { LedgerPageIntro } from '@/components/LedgerPage';

interface Customer {
  _id: string;
  name: string;
  address: string;
  packageId: { name: string; price: number } | null;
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
    <LedgerPage
      header={
        <p className="ledger-mono flex items-center gap-2 text-[var(--ll-ink)]">
          <ScanLine aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.2} />
          Pencocokan Nota
        </p>
      }
    >
      <LedgerPageIntro
        id="cek-nota-title"
        title="Cek Nota."
        description="Pencocokan nota pembayaran pelanggan dengan data lapangan secara presisi."
        breadcrumb={['Alamat', 'Pelanggan', 'Total']}
        className="pb-6 pt-5"
      />

        <section className="ledger-sheet mt-auto rounded-t-sheet px-5 pb-6 pt-6 md:mb-10 md:mt-8 md:rounded-sheet md:pb-7">
          <div className="space-y-5">
            <div className="group">
              <label
                htmlFor="address-search"
                className="mb-2 block text-label font-medium text-[var(--ll-ink)] transition-colors group-focus-within:text-[var(--ll-accent)]"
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
              className="grid grid-cols-2 gap-2.5 sm:grid-cols-3"
            >
              <div className="relative overflow-hidden rounded-card border border-[var(--ll-line)] bg-[var(--ll-field)] px-3 py-2.5">
                <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-[var(--ll-accent)]" />
                <p className="text-micro uppercase tracking-wider text-[var(--ll-muted)]">Ditemukan</p>
                <motion.p key={visibleCustomers.length} initial={enterAnimation} animate={{ opacity: 1, y: 0 }} className="mt-1 truncate text-base font-semibold tabular-nums text-[var(--ll-ink)] sm:text-lg">
                  {loading ? '–' : visibleCustomers.length}
                </motion.p>
              </div>
              <div className="relative overflow-hidden rounded-card border border-[var(--ll-line)] bg-[var(--ll-field)] px-3 py-2.5">
                <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-emerald-600 dark:bg-emerald-400" />
                <p className="text-micro uppercase tracking-wider text-[var(--ll-muted)]">Dicentang</p>
                <motion.p key={checkedCustomers.length} initial={enterAnimation} animate={{ opacity: 1, y: 0 }} className="mt-1 truncate text-base font-semibold tabular-nums text-[var(--ll-ink)] sm:text-lg">
                  {checkedCustomers.length}
                </motion.p>
              </div>
              <div className="relative col-span-2 overflow-hidden rounded-card border border-[var(--ll-line)] bg-[var(--ll-field)] px-3 py-2.5 sm:col-span-1">
                <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-orange-600 dark:bg-orange-400" />
                <p className="text-micro uppercase tracking-wider text-[var(--ll-muted)]">Total</p>
                <motion.p key={totalAmount} initial={enterAnimation} animate={{ opacity: 1, y: 0 }} className="mt-1 break-words text-base font-semibold tabular-nums text-[var(--ll-ink)] sm:text-lg">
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
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[var(--ll-muted)] transition-colors hover:bg-[var(--ll-chip)] hover:text-[var(--ll-ink)] disabled:opacity-40"
                >
                  <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                  Reset centang
                </button>
              </div>

              <div className="overflow-hidden rounded-panel border border-[var(--ll-line)] bg-[var(--ll-field)]">
                <div className="grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-2 border-b border-[var(--ll-line)] bg-[var(--ll-field)] px-3 py-2.5 text-mini font-medium text-[var(--ll-muted)]">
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
                  <div role="alert" className="ledger-error flex min-h-36 flex-col items-center justify-center gap-3 px-4 text-center">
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
    </LedgerPage>
  );
}
