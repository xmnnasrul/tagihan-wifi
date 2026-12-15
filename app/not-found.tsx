import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight, LayoutDashboard, LogIn, Wifi, WifiOff } from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';
import { getCurrentUser } from '@/lib/session';
import LedgerPage from '@/components/LedgerPage';

export const metadata: Metadata = {
  title: 'Halaman Tidak Ditemukan (404) | Tagihan WiFi',
};

export default async function NotFound() {
  const user = await getCurrentUser();
  const isAuthenticated = Boolean(user);

  const destinationPath = isAuthenticated ? '/dashboard' : '/login';
  const ctaLabel = isAuthenticated ? 'Kembali ke Dashboard' : 'Masuk ke Akun';
  const sheetHeading = isAuthenticated
    ? `Lanjutkan sesi ${user?.username ?? 'petugas'}`
    : 'Masuk untuk membuka catatan';
  const sheetDescription = isAuthenticated
    ? 'Buka ringkasan dashboard atau langsung masuk ke daftar pelanggan dan tunggakan.'
    : 'Kamu belum masuk. Arahkan ke halaman login untuk mengakses data pelanggan dan tagihan.';

  return (
    <LedgerPage
      contained
      mainClassName=""
      header={
        <p className="ledger-mono flex items-center gap-2 text-[var(--ll-ink)]">
          <Wifi aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.2} />
          Tagihan WiFi
        </p>
      }
      headerRight={
        <ThemeToggle
          showLabel={false}
          size="icon"
          className="h-11 w-11 cursor-pointer text-[var(--ll-ink)] hover:bg-[var(--ll-chip)] focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] dark:text-[var(--ll-ink)] dark:hover:bg-[var(--ll-chip)]"
        />
      }
    >
        <section aria-labelledby="not-found-title" className="px-5 pb-8 pt-6">
          <p
            className="ledger-mono ledger-reveal flex items-center gap-2 text-[var(--ll-accent)]"
            style={{ '--ledger-delay': '0.02s' } as React.CSSProperties}
          >
            <WifiOff aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.2} />
            <span className="tabular-nums">Error 404 · Rute Terputus</span>
          </p>
          <h1
            id="not-found-title"
            className="ledger-title ledger-hero ledger-reveal mt-3 max-w-[12ch] text-balance font-medium"
            style={{ '--ledger-delay': '0.08s' } as React.CSSProperties}
          >
            Page Not Found
          </h1>
          <p
            className="ledger-reveal mt-4 max-w-[31ch] text-pretty text-prose leading-[1.55] text-[var(--ll-muted)]"
            style={{ '--ledger-delay': '0.16s' } as React.CSSProperties}
          >
            Alamat yang dibuka tidak tercatat di buku tagihan atau halamannya sudah dipindahkan.
          </p>
          <p
            className="ledger-mono ledger-reveal mt-7 flex flex-wrap items-center gap-x-2 gap-y-1 text-[var(--ll-muted)]"
            style={{ '--ledger-delay': '0.22s' } as React.CSSProperties}
          >
            <span>Pelanggan</span>
            <span aria-hidden="true" className="text-[var(--ll-line)]">/</span>
            <span>Tagihan</span>
            <span aria-hidden="true" className="text-[var(--ll-line)]">/</span>
            <span>Kunjungan</span>
          </p>
        </section>

        <section
          aria-labelledby="not-found-sheet-title"
          className="ledger-sheet mt-auto rounded-t-sheet px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-6 md:mb-10 md:mt-8 md:rounded-sheet md:pb-7"
        >
          <div className="rounded-field bg-[var(--ll-field)] p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="ledger-mono text-[var(--ll-accent)]">
                {isAuthenticated ? 'Sesi Aktif' : 'Belum Masuk'}
              </span>
              <span className="ledger-mono tabular-nums text-[var(--ll-muted)]">
                {destinationPath}
              </span>
            </div>
            <h2
              id="not-found-sheet-title"
              className="mt-2 text-base font-medium leading-snug text-[var(--ll-ink)]"
            >
              {sheetHeading}
            </h2>
            <p className="mt-1 text-pretty text-sm leading-[1.5] text-[var(--ll-muted)]">
              {sheetDescription}
            </p>
          </div>

          <Link
            href={destinationPath}
            className="ledger-cta mt-4 flex min-h-14 w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-prose font-medium outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ll-sheet)]"
          >
            {isAuthenticated
              ? <LayoutDashboard aria-hidden="true" className="h-4 w-4 shrink-0" />
              : <LogIn aria-hidden="true" className="h-4 w-4 shrink-0" />}
            <span>{ctaLabel}</span>
          </Link>

          {isAuthenticated && (
            <nav aria-label="Pintasan halaman" className="mt-3 grid grid-cols-2 gap-2.5">
              <Link
                href="/customers"
                className="flex min-h-11 items-center justify-between rounded-field bg-[var(--ll-field)] px-4 py-2.5 text-sm font-medium text-[var(--ll-ink)] outline-none transition-colors duration-150 hover:bg-[var(--ll-field-active)] focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] motion-safe:active:scale-[0.98]"
              >
                <span>Pelanggan</span>
                <ArrowUpRight aria-hidden="true" className="h-4 w-4 text-[var(--ll-muted)]" />
              </Link>
              <Link
                href="/arrears"
                className="flex min-h-11 items-center justify-between rounded-field bg-[var(--ll-field)] px-4 py-2.5 text-sm font-medium text-[var(--ll-ink)] outline-none transition-colors duration-150 hover:bg-[var(--ll-field-active)] focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] motion-safe:active:scale-[0.98]"
              >
                <span>Tunggakan</span>
                <ArrowUpRight aria-hidden="true" className="h-4 w-4 text-[var(--ll-muted)]" />
              </Link>
            </nav>
          )}
        </section>
    </LedgerPage>
  );
}
