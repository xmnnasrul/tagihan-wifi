import { logError } from '@/lib/logger';
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Package from '@/lib/models/Package';
import { getCurrentUser, requireAdmin, requireAuthenticatedUser } from '@/lib/session';
import { writeAuditLog } from '@/lib/audit';
import { getDataOwnerScope, getOwnerFilter } from '@/lib/data-ownership';
import { isPositiveAmount } from '@/lib/form-validation';
import { isPackageColor } from '@/lib/package-colors.mjs';
import { cachedServerQuery, invalidateServerCache, SERVER_CACHE_TTL } from '@/lib/server-cache.mjs';

const invalidatePackageCaches = () => invalidateServerCache(['packages', 'customers', 'billings']);

export async function GET() {
  try {
    const authError = await requireAuthenticatedUser();
    if (authError) return authError;

    await connectDB();
    const ownerScope = await getDataOwnerScope();
    const packages = await cachedServerQuery(
      `${ownerScope.ownerId.toString()}:${ownerScope.isSuperadmin ? 'sa' : 'user'}:packages`,
      ['packages'],
      SERVER_CACHE_TTL.LONG_MS,
      () => Package.find(getOwnerFilter(ownerScope)).sort({ price: 1 }),
    );
    return NextResponse.json(packages);
  } catch (error) {
    logError('GET /api/packages failed:', error);
    return NextResponse.json({ error: 'Gagal mengambil data paket' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const authError = await requireAdmin();
    if (authError) return authError;

    await connectDB();
    const body = await request.json();
    const ownerScope = await getDataOwnerScope();
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const speed = typeof body.speed === 'string' ? body.speed.trim() : '';
    const { price, description } = body;
    const normalizedDescription = typeof description === 'string' ? description.trim() : '';
    const color = typeof body.color === 'string' ? body.color.trim() : '';

    if (name.length < 2 || name.length > 100 || !speed || speed.length > 40
      || normalizedDescription.length > 300 || !isPositiveAmount(price)
      || (color && !isPackageColor(color))) {
      return NextResponse.json({ error: 'Nama, harga, kecepatan, atau warna paket tidak valid' }, { status: 400 });
    }

    const existing = await Package.findOne({ name, ownerId: ownerScope.ownerId });
    if (existing) {
      return NextResponse.json({ error: 'Nama paket sudah ada' }, { status: 400 });
    }

    const pkg = await Package.create({
      name,
      price: Number(price),
      speed,
      description: normalizedDescription,
      color,
      ownerId: ownerScope.ownerId,
    });
    const actor = await getCurrentUser();
    await writeAuditLog({
      actorUsername: actor?.username || 'Admin',
      action: 'package.created',
      entityType: 'package',
      entityId: pkg._id.toString(),
      entityLabel: pkg.name,
      summary: `Paket ${pkg.name} dibuat dengan harga ${pkg.price}`,
      changes: {
        before: null,
        after: { name: pkg.name, price: pkg.price, speed: pkg.speed, description: pkg.description || '', color: pkg.color || '' },
      },
    });
    invalidatePackageCaches();
    return NextResponse.json(pkg, { status: 201 });
  } catch (error) {
    logError('POST /api/packages failed:', error);
    return NextResponse.json({ error: 'Gagal menambah paket' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const authError = await requireAdmin();
    if (authError) return authError;

    await connectDB();
    const body = await request.json();
    const ownerScope = await getDataOwnerScope();
    const { id, price, description } = body;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const speed = typeof body.speed === 'string' ? body.speed.trim() : '';
    const normalizedDescription = typeof description === 'string' ? description.trim() : '';
    const normalizedPrice = Number(price);
    const color = typeof body.color === 'string' ? body.color.trim() : '';

    if (!id) {
      return NextResponse.json({ error: 'ID paket wajib diisi' }, { status: 400 });
    }
    if (name.length < 2 || name.length > 100 || !speed || speed.length > 40
      || normalizedDescription.length > 300 || !isPositiveAmount(normalizedPrice)
      || (color && !isPackageColor(color))) {
      return NextResponse.json({ error: 'Nama, harga, kecepatan, atau warna paket tidak valid' }, { status: 400 });
    }

    const previousPackage = await Package.findOne({ _id: id, ...getOwnerFilter(ownerScope) }).lean();
    if (!previousPackage) {
      return NextResponse.json({ error: 'Paket tidak ditemukan' }, { status: 404 });
    }
    const pkg = await Package.findOneAndUpdate(
      { _id: id, ...getOwnerFilter(ownerScope) },
      { name, price: normalizedPrice, speed, description: normalizedDescription, color },
      { returnDocument: 'after' }
    );

    if (!pkg) {
      return NextResponse.json({ error: 'Paket tidak ditemukan' }, { status: 404 });
    }

    const actor = await getCurrentUser();
    await writeAuditLog({
      actorUsername: actor?.username || 'Admin',
      action: 'package.updated',
      entityType: 'package',
      entityId: pkg._id.toString(),
      entityLabel: pkg.name,
      summary: `Data paket ${pkg.name} diperbarui dengan harga ${pkg.price}`,
      changes: {
        before: {
          name: previousPackage.name,
          price: previousPackage.price,
          speed: previousPackage.speed,
          description: previousPackage.description || '',
          color: previousPackage.color || '',
        },
        after: { name: pkg.name, price: pkg.price, speed: pkg.speed, description: pkg.description || '', color: pkg.color || '' },
      },
    });

    invalidatePackageCaches();
    return NextResponse.json(pkg);
  } catch (error) {
    logError('PUT /api/packages failed:', error);
    return NextResponse.json({ error: 'Gagal mengedit paket' }, { status: 500 });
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

    if (!id) {
      return NextResponse.json({ error: 'ID paket wajib diisi' }, { status: 400 });
    }

    const pkg = await Package.findOneAndDelete({ _id: id, ...getOwnerFilter(ownerScope) });
    if (!pkg) {
      return NextResponse.json({ error: 'Paket tidak ditemukan' }, { status: 404 });
    }

    const actor = await getCurrentUser();
    await writeAuditLog({
      actorUsername: actor?.username || 'Admin',
      action: 'package.deleted',
      entityType: 'package',
      entityId: pkg._id.toString(),
      entityLabel: pkg.name,
      summary: `Paket ${pkg.name} dihapus`,
      changes: {
        before: { name: pkg.name, price: pkg.price, speed: pkg.speed, description: pkg.description || '' },
        after: null,
      },
    });

    invalidatePackageCaches();
    return NextResponse.json({ message: 'Paket berhasil dihapus' });
  } catch (error) {
    logError('DELETE /api/packages failed:', error);
    return NextResponse.json({ error: 'Gagal menghapus paket' }, { status: 500 });
  }
}
