import { logError } from '@/lib/logger';
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Billing from '@/lib/models/Billing';
import { requireAdmin } from '@/lib/session';
import Customer from '@/lib/models/Customer';
import { getDataOwnerScope, getOwnerFilter } from '@/lib/data-ownership';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const authError = await requireAdmin();
    if (authError) return authError;

    const { searchParams } = new URL(request.url);
    const month = searchParams.get('month') || '';
    const match = /^(\d{4})-(\d{2})$/.exec(month);
    const monthNumber = match ? Number(match[2]) : 0;
    if (!match || monthNumber < 1 || monthNumber > 12) {
      return NextResponse.json({ error: 'Bulan setoran tidak valid' }, { status: 400 });
    }

    const year = Number(match[1]);
    // Jakarta is UTC+7 all year, so the month bounds are exact without a calendar lookup.
    const start = new Date(Date.UTC(year, monthNumber - 1, 1) - 7 * 60 * 60 * 1000);
    const end = new Date(Date.UTC(year, monthNumber, 1) - 7 * 60 * 60 * 1000);

    await connectDB();
    const ownerScope = await getDataOwnerScope();
    const paymentMatch: Record<string, unknown> = {
      'paymentHistory.addedAt': { $gte: start, $lt: end },
      'paymentHistory.isSettlementAllocation': { $ne: true },
      'paymentHistory.note': { $not: /^Pelunasan otomatis dari pembayaran / },
    };
    if (!ownerScope.isSuperadmin) {
      paymentMatch.customerId = { $in: await Customer.distinct('_id', getOwnerFilter(ownerScope)) };
    }

    const rows = await Billing.aggregate([
      { $match: { 'paymentHistory.addedAt': { $gte: start, $lt: end } } },
      { $unwind: '$paymentHistory' },
      { $match: paymentMatch },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$paymentHistory.addedAt',
              timezone: 'Asia/Jakarta',
            },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return NextResponse.json({ month, dates: rows.map((row) => row._id) });
  } catch (error) {
    logError('GET /api/collector/dates failed:', error);
    return NextResponse.json({ error: 'Gagal mengambil tanggal setoran' }, { status: 500 });
  }
}
