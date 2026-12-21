import { logError } from '@/lib/logger';
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Customer from '@/lib/models/Customer';
import Billing from '@/lib/models/Billing';
import { requireAuthenticatedUser } from '@/lib/session';
import { getMonthlyBillingAmounts } from '@/lib/billing-amounts';
import { getDataOwnerScope, getOwnerFilter } from '@/lib/data-ownership';
import { MONTH_NAMES as months } from '@/lib/months';
import { cachedServerQuery, SERVER_CACHE_TTL } from '@/lib/server-cache.mjs';

export async function GET(request: Request) {
  try {
    const authError = await requireAuthenticatedUser();
    if (authError) return authError;

    await connectDB();
    const ownerScope = await getDataOwnerScope();

    const { searchParams } = new URL(request.url);
    const now = new Date();
    const currentDateParts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: 'numeric',
    }).formatToParts(now);
    const currentMonthIndex = Number(currentDateParts.find((part) => part.type === 'month')?.value) - 1;
    const currentYear = Number(currentDateParts.find((part) => part.type === 'year')?.value);
    const requestedMonth = searchParams.get('month');
    const requestedYear = searchParams.get('year');
    const month = requestedMonth && months.includes(requestedMonth)
      ? requestedMonth
      : months[currentMonthIndex];
    const year = requestedYear && /^\d{4}$/.test(requestedYear)
      ? Number(requestedYear)
      : currentYear;
    const selectedMonthIndex = months.indexOf(month);
    const selectedPeriodIsFuture = year > currentYear || (year === currentYear && selectedMonthIndex > currentMonthIndex);
    const stats = await cachedServerQuery(
      `${ownerScope.ownerId.toString()}:${ownerScope.isSuperadmin ? 'sa' : 'user'}:stats:${month}:${year}`,
      ['stats'],
      SERVER_CACHE_TTL.SHORT_MS,
      async () => {
        const [totalCustomers, archivedCustomers, currentBillings] = await Promise.all([
          Customer.countDocuments({ status: { $ne: 'inactive' }, ...getOwnerFilter(ownerScope) }),
          Customer.countDocuments({ status: 'inactive', ...getOwnerFilter(ownerScope) }),
          Billing.aggregate([
            {
              $match: {
                year,
                month,
                ...(!ownerScope.isSuperadmin
                  ? { customerId: { $in: await Customer.distinct('_id', getOwnerFilter(ownerScope)) } }
                  : {}),
              },
            },
            {
              $lookup: {
                from: Customer.collection.name,
                localField: 'customerId',
                foreignField: '_id',
                as: 'customer',
              },
            },
            { $unwind: '$customer' },
            { $match: { 'customer.status': { $ne: 'inactive' } } },
            {
              $project: {
                customerId: 1,
                totalDue: 1,
                packagePrice: 1,
                carriedAmount: 1,
                paidAmount: 1,
                installmentAmount: 1,
                status: 1,
              },
            },
          ]),
        ]);
        const totalBillings = currentBillings.length;
        const monthlyAmounts = currentBillings.map(getMonthlyBillingAmounts);
        const totalDue = monthlyAmounts.reduce((sum, amounts) => sum + amounts.due, 0);
        const totalRevenue = monthlyAmounts.reduce((sum, amounts) => sum + amounts.paid, 0);
        const outstandingAmount = monthlyAmounts.reduce((sum, amounts) => sum + amounts.outstanding, 0);
        const unpaidBillings = monthlyAmounts.filter((amounts) => amounts.outstanding > 0).length;
        const unpaidCustomers = selectedPeriodIsFuture
          ? 0
          : currentBillings.filter((billing) => billing.status === 'Belum Bayar').length;
        const paidBillings = totalBillings - unpaidBillings;
        const installmentBillings = currentBillings.filter((b) => b.status === 'Nyicil').length;
        return {
          totalCustomers,
          archivedCustomers,
          unpaidCustomers,
          totalBillings,
          paidBillings,
          unpaidBillings,
          installmentBillings,
          totalDue,
          outstandingAmount,
          totalRevenue,
          billingStatuses: currentBillings.map((billing) => ({
            customerId: billing.customerId.toString(),
            status: billing.status,
          })),
          currentMonth: month,
          currentYear: year,
        };
      },
    );
    return NextResponse.json(stats);
  } catch (error) {
    logError('GET /api/stats failed:', error);
    return NextResponse.json({ error: 'Gagal mengambil statistik' }, { status: 500 });
  }
}
