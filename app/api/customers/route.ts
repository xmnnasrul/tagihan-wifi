import { logError } from '@/lib/logger';
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Customer from '@/lib/models/Customer';
import Package from '@/lib/models/Package';
import Billing from '@/lib/models/Billing';
import Note from '@/lib/models/Note';
import { getCurrentUser, requireAdmin, requireAuthenticatedUser } from '@/lib/session';
import { writeAuditLog } from '@/lib/audit';
import { getDataOwnerScope, getOwnerFilter } from '@/lib/data-ownership';
import { isValidOptionalPhoneNumber } from '@/lib/form-validation';
import { escapeRegex } from '@/lib/regex';
import { cachedServerQuery, invalidateServerCache, SERVER_CACHE_TTL } from '@/lib/server-cache.mjs';

const invalidateCustomerCaches = () => invalidateServerCache(['customers', 'stats', 'arrears', 'billings']);

export async function GET(request: Request) {
  try {
    const authError = await requireAuthenticatedUser();
    if (authError) return authError;

    await connectDB();

    const ownerScope = await getDataOwnerScope();
    const { searchParams } = new URL(request.url);
    const archivedOnly = searchParams.get('archived') === 'true';
    const id = searchParams.get('id');
    const search = searchParams.get('search')?.trim();
    const requestedSearchFields = searchParams.get('searchFields')?.split(',')
      .filter((field) => ['name', 'address', 'phone'].includes(field));
    const searchFields = requestedSearchFields?.length
      ? requestedSearchFields
      : ['name', 'address', 'phone'];
    const filter: Record<string, any> = {
      ...getOwnerFilter(ownerScope),
      ...(id ? {} : archivedOnly
        ? { status: 'inactive' }
        : { status: { $ne: 'inactive' } }),
    };

    if (id) filter._id = id;
    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const searchRegex = new RegExp(escapedSearch, 'i');
      filter.$or = searchFields.map((field) => ({ [field]: searchRegex }));
    }

    const customers = await cachedServerQuery(
      `${ownerScope.ownerId.toString()}:${ownerScope.isSuperadmin ? 'sa' : 'user'}:customers:${new URL(request.url).search}`,
      ['customers'],
      SERVER_CACHE_TTL.LONG_MS,
      async () => {
        const customerQuery = Customer.find(filter);
        const result = id
          ? await customerQuery.populate('packageId').lean()
          : await customerQuery
            .select('name address packageId createdAt createdBy status archivedAt ownerId')
            .populate('packageId', 'name speed price color')
            .sort({ name: 1 })
            .lean();
        return id ? result[0] || null : result;
      },
    );
    return NextResponse.json(customers);
  } catch (error) {
    logError('GET /api/customers failed:', error);
    return NextResponse.json({ error: 'Gagal mengambil data pelanggan' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const authError = await requireAdmin();
    if (authError) return authError;

    await connectDB();
    const body = await request.json();
    const { name, address, phone, packageId } = body;
    const currentUser = await getCurrentUser();
    const ownerScope = await getDataOwnerScope();
    const normalizedName = typeof name === 'string' ? name.trim() : '';
    const normalizedAddress = typeof address === 'string' ? address.trim() : '';
    const normalizedPhone = typeof phone === 'string' ? phone.trim() : '';

    if (!normalizedName || !normalizedAddress || typeof packageId !== 'string' || !packageId) {
      return NextResponse.json({ error: 'Nama, alamat, dan paket wajib diisi' }, { status: 400 });
    }
    if (!isValidOptionalPhoneNumber(normalizedPhone)) {
      return NextResponse.json({ error: 'Nomor HP harus berisi 8-15 angka' }, { status: 400 });
    }
    const selectedPackage = await Package.findOne({
      _id: packageId,
      ...getOwnerFilter(ownerScope),
    }).select('_id').lean();
    if (!selectedPackage) {
      return NextResponse.json({ error: 'Paket tidak ditemukan' }, { status: 400 });
    }

    const existing = await Customer.findOne({
      name: { $regex: new RegExp(`^${escapeRegex(normalizedName)}$`, 'i') },
      address: normalizedAddress,
      ownerId: ownerScope.ownerId,
    });
    if (existing) {
      return NextResponse.json({ error: 'Nama pelanggan sudah ada' }, { status: 400 });
    }

    const customer = await Customer.create({
      name: normalizedName,
      address: normalizedAddress,
      phone: normalizedPhone,
      packageId,
      ownerId: ownerScope.ownerId,
      createdBy: currentUser?.username || 'Admin',
      status: 'active',
      archivedAt: null,
    });
    await writeAuditLog({
      actorUsername: currentUser?.username || 'Admin',
      action: 'customer.created',
      entityType: 'customer',
      entityId: customer._id.toString(),
      entityLabel: customer.name,
      summary: `Pelanggan ${customer.name} ditambahkan`,
      changes: {
        before: null,
        after: {
          name: customer.name,
          address: customer.address,
          phone: customer.phone,
          packageId: customer.packageId?.toString() || null,
          status: customer.status,
        },
      },
    });
    invalidateCustomerCaches();
    return NextResponse.json(customer, { status: 201 });
  } catch (error) {
    logError('POST /api/customers failed:', error);
    return NextResponse.json({ error: 'Gagal menambah pelanggan' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const authError = await requireAdmin();
    if (authError) return authError;

    await connectDB();
    const ownerScope = await getDataOwnerScope();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const restore = searchParams.get('restore') === 'true';
    const permanent = searchParams.get('permanent') === 'true';

    if (!id) {
      return NextResponse.json({ error: 'ID pelanggan wajib diisi' }, { status: 400 });
    }

    const customer = await Customer.findOne({ _id: id, ...getOwnerFilter(ownerScope) });
    if (!customer) {
      return NextResponse.json({ error: 'Pelanggan tidak ditemukan' }, { status: 404 });
    }

    if (restore) {
      const before = {
        status: customer.status,
        archivedAt: customer.archivedAt?.toISOString() || null,
      };
      customer.status = 'active';
      customer.archivedAt = null;
      await customer.save();
      const actor = await getCurrentUser();
      await writeAuditLog({
        actorUsername: actor?.username || 'Admin',
        action: 'customer.restored',
        entityType: 'customer',
        entityId: customer._id.toString(),
        entityLabel: customer.name,
        summary: `Pelanggan ${customer.name} dipulihkan dari arsip`,
        changes: { before, after: { status: customer.status, archivedAt: null } },
      });
      invalidateCustomerCaches();
      return NextResponse.json({ message: 'Pelanggan berhasil dipulihkan' });
    }

    if (permanent) {
      if (customer.status !== 'inactive') {
        return NextResponse.json({ error: 'Hanya pelanggan yang sudah diarsipkan yang dapat dihapus permanen' }, { status: 400 });
      }

      const before = {
        name: customer.name,
        address: customer.address,
        packageId: customer.packageId?.toString() || null,
        status: customer.status,
      };
      const deletedBillings = await Billing.deleteMany({ customerId: customer._id });
      const deletedNotes = await Note.deleteMany({ customerId: customer._id });
      await Customer.findByIdAndDelete(id);
      const actor = await getCurrentUser();
      await writeAuditLog({
        actorUsername: actor?.username || 'Admin',
        action: 'customer.deleted',
        entityType: 'customer',
        entityId: customer._id.toString(),
        entityLabel: customer.name,
        summary: `Data pelanggan ${customer.name}, ${deletedBillings.deletedCount} riwayat tagihan, dan ${deletedNotes.deletedCount} catatan dihapus permanen`,
        changes: { before, after: null },
      });
      invalidateCustomerCaches();
      return NextResponse.json({
        message: 'Pelanggan, riwayat tagihan, dan catatannya berhasil dihapus permanen',
        deletedBillings: deletedBillings.deletedCount,
        deletedNotes: deletedNotes.deletedCount,
      });
    }

    const before = {
      status: customer.status,
      archivedAt: customer.archivedAt?.toISOString() || null,
    };
    customer.status = 'inactive';
    customer.archivedAt = new Date();
    await customer.save();
    const actor = await getCurrentUser();
    await writeAuditLog({
      actorUsername: actor?.username || 'Admin',
      action: 'customer.archived',
      entityType: 'customer',
      entityId: customer._id.toString(),
      entityLabel: customer.name,
      summary: `Pelanggan ${customer.name} diarsipkan`,
      changes: { before, after: { status: customer.status, archivedAt: customer.archivedAt?.toISOString() || null } },
    });

    invalidateCustomerCaches();
    return NextResponse.json({ message: 'Pelanggan berhasil diarsipkan dan tidak dihapus dari database' });
  } catch (error) {
    logError('DELETE /api/customers failed:', error);
    return NextResponse.json({ error: 'Gagal mengarsipkan pelanggan' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const authError = await requireAdmin();
    if (authError) return authError;

    await connectDB();
    const ownerScope = await getDataOwnerScope();
    const body = await request.json();
    const { id, name, address, phone, packageId } = body;
    const normalizedPhone = typeof phone === 'string' ? phone.trim() : '';

    if (!id) {
      return NextResponse.json({ error: 'ID pelanggan wajib diisi' }, { status: 400 });
    }
    if (!isValidOptionalPhoneNumber(normalizedPhone)) {
      return NextResponse.json({ error: 'Nomor HP harus berisi 8-15 angka' }, { status: 400 });
    }

    const previousCustomer = await Customer.findOne({ _id: id, ...getOwnerFilter(ownerScope) });
    if (!previousCustomer) {
      return NextResponse.json({ error: 'Pelanggan tidak ditemukan' }, { status: 404 });
    }
    const requestedName = typeof name === 'string' ? name.trim() : '';
    if (name !== undefined && !requestedName) {
      return NextResponse.json({ error: 'Nama pelanggan wajib diisi' }, { status: 400 });
    }
    const nextName = requestedName || previousCustomer.name;
    const nextAddress = typeof address === 'string' ? address : previousCustomer.address || '';
    const nextPackageId = packageId === undefined ? previousCustomer.packageId ?? null : packageId || null;
    if (nextName !== previousCustomer.name || nextAddress !== (previousCustomer.address || '')) {
      const duplicate = await Customer.findOne({
        _id: { $ne: previousCustomer._id },
        ownerId: previousCustomer.ownerId,
        name: { $regex: new RegExp(`^${escapeRegex(nextName)}$`, 'i') },
        address: nextAddress,
      }).select('_id').lean();
      if (duplicate) return NextResponse.json({ error: 'Nama pelanggan sudah ada' }, { status: 400 });
    }
    if (packageId) {
      const selectedPackage = await Package.findOne({
        _id: packageId,
        ...getOwnerFilter(ownerScope),
      }).select('_id').lean();
      if (!selectedPackage) {
        return NextResponse.json({ error: 'Paket tidak ditemukan' }, { status: 400 });
      }
    }
    const customer = await Customer.findOneAndUpdate(
      { _id: id, ...getOwnerFilter(ownerScope) },
      {
        name: nextName,
        address: nextAddress,
        phone: normalizedPhone || (typeof phone === 'string' ? '' : previousCustomer.phone || ''),
        packageId: nextPackageId,
      },
      { returnDocument: 'after', runValidators: true }
    ).populate('packageId');

    if (!customer) {
      return NextResponse.json({ error: 'Pelanggan tidak ditemukan' }, { status: 404 });
    }

    if ((previousCustomer.address || '') !== (customer.address || '')) {
      await Billing.updateMany(
        { customerId: customer._id },
        { $set: { address: customer.address || '' } },
      );
    }
    if (previousCustomer.name !== customer.name) {
      await Billing.updateMany(
        { customerId: customer._id },
        { $set: { customerName: customer.name } },
      );
    }

    const actor = await getCurrentUser();
    await writeAuditLog({
      actorUsername: actor?.username || 'Admin',
      action: 'customer.updated',
      entityType: 'customer',
      entityId: customer._id.toString(),
      entityLabel: customer.name,
      summary: `Data pelanggan ${customer.name} diperbarui`,
      changes: {
        before: {
          name: previousCustomer.name,
          address: previousCustomer.address || '',
          phone: previousCustomer.phone || '',
          packageId: previousCustomer.packageId?.toString() || null,
        },
        after: {
          name: customer.name,
          address: customer.address || '',
          phone: customer.phone || '',
          packageId: nextPackageId?.toString() || null,
        },
      },
    });

    invalidateCustomerCaches();
    return NextResponse.json(customer);
  } catch (error) {
    logError('PUT /api/customers failed:', error);
    return NextResponse.json({ error: 'Gagal memperbarui data pelanggan' }, { status: 500 });
  }
}
