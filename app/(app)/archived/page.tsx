'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Archive,
  ArrowLeft,
  Eye,
  Loader2,
  MapPin,
  MoreHorizontal,
  RotateCcw,
  Search,
  SearchX,
  Trash2,
  UserX,
  Wifi,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'framer-motion';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCurrentUser } from '@/components/CurrentUserProvider';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface ArchivedCustomer {
  _id: string;
  name: string;
  address: string;
  packageId: { _id: string; name: string; speed: string } | null;
  archivedAt: string | null;
  createdAt?: string;
  createdBy?: string;
}

interface ArchiveGroup {
  key: string;
  label: string;
  timestamp: number;
  items: ArchivedCustomer[];
}

const archiveMonthFormatter = new Intl.DateTimeFormat('id-ID', {
  month: 'long',
  year: 'numeric',
});

const archiveDateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
});

const archiveDateTitleFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
const EASE_STANDARD: [number, number, number, number] = [0.4, 0, 0.2, 1];

const DURATION = {
  micro: 0.14,
  quick: 0.24,
  base: 0.3,
  entrance: 0.36,
} as const;

function parseArchiveDate(value?: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatArchiveDate(value?: string | null) {
  const date = parseArchiveDate(value);
  return date ? archiveDateFormatter.format(date) : null;
}

function formatArchiveDateTitle(value?: string | null) {
  const date = parseArchiveDate(value);
  return date ? archiveDateTitleFormatter.format(date) : null;
}

function normalizeSpeedLabel(speed?: string | null) {
  const value = speed?.trim();
  if (!value) return null;
  return /^\d+(?:[.,]\d+)?$/.test(value) ? `${value} Mbps` : value;
}

function formatPackage(pkg: ArchivedCustomer['packageId']) {
  if (!pkg) return 'Paket tidak tersedia';

  const speed = normalizeSpeedLabel(pkg.speed);
  const name = pkg.name?.replace(/\s+/g, ' ').trim();

  if (!name) return speed || 'Paket tidak tersedia';

  // Legacy records name packages "10Mbps" or "Paket 10 Mbps" and store the
  // speed separately. Show all of them with one consistent speed label.
  const nameKey = name.toLocaleLowerCase('id-ID').replace(/^paket\s+/, '').replace(/\s+/g, '');
  const speedKey = speed?.toLocaleLowerCase('id-ID').replace(/\s+/g, '');
  if (speed && nameKey === speedKey) return speed;

  if (speed && !name.toLocaleLowerCase('id-ID').includes(speed.toLocaleLowerCase('id-ID'))) {
    return `${name} · ${speed}`;
  }

  return name;
}

function ArchivedListSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Memuat arsip pelanggan...</span>
      <div aria-hidden="true" className="space-y-6">
        {[0, 1].map((group) => (
          <div key={group}>
            <div className="mb-2 flex items-center gap-3 px-1">
              <div className="h-3 w-24 animate-pulse rounded-sm bg-muted" />
              <div className="h-px flex-1 bg-border/60" />
            </div>
            <div className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border/70">
              {[0, 1, 2].map((row) => (
                <div key={row} className="flex items-start gap-3 px-3.5 py-3.5">
                  <div className="h-9 w-9 shrink-0 animate-pulse rounded-lg bg-muted" />
                  <div className="min-w-0 flex-1 space-y-2 pt-0.5">
                    <div className="h-3.5 w-32 max-w-[55%] animate-pulse rounded-sm bg-muted" />
                    <div className="h-3 w-48 max-w-[80%] animate-pulse rounded-sm bg-muted/70" />
                    <div className="h-3 w-36 max-w-[65%] animate-pulse rounded-sm bg-muted/60" />
                  </div>
                  <div className="h-9 w-9 shrink-0 animate-pulse rounded-md bg-muted/70" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ArchivedCustomersPage() {
  const currentUser = useCurrentUser();
  const canManageData = currentUser?.roles.some((role) => role === 'admin' || role === 'superadmin') ?? false;
  const prefersReducedMotion = useReducedMotion();
  const [customers, setCustomers] = useState<ArchivedCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState('');
  const [customerToDelete, setCustomerToDelete] = useState<ArchivedCustomer | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  useEffect(() => {
    let isCurrentRequest = true;

    async function fetchArchived() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch('/api/customers?archived=true');
        const data = await res.json();
        if (!res.ok || !Array.isArray(data)) {
          throw new Error(data.error || 'Gagal memuat arsip pelanggan');
        }
        if (isCurrentRequest) setCustomers(data);
      } catch (err) {
        if (isCurrentRequest) {
          setError(err instanceof Error ? err.message : 'Gagal memuat arsip pelanggan');
        }
      } finally {
        if (isCurrentRequest) setLoading(false);
      }
    }

    void fetchArchived();
    return () => {
      isCurrentRequest = false;
    };
  }, [reloadKey]);

  const isSearching = search.trim().length > 0;

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('id-ID');
    if (!query) return customers;

    return customers.filter((customer) => {
      const searchableText = [
        customer.name,
        customer.address,
        customer.packageId?.name,
        customer.packageId?.speed,
        formatPackage(customer.packageId),
      ].filter(Boolean).join(' ');
      return searchableText.toLocaleLowerCase('id-ID').includes(query);
    });
  }, [customers, search]);

  const archiveGroups = useMemo<ArchiveGroup[]>(() => {
    const groups = new Map<string, ArchiveGroup>();

    filteredCustomers.forEach((customer) => {
      const date = parseArchiveDate(customer.archivedAt);
      const key = date
        ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
        : 'unknown';

      const existing = groups.get(key);
      if (existing) {
        existing.items.push(customer);
        return;
      }

      groups.set(key, {
        key,
        label: date ? archiveMonthFormatter.format(date) : 'Tanggal tidak tersedia',
        timestamp: date ? date.getTime() : 0,
        items: [customer],
      });
    });

    return Array.from(groups.values())
      .sort((a, b) => b.timestamp - a.timestamp)
      .map((group) => ({
        ...group,
        items: [...group.items].sort((a, b) => a.name.localeCompare(b.name, 'id-ID')),
      }));
  }, [filteredCustomers]);

  const cardVariants: Variants = {
    hidden: { opacity: 0, y: 6 },
    visible: (index: number) => ({
      opacity: 1,
      y: 0,
      transition: {
        duration: prefersReducedMotion ? 0 : DURATION.base,
        delay: prefersReducedMotion ? 0 : Math.min(index, 8) * 0.04,
        ease: EASE_OUT,
      },
    }),
  };

  const handleRestore = async (customer: ArchivedCustomer) => {
    setRestoringId(customer._id);
    try {
      const res = await fetch(`/api/customers?id=${encodeURIComponent(customer._id)}&restore=true`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memulihkan pelanggan');
      setCustomers((current) => current.filter((item) => item._id !== customer._id));
      toast.success('Pelanggan dipulihkan', {
        description: `${customer.name} kembali menjadi pelanggan aktif.`,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memulihkan pelanggan');
    } finally {
      setRestoringId(null);
    }
  };

  const handleDelete = async () => {
    if (!customerToDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/customers?id=${customerToDelete._id}&permanent=true`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus pelanggan');
      setCustomers((current) => current.filter((customer) => customer._id !== customerToDelete._id));
      setCustomerToDelete(null);
      toast.success('Pelanggan dihapus permanen', {
        description: 'Data pelanggan beserta riwayat tagihannya sudah dihapus.',
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menghapus pelanggan');
    } finally {
      setDeleting(false);
    }
  };

  const resultSummary = loading
    ? 'Memuat arsip pelanggan'
    : isSearching
      ? `Menampilkan ${filteredCustomers.length} dari ${customers.length} pelanggan`
      : `${customers.length} pelanggan di arsip`;

  return (
    <div className="mx-auto w-full min-w-0 max-w-3xl">
      <motion.header
        initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : DURATION.entrance, ease: EASE_OUT }}
      >
        <Link
          href="/dashboard"
          className="inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Dashboard
        </Link>

        <div className="mt-2 flex items-end justify-between gap-5">
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-[0.15em] text-muted-foreground">
              Data pelanggan
            </p>
            <h1 className="mt-1 leading-none">
              <span className="text-[1.75rem] font-semibold tracking-[-0.035em]">Arsip pelanggan</span>
            </h1>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[1.75rem] font-semibold leading-none tabular-nums" aria-hidden="true">
              {loading ? '—' : customers.length}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">pelanggan</p>
          </div>
        </div>

        <p className="mt-3 max-w-[52ch] text-sm leading-6 text-muted-foreground">
          Pelanggan yang sudah berhenti berlangganan, dikelompokkan per bulan arsip.
        </p>
      </motion.header>

      {!loading && !error && customers.length > 0 && (
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: prefersReducedMotion ? 0 : DURATION.base, ease: EASE_OUT }}
          className="sticky top-14 z-20 -mx-3 mt-5 bg-background px-3 pb-2 pt-2 sm:-mx-5 sm:px-5 min-[60rem]:static min-[60rem]:mx-0 min-[60rem]:mt-6 min-[60rem]:px-0 min-[60rem]:pb-0 min-[60rem]:pt-0"
        >
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama, alamat, atau paket"
              aria-label="Cari pelanggan arsip berdasarkan nama, alamat, atau paket"
              className="h-12 rounded-lg border-border/70 bg-card pl-9 pr-12 text-sm [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none"
            />
            <AnimatePresence initial={false}>
              {search.length > 0 && (
                <motion.button
                  type="button"
                  onClick={() => setSearch('')}
                  initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                  transition={{ duration: prefersReducedMotion ? 0 : DURATION.micro, ease: EASE_STANDARD }}
                  className="absolute right-0.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label="Hapus pencarian"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
          <p className="mt-2 min-h-4 text-[11px] text-muted-foreground" aria-live="polite" aria-atomic="true">
            {resultSummary}
          </p>
        </motion.div>
      )}

      <AnimatePresence mode="wait" initial={false}>
        {loading ? (
          <motion.div
            key="loading"
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : DURATION.quick }}
            className="mt-5"
          >
            <ArchivedListSkeleton />
          </motion.div>
        ) : error ? (
          <motion.div
            key="error"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : DURATION.quick }}
            className="mt-5 rounded-xl border border-destructive/25 bg-destructive/5 px-5 py-8 text-center"
          >
            <AlertCircle className="mx-auto h-7 w-7 text-destructive" aria-hidden="true" />
            <h2 className="mt-3 text-sm font-semibold">Gagal memuat arsip</h2>
            <p className="mx-auto mt-1 max-w-[38ch] text-sm leading-6 text-muted-foreground">{error}</p>
            <Button variant="outline" className="mt-4" onClick={() => setReloadKey((value) => value + 1)}>
              Coba lagi
            </Button>
          </motion.div>
        ) : customers.length === 0 ? (
          <motion.div
            key="empty"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : DURATION.quick }}
            className="mt-5 rounded-xl border border-dashed border-border bg-card/40 px-6 py-12 text-center"
          >
            <UserX className="mx-auto h-8 w-8 text-muted-foreground/60" aria-hidden="true" />
            <h2 className="mt-3 text-sm font-semibold">Arsip masih kosong</h2>
            <p className="mx-auto mt-1 max-w-[40ch] text-sm leading-6 text-muted-foreground">
              Pelanggan yang berhenti berlangganan akan muncul di sini, lengkap dengan riwayat tagihannya.
            </p>
            <Button variant="outline" asChild className="mt-5">
              <Link href="/customers/all">Lihat pelanggan aktif</Link>
            </Button>
          </motion.div>
        ) : filteredCustomers.length === 0 ? (
          <motion.div
            key="no-results"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : DURATION.quick }}
            className="mt-5 rounded-xl border border-border/70 bg-card/40 px-6 py-12 text-center"
          >
            <SearchX className="mx-auto h-8 w-8 text-muted-foreground/60" aria-hidden="true" />
            <h2 className="mt-3 text-sm font-semibold">Arsip tidak ditemukan</h2>
            <p className="mx-auto mt-1 max-w-[42ch] text-sm leading-6 text-muted-foreground">
              Tidak ada pelanggan yang cocok dengan “{search.trim()}”. Coba nama, alamat, atau paket lain.
            </p>
            <Button variant="outline" className="mt-5" onClick={() => setSearch('')}>
              Hapus pencarian
            </Button>
          </motion.div>
        ) : (
          <motion.div
            key="list"
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : DURATION.quick }}
            className="mt-4 space-y-5"
          >
            <AnimatePresence>
              {archiveGroups.map((group) => (
                <motion.section
                  key={group.key}
                  layout
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: prefersReducedMotion ? 0 : DURATION.quick, ease: EASE_OUT }}
                  aria-labelledby={`archive-month-${group.key}`}
                >
                  <div className="mb-2 flex items-center gap-3 px-1">
                    <h2
                      id={`archive-month-${group.key}`}
                      className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
                    >
                      {group.label}
                    </h2>
                    <span className="text-[11px] tabular-nums text-muted-foreground/70">{group.items.length} pelanggan</span>
                    <span className="h-px flex-1 bg-border/60" aria-hidden="true" />
                  </div>

                  <div className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border/70 bg-card/50">
                    <AnimatePresence>
                      {group.items.map((customer, index) => {
                        const archivedDate = formatArchiveDate(customer.archivedAt);
                        const archivedDateTitle = formatArchiveDateTitle(customer.archivedAt);
                        return (
                          <motion.article
                            key={customer._id}
                            layout
                            variants={cardVariants}
                            initial={prefersReducedMotion ? false : 'hidden'}
                            animate={prefersReducedMotion ? undefined : 'visible'}
                            exit={prefersReducedMotion
                              ? { opacity: 0 }
                              : { opacity: 0, scale: 0.985, transition: { duration: DURATION.micro, ease: EASE_STANDARD } }}
                            custom={index}
                            transition={{ layout: { duration: prefersReducedMotion ? 0 : DURATION.base, ease: EASE_OUT } }}
                            className="group relative flex items-start gap-3 px-3.5 py-3.5 transition-colors hover:bg-accent/25 focus-within:bg-accent/20 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-inset has-[a:focus-visible]:ring-ring sm:px-4"
                          >
                            <div
                              aria-hidden="true"
                              className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-secondary/50 text-sm font-semibold text-primary"
                            >
                              {customer.name.charAt(0).toUpperCase()}
                            </div>

                            <div className="min-w-0 flex-1">
                              <h3 className="truncate text-sm font-semibold leading-5">
                                <Link
                                  href={`/customers/${customer._id}?name=${encodeURIComponent(customer.name)}&archived=true`}
                                  className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
                                >
                                  {customer.name}
                                </Link>
                              </h3>
                              <p className="mt-0.5 flex items-start gap-1 text-xs leading-5 text-muted-foreground">
                                <MapPin className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                                <span className="line-clamp-1">{customer.address || 'Alamat belum diisi'}</span>
                              </p>
                              <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] leading-4 text-muted-foreground">
                                <span className="inline-flex min-w-0 items-center gap-1">
                                  <Wifi className="h-3 w-3 shrink-0" aria-hidden="true" />
                                  <span className="truncate">{formatPackage(customer.packageId)}</span>
                                </span>
                                {archivedDate && (
                                  <span
                                    className="inline-flex items-center gap-1 font-medium"
                                    title={archivedDateTitle ? `Diarsipkan ${archivedDateTitle}` : undefined}
                                  >
                                    <Archive
                                      className="h-3 w-3 shrink-0 text-amber-500 dark:text-amber-400"
                                      aria-hidden="true"
                                    />
                                    Diarsipkan {archivedDate}
                                  </span>
                                )}
                              </div>
                            </div>

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="relative z-10 -mr-1 -mt-1 h-11 w-11 shrink-0 rounded-lg text-muted-foreground hover:text-foreground"
                                  aria-label={`Aksi untuk ${customer.name}`}
                                >
                                  <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-52">
                                <DropdownMenuItem asChild className="min-h-11 cursor-pointer gap-2.5 px-2">
                                  <Link
                                    href={`/customers/${customer._id}?name=${encodeURIComponent(customer.name)}&archived=true`}
                                  >
                                    <Eye className="h-4 w-4" aria-hidden="true" />
                                    Lihat riwayat
                                  </Link>
                                </DropdownMenuItem>
                                {canManageData && (
                                  <>
                                    <DropdownMenuItem
                                      className="min-h-11 cursor-pointer gap-2.5 px-2"
                                      disabled={restoringId !== null}
                                      onSelect={() => {
                                        void handleRestore(customer);
                                      }}
                                    >
                                      {restoringId === customer._id ? (
                                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                                      ) : (
                                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                                      )}
                                      {restoringId === customer._id ? 'Memulihkan...' : 'Pulihkan'}
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      className="min-h-11 cursor-pointer gap-2.5 px-2 text-destructive focus:text-destructive"
                                      onSelect={() => setCustomerToDelete(customer)}
                                    >
                                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                                      Hapus permanen
                                    </DropdownMenuItem>
                                  </>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </motion.article>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                </motion.section>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {canManageData && (
        <AlertDialog
          open={Boolean(customerToDelete)}
          onOpenChange={(open) => {
            if (!open && !deleting) setCustomerToDelete(null);
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Hapus pelanggan permanen?</AlertDialogTitle>
              <AlertDialogDescription>
                Data pelanggan {customerToDelete?.name} beserta seluruh riwayat tagihannya akan dihapus permanen dan tidak dapat dipulihkan.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleting}>Batal</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={(event) => {
                  event.preventDefault();
                  void handleDelete();
                }}
                disabled={deleting}
              >
                {deleting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                    Menghapus...
                  </>
                ) : (
                  'Hapus permanen'
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
