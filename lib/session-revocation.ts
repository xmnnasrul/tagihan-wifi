import { createHmac } from 'node:crypto';
import { connectDB } from './mongodb';
import RevokedToken from './models/RevokedToken';

export function hashSessionToken(token: string): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET harus dikonfigurasi');
  return createHmac('sha256', secret).update(token).digest('hex');
}

export async function revokeSessionToken(token: string, expiresAt: Date): Promise<void> {
  await connectDB();
  await RevokedToken.updateOne(
    { tokenHash: hashSessionToken(token) },
    { $setOnInsert: { expiresAt } },
    { upsert: true },
  );
}

export async function isSessionTokenRevoked(token: string): Promise<boolean> {
  await connectDB();
  return Boolean(await RevokedToken.exists({ tokenHash: hashSessionToken(token) }));
}
