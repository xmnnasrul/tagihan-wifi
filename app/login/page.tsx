'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Check, Eye, EyeOff, Loader2, Wifi } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import ThemeToggle from '@/components/ThemeToggle';
import { loginSchema } from '@/lib/login-validation';
import { clearApiCache } from '@/lib/api-cache.mjs';
import LedgerPage, { LedgerPageIntro } from '@/components/LedgerPage';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [error, setError] = useState('');
  const isSubmitting = useRef(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting.current) return;
    setError('');

    const parsed = loginSchema.safeParse({ username, password });
    if (!parsed.success) {
      setError('Username atau password tidak valid.');
      setShaking(true);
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
        setShaking(true);
        return;
      }

      clearApiCache();
      setSuccess(true);
      // Let the stamp animation land before the route changes.
      setTimeout(() => router.replace('/dashboard'), 480);
    } catch {
      setError('Terjadi kesalahan. Coba lagi.');
      setShaking(true);
    } finally {
      isSubmitting.current = false;
      setLoading(false);
    }
  };

  return (
    <LedgerPage
      contained
      mainClassName="pb-0 md:max-w-6xl md:justify-center md:px-8 md:pb-10"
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
          className="h-11 w-11 cursor-pointer text-[var(--ll-ink)] hover:bg-[var(--ll-chip)] dark:text-[var(--ll-ink)] dark:hover:bg-[var(--ll-chip)]"
        />
      }
    >
      <div className="flex flex-1 flex-col md:grid md:grid-cols-[minmax(0,1.15fr)_minmax(0,26rem)] md:items-center md:gap-14 lg:gap-20">
        <div className="md:py-10">
          <LedgerPageIntro
            id="login-title"
            title="Catat Tagihan."
            description="Pelanggan, setoran, dan kunjungan lapangan tersambung dalam satu catatan."
            breadcrumb={['Pelanggan', 'Tagihan', 'Kunjungan']}
          />
          <ol className="ledger-mono ledger-reveal hidden space-y-0 text-[var(--ll-muted)] md:block" style={{ '--ledger-delay': '0.24s' } as React.CSSProperties}>
            {['Pelanggan', 'Tagihan', 'Setoran', 'Kunjungan'].map((item, index) => (
              <li key={item} className="flex items-baseline gap-4 border-t border-[var(--ll-line)] py-3 last:border-b">
                <span className="tabular-nums text-[var(--ll-accent)]">{String(index + 1).padStart(2, '0')}</span>
                <span>{item}</span>
              </li>
            ))}
          </ol>
        </div>

        <section className="ledger-sheet mt-auto rounded-t-sheet px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-6 md:mx-0 md:my-0 md:rounded-sheet md:pt-7">
          <form
            onSubmit={handleSubmit}
            onAnimationEnd={(event) => {
              if (event.target === event.currentTarget) setShaking(false);
            }}
            className={cn('space-y-4', shaking && 'ledger-shake')}
          >
            <div className="group">
              <Label
                htmlFor="username"
                className="mb-2 block text-label font-medium text-[var(--ll-ink)] transition-colors group-focus-within:text-[var(--ll-accent)]"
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
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? 'login-error' : undefined}
                required
                className="ledger-field"
              />
            </div>

            <div className="group">
              <Label
                htmlFor="password"
                className="mb-2 block text-label font-medium text-[var(--ll-ink)] transition-colors group-focus-within:text-[var(--ll-accent)]"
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
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? 'login-error' : undefined}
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
                  <span key={showPassword ? 'eye-off' : 'eye'} className="ledger-icon-swap inline-flex">
                    {showPassword
                      ? <EyeOff aria-hidden="true" className="h-[18px] w-[18px]" />
                      : <Eye aria-hidden="true" className="h-[18px] w-[18px]" />}
                  </span>
                </button>
              </div>
            </div>

            {error && (
              <div
                id="login-error"
                role="alert"
                className="ledger-error ledger-error-plain flex items-start gap-2.5 rounded-card bg-[var(--ll-error-bg)] px-3.5 py-3 text-sm leading-5 text-[var(--ll-error-ink)]"
              >
                <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || success}
              aria-busy={loading}
              className="ledger-cta mt-2 flex h-14 w-full cursor-pointer items-center justify-center rounded-full px-5 text-prose font-medium outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ll-sheet)] disabled:cursor-default"
            >
              {success ? (
                <span className="ledger-stamp flex items-center gap-2">
                  <Check aria-hidden="true" className="h-4 w-4" strokeWidth={2.6} />
                  Berhasil
                </span>
              ) : loading ? (
                <>
                  <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />
                  Memeriksa akun...
                </>
              ) : 'Masuk'}
            </button>
          </form>
        </section>
      </div>
    </LedgerPage>
  );
}
