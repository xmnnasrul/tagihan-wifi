'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { KeyRound, Loader2, Pencil, Shield, Trash2, UserPlus, UserRoundX } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCurrentUser, useCurrentUserLoading } from '@/components/CurrentUserProvider';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/responsive-dialog';
import { getScheduledTheme, THEME_PREFERENCE_KEY } from '@/components/ThemeProvider';
import { USER_ROLES, UserRole } from '@/lib/roles';
import { clearApiCache } from '@/lib/api-cache.mjs';
import { cn } from '@/lib/utils';

const roleLabels: Record<UserRole, string> = { admin: 'Admin', superadmin: 'Superadmin' };

function updateRoles(currentRoles: UserRole[], role: UserRole, checked: boolean): UserRole[] {
  return checked ? [role] : currentRoles;
}

interface Admin {
  _id: string;
  username: string;
  role: string;
  roles: UserRole[];
  isActive: boolean;
  chatAccessEnabled: boolean;
  createdAt: string;
}

const outlineAction =
  'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-[var(--ll-line)] bg-transparent px-3.5 text-xs font-medium text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-chip)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] disabled:pointer-events-none disabled:opacity-50';

export default function AdminsPage() {
  const router = useRouter();
  const { setTheme } = useTheme();
  const currentUser = useCurrentUser();
  const isCurrentUserLoading = useCurrentUserLoading();
  const canManageAccounts = currentUser?.roles.includes('superadmin') ?? false;
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [currentUsername, setCurrentUsername] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [newAccountRoles, setNewAccountRoles] = useState<UserRole[]>(['admin']);
  const [roleEditingAccount, setRoleEditingAccount] = useState<Admin | null>(null);
  const [roleDraft, setRoleDraft] = useState<UserRole[]>([]);
  const [savingRoles, setSavingRoles] = useState(false);
  const [savingChatAccessId, setSavingChatAccessId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const fetchAdmins = useCallback(async () => {
    try {
      const response = await fetch('/api/admins');
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal mengambil data admin');
      setAdmins(data.admins);
      setCurrentUsername(data.currentUsername);
    } catch (fetchError) {
      setError(fetchError instanceof Error ? fetchError.message : 'Gagal mengambil data admin');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (canManageAccounts) void fetchAdmins();
  }, [canManageAccounts, fetchAdmins]);

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const response = await fetch('/api/admins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, roles: newAccountRoles }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal membuat akun admin');
      setUsername('');
      setPassword('');
      setNewAccountRoles(['admin']);
      toast.success('Akun berhasil dibuat');
      await fetchAdmins();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : 'Gagal membuat akun admin');
    } finally {
      setSaving(false);
    }
  };

  const openRoleEditor = (admin: Admin) => {
    setRoleEditingAccount(admin);
    setRoleDraft(admin.roles);
  };

  const handleSaveRoles = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!roleEditingAccount) return;
    if (roleDraft.length !== 1) {
      setError('Pilih tepat satu role untuk akun ini.');
      return;
    }
    setSavingRoles(true);
    try {
      const response = await fetch('/api/admins', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: roleEditingAccount._id, roles: roleDraft }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal mengubah role akun');
      toast.success(data.message || 'Role akun diperbarui');
      setRoleEditingAccount(null);
      if (data.requiresLogin) {
        setTheme(getScheduledTheme());
        window.localStorage.removeItem(THEME_PREFERENCE_KEY);
        clearApiCache();
        await fetch('/api/auth/logout', { method: 'POST' });
        router.replace('/login');
        router.refresh();
        return;
      }
      await fetchAdmins();
    } catch (roleError) {
      setError(roleError instanceof Error ? roleError.message : 'Gagal mengubah role akun');
    } finally {
      setSavingRoles(false);
    }
  };

  const handleToggle = async (admin: Admin) => {
    const nextStatus = !admin.isActive;
    if (!nextStatus && !window.confirm(`Nonaktifkan akun ${admin.username}?`)) return;

    try {
      const response = await fetch('/api/admins', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: admin._id, isActive: nextStatus }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal mengubah status admin');
      toast.success(data.message);
      await fetchAdmins();
    } catch (toggleError) {
      toast.error(toggleError instanceof Error ? toggleError.message : 'Gagal mengubah status admin');
    }
  };

  const handleChatAccessToggle = async (admin: Admin, enabled: boolean) => {
    setSavingChatAccessId(admin._id);
    try {
      const response = await fetch('/api/admins', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: admin._id, chatAccessEnabled: enabled }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal mengubah akses Chat AI');
      toast.success(data.message || 'Akses Chat AI diperbarui');
      await fetchAdmins();
    } catch (accessError) {
      toast.error(accessError instanceof Error ? accessError.message : 'Gagal mengubah akses Chat AI');
    } finally {
      setSavingChatAccessId('');
    }
  };

  const handleDeleteUser = async (admin: Admin) => {
    if (admin.username === currentUsername) {
      toast.error('Akun yang sedang digunakan tidak bisa dihapus');
      return;
    }

    const confirmed = window.confirm(`Hapus akun ${admin.username}? Tindakan ini tidak bisa dibatalkan.`);
    if (!confirmed) return;

    try {
      const response = await fetch(`/api/admins?id=${admin._id}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal menghapus akun');
      toast.success(data.message);
      await fetchAdmins();
    } catch (deleteError) {
      toast.error(deleteError instanceof Error ? deleteError.message : 'Gagal menghapus akun');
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

      <header className="relative z-10 mx-auto flex w-full max-w-[520px] items-center justify-between px-5 pb-1 pt-[calc(env(safe-area-inset-top)+0.75rem)] sm:max-w-none sm:px-8">
        <p className="ledger-mono flex items-center gap-2 text-[var(--ll-ink)]">
          <Shield aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.2} />
          Akun Admin
        </p>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-[520px] flex-1 flex-col pb-10 sm:max-w-none sm:px-8">
        <section aria-labelledby="admins-title" className="px-5 pb-8 pt-6 sm:px-0">
          <h1
            id="admins-title"
            className="ledger-title ledger-reveal max-w-[12ch] text-[clamp(2.65rem,11.5vw,3.4rem)] font-medium leading-[0.98]"
            style={{ '--ledger-delay': '0.04s' } as React.CSSProperties}
          >
            Pengelolaan Akun.
          </h1>
          <p
            className="ledger-reveal mt-4 max-w-[34ch] text-[15px] leading-[1.55] text-[var(--ll-muted)]"
            style={{ '--ledger-delay': '0.12s' } as React.CSSProperties}
          >
            Atur akun admin dan pengguna operasional, termasuk role dan akses fitur.
          </p>
          <p
            className="ledger-mono ledger-reveal mt-7 flex flex-wrap items-center gap-x-2 gap-y-1 text-[var(--ll-muted)]"
            style={{ '--ledger-delay': '0.2s' } as React.CSSProperties}
          >
            <span>Akun</span>
            <span aria-hidden="true" className="text-[var(--ll-line)]">/</span>
            <span>Role</span>
            <span aria-hidden="true" className="text-[var(--ll-line)]">/</span>
            <span>Akses</span>
          </p>
        </section>

        <section className="ledger-sheet mt-auto rounded-t-[26px] px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-6 sm:px-8 md:my-4 md:rounded-[26px] md:pb-8">
          <div className="mx-auto w-full max-w-3xl space-y-6">
            {error && (
              <div
                role="alert"
                className="ledger-error flex items-start gap-2.5 rounded-xl bg-[var(--ll-error-bg)] px-3.5 py-3 text-sm leading-5 text-[var(--ll-error-ink)]"
              >
                <Shield aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {isCurrentUserLoading ? (
              <div role="status" className="flex min-h-40 items-center justify-center gap-2 text-sm text-[var(--ll-muted)]">
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                Memeriksa akses admin...
              </div>
            ) : !canManageAccounts ? (
              <div role="alert" className="rounded-[22px] border border-[var(--ll-line)] px-5 py-8 text-center">
                <Shield aria-hidden="true" className="mx-auto h-8 w-8 text-[var(--ll-muted)]/60" />
                <h2 className="mt-3 text-sm font-semibold text-[var(--ll-ink)]">Akses terbatas</h2>
                <p className="mx-auto mt-1 max-w-[38ch] text-sm leading-6 text-[var(--ll-muted)]">
                  Halaman pengelolaan akun hanya dapat diakses superadmin.
                </p>
              </div>
            ) : (
              <>
                <section aria-labelledby="create-account-title" className="rounded-[22px] border border-[var(--ll-line)] bg-[var(--ll-field)]/40 p-4 sm:p-5">
                  <div className="mb-5 flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-[var(--ll-chip)] text-[var(--ll-accent)]">
                      <UserPlus aria-hidden="true" className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="ledger-mono text-[var(--ll-muted)]">Akun baru</p>
                      <h2 id="create-account-title" className="text-lg font-medium text-[var(--ll-ink)]">
                        Tambah Akun
                      </h2>
                    </div>
                  </div>

                  <form onSubmit={handleCreate} className="grid gap-4 md:grid-cols-2">
                    <div className="group">
                      <Label htmlFor="admin-username" className="mb-2 block text-[13px] font-medium text-[var(--ll-ink)]">
                        Username
                      </Label>
                      <Input
                        id="admin-username"
                        value={username}
                        onChange={(event) => setUsername(event.target.value)}
                        autoComplete="off"
                        minLength={3}
                        maxLength={32}
                        pattern="[a-zA-Z0-9._-]+"
                        title="Gunakan 3-32 karakter: huruf, angka, titik, garis bawah, atau tanda hubung."
                        className="ledger-field"
                        required
                      />
                    </div>
                    <div className="group">
                      <Label htmlFor="admin-password" className="mb-2 block text-[13px] font-medium text-[var(--ll-ink)]">
                        Password awal
                      </Label>
                      <Input
                        id="admin-password"
                        type="password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        autoComplete="new-password"
                        minLength={10}
                        maxLength={72}
                        className="ledger-field"
                        required
                      />
                    </div>
                    <fieldset className="rounded-[18px] border border-[var(--ll-line)] p-4 md:col-span-2">
                      <legend className="px-1 text-[13px] font-medium text-[var(--ll-ink)]">Role akun</legend>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {USER_ROLES.map((role) => (
                          <label
                            key={role}
                            htmlFor={`new-role-${role}`}
                            className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl bg-[var(--ll-field)] px-3 text-sm text-[var(--ll-ink)]"
                          >
                            <Checkbox
                              id={`new-role-${role}`}
                              checked={newAccountRoles.includes(role)}
                              onCheckedChange={(checked) => setNewAccountRoles((current) => updateRoles(current, role, checked === true))}
                            />
                            {roleLabels[role]}
                          </label>
                        ))}
                      </div>
                      <p className="mt-3 text-xs leading-5 text-[var(--ll-muted)]">
                        Admin mengelola data sendiri. Superadmin dapat melihat seluruh data dan mengelola akun.
                      </p>
                    </fieldset>
                    <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end md:col-span-2">
                      <button
                        type="submit"
                        disabled={saving}
                        aria-busy={saving}
                        className="ledger-cta inline-flex min-h-11 w-full items-center justify-center rounded-full px-5 text-[13px] font-medium sm:w-auto"
                      >
                        {saving ? (
                          <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <KeyRound aria-hidden="true" className="mr-2 h-4 w-4" />
                        )}
                        Buat akun
                      </button>
                    </div>
                  </form>
                </section>

                <section aria-labelledby="account-list-title" className="space-y-3">
                  <div className="flex items-baseline justify-between gap-3 border-b border-[var(--ll-line)] pb-3">
                    <h2 id="account-list-title" className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-[var(--ll-ink)]">
                      <Shield aria-hidden="true" className="h-4 w-4 text-[var(--ll-accent)]" />
                      Semua Akun
                    </h2>
                    <span className="ledger-mono text-[var(--ll-muted)]">{admins.length}</span>
                  </div>

                  {loading ? (
                    <div role="status" className="flex items-center gap-2 py-8 text-sm text-[var(--ll-muted)]">
                      <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> Memuat akun admin...
                    </div>
                  ) : admins.length === 0 ? (
                    <div className="rounded-[22px] border border-dashed border-[var(--ll-line)] px-4 py-12 text-center">
                      <p className="text-sm text-[var(--ll-muted)]">Tidak ada akun admin.</p>
                    </div>
                  ) : (
                    <ul className="space-y-3">
                      {admins.map((admin) => {
                        const isSelf = admin.username === currentUsername;
                        return (
                          <li key={admin._id} className="rounded-[22px] border border-[var(--ll-line)] bg-[var(--ll-field)]/40 p-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="truncate text-[15px] font-medium text-[var(--ll-ink)]">
                                  {admin.username}
                                  {isSelf && (
                                    <span className="ledger-mono ml-2 align-middle text-[var(--ll-muted)]">(Anda)</span>
                                  )}
                                </p>
                                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                  {admin.roles.map((role) => (
                                    <span
                                      key={role}
                                      className={cn(
                                        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium',
                                        role === 'superadmin'
                                          ? 'border-transparent bg-[var(--ll-accent)] text-[var(--ll-cta-ink)]'
                                          : 'border-[var(--ll-line)] bg-[var(--ll-chip)] text-[var(--ll-ink)]',
                                      )}
                                    >
                                      {roleLabels[role]}
                                    </span>
                                  ))}
                                  <span
                                    className={cn(
                                      'inline-flex items-center gap-1.5 rounded-full border border-[var(--ll-line)] px-2.5 py-0.5 text-[11px] font-medium',
                                      admin.isActive ? 'text-[var(--ll-accent)]' : 'text-[var(--ll-muted)]',
                                    )}
                                  >
                                    <span
                                      aria-hidden="true"
                                      className={cn('size-1.5 rounded-full', admin.isActive ? 'bg-[var(--ll-accent)]' : 'bg-[var(--ll-muted)]')}
                                    />
                                    {admin.isActive ? 'Aktif' : 'Nonaktif'}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="mt-4 grid gap-3 border-t border-[var(--ll-line)] pt-3 sm:grid-cols-2">
                              <div>
                                <p className="ledger-mono text-[var(--ll-muted)]">Akses Chat AI</p>
                                {admin.roles.includes('admin') ? (
                                  <div className="mt-1.5 flex items-center gap-2">
                                    <Switch
                                      checked={admin.chatAccessEnabled}
                                      onCheckedChange={(enabled) => void handleChatAccessToggle(admin, enabled)}
                                      disabled={savingChatAccessId === admin._id || !admin.isActive}
                                      aria-label={`Akses Chat AI untuk ${admin.username}`}
                                    />
                                    <span className="text-xs text-[var(--ll-muted)]">
                                      {admin.chatAccessEnabled ? 'Diizinkan' : 'Tidak diizinkan'}
                                    </span>
                                  </div>
                                ) : (
                                  <p className="mt-1.5 text-xs text-[var(--ll-muted)]" aria-label="Tidak berlaku">—</p>
                                )}
                              </div>
                              <div>
                                <p className="ledger-mono text-[var(--ll-muted)]">Dibuat</p>
                                <p className="mt-1.5 text-xs text-[var(--ll-ink)]">
                                  {new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(admin.createdAt))}
                                </p>
                              </div>
                            </div>

                            <div className="mt-3 flex flex-wrap gap-2">
                              <button type="button" className={outlineAction} onClick={() => openRoleEditor(admin)}>
                                <Pencil aria-hidden="true" className="h-3.5 w-3.5" /> Role
                              </button>
                              <button
                                type="button"
                                className={outlineAction}
                                disabled={isSelf && admin.isActive}
                                onClick={() => void handleToggle(admin)}
                              >
                                {admin.isActive ? (
                                  <UserRoundX aria-hidden="true" className="h-3.5 w-3.5" />
                                ) : (
                                  <Shield aria-hidden="true" className="h-3.5 w-3.5" />
                                )}
                                {admin.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                              </button>
                              {!isSelf && (
                                <button
                                  type="button"
                                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-[var(--ll-line)] px-3.5 text-xs font-medium text-[var(--ll-error-ink)] transition-colors hover:bg-[var(--ll-error-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
                                  onClick={() => void handleDeleteUser(admin)}
                                >
                                  <Trash2 aria-hidden="true" className="h-3.5 w-3.5" /> Hapus
                                </button>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              </>
            )}
          </div>
        </section>
      </main>

      <Dialog open={Boolean(roleEditingAccount)} onOpenChange={(open) => !open && !savingRoles && setRoleEditingAccount(null)}>
        <DialogContent className="ledger-sheet rounded-[26px] border-0 p-6 md:max-w-md">
          <DialogHeader>
            <DialogTitle className="ledger-mono text-[var(--ll-muted)]">Atur Role Akun</DialogTitle>
            <DialogDescription className="text-[var(--ll-ink)]">
              {roleEditingAccount?.username}. Perubahan role akan mengakhiri sesi akun tersebut.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveRoles} className="space-y-5">
            <div className="space-y-3">
              {USER_ROLES.map((role) => (
                <label
                  key={role}
                  htmlFor={`edit-role-${role}`}
                  className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl bg-[var(--ll-field)] px-3.5 text-sm text-[var(--ll-ink)]"
                >
                  <Checkbox
                    id={`edit-role-${role}`}
                    checked={roleDraft.includes(role)}
                    onCheckedChange={(checked) => setRoleDraft((current) => updateRoles(current, role, checked === true))}
                  />
                  <span>{roleLabels[role]}</span>
                </label>
              ))}
            </div>
            <DialogFooter className="gap-2">
              <button
                type="button"
                onClick={() => setRoleEditingAccount(null)}
                disabled={savingRoles}
                className="h-12 flex-1 rounded-full border border-[var(--ll-line)] bg-transparent px-5 text-[13px] font-medium text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-chip)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingRoles}
                aria-busy={savingRoles}
                className="ledger-cta flex h-12 flex-1 items-center justify-center rounded-full px-5 text-[13px] font-medium"
              >
                {savingRoles ? (
                  <>
                    <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  'Simpan role'
                )}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
