import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { verifyToken, COOKIE_NAME, TokenPayload } from './auth';
import { connectDB } from './mongodb';
import User from './models/User';
import { canAccessAIChat, canAccessApi, getPrimaryRole, normalizeUserRoles, UserRole } from './roles';
import { isSessionTokenRevoked } from './session-revocation';

async function getRawToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(COOKIE_NAME)?.value ?? null;
}

export async function getCurrentUser(): Promise<TokenPayload | null> {
  const token = await getRawToken();
  if (!token) return null;
  return verifyToken(token);
}

export async function requireAuthenticatedUser(): Promise<NextResponse | null> {
  const token = await getRawToken();
  const user = token ? verifyToken(token) : null;
  if (!token || !user) {
    return NextResponse.json({ error: 'Autentikasi diperlukan' }, { status: 401 });
  }

  try {
    if (await isSessionTokenRevoked(token)) {
      return NextResponse.json({ error: 'Sesi telah berakhir, silakan masuk kembali' }, { status: 401 });
    }
    await connectDB();
    const accountFilter = user.userId
      ? { _id: user.userId, username: user.username }
      : { username: user.username };
    const activeUser = await User.findOne({
      ...accountFilter,
      isActive: { $ne: false },
    }).select('_id role roles tokenVersion').lean();
    if (!activeUser) {
      return NextResponse.json({ error: 'Akun tidak aktif' }, { status: 403 });
    }
    const activeRoles = normalizeUserRoles(activeUser.role, activeUser.roles);
    if (!activeRoles.length) {
      return NextResponse.json({ error: 'Akun tidak memiliki role yang dapat mengakses aplikasi' }, { status: 403 });
    }
    if (getPrimaryRole(activeRoles) !== user.role) {
      return NextResponse.json({ error: 'Peran akun berubah, silakan masuk kembali' }, { status: 401 });
    }
    if ((user.tokenVersion || 0) !== (activeUser.tokenVersion || 0)) {
      return NextResponse.json({ error: 'Sesi berakhir, silakan masuk kembali' }, { status: 401 });
    }
  } catch {
    return NextResponse.json({ error: 'Gagal memverifikasi akun' }, { status: 503 });
  }

  return null;
}

export async function requireAnyRole(allowedRoles: UserRole[]): Promise<NextResponse | null> {
  const authError = await requireAuthenticatedUser();
  if (authError) return authError;

  const user = await getCurrentUser();
  const roles = normalizeUserRoles(user?.role, user?.roles);
  if (!canAccessApi(Boolean(user), roles, allowedRoles)) {
    if (!user) return NextResponse.json({ error: 'Autentikasi diperlukan' }, { status: 401 });
    return NextResponse.json({ error: 'Akses tidak diizinkan untuk role akun ini' }, { status: 403 });
  }

  return null;
}

export async function requireAdmin(): Promise<NextResponse | null> {
  return requireAnyRole(['admin', 'superadmin']);
}

export async function requireSuperadmin(): Promise<NextResponse | null> {
  return requireAnyRole(['superadmin']);
}

export async function getAIChatPageAccess(): Promise<{ allowed: boolean; canManageSettings: boolean }> {
  const token = await getRawToken();
  const user = token ? verifyToken(token) : null;
  if (!token || !user) return { allowed: false, canManageSettings: false };
  if (await isSessionTokenRevoked(token)) return { allowed: false, canManageSettings: false };

  await connectDB();
  const accountFilter = user.userId
    ? { _id: user.userId, username: user.username }
    : { username: user.username };
  const account = await User.findOne({
    ...accountFilter,
    isActive: { $ne: false },
  }).select('role roles chatAccessEnabled').lean();
  if (!account) return { allowed: false, canManageSettings: false };

  const roles = normalizeUserRoles(account.role, account.roles);
  const canManageSettings = roles.includes('superadmin');
  return {
    allowed: canAccessAIChat(roles, account.chatAccessEnabled === true),
    canManageSettings,
  };
}
