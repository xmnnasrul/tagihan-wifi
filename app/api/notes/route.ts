import { logError } from '@/lib/logger';
import { NextResponse } from 'next/server';
import { Types } from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Note from '@/lib/models/Note';
import { getDataOwnerScope } from '@/lib/data-ownership';
import { requireAdmin } from '@/lib/session';

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

/** Returns the cleaned tag list, or null when the input is invalid. */
function parseTags(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const tags = [...new Set(
    value.filter((tag): tag is string => typeof tag === 'string').map((tag) => tag.trim()).filter(Boolean)
  )];
  if (tags.length > 5 || tags.some((tag) => tag.length > 24)) return null;
  return tags;
}

/** Returns the date key, null for "no reminder", or undefined when invalid. */
function parseRemindOn(value: unknown): string | null | undefined {
  if (value === null || value === '') return null;
  if (typeof value !== 'string' || !DATE_KEY.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return undefined;
  return value;
}

function serialize(note: {
  _id: Types.ObjectId;
  text: string;
  completed: boolean;
  pinned?: boolean;
  tags?: string[];
  remindOn?: string | null;
  createdAt: Date;
}) {
  return {
    _id: note._id.toString(),
    text: note.text,
    completed: note.completed,
    pinned: note.pinned ?? false,
    tags: note.tags ?? [],
    remindOn: note.remindOn ?? null,
    createdAt: note.createdAt,
  };
}

export async function GET() {
  try {
    const authError = await requireAdmin();
    if (authError) return authError;

    await connectDB();
    const { ownerId } = await getDataOwnerScope();
    const notes = await Note.find({ ownerId }).sort({ pinned: -1, completed: 1, createdAt: -1 }).lean();
    return NextResponse.json(notes.map(serialize));
  } catch (error) {
    logError('GET /api/notes failed:', error);
    return NextResponse.json({ error: 'Gagal memuat catatan' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const authError = await requireAdmin();
    if (authError) return authError;

    const body = await request.json();
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (!text || text.length > 500) {
      return NextResponse.json({ error: 'Catatan wajib diisi dan maksimal 500 karakter' }, { status: 400 });
    }
    const tags = body.tags === undefined ? [] : parseTags(body.tags);
    if (tags === null) {
      return NextResponse.json({ error: 'Tag tidak valid: maksimal 5 tag, masing-masing maksimal 24 karakter' }, { status: 400 });
    }
    const remindOn = body.remindOn === undefined ? null : parseRemindOn(body.remindOn);
    if (remindOn === undefined) {
      return NextResponse.json({ error: 'Tanggal pengingat tidak valid' }, { status: 400 });
    }

    await connectDB();
    const { ownerId } = await getDataOwnerScope();
    const note = await Note.create({ ownerId, text, tags, remindOn });
    return NextResponse.json(serialize(note), { status: 201 });
  } catch (error) {
    logError('POST /api/notes failed:', error);
    return NextResponse.json({ error: 'Gagal menyimpan catatan' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const authError = await requireAdmin();
    if (authError) return authError;

    const body = await request.json();
    const id = typeof body.id === 'string' ? body.id : '';
    const update: { completed?: boolean; text?: string; pinned?: boolean; tags?: string[]; remindOn?: string | null } = {};
    if (typeof body.completed === 'boolean') update.completed = body.completed;
    if (typeof body.pinned === 'boolean') update.pinned = body.pinned;
    if (body.text !== undefined) {
      const text = typeof body.text === 'string' ? body.text.trim() : '';
      if (!text || text.length > 500) {
        return NextResponse.json({ error: 'Catatan wajib diisi dan maksimal 500 karakter' }, { status: 400 });
      }
      update.text = text;
    }
    if (body.tags !== undefined) {
      const tags = parseTags(body.tags);
      if (tags === null) {
        return NextResponse.json({ error: 'Tag tidak valid: maksimal 5 tag, masing-masing maksimal 24 karakter' }, { status: 400 });
      }
      update.tags = tags;
    }
    if (body.remindOn !== undefined) {
      const remindOn = parseRemindOn(body.remindOn);
      if (remindOn === undefined) {
        return NextResponse.json({ error: 'Tanggal pengingat tidak valid' }, { status: 400 });
      }
      update.remindOn = remindOn;
    }
    if (!Types.ObjectId.isValid(id) || Object.keys(update).length === 0) {
      return NextResponse.json({ error: 'Data catatan tidak valid' }, { status: 400 });
    }

    await connectDB();
    const { ownerId } = await getDataOwnerScope();
    const note = await Note.findOneAndUpdate({ _id: id, ownerId }, update, { new: true }).lean();
    if (!note) return NextResponse.json({ error: 'Catatan tidak ditemukan' }, { status: 404 });
    return NextResponse.json(serialize(note));
  } catch (error) {
    logError('PATCH /api/notes failed:', error);
    return NextResponse.json({ error: 'Gagal memperbarui catatan' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const authError = await requireAdmin();
    if (authError) return authError;

    const id = new URL(request.url).searchParams.get('id') || '';
    if (!Types.ObjectId.isValid(id)) return NextResponse.json({ error: 'ID catatan tidak valid' }, { status: 400 });

    await connectDB();
    const { ownerId } = await getDataOwnerScope();
    const result = await Note.deleteOne({ _id: id, ownerId });
    if (!result.deletedCount) return NextResponse.json({ error: 'Catatan tidak ditemukan' }, { status: 404 });
    return NextResponse.json({ message: 'Catatan dihapus' });
  } catch (error) {
    logError('DELETE /api/notes failed:', error);
    return NextResponse.json({ error: 'Gagal menghapus catatan' }, { status: 500 });
  }
}
