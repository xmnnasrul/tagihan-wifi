'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Loader2, Shield } from 'lucide-react';
import { toast } from 'sonner';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import ProfileImageEditor from '@/components/ProfileImageEditor';
import { useCurrentUser, useCurrentUserLoading } from '@/components/CurrentUserProvider';
import { LedgerBackdrop } from '@/components/LedgerPage';

interface CurrentUser {
  id: string;
  username: string;
  role: string;
  roles: string[];
  profileImage: string;
  hasOriginalProfileImage: boolean;
}

export default function ProfilePage() {
  const router = useRouter();
  const sharedUser = useCurrentUser();
  const currentUserLoading = useCurrentUserLoading();
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(true);
  const [changingUsername, setChangingUsername] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (currentUserLoading) return;
    if (!sharedUser) {
      router.replace('/login');
      setLoading(false);
      return;
    }

    setCurrentUser({
      id: sharedUser.id,
      username: sharedUser.username,
      role: sharedUser.role,
      roles: sharedUser.roles,
      profileImage: sharedUser.profileImage,
      hasOriginalProfileImage: sharedUser.hasOriginalProfileImage,
    });
    setUsername(sharedUser.username);
    setLoading(false);
  }, [currentUserLoading, router, sharedUser]);

  const handleChangeUsername = async (event: React.FormEvent) => {
    event.preventDefault();
    setChangingUsername(true);
    try {
      const response = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal mengubah username');

      setUsername(data.username);
      setCurrentUser((user) => user ? { ...user, username: data.username } : user);
      window.dispatchEvent(new Event('profile-updated'));
      toast.success(data.message || 'Username berhasil diubah');
    } catch (renameError) {
      toast.error(renameError instanceof Error ? renameError.message : 'Gagal mengubah username');
    } finally {
      setChangingUsername(false);
    }
  };

  const handleChangePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (newPassword !== confirmPassword) {
      toast.error('Konfirmasi password baru tidak cocok');
      return;
    }
    if (newPassword === currentPassword) {
      toast.error('Password baru harus berbeda dari password saat ini.');
      return;
    }

    setChangingPassword(true);
    try {
      const response = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal mengubah password');

      toast.success(data.message || 'Password berhasil diubah');
      router.replace('/login');
    } catch (changeError) {
      const message = changeError instanceof Error ? changeError.message : 'Gagal mengubah password';
      setError(message);
      toast.error(message);
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="ledger-page min-h-dvh flex flex-col justify-between">
        <LedgerBackdrop />

        <main className="relative z-10 mx-auto w-full max-w-[900px] px-5 pt-8 pb-16 sm:px-8">
          <header className="ledger-reveal space-y-1.5 pb-6 border-b border-[var(--ll-line)]">
            <span className="ledger-mono text-[var(--ll-muted)]">Pengaturan Akun</span>
            <h1 className="ledger-title ledger-hero font-medium">
              Profil Petugas
            </h1>
          </header>

          <div className="ledger-sheet ledger-reveal mt-6 p-6 rounded-sheet flex items-center justify-center gap-3 text-[var(--ll-muted)] min-h-[200px]" role="status">
            <Loader2 className="h-5 w-5 animate-spin text-[var(--ll-accent)]" />
            <span className="ledger-mono">Memuat Data...</span>
          </div>
        </main>
      </div>
    );
  }

  if (!currentUser) {
    return null;
  }

  const isAdmin = currentUser.roles.some((role) => role === 'admin' || role === 'superadmin');

  return (
    <div className="ledger-page min-h-dvh flex flex-col justify-between">
      <LedgerBackdrop />

      <main className="relative z-10 mx-auto w-full max-w-[900px] px-5 pt-8 pb-16 sm:px-8">
        <header className="ledger-reveal space-y-1.5 pb-6 border-b border-[var(--ll-line)]" style={{ '--ledger-delay': '0s' } as React.CSSProperties}>
          <span className="ledger-mono text-[var(--ll-muted)]">Pengaturan Akun</span>
          <h1 className="ledger-title ledger-hero font-medium">
            Profil
          </h1>
        </header>

        <div className="ledger-sheet ledger-reveal mt-6 space-y-8 rounded-sheet p-6 shadow-xl md:grid md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-10 md:space-y-0 md:p-8" style={{ '--ledger-delay': '0.08s' } as React.CSSProperties}>
          <div className="flex items-center gap-4 rounded-panel border border-[var(--ll-line)] bg-[var(--ll-field)] p-4">
            <ProfileImageEditor
              username={currentUser.username}
              profileImage={currentUser.profileImage}
              hasOriginalPhoto={currentUser.hasOriginalProfileImage}
              onUpdated={(profileImage, hasOriginalPhoto) => setCurrentUser((user) => user ? {
                ...user,
                profileImage,
                hasOriginalProfileImage: Boolean(hasOriginalPhoto),
              } : user)}
            />
          </div>

          {isAdmin && (
            <section id="account-details" className="space-y-4" aria-labelledby="profile-details-heading">
              <h2 id="profile-details-heading" className="ledger-mono text-[var(--ll-muted)]">Ubah Username</h2>

              <form onSubmit={handleChangeUsername} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="profile-username" className="text-label font-medium text-[var(--ll-muted)]">Username</Label>
                  <Input
                    id="profile-username"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    autoComplete="username"
                    className="ledger-field text-base"
                    required
                  />
                </div>
                <button type="submit" disabled={changingUsername || username === currentUser.username} aria-busy={changingUsername} className="ledger-cta h-[52px] w-full rounded-full font-medium text-sm tracking-[-0.01em]">
                  {changingUsername ? (
                    <>
                      <Loader2 aria-hidden="true" className="mx-auto h-5 w-5 animate-spin" />
                      <span className="sr-only">Menyimpan username</span>
                    </>
                  ) : 'Simpan Username'}
                </button>
              </form>
            </section>
          )}

          <section id="security-settings" className="space-y-4 border-t border-[var(--ll-line)] pt-6 md:col-start-2 md:row-span-2 md:row-start-1 md:border-l md:border-t-0 md:pl-10 md:pt-0" aria-labelledby="security-heading">
            <div className="flex items-center gap-2">
              <Shield aria-hidden="true" className="h-4 w-4 text-[var(--ll-accent)]" />
              <h2 id="security-heading" className="ledger-mono text-[var(--ll-muted)]">Keamanan & Sandi</h2>
            </div>

            {error && (
              <div className="ledger-error flex items-center gap-2 rounded-card bg-[var(--ll-error-bg)] p-3 text-label text-[var(--ll-error-ink)] font-medium" role="alert">
                <p>{error}</p>
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="current-password" className="text-label font-medium text-[var(--ll-muted)]">Password saat ini</Label>
                <div className="relative">
                  <Input
                    id="current-password"
                    type={showCurrentPassword ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    autoComplete="current-password"
                    className="ledger-field pr-12 text-base"
                    required
                  />
                  <button type="button" onClick={() => setShowCurrentPassword(!showCurrentPassword)} aria-label={showCurrentPassword ? 'Sembunyikan password saat ini' : 'Tampilkan password saat ini'} aria-pressed={showCurrentPassword} className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-[var(--ll-muted)] transition-colors hover:bg-[var(--ll-chip)] hover:text-[var(--ll-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]">
                    <span key={showCurrentPassword ? 'eye-off' : 'eye'} className="ledger-icon-swap inline-flex">
                      {showCurrentPassword ? <EyeOff aria-hidden="true" className="h-4 w-4" /> : <Eye aria-hidden="true" className="h-4 w-4" />}
                    </span>
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="new-password" className="text-label font-medium text-[var(--ll-muted)]">Password baru</Label>
                <div className="relative">
                  <Input
                    id="new-password"
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    autoComplete="new-password"
                    className="ledger-field pr-12 text-base"
                    required
                  />
                  <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} aria-label={showNewPassword ? 'Sembunyikan password baru' : 'Tampilkan password baru'} aria-pressed={showNewPassword} className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-[var(--ll-muted)] transition-colors hover:bg-[var(--ll-chip)] hover:text-[var(--ll-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]">
                    <span key={showNewPassword ? 'eye-off' : 'eye'} className="ledger-icon-swap inline-flex">
                      {showNewPassword ? <EyeOff aria-hidden="true" className="h-4 w-4" /> : <Eye aria-hidden="true" className="h-4 w-4" />}
                    </span>
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirm-password" className="text-label font-medium text-[var(--ll-muted)]">Ulangi password baru</Label>
                <div className="relative">
                  <Input
                    id="confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    autoComplete="new-password"
                    className="ledger-field pr-12 text-base"
                    required
                  />
                  <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} aria-label={showConfirmPassword ? 'Sembunyikan konfirmasi password' : 'Tampilkan konfirmasi password'} aria-pressed={showConfirmPassword} className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-[var(--ll-muted)] transition-colors hover:bg-[var(--ll-chip)] hover:text-[var(--ll-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]">
                    <span key={showConfirmPassword ? 'eye-off' : 'eye'} className="ledger-icon-swap inline-flex">
                      {showConfirmPassword ? <EyeOff aria-hidden="true" className="h-4 w-4" /> : <Eye aria-hidden="true" className="h-4 w-4" />}
                    </span>
                  </button>
                </div>
              </div>

              <button type="submit" disabled={changingPassword} aria-busy={changingPassword} className="ledger-cta h-[52px] w-full rounded-full font-medium text-sm tracking-[-0.01em] mt-2">
                {changingPassword ? (
                  <>
                    <Loader2 aria-hidden="true" className="mx-auto h-5 w-5 animate-spin" />
                    <span className="sr-only">Menyimpan password</span>
                  </>
                ) : 'Simpan Password Baru'}
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
