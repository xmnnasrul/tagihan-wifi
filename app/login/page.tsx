'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Eye, EyeOff, Loader2, Wifi } from 'lucide-react';
import { Label } from '@/components/ui/label';
import ThemeToggle from '@/components/ThemeToggle';
import { loginSchema } from '@/lib/login-validation';
import { clearApiCache } from '@/lib/api-cache.mjs';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const isSubmitting = useRef(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting.current) return;
    setError('');

    const parsed = loginSchema.safeParse({ username, password });
    if (!parsed.success) {
      setError('Username atau password tidak valid.');
      return;
    }

    isSubmitting.current = true;
    setLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Login gagal');
        return;
      }

      clearApiCache();
      router.replace('/dashboard');
    } catch {
      setError('Terjadi kesalahan. Coba lagi.');
    } finally {
      isSubmitting.current = false;
      setLoading(false);
    }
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
          <Wifi aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.2} />
          Tagihan WiFi
        </p>
        <ThemeToggle
          showLabel={false}
          size="icon"
          className="h-11 w-11 cursor-pointer text-[var(--ll-ink)] hover:bg-[var(--ll-chip)] dark:text-[var(--ll-ink)] dark:hover:bg-[var(--ll-chip)]"
        />
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-[520px] flex-1 flex-col">
        <section aria-labelledby="login-title" className="px-5 pb-8 pt-6">
          <h1
            id="login-title"
            className="ledger-title ledger-reveal max-w-[11ch] text-[clamp(2.65rem,11.5vw,3.4rem)] font-medium leading-[0.98]"
            style={{ '--ledger-delay': '0.04s' } as React.CSSProperties}
          >
            Catat Tagihan.
          </h1>
          <p
            className="ledger-reveal mt-4 max-w-[31ch] text-[15px] leading-[1.55] text-[var(--ll-muted)]"
            style={{ '--ledger-delay': '0.12s' } as React.CSSProperties}
          >
            Pelanggan, setoran, dan kunjungan lapangan tersambung dalam satu catatan.
          </p>
          <p
            className="ledger-mono ledger-reveal mt-7 flex flex-wrap items-center gap-x-2 gap-y-1 text-[var(--ll-muted)]"
            style={{ '--ledger-delay': '0.2s' } as React.CSSProperties}
          >
            <span>Pelanggan</span>
            <span aria-hidden="true" className="text-[var(--ll-line)]">/</span>
            <span>Tagihan</span>
            <span aria-hidden="true" className="text-[var(--ll-line)]">/</span>
            <span>Kunjungan</span>
          </p>
        </section>

        <section className="ledger-sheet mt-auto rounded-t-[26px] px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-6 md:mb-10 md:mt-8 md:rounded-[26px] md:pb-7">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="group">
              <Label
                htmlFor="username"
                className="mb-2 block text-[13px] font-medium text-[var(--ll-ink)] transition-colors group-focus-within:text-[var(--ll-accent)]"
              >
                Username
              </Label>
              <input
                id="username"
                name="username"
                type="text"
                inputMode="text"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="next"
                placeholder="Masukkan username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                minLength={3}
                maxLength={32}
                pattern="[a-zA-Z0-9._-]+"
                title="Gunakan 3-32 karakter: huruf, angka, titik, garis bawah, atau tanda hubung."
                required
                className="ledger-field"
              />
            </div>

            <div className="group">
              <Label
                htmlFor="password"
                className="mb-2 block text-[13px] font-medium text-[var(--ll-ink)] transition-colors group-focus-within:text-[var(--ll-accent)]"
              >
                Password
              </Label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  enterKeyHint="done"
                  placeholder="Masukkan password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={1}
                  maxLength={72}
                  required
                  className="ledger-field pr-14"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  aria-pressed={showPassword}
                  className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-[var(--ll-muted)] outline-none transition-colors duration-150 hover:text-[var(--ll-ink)] focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] active:scale-90"
                >
                  {showPassword
                    ? <EyeOff aria-hidden="true" className="h-[18px] w-[18px]" />
                    : <Eye aria-hidden="true" className="h-[18px] w-[18px]" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="ledger-error flex items-start gap-2.5 rounded-xl bg-[var(--ll-error-bg)] px-3.5 py-3 text-sm leading-5 text-[var(--ll-error-ink)]"
              >
                <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              aria-busy={loading}
              className="ledger-cta mt-2 flex h-14 w-full cursor-pointer items-center justify-center rounded-full px-5 text-[15px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ll-sheet)] disabled:cursor-default"
            >
              {loading ? (
                <>
                  <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />
                  Memeriksa akun...
                </>
              ) : 'Masuk'}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
