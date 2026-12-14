import { logError } from '@/lib/logger';
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Billing from '@/lib/models/Billing';
import BillingGeneration from '@/lib/models/BillingGeneration';
import Customer from '@/lib/models/Customer';
import User from '@/lib/models/User';
import { getCurrentUser, requireAdmin } from '@/lib/session';
import { writeAuditLog } from '@/lib/audit';
import { getDataOwnerScope, getOwnerFilter } from '@/lib/data-ownership';
import { MONTH_NAMES as months, getMonthPeriodIndex } from '@/lib/months';
import { invalidateServerCache } from '@/lib/server-cache.mjs';

interface PackageDetails {
  _id: { toString(): string };
  name: string;
  price: number;
}

export async function POST() {
  try {
    const authError = await requireAdmin();
    if (authError) return authError;

    const dateParts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: 'numeric',
    }).formatToParts(new Date());
    const year = Number(dateParts.find((part) => part.type === 'year')?.value);
    const monthIndex = Number(dateParts.find((part) => part.type === 'month')?.value) - 1;
    const month = months[monthIndex];
    const period = getMonthPeriodIndex(month, year);
    const firstAllowedPeriod = getMonthPeriodIndex('Oktober', 2026);

    if (period < firstAllowedPeriod) {
      return NextResponse.json({ month, year, created: 0, skipped: true });
    }

    await connectDB();
    const ownerScope = await getDataOwnerScope();

    if (!ownerScope.isSuperadmin) {
      if (await BillingGeneration.exists({ ownerId: ownerScope.ownerId, month, year })) {
        return NextResponse.json({ month, year, created: 0 });
      }
    } else {
      const [generatedOwnerIds, accountOwnerIds, customerOwnerIds] = await Promise.all([
        BillingGeneration.distinct('ownerId', { month, year }),
        User.distinct('_id', { isActive: { $ne: false } }),
        Customer.distinct('ownerId'),
      ]);
      const generated = new Set(generatedOwnerIds.map(String));
      if ([...accountOwnerIds, ...customerOwnerIds].every((ownerId) => generated.has(ownerId.toString()))) {
        return NextResponse.json({ month, year, created: 0 });
      }
    }

    const customers = await Customer.find({
      status: { $ne: 'inactive' },
      ...getOwnerFilter(ownerScope),
    })
      .select('name address packageId ownerId')
      .populate('packageId', 'name price')
      .lean();
    const customersByOwner = new Map<string, typeof customers>();
    for (const customer of customers) {
      const ownerId = customer.ownerId.toString();
      const ownerCustomers = customersByOwner.get(ownerId) || [];
      ownerCustomers.push(customer);
      customersByOwner.set(ownerId, ownerCustomers);
    }

    if (ownerScope.isSuperadmin) {
      const [accountOwnerIds, customerOwnerIds] = await Promise.all([
        User.distinct('_id', { isActive: { $ne: false } }),
        Customer.distinct('ownerId'),
      ]);
      for (const ownerId of [...accountOwnerIds, ...customerOwnerIds]) {
        const ownerKey = ownerId.toString();
        if (!customersByOwner.has(ownerKey)) customersByOwner.set(ownerKey, []);
      }
    } else if (!customersByOwner.has(ownerScope.ownerId.toString())) {
      customersByOwner.set(ownerScope.ownerId.toString(), []);
    }

    const currentUser = await getCurrentUser();
    let created = 0;
    const batchSize = 20;
    for (const [ownerId, ownerCustomers] of customersByOwner) {
      const generationKey = { ownerId, month, year };
      if (await BillingGeneration.exists(generationKey)) continue;

      const existingBillings = await Billing.find({
        month,
        year,
        customerId: { $in: ownerCustomers.map((customer) => customer._id) },
      }).select('customerId').lean();
      const existingCustomerIds = new Set(existingBillings.map((billing) => billing.customerId.toString()));
      const customersToBill = ownerCustomers.filter((customer) =>
        !existingCustomerIds.has(customer._id.toString()) && Boolean(customer.packageId));

      for (let offset = 0; offset < customersToBill.length; offset += batchSize) {
        const batchResults = await Promise.allSettled(customersToBill.slice(offset, offset + batchSize).map(async (customer) => {
          const customerId = customer._id.toString();
          const pkg = customer.packageId as unknown as PackageDetails | null;
          if (!pkg?._id) return false;

          try {
            const billing = await Billing.create({
              customerId: customer._id,
              customerName: customer.name,
              address: customer.address || '',
              packageName: pkg.name,
              packagePrice: pkg.price,
              carriedAmount: 0,
              totalDue: pkg.price,
              paidAmount: 0,
              month,
              year,
              status: 'Belum Bayar',
              installmentAmount: 0,
              note: '',
              paymentHistory: [],
            });

            existingCustomerIds.add(customerId);
            await writeAuditLog({
              actorUsername: currentUser?.username || 'Admin',
              action: 'billing.created',
              entityType: 'billing',
              entityId: billing._id.toString(),
              entityLabel: `${customer.name} - ${month} ${year}`,
              summary: `Tagihan ${month} ${year} dibuat otomatis dengan status belum bayar`,
              changes: {
                before: null,
                after: {
                  status: billing.status,
                  totalDue: billing.totalDue,
                  paidAmount: billing.paidAmount,
                  month: billing.month,
                  year: billing.year,
                },
              },
            });
            return true;
          } catch (error) {
            if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) return false;
            throw error;
          }
        }));
        for (const result of batchResults) {
          if (result.status === 'rejected') throw result.reason;
          if (result.value) created += 1;
        }
      }

      try {
        await BillingGeneration.create(generationKey);
      } catch (error) {
        if (!(typeof error === 'object' && error !== null && 'code' in error && error.code === 11000)) {
          throw error;
        }
      }
    }

    if (created > 0) invalidateServerCache(['billings', 'stats', 'arrears']);
    return NextResponse.json({ month, year, created });
  } catch (error) {
    logError('POST /api/billings/generate-month failed:', error);
    return NextResponse.json({ error: 'Gagal membuat tagihan bulanan otomatis' }, { status: 500 });
  }
}