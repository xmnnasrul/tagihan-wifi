'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Eye, EyeOff, Loader2, Shield } from 'lucide-react';
import { toast } from 'sonner';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import ProfileImageEditor from '@/components/ProfileImageEditor';
import { useCurrentUser, useCurrentUserLoading } from '@/components/CurrentUserProvider';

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
        <div className="ledger-grain" aria-hidden="true" />
        <div className="ledger-rules" aria-hidden="true" />

        <main className="relative z-10 mx-auto w-full max-w-[520px] px-5 pt-8 pb-16">
          <header className="ledger-reveal space-y-1.5 pb-6 border-b border-[var(--ll-line)]">
            <span className="ledger-mono text-[var(--ll-muted)]">Pengaturan Akun</span>
            <h1 className="ledger-title text-[clamp(2.2rem,8vw,2.75rem)] font-medium leading-[1] tracking-[-0.045em]">
              Profil Petugas
            </h1>
          </header>

          <div className="ledger-sheet ledger-reveal mt-6 p-6 rounded-[26px] flex items-center justify-center gap-3 text-[var(--ll-muted)] min-h-[200px]" role="status">
            <Loader2 className="h-5 w-5 animate-spin text-[var(--ll-accent)]" />
            <span className="ledger-mono">Memuat Data...</span>
          </div>
        </main>

        <svg className="ledger-signal" viewBox="0 0 640 640" aria-hidden="true" focusable="false">
          <circle className="ledger-arc ledger-arc-far" cx="0" cy="640" r="580" />
          <circle className="ledger-arc ledger-arc-soft" cx="0" cy="640" r="440" />
          <circle className="ledger-arc" cx="0" cy="640" r="300" />
        </svg>
      </div>
    );
  }

  if (!currentUser) {
    return null;
  }

  const isAdmin = currentUser.roles.some((role) => role === 'admin' || role === 'superadmin');

  return (
    <div className="ledger-page min-h-dvh flex flex-col justify-between">
      <div className="ledger-grain" aria-hidden="true" />
      <div className="ledger-rules" aria-hidden="true" />

      <main className="relative z-10 mx-auto w-full max-w-[520px] px-5 pt-8 pb-16">
        <header className="ledger-reveal space-y-1.5 pb-6 border-b border-[var(--ll-line)]" style={{ '--ledger-delay': '0s' } as React.CSSProperties}>
          <span className="ledger-mono text-[var(--ll-muted)]">Pengaturan Akun</span>
          <h1 className="ledger-title text-[clamp(2.2rem,8vw,2.75rem)] font-medium leading-[1] tracking-[-0.045em]">
            Profil
          </h1>
        </header>

        <div className="ledger-sheet ledger-reveal mt-6 space-y-8 rounded-[26px] p-6 shadow-xl" style={{ '--ledger-delay': '0.08s' } as React.CSSProperties}>
          <div className="flex items-center gap-4 p-4 rounded-2xl bg-[var(--ll-field)] border border-[var(--ll-line)]">
            {isAdmin ? (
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
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--ll-accent)] text-[var(--ll-cta-ink)] shrink-0 font-medium">
                {currentUser.profileImage
                  ? <Image src={currentUser.profileImage} alt="" width={56} height={56} unoptimized className="h-14 w-14 rounded-full object-cover" />
                  : <span className="text-lg font-medium">{currentUser.username.slice(0, 1).toUpperCase()}</span>}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-medium tracking-[-0.02em] text-[var(--ll-ink)]">{currentUser.username}</p>
            </div>
          </div>

          {isAdmin && (
            <section id="account-details" className="space-y-4" aria-labelledby="profile-details-heading">
              <h2 id="profile-details-heading" className="ledger-mono text-[var(--ll-muted)]">Ubah Username</h2>

              <form onSubmit={handleChangeUsername} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="profile-username" className="text-[13px] font-medium text-[var(--ll-muted)]">Username</Label>
                  <Input
                    id="profile-username"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    autoComplete="username"
                    className="ledger-field text-[16px]"
                    required
                  />
                </div>
                <button type="submit" disabled={changingUsername || username === currentUser.username} className="ledger-cta h-[52px] w-full rounded-full font-medium text-sm tracking-[-0.01em]">
                  {changingUsername ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : 'Simpan Username'}
                </button>
              </form>
            </section>
          )}

          <section id="security-settings" className="space-y-4 border-t border-[var(--ll-line)] pt-6" aria-labelledby="security-heading">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[var(--ll-accent)]" />
              <h2 id="security-heading" className="ledger-mono text-[var(--ll-muted)]">Keamanan & Sandi</h2>
            </div>

            {error && (
              <div className="ledger-error flex items-center gap-2 rounded-xl bg-[var(--ll-error-bg)] p-3 text-[13px] text-[var(--ll-error-ink)] font-medium" role="alert">
                <p>{error}</p>
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="current-password" className="text-[13px] font-medium text-[var(--ll-muted)]">Password saat ini</Label>
                <div className="relative">
                  <Input
                    id="current-password"
                    type={showCurrentPassword ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    autoComplete="current-password"
                    className="ledger-field pr-12 text-[16px]"
                    required
                  />
                  <button type="button" onClick={() => setShowCurrentPassword(!showCurrentPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--ll-muted)] hover:text-[var(--ll-ink)]">
                    {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="new-password" className="text-[13px] font-medium text-[var(--ll-muted)]">Password baru</Label>
                <div className="relative">
                  <Input
                    id="new-password"
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    autoComplete="new-password"
                    className="ledger-field pr-12 text-[16px]"
                    required
                  />
                  <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--ll-muted)] hover:text-[var(--ll-ink)]">
                    {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirm-password" className="text-[13px] font-medium text-[var(--ll-muted)]">Ulangi password baru</Label>
                <div className="relative">
                  <Input
                    id="confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    autoComplete="new-password"
                    className="ledger-field pr-12 text-[16px]"
                    required
                  />
                  <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--ll-muted)] hover:text-[var(--ll-ink)]">
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={changingPassword} className="ledger-cta h-[52px] w-full rounded-full font-medium text-sm tracking-[-0.01em] mt-2">
                {changingPassword ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : 'Simpan Password Baru'}
              </button>
            </form>
          </section>
        </div>
      </main>

      <svg className="ledger-signal" viewBox="0 0 640 640" aria-hidden="true" focusable="false">
        <circle className="ledger-arc ledger-arc-far" cx="0" cy="640" r="580" />
        <circle className="ledger-arc ledger-arc-soft" cx="0" cy="640" r="440" />
        <circle className="ledger-arc" cx="0" cy="640" r="300" />
      </svg>
    </div>
  );
}
