'use client';

import { useState, useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Package as PackageIcon, Plus, Pencil, Trash2, Loader2, AlertCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/responsive-dialog';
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
import { useCurrentUser } from '@/components/CurrentUserProvider';
import { isPositiveAmount } from '@/lib/form-validation';
import { PACKAGE_COLOR_OPTIONS, getPackageColorClasses, getPackageColorTextClass } from '@/lib/package-colors.mjs';
import { API_CACHE_TTL, cachedFetch, invalidateApiCache } from '@/lib/api-cache.mjs';
import { useApiCacheSubscription } from '@/hooks/use-api-cache-subscription';
import { cn, formatRupiah } from '@/lib/utils';
import LedgerPage, { LedgerPageIntro } from '@/components/LedgerPage';

interface Package {
  _id: string;
  name: string;
  price: number;
  speed: string;
  description: string;
  color?: string;
}

export default function PackagesPage() {
  const currentUser = useCurrentUser();
  const canManageData = currentUser?.roles.some((role) => role === 'admin' || role === 'superadmin') ?? false;
  const prefersReducedMotion = useReducedMotion();
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editingPkg, setEditingPkg] = useState<Package | null>(null);

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [speed, setSpeed] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('');
  const [saving, setSaving] = useState(false);

  useApiCacheSubscription('/api/packages', (json) => {
    if (Array.isArray(json)) setPackages(json as Package[]);
  });

  useEffect(() => {
    fetchPackages();
  }, []);

  const fetchPackages = async () => {
    try {
      const res = await cachedFetch('/api/packages', API_CACHE_TTL.LONG_MS);
      if (!res.ok) throw new Error('Gagal memuat data paket');
      const data = await res.json();
      setPackages(Array.isArray(data) ? data : []);
    } catch {
      setError('Gagal memuat data paket');
    } finally {
      setLoading(false);
    }
  };

  const nextUnusedColor = () =>
    PACKAGE_COLOR_OPTIONS.find((option) => !packages.some((pkg) => pkg.color === option.id))?.id
    ?? PACKAGE_COLOR_OPTIONS[0].id;

  const openAdd = () => {
    setEditingPkg(null);
    setName('');
    setPrice('');
    setSpeed('');
    setDescription('');
    setColor(nextUnusedColor());
    setDialogOpen(true);
  };

  const openEdit = (pkg: Package) => {
    setEditingPkg(pkg);
    setName(pkg.name);
    setPrice(String(pkg.price));
    setSpeed(pkg.speed);
    setDescription(pkg.description);
    setColor(pkg.color ?? '');
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    if (!name.trim() || !price.trim() || !speed.trim()) {
      setError('Nama, harga, dan kecepatan wajib diisi');
      setSaving(false);
      return;
    }
    if (!isPositiveAmount(price)) {
      setError('Harga paket harus berupa angka lebih dari 0');
      setSaving(false);
      return;
    }

    try {
      const url = '/api/packages';
      const method = editingPkg ? 'PUT' : 'POST';
      const body = editingPkg
        ? { id: editingPkg._id, name: name.trim(), price: Number(price), speed: speed.trim(), description: description.trim(), color }
        : { name: name.trim(), price: Number(price), speed: speed.trim(), description: description.trim(), color };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Gagal menyimpan paket');
        return;
      }

      invalidateApiCache(['/api/packages', '/api/customers']);
      setDialogOpen(false);
      await fetchPackages();
    } catch {
      setError('Terjadi kesalahan');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    try {
      const res = await fetch(`/api/packages?id=${deleteId}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Gagal menghapus paket');
        return;
      }
      invalidateApiCache(['/api/packages', '/api/customers']);
      await fetchPackages();
    } catch {
      setError('Terjadi kesalahan saat menghapus');
    } finally {
      setDeleteId(null);
    }
  };

  return (
    <LedgerPage
      header={
        <p className="ledger-mono flex items-center gap-2 text-[var(--ll-ink)]">
          <PackageIcon aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.2} />
          Paket Internet
        </p>
      }
    >
      <LedgerPageIntro
        id="packages-title"
        title="Paket Internet."
        description="Kelola daftar paket internet yang ditawarkan ke pelanggan."
        breadcrumb={['Nama', 'Kecepatan', 'Harga']}
      />

        <section className="ledger-sheet mt-auto rounded-t-sheet px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-6 sm:px-8 md:my-4 md:rounded-sheet md:pb-8">
          <div className="mx-auto w-full max-w-5xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="ledger-mono text-[var(--ll-muted)]">Daftar Paket</h2>
              {canManageData && (
                <button
                  type="button"
                  onClick={openAdd}
                  className="ledger-cta flex h-11 items-center gap-2 rounded-full px-4 text-label font-medium"
                >
                  <Plus aria-hidden="true" className="h-4 w-4" />
                  Tambah Paket
                </button>
              )}
            </div>

            {error && (
              <div role="alert" className="ledger-error flex items-start gap-2.5 rounded-card bg-[var(--ll-error-bg)] px-3.5 py-3 text-sm leading-5 text-[var(--ll-error-ink)]">
                <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {loading ? (
              <div role="status" className="flex min-h-40 items-center justify-center gap-2 text-sm text-[var(--ll-muted)]">
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> Memuat paket...
              </div>
            ) : packages.length === 0 ? (
              <div className="rounded-panel border border-dashed border-[var(--ll-line)] px-4 py-14 text-center">
                <PackageIcon aria-hidden="true" className="mx-auto mb-3 h-10 w-10 text-[var(--ll-muted)]/40" />
                <p className="text-sm text-[var(--ll-muted)]">
                  {canManageData ? 'Belum ada paket. Klik "Tambah Paket" untuk memulai.' : 'Belum ada paket yang tersedia.'}
                </p>
              </div>
            ) : (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <AnimatePresence>
                {packages.map((pkg, index) => (
                  <motion.li
                    key={pkg._id}
                    initial={prefersReducedMotion ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, transition: { duration: 0.15, delay: 0 } }}
                    transition={{
                      duration: prefersReducedMotion ? 0 : 0.24,
                      delay: prefersReducedMotion ? 0 : Math.min(index * 0.03, 0.18),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="group flex flex-col rounded-panel border border-[var(--ll-line)] bg-[var(--ll-sheet)] p-4 transition-[background-color,border-color,box-shadow,transform] hover:border-[var(--ll-accent)]/40 hover:bg-[var(--ll-field)] motion-safe:hover:-translate-y-0.5 hover:shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className={cn('truncate text-xl font-medium leading-none tracking-tight', getPackageColorTextClass(pkg.color))}>
                          {pkg.speed}
                        </p>
                        <h3 className="mt-2 truncate text-prose font-medium text-[var(--ll-ink)]">{pkg.name}</h3>
                      </div>

                      {canManageData && (
                        <div className="-mr-2 -mt-2 flex shrink-0 items-center">
                          <button
                            type="button"
                            onClick={() => openEdit(pkg)}
                            aria-label={`Edit ${pkg.name}`}
                            className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--ll-muted)] transition-colors hover:bg-[var(--ll-chip)] hover:text-[var(--ll-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] sm:h-9 sm:w-9"
                          >
                            <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteId(pkg._id)}
                            aria-label={`Hapus ${pkg.name}`}
                            className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--ll-muted)] transition-colors hover:bg-[var(--ll-chip)] hover:text-[var(--ll-error-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] sm:h-9 sm:w-9"
                          >
                            <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {pkg.description && (
                      <p className="mt-2 line-clamp-2 text-xs leading-5 text-[var(--ll-muted)]">{pkg.description}</p>
                    )}

                    <div className="mt-4 flex items-baseline justify-between gap-2 border-t border-[var(--ll-line)] pt-3">
                      <p className="text-lg font-medium tabular-nums text-[var(--ll-ink)]">
                        {formatRupiah(pkg.price)}
                        <span className="ml-1 text-xs font-normal text-[var(--ll-muted)]">/bulan</span>
                      </p>
                    </div>
                  </motion.li>
                ))}
                </AnimatePresence>
              </ul>
            )}
          </div>
        </section>

      {/* Add/Edit Dialog */}
      {canManageData && <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          className="ledger-sheet rounded-sheet border-0 p-6"
          onOpenAutoFocus={(event) => {
            // Mobile sheet: keep the keyboard closed until the user taps a field.
            if (window.matchMedia('(max-width: 767px)').matches) event.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle className="ledger-mono text-[var(--ll-muted)]">{editingPkg ? 'Edit Paket' : 'Tambah Paket Baru'}</DialogTitle>
            <DialogDescription className="text-[var(--ll-ink)]">
              {editingPkg ? 'Ubah data paket internet' : 'Isi detail paket internet baru'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="group">
              <Label htmlFor="pkg-name" className="mb-2 block text-label font-medium text-[var(--ll-ink)]">Nama Paket</Label>
              <Input
                id="pkg-name"
                placeholder="Contoh: Paket 20 Mbps"
                value={name}
                onChange={(e) => setName(e.target.value)}
                minLength={2}
                maxLength={100}
                required
                className="ledger-field"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="group">
                <Label htmlFor="pkg-price" className="mb-2 block text-label font-medium text-[var(--ll-ink)]">Harga (Rp)</Label>
                <Input
                  id="pkg-price"
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  min="1"
                  step="1"
                  required
                  className="ledger-field"
                />
              </div>
              <div className="group">
                <Label htmlFor="pkg-speed" className="mb-2 block text-label font-medium text-[var(--ll-ink)]">Kecepatan</Label>
                <Input
                  id="pkg-speed"
                  value={speed}
                  onChange={(e) => setSpeed(e.target.value)}
                  maxLength={40}
                  required
                  className="ledger-field"
                />
              </div>
            </div>
            <div className="group">
              <Label htmlFor="pkg-desc" className="mb-2 block text-label font-medium text-[var(--ll-ink)]">Deskripsi</Label>
              <Input
                id="pkg-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={300}
                className="ledger-field"
              />
            </div>
            <div className="space-y-2">
              <p id="pkg-color-label" className="text-label font-medium text-[var(--ll-ink)]">Warna Label</p>
              <div className="flex flex-wrap gap-2" role="group" aria-labelledby="pkg-color-label">
                {PACKAGE_COLOR_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={color === option.id}
                    onClick={() => setColor(option.id)}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]',
                      color === option.id
                        ? 'bg-[var(--ll-cta)] text-[var(--ll-cta-ink)]'
                        : 'bg-[var(--ll-field)] text-[var(--ll-muted)] hover:bg-[var(--ll-field-active)]',
                    )}
                  >
                    <span className={cn('size-3 rounded-full', option.swatch)} aria-hidden="true" />
                    {option.label}
                  </button>
                ))}
                <button
                  type="button"
                  aria-pressed={color === ''}
                  onClick={() => setColor('')}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]',
                    color === ''
                      ? 'bg-[var(--ll-cta)] text-[var(--ll-cta-ink)]'
                      : 'bg-[var(--ll-field)] text-[var(--ll-muted)] hover:bg-[var(--ll-field-active)]',
                  )}
                >
                  Netral
                </button>
              </div>
              <p className="text-xs text-[var(--ll-muted)]">Dipakai untuk label paket di kartu pelanggan.</p>
              <div className="rounded-card bg-[var(--ll-field)] p-3">
                <span className={cn('inline-flex max-w-full items-center gap-1.5 truncate rounded-full border px-2.5 py-1 text-xs font-medium', getPackageColorClasses(color))}>
                  {name.trim() || 'Nama paket'}
                  <span aria-hidden="true">·</span>
                  {speed.trim() || 'Kecepatan'}
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold tabular-nums">{formatRupiah(Number(price) || 0)}</span>
                </span>
              </div>
            </div>
            <DialogFooter className="gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDialogOpen(false)}
                className="h-12 flex-1 rounded-full border border-[var(--ll-line)] bg-transparent px-5 text-label font-medium text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-chip)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                aria-busy={saving}
                className="ledger-cta flex h-12 flex-1 items-center justify-center rounded-full px-5 text-label font-medium"
              >
                {saving ? (
                  <>
                    <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  'Simpan'
                )}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>}

      {/* Delete confirmation */}
      {canManageData && <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent className="ledger-sheet rounded-sheet border-0">
          <AlertDialogHeader>
            <AlertDialogTitle className="ledger-mono text-[var(--ll-muted)]">Hapus Paket?</AlertDialogTitle>
            <AlertDialogDescription className="text-[var(--ll-ink)]">
              Tindakan ini tidak dapat dibatalkan. Paket akan dihapus permanen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="pt-4">
            <AlertDialogCancel className="rounded-full border-[var(--ll-line)] bg-transparent text-[var(--ll-ink)] hover:bg-[var(--ll-field)]">Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="rounded-full bg-destructive text-white hover:bg-destructive/90"
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>}
    </LedgerPage>
  );
}
