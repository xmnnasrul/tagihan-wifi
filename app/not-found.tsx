import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight, LayoutDashboard, LogIn, Wifi, WifiOff } from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';
import { getCurrentUser } from '@/lib/session';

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
          <Wifi aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.2} />
          Tagihan WiFi
        </p>
        <ThemeToggle
          showLabel={false}
          size="icon"
          className="h-11 w-11 cursor-pointer text-[var(--ll-ink)] hover:bg-[var(--ll-chip)] focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] dark:text-[var(--ll-ink)] dark:hover:bg-[var(--ll-chip)]"
        />
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-[520px] flex-1 flex-col">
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
            className="ledger-title ledger-reveal mt-3 max-w-[11ch] text-balance text-[clamp(2.25rem,1rem+6.5vw,3.4rem)] font-medium leading-[0.98]"
            style={{ '--ledger-delay': '0.08s' } as React.CSSProperties}
          >
            Page Not Found
          </h1>
          <p
            className="ledger-reveal mt-4 max-w-[31ch] text-pretty text-[0.9375rem] leading-[1.55] text-[var(--ll-muted)]"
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
          className="ledger-sheet mt-auto rounded-t-[26px] px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-6 md:mb-10 md:mt-8 md:rounded-[26px] md:pb-7"
        >
          <div className="rounded-[14px] bg-[var(--ll-field)] p-4">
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
              className="mt-2 text-[1rem] font-medium leading-snug text-[var(--ll-ink)]"
            >
              {sheetHeading}
            </h2>
            <p className="mt-1 text-pretty text-[0.875rem] leading-[1.5] text-[var(--ll-muted)]">
              {sheetDescription}
            </p>
          </div>

          <Link
            href={destinationPath}
            className="ledger-cta mt-4 flex min-h-14 w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-[0.9375rem] font-medium outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ll-sheet)]"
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
                className="flex min-h-11 items-center justify-between rounded-[14px] bg-[var(--ll-field)] px-4 py-2.5 text-[0.875rem] font-medium text-[var(--ll-ink)] outline-none transition-colors duration-150 hover:bg-[var(--ll-field-active)] focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] motion-safe:active:scale-[0.98]"
              >
                <span>Pelanggan</span>
                <ArrowUpRight aria-hidden="true" className="h-4 w-4 text-[var(--ll-muted)]" />
              </Link>
              <Link
                href="/arrears"
                className="flex min-h-11 items-center justify-between rounded-[14px] bg-[var(--ll-field)] px-4 py-2.5 text-[0.875rem] font-medium text-[var(--ll-ink)] outline-none transition-colors duration-150 hover:bg-[var(--ll-field-active)] focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] motion-safe:active:scale-[0.98]"
              >
                <span>Tunggakan</span>
                <ArrowUpRight aria-hidden="true" className="h-4 w-4 text-[var(--ll-muted)]" />
              </Link>
            </nav>
          )}
        </section>
      </main>
    </div>
  );
}
