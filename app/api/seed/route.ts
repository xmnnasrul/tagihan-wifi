import { logError } from '@/lib/logger';
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import User from '@/lib/models/User';
import Package from '@/lib/models/Package';
import bcrypt from 'bcryptjs';
import { requireSuperadmin } from '@/lib/session';

export async function POST(request: Request) {
  try {
    const seedSecret = process.env.SEED_SECRET;
    if (seedSecret) {
      if (request.headers.get('x-seed-secret') !== seedSecret) {
        return NextResponse.json({ error: 'Tidak ditemukan' }, { status: 404 });
      }
    } else if (process.env.NODE_ENV !== 'development') {
      return NextResponse.json({ error: 'Tidak ditemukan' }, { status: 404 });
    }

    await connectDB();
    if (await User.exists({})) {
      const authError = await requireSuperadmin();
      if (authError) return authError;
    }

    let existingAdmin = await User.findOne({ username: 'admin' });
    if (!existingAdmin) {
      const initialPassword = process.env.INITIAL_ADMIN_PASSWORD;
      if (!initialPassword) {
        return NextResponse.json({ error: 'INITIAL_ADMIN_PASSWORD wajib dikonfigurasi' }, { status: 500 });
      }
      const hashedPassword = await bcrypt.hash(initialPassword, 10);
      existingAdmin = await User.create({
        username: 'admin',
        password: hashedPassword,
        role: 'superadmin',
        roles: ['superadmin'],
      });
    }

    const packages = [
      { name: 'Paket 10 Mbps', price: 150000, speed: '10 Mbps', description: 'Cocok untuk rumah kecil', color: 'blue' },
      { name: 'Paket 20 Mbps', price: 200000, speed: '20 Mbps', description: 'Cocok untuk keluarga', color: 'green' },
      { name: 'Paket 50 Mbps', price: 350000, speed: '50 Mbps', description: 'Cocok untuk streaming & gaming', color: 'amber' },
      { name: 'Paket 100 Mbps', price: 500000, speed: '100 Mbps', description: 'Cocok untuk bisnis kecil', color: 'red' },
    ];

    for (const pkg of packages) {
      const existing = await Package.findOne({ name: pkg.name, ownerId: existingAdmin._id });
      if (!existing) {
        await Package.create({ ...pkg, ownerId: existingAdmin._id });
      }
    }

    return NextResponse.json({ message: 'Seed berhasil' });
  } catch (error) {
    logError('POST /api/seed failed:', error);
    return NextResponse.json({ error: 'Seed gagal' }, { status: 500 });
  }
}
