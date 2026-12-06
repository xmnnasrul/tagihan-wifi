'use client';

import { useCallback, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  History,
  Loader2,
  ScrollText,
} from 'lucide-react';
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/components/ui/responsive-dialog';
import { useCurrentUser } from '@/components/CurrentUserProvider';
import { cn } from '@/lib/utils';

interface AuditEntry {
  _id: string;
  actorUsername: string;
  action: string;
  entityType: string;
  entityLabel: string;
  summary: string;
  changes?: {
    before: Record<string, string | number | boolean | null> | null;
    after: Record<string, string | number | boolean | null> | null;
  } | null;
  createdAt: string;
}

const changeFieldLabels: Record<string, string> = {
  name: 'Nama',
  address: 'Alamat',
  packageId: 'ID paket',
  status: 'Status',
  archivedAt: 'Waktu arsip',
  price: 'Harga paket',
  speed: 'Kecepatan',
  description: 'Deskripsi',
  paidAmount: 'Total dibayar',
  installmentAmount: 'Total cicilan',
  totalDue: 'Total tagihan',
  note: 'Catatan',
  paymentCount: 'Jumlah pembayaran',
  isActive: 'Status akun',
  username: 'Username',
  role: 'Peran',
  credential: 'Password',
  tokenVersion: 'Versi sesi',
};

const formatChangeValue = (field: string, value: string | number | boolean | null) => {
  if (value === null) return 'Tidak ada';
  if (field === 'isActive' && typeof value === 'boolean') return value ? 'Aktif' : 'Nonaktif';
  if (field === 'status') {
    const labels: Record<string, string> = {
      TF: 'Transfer', Cash: 'Tunai', Nyicil: 'Nyicil', Lunas: 'Lunas',
      'Belum Bayar': 'Belum Bayar', active: 'Aktif', inactive: 'Diarsipkan',
    };
    return labels[String(value)] || String(value);
  }
  if (['price', 'paidAmount', 'installmentAmount', 'totalDue'].includes(field) && typeof value === 'number') {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);
  }
  if (field === 'archivedAt' && typeof value === 'string') {
    return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
  }
  return String(value);
};

const categoryLabels: Record<string, string> = {
  all: 'Semua kategori',
  billing: 'Tagihan',
  customer: 'Pelanggan',
  package: 'Paket',
  admin: 'Admin',
};

const actionLabels: Record<string, string> = {
  'billing.created': 'Tagihan dibuat',
  'billing.payment_added': 'Pembayaran dicatat',
  'billing.updated': 'Tagihan diperbarui',
  'billing.deleted': 'Tagihan dihapus',
  'customer.created': 'Pelanggan ditambahkan',
  'customer.updated': 'Pelanggan diperbarui',
  'customer.archived': 'Pelanggan diarsipkan',
  'customer.restored': 'Pelanggan dipulihkan',
  'customer.deleted': 'Pelanggan dihapus permanen',
  'package.created': 'Paket ditambahkan',
  'package.updated': 'Paket diperbarui',
  'package.deleted': 'Paket dihapus',
  'admin.created': 'Admin ditambahkan',
  'admin.activated': 'Admin diaktifkan',
  'admin.deactivated': 'Admin dinonaktifkan',
  'admin.password_reset': 'Password admin direset',
  'admin.password_changed': 'Password admin diubah',
  'user.created': 'Pengguna ditambahkan',
  'user.activated': 'Pengguna diaktifkan',
  'user.deactivated': 'Pengguna dinonaktifkan',
};

const formatTime = (value: string) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

const formatTimeParts = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { day: value, clock: '' };
  return {
    day: new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short' }).format(date),
    clock: new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false }).format(date),
  };
};

const rowVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

