'use client';

import { useState, useEffect } from 'react';
import { Package as PackageIcon, Plus, Pencil, Trash2, Loader2, AlertCircle } from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';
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
import { PACKAGE_COLOR_OPTIONS, getPackageColorClasses } from '@/lib/package-colors.mjs';
import { API_CACHE_TTL, cachedFetch, hasCachedFetch, invalidateApiCache, peekCachedJson } from '@/lib/api-cache.mjs';
import { cn } from '@/lib/utils';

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
  const [packages, setPackages] = useState<Package[]>(() => (peekCachedJson('/api/packages') as Package[] | null) ?? []);
  const [loading, setLoading] = useState(() => !hasCachedFetch('/api/packages'));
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

  const formatRupiah = (amount: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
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

      <header className="relative z-10 mx-auto flex w-full max-w-[520px] items-center justify-between px-5 pb-1 pt-[calc(env(safe-area-inset-top)+0.75rem)] sm:max-w-none sm:px-8">
        <p className="ledger-mono flex items-center gap-2 text-[var(--ll-ink)]">
          <PackageIcon aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.2} />
          Paket Internet
        </p>
        <ThemeToggle
          showLabel={false}
          size="icon"
          className="h-11 w-11 cursor-pointer text-[var(--ll-ink)] hover:bg-[var(--ll-chip)] dark:text-[var(--ll-ink)] dark:hover:bg-[var(--ll-chip)]"
        />
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-[520px] flex-1 flex-col pb-10 sm:max-w-none sm:px-8">
        <section aria-labelledby="packages-title" className="px-5 pb-8 pt-6 sm:px-0">
          <h1
            id="packages-title"
            className="ledger-title ledger-reveal max-w-[12ch] text-[clamp(2.65rem,11.5vw,3.4rem)] font-medium leading-[0.98]"
            style={{ '--ledger-delay': '0.04s' } as React.CSSProperties}
          >
            Paket Internet.
          </h1>
          <p
            className="ledger-reveal mt-4 max-w-[34ch] text-[15px] leading-[1.55] text-[var(--ll-muted)]"
            style={{ '--ledger-delay': '0.12s' } as React.CSSProperties}
          >
            Kelola daftar paket internet yang ditawarkan ke pelanggan.
          </p>
          <p
            className="ledger-mono ledger-reveal mt-7 flex flex-wrap items-center gap-x-2 gap-y-1 text-[var(--ll-muted)]"
            style={{ '--ledger-delay': '0.2s' } as React.CSSProperties}
          >
            <span>Nama</span>
            <span aria-hidden="true" className="text-[var(--ll-line)]">/</span>
            <span>Kecepatan</span>
            <span aria-hidden="true" className="text-[var(--ll-line)]">/</span>
            <span>Harga</span>
          </p>
        </section>

        <section className="ledger-sheet mt-auto rounded-t-[26px] px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-6 sm:px-8 md:my-4 md:rounded-[26px] md:pb-8">
          <div className="mx-auto w-full max-w-3xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="ledger-mono text-[var(--ll-muted)]">Daftar Paket</h2>
              {canManageData && (
                <button
                  type="button"
                  onClick={openAdd}
                  className="ledger-cta flex h-11 items-center gap-2 rounded-full px-4 text-[13px] font-medium"
                >
                  <Plus aria-hidden="true" className="h-4 w-4" />
                  Tambah Paket
                </button>
              )}
            </div>

            {error && (
              <div role="alert" className="ledger-error flex items-start gap-2.5 rounded-xl bg-[var(--ll-error-bg)] px-3.5 py-3 text-sm leading-5 text-[var(--ll-error-ink)]">
                <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {loading ? (
              <div role="status" className="flex min-h-40 items-center justify-center gap-2 text-sm text-[var(--ll-muted)]">
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> Memuat paket...
              </div>
            ) : packages.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--ll-line)] px-4 py-14 text-center">
                <PackageIcon aria-hidden="true" className="mx-auto mb-3 h-10 w-10 text-[var(--ll-muted)]/40" />
                <p className="text-sm text-[var(--ll-muted)]">
                  {canManageData ? 'Belum ada paket. Klik "Tambah Paket" untuk memulai.' : 'Belum ada paket yang tersedia.'}
                </p>
              </div>
            ) : (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {packages.map((pkg) => (
                  <li key={pkg._id} className="group rounded-[22px] bg-[var(--ll-field)] p-4 transition-colors hover:bg-[var(--ll-field-active)]">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-[15px] font-medium text-[var(--ll-ink)]">{pkg.name}</h3>
                        <span className={cn('mt-2 inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium', getPackageColorClasses(pkg.color))}>
                          {pkg.speed}
                        </span>
                      </div>

                      {canManageData && (
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(pkg)}
                            aria-label={`Edit ${pkg.name}`}
                            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--ll-muted)] transition-colors hover:bg-[var(--ll-chip)] hover:text-[var(--ll-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
                          >
                            <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteId(pkg._id)}
                            aria-label={`Hapus ${pkg.name}`}
                            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--ll-muted)] transition-colors hover:bg-[var(--ll-chip)] hover:text-[var(--ll-error-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
                          >
                            <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 border-t border-[var(--ll-line)] pt-3">
                      <p className="text-xl font-medium tabular-nums text-[var(--ll-ink)]">
                        {formatRupiah(pkg.price)}
                        <span className="ml-1 text-xs font-normal text-[var(--ll-muted)]">/bulan</span>
                      </p>
                      {pkg.description && <p className="mt-1.5 text-xs leading-5 text-[var(--ll-muted)]">{pkg.description}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>

      {/* Add/Edit Dialog */}
      {canManageData && <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="ledger-sheet rounded-[26px] border-0 p-6">
          <DialogHeader>
            <DialogTitle className="ledger-mono text-[var(--ll-muted)]">{editingPkg ? 'Edit Paket' : 'Tambah Paket Baru'}</DialogTitle>
            <DialogDescription className="text-[var(--ll-ink)]">
              {editingPkg ? 'Ubah data paket internet' : 'Isi detail paket internet baru'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="group">
              <Label htmlFor="pkg-name" className="mb-2 block text-[13px] font-medium text-[var(--ll-ink)]">Nama Paket</Label>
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
                <Label htmlFor="pkg-price" className="mb-2 block text-[13px] font-medium text-[var(--ll-ink)]">Harga (Rp)</Label>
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
                <Label htmlFor="pkg-speed" className="mb-2 block text-[13px] font-medium text-[var(--ll-ink)]">Kecepatan</Label>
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
              <Label htmlFor="pkg-desc" className="mb-2 block text-[13px] font-medium text-[var(--ll-ink)]">Deskripsi</Label>
              <Input
                id="pkg-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={300}
                className="ledger-field"
              />
            </div>
            <div className="space-y-2">
              <p id="pkg-color-label" className="text-[13px] font-medium text-[var(--ll-ink)]">Warna Label</p>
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
              <div className="rounded-2xl bg-[var(--ll-field)] p-3">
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
                className="h-12 flex-1 rounded-full border border-[var(--ll-line)] bg-transparent px-5 text-[13px] font-medium text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-chip)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                aria-busy={saving}
                className="ledger-cta flex h-12 flex-1 items-center justify-center rounded-full px-5 text-[13px] font-medium"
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
        <AlertDialogContent className="ledger-sheet rounded-[26px] border-0">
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
    </div>
  );
}
