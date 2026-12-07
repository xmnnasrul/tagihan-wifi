'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, Check, FilePlus, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import { useCurrentUser } from '@/components/CurrentUserProvider';
import { isValidOptionalPhoneNumber } from '@/lib/form-validation';
import { API_CACHE_TTL, cachedFetch, hasCachedFetch, invalidateApiCache, peekCachedJson } from '@/lib/api-cache.mjs';
import { cn } from '@/lib/utils';

interface Package {
  _id: string;
  name: string;
  price: number;
  speed: string;
  description: string;
}

type FieldErrors = Partial<Record<'name' | 'address' | 'phone' | 'packageId', string>>;

export default function AddCustomerPage() {
  const currentUser = useCurrentUser();
  const canManageData = currentUser?.roles.some((role) => role === 'admin' || role === 'superadmin') ?? false;
  const router = useRouter();
  const [packages, setPackages] = useState<Package[]>(() => (peekCachedJson('/api/packages') as Package[] | null) ?? []);
  const [packagesLoaded, setPackagesLoaded] = useState(() => hasCachedFetch('/api/packages'));
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [packageId, setPackageId] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const addressRef = useRef<HTMLTextAreaElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const packageRef = useRef<HTMLFieldSetElement>(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    cachedFetch('/api/packages', API_CACHE_TTL.LONG_MS)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok || !Array.isArray(data)) throw new Error(data?.error || 'Gagal mengambil daftar paket');
        setPackages(data as Package[]);
      })
      .catch(() => toast.error('Gagal mengambil daftar paket'))
      .finally(() => setPackagesLoaded(true));
  }, []);

  const formatRupiah = (amount: number) => new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR', minimumFractionDigits: 0,
  }).format(amount);

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (!name.trim()) next.name = 'Nama pelanggan wajib diisi.';
    else if (name.trim().length < 2) next.name = 'Nama minimal 2 karakter.';
    if (!address.trim()) next.address = 'Alamat wajib diisi.';
    else if (address.trim().length < 3) next.address = 'Alamat minimal 3 karakter.';
    if (!isValidOptionalPhoneNumber(phone)) {
      next.phone = 'Nomor HP harus berisi 8-15 angka; format +, spasi, titik, kurung, atau tanda hubung diperbolehkan.';
    }
    if (!packageId) next.packageId = 'Pilih salah satu paket.';
    return next;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submittingRef.current) return;
    const next = validate();
    setErrors(next);

    if (Object.keys(next).length > 0) {
      if (next.name) nameRef.current?.focus();
      else if (next.address) addressRef.current?.focus();
      else if (next.phone) phoneRef.current?.focus();
      else packageRef.current?.querySelector<HTMLInputElement>('input')?.focus();
      return;
    }

    setLoading(true);
    submittingRef.current = true;
    try {
      const response = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, address, phone, packageId }),
      });
      const data = await response.json();

      if (!response.ok) {
        toast.error(data.error || 'Gagal menambahkan pelanggan');
        return;
      }

      invalidateApiCache(['/api/customers', '/api/billings', '/api/stats']);
      toast.success('Pelanggan berhasil ditambahkan');
      setSuccess(true);
      setName('');
      setAddress('');
      setPhone('');
      setPackageId('');
      setErrors({});
      setTimeout(() => setSuccess(false), 2400);
    } catch {
      toast.error('Terjadi kesalahan. Coba lagi.');
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  if (!canManageData) {
    return (
      <div className="ledger-page flex min-h-dvh flex-col items-center justify-center px-5">
        <div className="ledger-sheet w-full max-w-[520px] rounded-[26px] p-6 text-center">
          <h1 className="ledger-title text-xl font-medium">Akses hanya baca</h1>
          <p className="mt-3 text-sm text-[var(--ll-muted)]">Halaman ini hanya tersedia untuk akun admin.</p>
        </div>
      </div>
    );
  }

  const phoneDescribedBy = ['customer-phone-hint', errors.phone && 'customer-phone-error'].filter(Boolean).join(' ');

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

      <header className="relative z-10 mx-auto flex w-full max-w-[520px] items-center px-5 pb-1 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <button
          type="button"
          onClick={() => router.push('/dashboard')}
          className="ledger-mono -ml-1 flex items-center gap-2 rounded-lg p-1 text-[var(--ll-ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
          Kembali
        </button>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-[520px] flex-1 flex-col">
        <section aria-labelledby="add-customer-title" className="px-5 pb-8 pt-6">
          <p className="ledger-mono ledger-reveal flex items-center gap-2 text-[var(--ll-muted)]" style={{ '--ledger-delay': '0.04s' } as React.CSSProperties}>
            <FilePlus aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.2} />
            Pelanggan Baru
          </p>
          <h1
            id="add-customer-title"
            className="ledger-title ledger-reveal mt-3 max-w-[11ch] text-[clamp(2.65rem,11.5vw,3.4rem)] font-medium leading-[0.98]"
            style={{ '--ledger-delay': '0.08s' } as React.CSSProperties}
          >
            Catat Pelanggan.
          </h1>
          <p
            className="ledger-reveal mt-4 max-w-[31ch] text-[15px] leading-[1.55] text-[var(--ll-muted)]"
            style={{ '--ledger-delay': '0.16s' } as React.CSSProperties}
          >
            Daftarkan pelanggan sebelum menambahkan tagihan bulanannya.
          </p>
          <p
            className="ledger-mono ledger-reveal mt-7 flex flex-wrap items-center gap-x-2 gap-y-1 text-[var(--ll-muted)]"
            style={{ '--ledger-delay': '0.24s' } as React.CSSProperties}
          >
            <span>Nama</span>
            <span aria-hidden="true" className="text-[var(--ll-line)]">/</span>
            <span>Alamat</span>
            <span aria-hidden="true" className="text-[var(--ll-line)]">/</span>
            <span>Paket</span>
          </p>
        </section>

        <section className="ledger-sheet mt-auto rounded-t-[26px] px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-6 md:mb-10 md:mt-8 md:rounded-[26px] md:pb-7">
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div className="group">
              <label htmlFor="customer-name" className="mb-2 block text-[13px] font-medium text-[var(--ll-ink)] transition-colors group-focus-within:text-[var(--ll-accent)]">
                Nama Pelanggan <span aria-hidden="true" className="text-[var(--ll-error-ink)]">*</span>
              </label>
              <input
                ref={nameRef}
                id="customer-name"
                name="name"
                type="text"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setErrors((prev) => ({ ...prev, name: undefined }));
                }}
                autoComplete="name"
                minLength={2}
                maxLength={120}
                required
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={errors.name ? 'customer-name-error' : undefined}
                className={cn('ledger-field', errors.name && 'shadow-[inset_0_0_0_1.5px_var(--ll-error-ink)]')}
              />
              {errors.name && (
                <p id="customer-name-error" role="alert" className="ledger-error mt-2 flex items-start gap-2 text-[13px] leading-5 text-[var(--ll-error-ink)]">
                  <AlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {errors.name}
                </p>
              )}
            </div>

            <div className="group">
              <label htmlFor="customer-address" className="mb-2 block text-[13px] font-medium text-[var(--ll-ink)] transition-colors group-focus-within:text-[var(--ll-accent)]">
                Alamat <span aria-hidden="true" className="text-[var(--ll-error-ink)]">*</span>
              </label>
              <textarea
                ref={addressRef}
                id="customer-address"
                name="address"
                value={address}
                onChange={(event) => {
                  setAddress(event.target.value);
                  setErrors((prev) => ({ ...prev, address: undefined }));
                }}
                autoComplete="street-address"
                minLength={3}
                maxLength={300}
                rows={2}
                required
                aria-invalid={errors.address ? true : undefined}
                aria-describedby={errors.address ? 'customer-address-error' : undefined}
                className={cn('ledger-field ledger-textarea', errors.address && 'shadow-[inset_0_0_0_1.5px_var(--ll-error-ink)]')}
              />
              {errors.address && (
                <p id="customer-address-error" role="alert" className="ledger-error mt-2 flex items-start gap-2 text-[13px] leading-5 text-[var(--ll-error-ink)]">
                  <AlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {errors.address}
                </p>
              )}
            </div>

            <div className="group">
              <label htmlFor="customer-phone" className="mb-2 block text-[13px] font-medium text-[var(--ll-ink)] transition-colors group-focus-within:text-[var(--ll-accent)]">
                Nomor HP
              </label>
              <input
                ref={phoneRef}
                id="customer-phone"
                name="phone"
                type="tel"
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value);
                  setErrors((prev) => ({ ...prev, phone: undefined }));
                }}
                autoComplete="tel"
                inputMode="tel"
                maxLength={24}
                aria-invalid={errors.phone ? true : undefined}
                aria-describedby={phoneDescribedBy || undefined}
                className={cn('ledger-field', errors.phone && 'shadow-[inset_0_0_0_1.5px_var(--ll-error-ink)]')}
              />
              <p id="customer-phone-hint" className="mt-2 text-[13px] leading-5 text-[var(--ll-muted)]">Opsional. Jika diisi, gunakan 8-15 angka.</p>
              {errors.phone && (
                <p id="customer-phone-error" role="alert" className="ledger-error mt-2 flex items-start gap-2 text-[13px] leading-5 text-[var(--ll-error-ink)]">
                  <AlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {errors.phone}
                </p>
              )}
            </div>

            <fieldset
              ref={packageRef}
              aria-describedby={errors.packageId ? 'customer-package-error' : undefined}
            >
              <legend className="mb-3 block text-[13px] font-medium text-[var(--ll-ink)]">
                Paket <span aria-hidden="true" className="text-[var(--ll-error-ink)]">*</span>
              </legend>
              <div className="space-y-2">
                {!packagesLoaded ? (
                  Array.from({ length: 3 }).map((_, index) => (
                    <div key={index} className="h-[58px] motion-safe:animate-pulse rounded-2xl bg-[var(--ll-field)]" aria-hidden="true" />
                  ))
                ) : packages.length === 0 ? (
                  <p className="rounded-2xl bg-[var(--ll-field)] px-4 py-4 text-[13px] text-[var(--ll-muted)]">
                    Belum ada paket. Tambahkan paket lebih dulu di halaman Paket Internet.
                  </p>
                ) : (
                  packages.map((pkg) => {
                    const active = packageId === pkg._id;
                    return (
                      <label
                        key={pkg._id}
                        htmlFor={`customer-package-${pkg._id}`}
                        className={cn(
                          'flex cursor-pointer items-center justify-between gap-4 rounded-2xl px-4 py-3.5 transition-colors duration-150',
                          'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--ll-accent)] has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-[var(--ll-sheet)]',
                          active ? 'bg-[var(--ll-field-active)] shadow-[inset_0_0_0_1.5px_var(--ll-accent)]' : 'bg-[var(--ll-field)] hover:bg-[var(--ll-field-active)]',
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <input
                            id={`customer-package-${pkg._id}`}
                            type="radio"
                            name="packageId"
                            value={pkg._id}
                            checked={active}
                            required
                            onChange={() => {
                              setPackageId(pkg._id);
                              setErrors((prev) => ({ ...prev, packageId: undefined }));
                            }}
                            className="sr-only"
                          />
                          <span
                            aria-hidden="true"
                            className={cn(
                              'flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border',
                              active ? 'border-[var(--ll-accent)] bg-[var(--ll-accent)]' : 'border-[var(--ll-line)]',
                            )}
                          >
                            {active && <span className="h-1.5 w-1.5 rounded-full bg-[var(--ll-cta-ink)]" />}
                          </span>
                          <span className="flex min-w-0 flex-col">
                            <span className="truncate text-sm font-medium text-[var(--ll-ink)]">{pkg.name}</span>
                            <span className="ledger-mono mt-0.5 normal-case tracking-[0.08em] text-[var(--ll-muted)]">{pkg.speed}</span>
                          </span>
                        </span>
                        <span className="shrink-0 text-[15px] font-medium tabular-nums text-[var(--ll-ink)]">
                          {formatRupiah(pkg.price)}
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
              {errors.packageId && (
                <p id="customer-package-error" role="alert" className="ledger-error mt-2 flex items-start gap-2 text-[13px] leading-5 text-[var(--ll-error-ink)]">
                  <AlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {errors.packageId}
                </p>
              )}
            </fieldset>

            <div className="mt-6 flex flex-row gap-3 border-t border-[var(--ll-line)] pt-5">
              <button
                type="button"
                onClick={() => router.push('/dashboard')}
                className="flex h-14 flex-1 items-center justify-center rounded-full border border-[var(--ll-line)] bg-transparent px-5 text-[15px] font-medium text-[var(--ll-ink)] outline-none transition-colors duration-150 hover:bg-[var(--ll-chip)] focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ll-sheet)]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={loading}
                aria-busy={loading}
                className="ledger-cta flex h-14 flex-1 cursor-pointer items-center justify-center rounded-full px-5 text-[15px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ll-sheet)] disabled:cursor-default"
              >
                {success ? (
                  <>
                    <Check aria-hidden="true" className="mr-2 h-4 w-4" />
                    Tersimpan
                  </>
                ) : loading ? (
                  <>
                    <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  'Simpan'
                )}
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}