export default function AuditPage() {
  const currentUser = useCurrentUser();
  const reduced = useReducedMotion();
  const canViewAudit = currentUser?.roles.some((role) => role === 'admin' || role === 'superadmin') ?? false;
  const [category, setCategory] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [items, setItems] = useState<AuditEntry[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const fetchItems = useCallback(async (requestedPage: number, replace: boolean) => {
    if (replace) setLoading(true);
    else setLoadingMore(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(requestedPage) });
      if (category !== 'all') params.set('entityType', category);
      if (dateFilter) {
        params.set('date', dateFilter);
        params.set('timezoneOffset', String(new Date().getTimezoneOffset()));
      }
      const response = await fetch(`/api/audit?${params.toString()}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal memuat log aktivitas');
      setItems((current) => (replace ? data.items : [...current, ...data.items]));
      setPage(requestedPage);
      setHasMore(data.hasMore);
    } catch (fetchError) {
      setError(fetchError instanceof Error ? fetchError.message : 'Gagal memuat log aktivitas');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [category, dateFilter]);

  useEffect(() => {
    if (canViewAudit) void fetchItems(1, true);
  }, [canViewAudit, fetchItems]);

  useEffect(() => {
    if (selectedId && !items.find((item) => item._id === selectedId)) {
      setSelectedId(null);
      setOpen(false);
    }
  }, [items, selectedId]);

  const item = items.find((entry) => entry._id === selectedId);
  const todayCount = items.filter(
    (entry) => new Date(entry.createdAt).toDateString() === new Date().toDateString()
  ).length;
  const isFiltered = category !== 'all' || dateFilter !== '';

  if (!canViewAudit) {
    return (
      <div role="alert" className="rounded-lg border border-border bg-card px-5 py-4 text-sm text-muted-foreground">
        Log aktivitas hanya dapat diakses admin.
      </div>
    );
  }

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

      <header className="relative z-10 mx-auto flex w-full max-w-[620px] items-center justify-between px-5 pb-1 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <p className="ledger-mono flex items-center gap-2 text-[var(--ll-ink)]">
          <ScrollText aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.2} />
          Buku Aktivitas
        </p>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-[620px] flex-1 flex-col pb-6">
        <section aria-labelledby="audit-title" className="px-5 pb-5 pt-5">
          <h1
            id="audit-title"
            className="ledger-title ledger-reveal max-w-[12ch] text-[clamp(2.2rem,9vw,3rem)] font-medium leading-[1.02]"
            style={{ '--ledger-delay': '0.04s' } as React.CSSProperties}
          >
            Log Aktivitas.
          </h1>
          <p
            className="ledger-reveal mt-4 max-w-[34ch] text-[15px] leading-[1.55] text-[var(--ll-muted)]"
            style={{ '--ledger-delay': '0.12s' } as React.CSSProperties}
          >
            Catatan perubahan data dan akun petugas, urut dari yang terbaru.
          </p>
        </section>

        <section aria-labelledby="audit-recap-title" className="px-5 pb-5">
          <h2 id="audit-recap-title" className="sr-only">Ringkasan aktivitas</h2>
          <div
            aria-live="polite"
            className="ledger-reveal grid grid-cols-2 gap-2.5"
            style={{ '--ledger-delay': '0.18s' } as React.CSSProperties}
          >
            <div className="relative overflow-hidden rounded-xl border border-[var(--ll-line)] bg-[var(--ll-sheet)]/70 px-3.5 py-3">
              <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-[var(--ll-accent)]" />
              <p className="ledger-mono text-[var(--ll-muted)]">Entri dimuat</p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums text-[var(--ll-ink)]">
                {loading ? '–' : items.length}
              </p>
            </div>
            <div className="relative overflow-hidden rounded-xl border border-[var(--ll-line)] bg-[var(--ll-sheet)]/70 px-3.5 py-3">
              <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-[var(--ll-line)]" />
              <p className="ledger-mono text-[var(--ll-muted)]">Hari ini</p>
              <p className="mt-1.5 text-xl font-semibold tabular-nums text-[var(--ll-ink)]">
                {loading ? '–' : todayCount}
              </p>
            </div>
          </div>
        </section>

        <section className="ledger-sheet mt-auto rounded-t-[26px] px-5 pb-6 pt-6 md:mb-10 md:rounded-[26px] md:pb-7">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="min-w-0">
              <label htmlFor="audit-date" className="mb-2 block text-[13px] font-medium text-[var(--ll-ink)]">
                Tanggal
              </label>
              <div className="relative">
                <CalendarDays
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ll-placeholder)]"
                />
                <input
                  id="audit-date"
                  type="date"
                  value={dateFilter}
                  data-empty={dateFilter === ''}
                  onChange={(event) => setDateFilter(event.target.value)}
                  className="ledger-field date-input-calendar !pl-10 text-[15px]"
                />
              </div>
            </div>
            <div className="min-w-0">
              <label htmlFor="audit-category" className="mb-2 block text-[13px] font-medium text-[var(--ll-ink)]">
                Kategori
              </label>
              <div className="relative">
                <select
                  id="audit-category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="ledger-field appearance-none pr-10 text-[15px]"
                >
                  {Object.entries(categoryLabels).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ll-placeholder)]"
                />
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between gap-3">
            <h2 className="text-sm font-medium text-[var(--ll-ink)]">Riwayat</h2>
            {isFiltered && (
              <button
                type="button"
                onClick={() => {
                  setCategory('all');
                  setDateFilter('');
                }}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-[var(--ll-muted)] transition-colors hover:bg-[var(--ll-chip)] hover:text-[var(--ll-ink)]"
              >
                <History aria-hidden="true" className="h-3.5 w-3.5" />
                Hapus filter
              </button>
            )}
          </div>

          {error ? (
            <div role="alert" className="mt-4 rounded-xl border border-[var(--ll-line)] bg-[var(--ll-error-bg)] px-4 py-3.5">
              <p className="text-sm font-medium text-[var(--ll-error-ink)]">Log aktivitas gagal dimuat.</p>
              <p className="mt-0.5 text-xs text-[var(--ll-error-ink)]/80">{error}</p>
              <button
                type="button"
                onClick={() => void fetchItems(1, true)}
                className="mt-3 inline-flex min-h-11 items-center justify-center rounded-lg bg-[var(--ll-ink)] px-3.5 text-xs font-medium text-[var(--ll-sheet)]"
              >
                Coba lagi
              </button>
            </div>
          ) : loading ? (
            <div role="status" aria-label="Memuat log aktivitas" className="mt-4 overflow-hidden rounded-xl border border-[var(--ll-line)]">
              <div className="border-b border-[var(--ll-line)] bg-[var(--ll-field)] px-3.5 py-2.5">
                <div className="h-2.5 w-28 animate-pulse rounded-full bg-[var(--ll-line)]" />
              </div>
              <div className="divide-y divide-[var(--ll-line)]">
                {[0, 1, 2, 3].map((row) => (
                  <div key={row} className="grid grid-cols-[52px_minmax(0,1fr)] gap-3 px-3.5 py-3.5">
                    <div className="h-9 animate-pulse rounded-lg bg-[var(--ll-field)]" />
                    <div className="space-y-2 py-0.5">
                      <div className="h-3 w-2/3 animate-pulse rounded-full bg-[var(--ll-field)]" />
                      <div className="h-2.5 w-1/2 animate-pulse rounded-full bg-[var(--ll-field)]" />
                    </div>
                  </div>
                ))}
              </div>
              <span className="sr-only">Memuat log aktivitas…</span>
            </div>
          ) : items.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-[var(--ll-line)] px-4 py-10 text-center">
              <History aria-hidden="true" className="mx-auto h-6 w-6 text-[var(--ll-placeholder)]" />
              <p className="mt-2.5 text-sm font-medium text-[var(--ll-ink)]">Belum ada aktivitas tercatat</p>
              <p className="mt-1 text-xs text-[var(--ll-muted)]">
                {isFiltered ? 'Coba hapus filter untuk melihat semua entri.' : 'Perubahan data akan muncul di sini.'}
              </p>
            </div>
          ) : (
            <>
              <div className="mt-4 overflow-hidden rounded-xl border border-[var(--ll-line)]">
                <div className="grid grid-cols-[52px_minmax(0,1fr)_20px] items-center gap-3 border-b border-[var(--ll-line)] bg-[var(--ll-field)] px-3.5 py-2.5">
                  <span className="ledger-mono text-[var(--ll-muted)]">Waktu</span>
                  <span className="ledger-mono text-[var(--ll-muted)]">Aktivitas</span>
                  <span aria-hidden="true" />
                </div>
                {items.map((entry) => {
                  const { day, clock } = formatTimeParts(entry.createdAt);
                  const hasChanges =
                    !!entry.changes &&
                    (Object.keys(entry.changes.before || {}).length > 0 ||
                      Object.keys(entry.changes.after || {}).length > 0);
                  return (
                    <motion.button
                      key={entry._id}
                      type="button"
                      variants={rowVariants}
                      initial={reduced ? false : 'hidden'}
                      animate="visible"
                      whileTap={reduced ? undefined : { scale: 0.995 }}
                      aria-haspopup="dialog"
                      aria-label={`${actionLabels[entry.action] || entry.action}, ${entry.entityLabel}, ${formatTime(entry.createdAt)}`}
                      onClick={() => {
                        setSelectedId(entry._id);
                        setOpen(true);
                      }}
                      className={cn(
                        'grid min-h-[64px] w-full grid-cols-[52px_minmax(0,1fr)_20px] items-center gap-3 border-b border-[var(--ll-line)] px-3.5 py-3 text-left transition-colors last:border-b-0',
                        'hover:bg-[var(--ll-field)] focus-visible:bg-[var(--ll-field)] focus-visible:outline-none',
                        selectedId === entry._id && 'bg-[var(--ll-field)]'
                      )}
                    >
                      <span className="flex flex-col leading-tight text-[var(--ll-muted)]">
                        <span className="text-[11px] font-medium uppercase tracking-wider">{day}</span>
                        <span className="mt-0.5 text-[11px] tabular-nums">{clock}</span>
                      </span>
                      <span className="min-w-0">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span className="truncate text-sm font-medium text-[var(--ll-ink)]">
                            {actionLabels[entry.action] || entry.action}
                          </span>
                          {hasChanges && <span aria-hidden="true" className="h-1 w-1 shrink-0 rounded-full bg-[var(--ll-accent)]" />}
                        </span>
                        <span className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-[var(--ll-muted)]">
                          <span className="shrink-0 rounded bg-[var(--ll-chip)] px-1.5 py-0.5 text-[10px]">
                            {categoryLabels[entry.entityType] || entry.entityType}
                          </span>
                          <span className="truncate" title={entry.entityLabel}>{entry.entityLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate" title={entry.actorUsername}>{entry.actorUsername}</span>
                        </span>
                      </span>
                      <ChevronRight aria-hidden="true" className="h-4 w-4 text-[var(--ll-placeholder)]" />
                    </motion.button>
                  );
                })}
              </div>

              <div className="mt-4 flex items-center justify-between gap-3">
                <p className="ledger-mono text-[var(--ll-muted)]">
                  {items.length} entri{hasMore ? ' · sebagian' : ''}
                </p>
                {hasMore && (
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() => void fetchItems(page + 1, false)}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--ll-line)] px-4 text-xs font-medium text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-field)] disabled:opacity-60"
                  >
                    {loadingMore && <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />}
                    {loadingMore ? 'Memuat…' : 'Muat lebih banyak'}
                  </button>
                )}
              </div>
            </>
          )}
        </section>
      </main>

      <ResponsiveDialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setSelectedId(null);
        }}
      >
        <ResponsiveDialogContent className="ledger-chrome border-[var(--ll-line)] bg-[var(--ll-sheet)] p-5 text-[var(--ll-ink)] md:max-w-lg md:rounded-[24px] md:p-6">
          {item ? (
            <>
              <ResponsiveDialogHeader>
                <p className="ledger-mono text-[var(--ll-accent)]">Rincian entri</p>
                <ResponsiveDialogTitle className="ledger-title pr-8 text-xl font-semibold leading-tight">
                  {actionLabels[item.action] || item.action}
                </ResponsiveDialogTitle>
                <ResponsiveDialogDescription className="text-xs text-[var(--ll-muted)]">
                  {item.actorUsername} · {item.entityLabel} · {formatTime(item.createdAt)}
                </ResponsiveDialogDescription>
              </ResponsiveDialogHeader>

              <div className="mt-4">
                {(() => {
                  const before = item.changes?.before || {};
                  const after = item.changes?.after || {};
                  const fields = Array.from(new Set([...Object.keys(before), ...Object.keys(after)]));
                  if (fields.length === 0) {
                    return (
                      <p className="rounded-xl border border-dashed border-[var(--ll-line)] px-4 py-6 text-center text-sm text-[var(--ll-muted)]">
                        Rincian sebelum/sesudah tidak tersedia untuk aktivitas ini.
                      </p>
                    );
                  }
                  return (
                    <ul className="divide-y divide-[var(--ll-line)] overflow-hidden rounded-xl border border-[var(--ll-line)]">
                      {fields.map((field) => {
                        const beforeExists = Object.prototype.hasOwnProperty.call(before, field);
                        const afterExists = Object.prototype.hasOwnProperty.call(after, field);
                        const beforeValue = beforeExists
                          ? formatChangeValue(field, before[field])
                          : item.changes?.before === null ? 'Belum ada' : '—';
                        const afterValue = afterExists
                          ? formatChangeValue(field, after[field])
                          : item.changes?.after === null ? 'Dihapus' : '—';
                        return (
                          <li key={field} className="bg-[var(--ll-field)]/50 px-3.5 py-3">
                            <p className="ledger-mono text-[var(--ll-muted)]">{changeFieldLabels[field] || field}</p>
                            <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm">
                              <span className="break-words text-[var(--ll-muted)] line-through">{beforeValue}</span>
                              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[var(--ll-placeholder)]" />
                              <span className="break-words font-medium text-[var(--ll-ink)]">{afterValue}</span>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  );
                })()}
              </div>

              <p className="mt-4 text-xs leading-relaxed text-[var(--ll-muted)]">
                Entri mencatat pelaku, waktu, dan nilai sebelum-sesudah perubahan.
              </p>

              <ResponsiveDialogFooter className="mt-5">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setSelectedId(null);
                  }}
                  className="ledger-cta inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium md:w-auto"
                >
                  <ArrowRight aria-hidden="true" className="h-4 w-4 rotate-180" />
                  Kembali ke daftar
                </button>
              </ResponsiveDialogFooter>
            </>
          ) : null}
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </div>
  );
}
