import { logError } from '@/lib/logger';
import { NextResponse } from 'next/server';
import { Types } from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Note from '@/lib/models/Note';
import Customer from '@/lib/models/Customer';
import { getDataOwnerScope } from '@/lib/data-ownership';
import { requireAdmin } from '@/lib/session';

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
const NO_STORE = { 'Cache-Control': 'no-store' };

function json(body: unknown, init?: ResponseInit) {
  return NextResponse.json(body, { ...init, headers: { ...NO_STORE, ...init?.headers } });
}

interface CustomerSummary {
  _id: Types.ObjectId;
  name: string;
  status: 'active' | 'inactive';
  archivedAt: Date | null;
}

interface NoteRecord {
  _id: Types.ObjectId;
  customerId?: Types.ObjectId | null;
  text: string;
  completed: boolean;
  pinned?: boolean;
  remindOn?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

function parseCustomerId(value: unknown): string | null | undefined {
  if (value === null || value === '') return null;
  if (typeof value !== 'string' || !Types.ObjectId.isValid(value)) return undefined;
  return value;
}

function parseRemindOn(value: unknown): string | null | undefined {
  if (value === null || value === '') return null;
  if (typeof value !== 'string' || !DATE_KEY.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return undefined;
  return value;
}

function serialize(note: NoteRecord, customer: CustomerSummary | null) {
  return {
    _id: note._id.toString(),
    text: note.text,
    completed: note.completed,
    pinned: note.pinned ?? false,
    remindOn: note.remindOn ?? null,
    customer: customer
      ? {
          _id: customer._id.toString(),
          name: customer.name,
          status: customer.status,
          archivedAt: customer.archivedAt,
        }
      : null,
    createdAt: note.createdAt,
    updatedAt: note.updatedAt,
  };
}

async function findOwnedCustomer(ownerId: Types.ObjectId, customerId: string) {
  return Customer.findOne({ _id: customerId, ownerId })
    .select('name status archivedAt')
    .lean<CustomerSummary>();
}

export async function GET(request: Request) {
  try {
    const authError = await requireAdmin();
    if (authError) return authError;

    await connectDB();
    const { ownerId } = await getDataOwnerScope();
    const { searchParams } = new URL(request.url);
    const customerId = searchParams.get('customerId');
    const archivedOnly = searchParams.get('archived') === 'true';

    const filter: Record<string, unknown> = { ownerId };
    if (customerId) {
      if (!Types.ObjectId.isValid(customerId)) {
        return json({ error: 'ID pelanggan tidak valid' }, { status: 400 });
      }
      filter.customerId = customerId;
    } else {
      const archivedIds = await Customer.distinct('_id', { ownerId, status: 'inactive' });
      filter.customerId = archivedOnly ? { $in: archivedIds } : { $nin: archivedIds };
    }

    const notes = await Note.find(filter)
      .sort({ pinned: -1, completed: 1, createdAt: -1 })
      .lean<NoteRecord[]>();

    const customerIds = notes.map((note) => note.customerId).filter(Boolean) as Types.ObjectId[];
    const customers = await Customer.find({ _id: { $in: customerIds }, ownerId })
      .select('name status archivedAt')
      .lean<CustomerSummary[]>();
    const customerMap = new Map(customers.map((customer) => [customer._id.toString(), customer]));

    return json(notes.map((note) =>
      serialize(note, note.customerId ? customerMap.get(note.customerId.toString()) ?? null : null)
    ));
  } catch (error) {
    logError('GET /api/notes failed:', error);
    return json({ error: 'Gagal memuat catatan' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const authError = await requireAdmin();
    if (authError) return authError;

    const body = await request.json();
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (!text || text.length > 500) {
      return json({ error: 'Catatan wajib diisi dan maksimal 500 karakter' }, { status: 400 });
    }
    const remindOn = body.remindOn === undefined ? null : parseRemindOn(body.remindOn);
    if (remindOn === undefined) {
      return json({ error: 'Tanggal pengingat tidak valid' }, { status: 400 });
    }
    const customerId = body.customerId === undefined ? null : parseCustomerId(body.customerId);
    if (customerId === undefined) {
      return json({ error: 'Pelanggan tidak valid' }, { status: 400 });
    }

    await connectDB();
    const { ownerId } = await getDataOwnerScope();
    let customer: CustomerSummary | null = null;
    if (customerId) {
      customer = await findOwnedCustomer(ownerId, customerId);
      if (!customer) return json({ error: 'Pelanggan tidak ditemukan' }, { status: 400 });
      if (customer.status === 'inactive') {
        return json({ error: 'Pelanggan sudah diarsipkan' }, { status: 400 });
      }
    }

    const note = await Note.create({ ownerId, text, remindOn, customerId });
    return json(serialize(note, customer), { status: 201 });
  } catch (error) {
    logError('POST /api/notes failed:', error);
    return json({ error: 'Gagal menyimpan catatan' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const authError = await requireAdmin();
    if (authError) return authError;

    const body = await request.json();
    const id = typeof body.id === 'string' ? body.id : '';
    if (!Types.ObjectId.isValid(id)) {
      return json({ error: 'Data catatan tidak valid' }, { status: 400 });
    }

    await connectDB();
    const { ownerId } = await getDataOwnerScope();
    const update: {
      completed?: boolean;
      text?: string;
      pinned?: boolean;
      remindOn?: string | null;
      customerId?: string | null;
    } = {};

    if (typeof body.completed === 'boolean') update.completed = body.completed;
    if (typeof body.pinned === 'boolean') update.pinned = body.pinned;
    if (body.text !== undefined) {
      const text = typeof body.text === 'string' ? body.text.trim() : '';
      if (!text || text.length > 500) {
        return json({ error: 'Catatan wajib diisi dan maksimal 500 karakter' }, { status: 400 });
      }
      update.text = text;
    }
    if (body.remindOn !== undefined) {
      const remindOn = parseRemindOn(body.remindOn);
      if (remindOn === undefined) {
        return json({ error: 'Tanggal pengingat tidak valid' }, { status: 400 });
      }
      update.remindOn = remindOn;
    }
    if (body.customerId !== undefined) {
      const customerId = parseCustomerId(body.customerId);
      if (customerId === undefined) {
        return json({ error: 'Pelanggan tidak valid' }, { status: 400 });
      }
      if (customerId) {
        const customer = await findOwnedCustomer(ownerId, customerId);
        if (!customer) return json({ error: 'Pelanggan tidak ditemukan' }, { status: 400 });
        if (customer.status === 'inactive') {
          const existing = await Note.findOne({ _id: id, ownerId }).select('customerId').lean();
          if (!existing) return json({ error: 'Catatan tidak ditemukan' }, { status: 404 });
          if (existing.customerId?.toString() !== customerId) {
            return json({ error: 'Pelanggan sudah diarsipkan' }, { status: 400 });
          }
        }
      }
      update.customerId = customerId;
    }
    if (Object.keys(update).length === 0) {
      return json({ error: 'Data catatan tidak valid' }, { status: 400 });
    }

    const note = await Note.findOneAndUpdate({ _id: id, ownerId }, update, { new: true }).lean<NoteRecord>();
    if (!note) return json({ error: 'Catatan tidak ditemukan' }, { status: 404 });

    const customer = note.customerId ? await findOwnedCustomer(ownerId, note.customerId.toString()) : null;
    return json(serialize(note, customer));
  } catch (error) {
    logError('PATCH /api/notes failed:', error);
    return json({ error: 'Gagal memperbarui catatan' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const authError = await requireAdmin();
    if (authError) return authError;

    const id = new URL(request.url).searchParams.get('id') || '';
    if (!Types.ObjectId.isValid(id)) return json({ error: 'ID catatan tidak valid' }, { status: 400 });

    await connectDB();
    const { ownerId } = await getDataOwnerScope();
    const result = await Note.deleteOne({ _id: id, ownerId });
    if (!result.deletedCount) return json({ error: 'Catatan tidak ditemukan' }, { status: 404 });
    return json({ message: 'Catatan dihapus' });
  } catch (error) {
    logError('DELETE /api/notes failed:', error);
    return json({ error: 'Gagal menghapus catatan' }, { status: 500 });
  }
}
