'use client';

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  Clock,
  History,
  Loader2,
} from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/components/ui/responsive-dialog';
import { useCurrentUser } from '@/components/CurrentUserProvider';
import { useMediaQuery } from '@/hooks/use-media-query';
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
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3 },
  },
};

const fieldVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.22 },
  },
};

export default function AuditPage() {
  const currentUser = useCurrentUser();
  const reduced = useReducedMotion();
  const rowMotion = reduced
    ? { hidden: { opacity: 1, y: 0 }, visible: { opacity: 1, y: 0 } }
    : rowVariants;
  const tapMotion = reduced ? undefined : { scale: 0.995 };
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
  const today = new Date().toISOString().slice(0, 10);
  const isMobile = useMediaQuery('(max-width: 767px)');

  if (!canViewAudit) {
    return (
      <div role="alert" className="rounded-lg border border-border bg-card px-5 py-4 text-sm text-muted-foreground">
        Log aktivitas hanya dapat diakses admin.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Log Aktivitas</h1>
          <p className="mt-1 text-sm text-muted-foreground">Catatan perubahan data dan akun admin.</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="px-4 py-3 rounded-xl border border-border bg-card">
            <p className="text-xs text-muted-foreground">Total entri</p>
            <p className="text-lg font-bold">{items.length}</p>
          </div>
          <div className="px-4 py-3 rounded-xl border border-border bg-card">
            <p className="text-xs text-muted-foreground">Aktivitas hari ini</p>
            <p className="text-lg font-bold text-primary">{items.filter((entry) => entry.createdAt.slice(0, 10) === today).length}</p>
          </div>
        </div>
      </div>

      <div className="grid w-full grid-cols-2 gap-2 sm:w-auto sm:gap-3">
        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="audit-date" className="text-xs text-muted-foreground">Tanggal aktivitas</Label>
          <div className="relative">
            <Input
              id="audit-date"
              type="date"
              value={dateFilter}
              data-empty={dateFilter === ''}
              onChange={(event) => setDateFilter(event.target.value)}
              className="date-input-calendar min-w-0 w-full px-2 pr-9 text-xs sm:px-3 sm:text-sm"
            />
            <CalendarDays aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          </div>
        </div>
        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="audit-category" className="text-xs text-muted-foreground">Kategori</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger id="audit-category" aria-label="Filter kategori aktivitas" className="min-w-0 w-full px-2 sm:px-3">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(categoryLabels).map(([value, label]) => (
                <SelectItem key={value} value={value}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

      {loading ? (
        <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Memuat log...
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center text-muted-foreground">
          <History className="h-10 w-10 opacity-50" />
          <p className="text-sm">Tidak ada aktivitas untuk filter yang dipilih.</p>
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden [&>div]:overflow-x-clip">
            <Table className="w-full table-fixed border-collapse">
              <caption className="sr-only">Daftar log aktivitas</caption>
              <TableHeader>
                <TableRow className="[&_tr]:border-b-0">
                  <TableHead className="w-[60px] px-2 py-3 text-left text-[10px] font-medium text-muted-foreground uppercase tracking-wide sm:w-[156px] sm:tracking-wider sm:px-4 sm:text-xs">
                    Waktu
                  </TableHead>
                  <TableHead className="w-[76px] px-2 py-3 text-left text-[10px] font-medium text-muted-foreground uppercase tracking-wide sm:w-[140px] sm:tracking-wider sm:px-4 sm:text-xs">
                    Admin
                  </TableHead>
                  <TableHead className="px-2 py-3 text-left text-[10px] font-medium text-muted-foreground uppercase tracking-wide sm:px-4 sm:tracking-wider sm:text-xs">
                    Aktivitas
                  </TableHead>
                  <TableHead className="w-[50px] px-1 py-3 text-right text-[10px] font-medium text-muted-foreground uppercase tracking-wide sm:w-[72px] sm:px-2 sm:tracking-wider sm:text-xs">
                    Detail
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <AnimatePresence mode="wait">
                  {items.map((entry) => {
                    const hasChanges =
                      entry.changes &&
                      (Object.keys(entry.changes.before || {}).length > 0 ||
                        Object.keys(entry.changes.after || {}).length > 0);
                    return (
                      <motion.tr
                        key={entry._id}
                        variants={rowMotion}
                        initial="hidden"
                        animate="visible"
                        whileHover={reduced ? undefined : { scale: [1, 0.998] }}
                        whileTap={tapMotion}
                        aria-expanded={selectedId === entry._id}
                        aria-label={`${actionLabels[entry.action] || entry.action}, ${entry.entityLabel}, ${formatTime(entry.createdAt)}`}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            setSelectedId(entry._id);
                            setOpen(true);
                          }
                        }}
                        onClick={() => {
                          setSelectedId(entry._id);
                          setOpen(true);
                        }}
                        className={cn(
                          'border-b border-border/50 last:border-0 group',
                          selectedId === entry._id
                            ? 'bg-primary/5 border-primary/50 shadow-sm'
                            : 'hover:bg-muted/40 cursor-pointer transition-colors duration-180 ease-out',
                          reduced ? 'opacity-100' : undefined,
                        )}
                      >
                        <TableCell className="px-2 py-3 text-muted-foreground sm:px-4 sm:py-3.5">
                          {(() => {
                            const { day, clock } = formatTimeParts(entry.createdAt);
                            return (
                              <div
                                title={formatTime(entry.createdAt)}
                                className="flex flex-col leading-tight tabular-nums"
                              >
                                <span className="text-xs sm:text-sm">{day}</span>
                                <span className="text-[11px] font-medium text-foreground/70 sm:text-xs">{clock}</span>
                              </div>
                            );
                          })()}
                        </TableCell>
                        <TableCell className="truncate px-2 py-3 text-sm font-medium sm:px-4 sm:py-3.5" title={entry.actorUsername}>
                          {entry.actorUsername}
                        </TableCell>
                        <TableCell className="min-w-0 px-2 py-3 sm:px-4 sm:py-3.5">
                          <div
                            title={actionLabels[entry.action] || entry.action}
                            className="truncate text-xs font-semibold leading-tight sm:text-sm"
                          >
                            {actionLabels[entry.action] || entry.action}
                          </div>
                          <div className="mt-1 flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground sm:text-xs">
                            <span className="hidden shrink-0 rounded border border-transparent bg-muted px-1.5 py-0.5 font-medium sm:inline-block">
                              {categoryLabels[entry.entityType]}
                            </span>
                            <span className="truncate" title={entry.entityLabel}>{entry.entityLabel}</span>
                          </div>
                        </TableCell>
                        <TableCell className="px-1 py-3 text-right sm:px-4 sm:py-3.5">
                          {hasChanges && (
                            <ChevronRight
                              className="ml-1 inline h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:text-primary motion-reduce:transform-none motion-reduce:transition-none"
                              aria-hidden="true"
                            />
                          )}
                        </TableCell>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
                {hasMore && (
                  <motion.tr
                    variants={rowVariants}
                    initial="hidden"
                    animate="visible"
                    className="border-b-0"
                  >
                    <TableCell colSpan={4} className="px-4 py-3 text-center">
                      <Button variant="outline" size="sm" disabled={loadingMore} onClick={() => void fetchItems(page + 1, false)}>
                        {loadingMore && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Muat aktivitas sebelumnya
                      </Button>
                    </TableCell>
                  </motion.tr>
                )}
              </TableBody>
            </Table>
          </div>

          <ResponsiveDialog
            open={open}
            onOpenChange={(next) => {
              setOpen(next);
              if (!next) setSelectedId(null);
            }}
          >
            <ResponsiveDialogContent className="md:max-w-lg md:rounded-2xl md:p-6">
              {item ? (
                <>
                  <ResponsiveDialogHeader>
                    <ResponsiveDialogTitle>
                      {actionLabels[item.action] || item.action}
                    </ResponsiveDialogTitle>
                    <ResponsiveDialogDescription className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      <span>{item.actorUsername}</span>
                      <span>Aktivitas {formatTime(item.createdAt)}</span>
                    </ResponsiveDialogDescription>
                  </ResponsiveDialogHeader>

                  <div className="pb-2">
                    {(() => {
                      const before = item.changes?.before || {};
                      const after = item.changes?.after || {};
                      const fields = Array.from(new Set([...Object.keys(before), ...Object.keys(after)]));
                      if (fields.length === 0) {
                        return (
                          <Card className="overflow-hidden mb-3">
                            <CardHeader className="pb-2">
                              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Perubahan data
                              </CardTitle>
                            </CardHeader>
                            <CardContent className="py-0 px-0">
                              <div className="px-4 py-6 text-sm text-muted-foreground text-center">
                                Rincian sebelum/sesudah tidak tersedia untuk aktivitas lama ini.
                              </div>
                            </CardContent>
                          </Card>
                        );
                      }

                      const rows = fields.map((field) => {
                        const beforeExists = Object.prototype.hasOwnProperty.call(before, field);
                        const afterExists = Object.prototype.hasOwnProperty.call(after, field);
                        const beforeValue = beforeExists
                          ? formatChangeValue(field, before[field])
                          : item.changes?.before === null ? 'Belum ada' : '—';
                        const afterValue = afterExists
                          ? formatChangeValue(field, after[field])
                          : item.changes?.after === null ? 'Dihapus' : '—';
                        return { field, beforeValue, afterValue };
                      });

                      return (
                        <Card className="overflow-hidden mb-3">
                          <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                              Perubahan data
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="py-0 px-0">
                            {isMobile ? (
                              <div className="space-y-2">
                                {rows.map(({ field, beforeValue, afterValue }) => (
                                  <motion.div
                                    key={field}
                                    variants={fieldVariants}
                                    initial="hidden"
                                    animate="visible"
                                    className="border-b border-border/50 pb-2 last:border-0"
                                  >
                                    <div className="text-xs font-medium text-muted-foreground">
                                      {changeFieldLabels[field] || field}
                                    </div>
                                    <div className="flex items-center gap-1 text-sm mt-0.5 flex-wrap">
                                      <span className="text-muted-foreground line-through break-words max-w-full">{beforeValue}</span>
                                      <span className="text-muted-foreground/40">→</span>
                                      <span className="ml-1 font-medium break-words max-w-full">{afterValue}</span>
                                    </div>
                                  </motion.div>
                                ))}
                              </div>
                            ) : (
                              <div className="overflow-x-auto">
                                <table className="w-full text-sm border-collapse divide-y divide-border/60">
                                  <caption className="sr-only">Rincian perubahan sebelum dan sesudah</caption>
                                  <tbody>
                                    <AnimatePresence mode="wait">
                                      {rows.map(({ field, beforeValue, afterValue }) => (
                                        <motion.tr
                                          key={field}
                                          variants={fieldVariants}
                                          initial="hidden"
                                          animate="visible"
                                          className="group"
                                        >
                                          <TableCell className="px-4 py-3 font-medium w-[150px] text-muted-foreground">
                                            {changeFieldLabels[field] || field}
                                          </TableCell>
                                          <TableCell className="px-4 py-3 break-words text-muted-foreground">
                                            {beforeValue}
                                          </TableCell>
                                          <TableCell className="px-4 py-3 break-words font-medium">
                                            {afterValue}
                                          </TableCell>
                                        </motion.tr>
                                      ))}
                                    </AnimatePresence>
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      );
                    })()}
                  </div>

                  <div className="text-xs text-muted-foreground">
                    Entri ini mencatat siapa yang melakukan perubahan dan kapan. Gunakan tombol di bawah untuk
                    kembali ke daftar aktivitas.
                  </div>

                  <ResponsiveDialogFooter>
                    <Button variant="outline" size="sm" onClick={() => { setOpen(false); setSelectedId(null); }}>
                      <ArrowRight className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                      Kembali ke daftar
                    </Button>
                  </ResponsiveDialogFooter>
                </>
              ) : null}
            </ResponsiveDialogContent>
          </ResponsiveDialog>
        </>
      )}
    </div>
  );
}
