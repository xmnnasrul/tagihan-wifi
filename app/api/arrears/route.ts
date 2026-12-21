import { NextResponse } from 'next/server';
import { requireAuthenticatedUser } from '@/lib/session';
import { getArrearsReport } from '@/lib/arrears-report';
import { getDataOwnerScope } from '@/lib/data-ownership';
import { cachedServerQuery, SERVER_CACHE_TTL } from '@/lib/server-cache.mjs';

export async function GET() {
  try {
    const authError = await requireAuthenticatedUser();
    if (authError) return authError;

    const ownerScope = await getDataOwnerScope();
    const report = await cachedServerQuery(
      `${ownerScope.ownerId.toString()}:${ownerScope.isSuperadmin ? 'sa' : 'user'}:arrears`,
      ['arrears'],
      SERVER_CACHE_TTL.SHORT_MS,
      () => getArrearsReport(),
    );
    return NextResponse.json(report);
  } catch {
    return NextResponse.json({ error: 'Gagal mengambil laporan tunggakan' }, { status: 500 });
  }
}