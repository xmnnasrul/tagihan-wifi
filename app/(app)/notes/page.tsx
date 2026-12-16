'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CalendarDays, Check, Loader2, MoreVertical, NotebookPen, Pencil, Pin, Plus, Search, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DatePicker } from '@/components/ui/date-picker';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import LedgerPage, { LedgerPageIntro } from '@/components/LedgerPage';

interface Note {
  _id: string;
  text: string;
  completed: boolean;
  pinned: boolean;
  tags: string[];
  remindOn: string | null;
  createdAt: string;
}

type Filter = 'all' | 'open' | 'done';

const DATE_FORMAT = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const CREATED_FORMAT = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
});

function formatDateKey(value: string) {
  return DATE_FORMAT.format(new Date(`${value}T00:00:00Z`));
}

/** Today's date key (YYYY-MM-DD) in Jakarta time, matching the app's other date logic. */
function jakartaToday() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
}

function parseTagsInput(value: string): string[] | null {
  const tags = [...new Set(value.split(',').map((tag) => tag.trim()).filter(Boolean))];
  if (tags.length > 5 || tags.some((tag) => tag.length > 24)) return null;
  return tags;
}

function sortNotes(notes: Note[]) {
  return notes.toSorted(
    (a, b) =>
      Number(b.pinned) - Number(a.pinned) ||
      Number(a.completed) - Number(b.completed) ||
      Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );
}

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [text, setText] = useState('');
  const [formTags, setFormTags] = useState('');
  const [formRemind, setFormRemind] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Note | null>(null);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editRemind, setEditRemind] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const reduced = useReducedMotion();
  const today = jakartaToday();

  const loadNotes = useCallback(async () => {
    setLoadError(false);
    try {
      const response = await fetch('/api/notes');
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal memuat catatan');
      setNotes(data);
    } catch (error) {
      setLoadError(true);
      toast.error(error instanceof Error ? error.message : 'Gagal memuat catatan');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadNotes(); }, [loadNotes]);

  const addNote = async (event: FormEvent) => {
    event.preventDefault();
    const value = text.trim();
    if (!value) {
      toast.error('Catatan tidak boleh kosong.');
      return;
    }
    if (value.length > 500) {
      toast.error('Catatan maksimal 500 karakter.');
      return;
    }
    const tags = parseTagsInput(formTags);
    if (tags === null) {
      toast.error('Maksimal 5 tag, tiap tag maksimal 24 karakter.');
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      const response = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: value, tags, remindOn: formRemind || null }),
      });
      const note = await response.json();
      if (!response.ok) throw new Error(note.error || 'Gagal menyimpan catatan');
      setNotes((current) => sortNotes([note, ...current]));
      setText('');
      setFormTags('');
      setFormRemind('');
      toast.success('Catatan ditambahkan');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal menyimpan catatan');
    } finally {
      setSaving(false);
    }
  };

  const toggleNote = async (note: Note, completed: boolean) => {
    setNotes((current) => sortNotes(current.map((item) => item._id === note._id ? { ...item, completed } : item)));
    try {
      const response = await fetch('/api/notes', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: note._id, completed }),
      });
      if (!response.ok) throw new Error('Gagal memperbarui checklist');
    } catch {
      setNotes((current) => sortNotes(current.map((item) => item._id === note._id ? { ...item, completed: note.completed } : item)));
      toast.error('Gagal memperbarui checklist');
    }
  };

  const togglePin = async (note: Note) => {
    const pinned = !note.pinned;
    setNotes((current) => sortNotes(current.map((item) => item._id === note._id ? { ...item, pinned } : item)));
    try {
      const response = await fetch('/api/notes', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: note._id, pinned }),
      });
      if (!response.ok) throw new Error('Gagal memperbarui sematan');
    } catch {
      setNotes((current) => sortNotes(current.map((item) => item._id === note._id ? { ...item, pinned: note.pinned } : item)));
      toast.error('Gagal memperbarui sematan');
    }
  };

  const deleteNote = async (note: Note) => {
    try {
      const response = await fetch(`/api/notes?id=${encodeURIComponent(note._id)}`, { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal menghapus catatan');
      setNotes((current) => current.filter((item) => item._id !== note._id));
      if (editingId === note._id) cancelEdit();
      toast.success('Catatan dihapus');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal menghapus catatan');
    }
  };

  const startEdit = (note: Note) => {
    setEditingId(note._id);
    setEditText(note.text);
    setEditTags(note.tags.join(', '));
    setEditRemind(note.remindOn ?? '');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditText('');
    setEditTags('');
    setEditRemind('');
  };

  const saveEdit = async (note: Note) => {
    const value = editText.trim();
    if (!value) {
      toast.error('Catatan tidak boleh kosong.');
      return;
    }
    const tags = parseTagsInput(editTags);
    if (tags === null) {
      toast.error('Maksimal 5 tag, tiap tag maksimal 24 karakter.');
      return;
    }
    const remindOn = editRemind || null;
    const unchanged = value === note.text && tags.join('|') === note.tags.join('|') && remindOn === note.remindOn;
    if (unchanged) {
      cancelEdit();
      return;
    }
    if (savingEdit) return;
    setSavingEdit(true);
    try {
      const response = await fetch('/api/notes', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: note._id, text: value, tags, remindOn }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal menyimpan perubahan');
      setNotes((current) => sortNotes(current.map((item) => item._id === note._id
        ? { ...item, text: data.text, tags: data.tags, remindOn: data.remindOn }
        : item)));
      cancelEdit();
      toast.success('Catatan diperbarui');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal menyimpan perubahan');
    } finally {
      setSavingEdit(false);
    }
  };

  const searchedNotes = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return notes;
    return notes.filter((note) =>
      note.text.toLowerCase().includes(query) || note.tags.some((tag) => tag.toLowerCase().includes(query))
    );
  }, [notes, search]);

  const openCount = searchedNotes.filter((note) => !note.completed).length;
  const doneCount = searchedNotes.filter((note) => note.completed).length;
  const totalCount = searchedNotes.length;

  const visibleNotes = useMemo(() => {
    if (filter === 'open') return searchedNotes.filter((note) => !note.completed);
    if (filter === 'done') return searchedNotes.filter((note) => note.completed);
    return searchedNotes;
  }, [searchedNotes, filter]);

  const filterOptions: Array<{ key: Filter; label: string; count: number }> = [
    { key: 'all', label: 'Semua', count: totalCount },
    { key: 'open', label: 'Belum', count: openCount },
    { key: 'done', label: 'Selesai', count: doneCount },
  ];

  const transition = reduced ? { duration: 0 } : { duration: 0.22, ease: 'easeOut' as const };
  const fieldTransition = reduced ? '' : 'transition-[background-color,box-shadow] duration-150 ease-[cubic-bezier(0.4,0,0.2,1)]';

  return (
    <LedgerPage
      header={
        <p className="ledger-mono flex items-center gap-2 text-[var(--ll-ink)]">
          <NotebookPen aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.2} />
          Catatan
        </p>
      }
    >
      <LedgerPageIntro
        id="notes-title"
        title="Catatan."
        description="Pengingat operasional pelanggan WiFi, tersimpan untuk akun admin ini."
        breadcrumb={['Pengingat', 'Pelanggan', 'Lapangan']}
      />

      <section className="ledger-sheet mt-auto rounded-t-sheet px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-6 sm:px-8 md:my-4 md:rounded-sheet md:pb-8">
        <div className="space-y-6">
          {CardForm()}
          {NotesList()}
        </div>
      </section>
    </LedgerPage>
  );

  function CardForm() {
    return (
      <div className="rounded-panel border border-[var(--ll-line)] bg-[var(--ll-sheet)]">
        <div className="p-4 sm:p-5">
          <form onSubmit={addNote} className="space-y-3">
            <label htmlFor="note-text" className="block text-label font-medium text-[var(--ll-ink)]">
              Tulis catatan
            </label>
            <textarea
              id="note-text"
              value={text}
              onChange={(event) => setText(event.target.value.slice(0, 500))}
              maxLength={500}
              rows={3}
              required
              aria-describedby="note-text-counter"
              className={cn('ledger-textarea ledger-field focus-visible:outline-none', fieldTransition)}
            />
            <details className="group">
              <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-1.5 text-mini font-medium text-[var(--ll-muted)] min-[60rem]:min-h-0 transition-colors hover:text-[var(--ll-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] [&::-webkit-details-marker]:hidden">
                <Plus aria-hidden="true" className="h-3.5 w-3.5 transition-transform duration-150 group-open:rotate-45" />
                Tag atau pengingat
              </summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="note-tags" className="block text-mini font-medium text-[var(--ll-muted)]">
                    Tag
                  </label>
                  <input
                    id="note-tags"
                    value={formTags}
                    onChange={(event) => setFormTags(event.target.value)}
                    maxLength={160}
                    placeholder="pelanggan, area"
                    className={cn('ledger-field ledger-field-sm focus-visible:outline-none', fieldTransition)}
                  />
                </div>
                <div className="space-y-1.5">
                  <span className="block text-mini font-medium text-[var(--ll-muted)]">
                    Pengingat
                  </span>
                  <DatePicker
                    id="note-remind"
                    value={formRemind}
                    onChange={setFormRemind}
                    ariaLabel="Pengingat"
                    className="ledger-field-sm"
                  />
                </div>
              </div>
            </details>
            <div className="flex items-center justify-between gap-3">
              <span id="note-text-counter" className="text-mini text-[var(--ll-muted)] tabular-nums">
                {text.length}/500 karakter
              </span>
              <Button type="submit" disabled={!text.trim() || saving} aria-busy={saving} className="min-h-auto h-11 px-4 text-label">
                {saving ? <Loader2 aria-hidden="true" className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Plus aria-hidden="true" className="mr-1.5 h-3.5 w-3.5" />}
                Simpan
              </Button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  function NotesList() {
    return (
      <>
        <div className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-baseline sm:justify-between">
            <h2 id="notes-list-title" className="text-base font-medium text-[var(--ll-ink)]">Daftar catatan</h2>
            <div className="inline-flex w-fit items-center gap-1 rounded-field border border-[var(--ll-line)] bg-[var(--ll-field)] p-1" role="group" aria-label="Filter catatan">
              {filterOptions.map((option) => {
                const isActive = filter === option.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setFilter(option.key)}
                    className={`relative inline-flex min-h-10 items-center rounded-sm px-3.5 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ll-sheet)] ${
                      isActive ? 'text-[var(--ll-cta-ink)] bg-[var(--ll-cta)]' : 'text-[var(--ll-muted)] hover:text-[var(--ll-ink)] hover:bg-[var(--ll-field)]'
                    }`}
                  >
                    <span className="relative z-10">{option.label}</span>
                    <span className={`relative z-10 ml-1.5 tabular-nums ${isActive ? 'text-[var(--ll-cta-ink)]/90' : 'text-[var(--ll-muted)]/70'}`}>
                      {option.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ll-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari catatan atau tag"
              aria-label="Cari catatan atau tag"
              className={cn('ledger-field ledger-field-with-icon ledger-field-sm pr-10 focus-visible:outline-none', fieldTransition)}
            />
            <span role="status" aria-live="polite" className="sr-only">
              {search.trim() ? `${visibleNotes.length} catatan cocok` : ''}
            </span>
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Hapus pencarian"
                className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[var(--ll-muted)] transition-colors hover:bg-[var(--ll-field-active)] hover:text-[var(--ll-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div role="status" className="flex items-center gap-2 py-10 text-sm text-[var(--ll-muted)]">
            <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> Memuat catatan…
          </div>
        ) : loadError ? (
          <div className="rounded-panel border border-dashed border-[var(--ll-line)] px-4 py-10 text-center text-sm">
            <p className="text-[var(--ll-muted)]">Catatan gagal dimuat.</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => { setLoading(true); void loadNotes(); }}
              className="mt-3"
            >
              Coba lagi
            </Button>
          </div>
        ) : visibleNotes.length === 0 ? (
          <motion.div
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={transition}
            className="rounded-panel border border-dashed border-[var(--ll-line)] px-4 py-10 text-center text-sm text-[var(--ll-muted)]"
          >
            {search.trim()
              ? 'Tidak ada catatan yang cocok dengan pencarian.'
              : filter === 'all'
                ? 'Belum ada catatan. Tulis satu di atas untuk mulai.'
                : filter === 'open'
                  ? 'Tidak ada catatan yang belum selesai. Bagus.'
                  : 'Belum ada catatan yang selesai.'}
          </motion.div>
        ) : (
          <ul className="relative divide-y divide-[var(--ll-line)] rounded-panel border border-[var(--ll-line)]">
            <AnimatePresence initial={false}>
              {visibleNotes.map((note) => {
                const editing = editingId === note._id;
                const overdue = !note.completed && note.remindOn !== null && note.remindOn < today;
                return (
                  <motion.li
                    key={note._id}
                    layout
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, x: -12 }}
                    transition={transition}
                    className={cn(
                      'group relative flex items-start gap-3 px-3 py-3.5 rounded-card border border-transparent transition-colors duration-150',
                      note.completed
                        ? 'bg-[var(--ll-field)]/40'
                        : 'hover:bg-[var(--ll-field)]/50 focus-within:border-[var(--ll-line)] focus-within:outline-none'
                    )}
                  >
                    <div className="mt-0.5 shrink-0">
                      <motion.div
                        whileTap={reduced ? undefined : { scale: 0.92 }}
                        className="flex items-center justify-center h-5 w-5"
                      >
                        <Checkbox
                          id={`note-${note._id}`}
                          checked={note.completed}
                          onCheckedChange={(checked) => void toggleNote(note, checked === true)}
                          aria-label={`Tandai catatan ${note.completed ? 'belum selesai' : 'selesai'}`}
                          className="relative h-5 w-5 after:absolute after:-inset-3 after:content-['']"
                        />
                      </motion.div>
                    </div>
                    <div className="min-w-0 flex-1">
                      {editing ? (
                        <div
                          className="space-y-2"
                          onKeyDown={(event) => {
                            if (event.key === 'Escape') cancelEdit();
                          }}
                        >
                          <textarea
                            value={editText}
                            onChange={(event) => setEditText(event.target.value.slice(0, 500))}
                            maxLength={500}
                            rows={3}
                            aria-label="Edit catatan"
                            autoFocus
                            className={cn('ledger-textarea ledger-field focus-visible:outline-none', fieldTransition)}
                          />
                          <div className="grid gap-2 sm:grid-cols-2">
                            <div className="space-y-1">
                              <label htmlFor={`edit-tags-${note._id}`} className="block text-mini font-medium text-[var(--ll-muted)]">
                                Tag
                              </label>
                              <input
                                id={`edit-tags-${note._id}`}
                                value={editTags}
                                onChange={(event) => setEditTags(event.target.value)}
                                maxLength={160}
                                placeholder="pelanggan, area"
                                className={cn('ledger-field ledger-field-sm focus-visible:outline-none', fieldTransition)}
                              />
                            </div>
                            <div className="space-y-1">
                              <span className="block text-mini font-medium text-[var(--ll-muted)]">
                                Pengingat
                              </span>
                              <DatePicker
                                id={`edit-remind-${note._id}`}
                                value={editRemind}
                                onChange={setEditRemind}
                                ariaLabel="Pengingat"
                                className="ledger-field-sm"
                              />
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              type="button"
                              size="sm"
                              disabled={!editText.trim() || savingEdit}
                              aria-busy={savingEdit}
                              onClick={() => void saveEdit(note)}
                              className="h-9 px-3 text-xs"
                            >
                              {savingEdit ? <Loader2 aria-hidden="true" className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Check aria-hidden="true" className="mr-1.5 h-3.5 w-3.5" />}
                              Simpan
                            </Button>
                            <Button type="button" size="sm" variant="ghost" onClick={cancelEdit} className="h-9 px-3 text-xs">
                              <X aria-hidden="true" className="mr-1.5 h-3.5 w-3.5" />
                              Batal
                            </Button>
                            <span className="text-mini text-[var(--ll-muted)] tabular-nums">{editText.length}/500</span>
                          </div>
                        </div>
                      ) : (
                        <>
                          <label
                            htmlFor={`note-${note._id}`}
                            className={`block cursor-pointer whitespace-pre-wrap break-words text-sm leading-6 transition-colors duration-150 ${
                              note.completed
                                ? 'text-[var(--ll-muted)] line-through'
                                : 'font-medium text-[var(--ll-ink)] group-hover:text-[var(--ll-accent)]'
                            }`}
                          >
                            {note.text}
                          </label>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-micro text-[var(--ll-muted)]">
                            <span className="tabular-nums">{CREATED_FORMAT.format(new Date(note.createdAt))}</span>
                            {note.pinned && (
                              <span className="flex items-center gap-1 font-medium text-[var(--ll-accent)]">
                                <Pin aria-hidden="true" className="h-3 w-3 fill-current" />
                                Disematkan
                              </span>
                            )}
                            {note.remindOn && (
                              <span className={cn(
                                'flex items-center gap-1 rounded-full px-2 py-0.5',
                                overdue
                                  ? 'bg-[var(--ll-error-bg)] font-medium text-[var(--ll-error-ink)]'
                                  : 'bg-[var(--ll-chip)]'
                              )}>
                                <CalendarDays aria-hidden="true" className="h-3 w-3" />
                                {formatDateKey(note.remindOn)}
                                {overdue ? ' (lewat)' : ''}
                              </span>
                            )}
                            {note.completed && (
                              <motion.span
                                initial={reduced ? false : { opacity: 0, y: -4 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={reduced ? { duration: 0 } : { duration: 0.2, ease: 'easeOut' }}
                                className="flex items-center gap-1 font-medium text-[var(--ll-accent)]"
                                aria-hidden="true"
                              >
                                <Check className="h-3 w-3 shrink-0" />
                                Selesai
                              </motion.span>
                            )}
                          </div>
                          {note.tags.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {note.tags.map((tag) => (
                                <button
                                  key={tag}
                                  type="button"
                                  onClick={() => setSearch(tag)}
                                  aria-label={`Cari tag ${tag}`}
                                  className="flex min-h-8 items-center rounded-full bg-[var(--ll-chip)] px-2.5 text-mini text-[var(--ll-muted)] transition-colors hover:bg-[var(--ll-field-active)] hover:text-[var(--ll-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
                                >
                                  #{tag}
                                </button>
                              ))}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                    <div className="flex shrink-0 items-start gap-1">
                      {!editing && (
                        <>
                          <motion.div whileTap={reduced ? undefined : { scale: 0.92 }}>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => startEdit(note)}
                              disabled={editingId !== null}
                              aria-label="Edit catatan"
                              className="h-11 w-11 text-[var(--ll-muted)] hover:text-[var(--ll-ink)] transition-colors duration-150"
                            >
                              <Pencil aria-hidden="true" className="h-4 w-4" />
                            </Button>
                          </motion.div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label="Aksi catatan"
                                className="h-11 w-11 text-[var(--ll-muted)] hover:text-[var(--ll-ink)] transition-colors duration-150"
                              >
                                <MoreVertical aria-hidden="true" className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="min-w-[10rem]">
                              <DropdownMenuItem onSelect={() => void togglePin(note)} className="gap-2 py-2.5">
                                <Pin aria-hidden="true" className={cn('h-4 w-4', note.pinned && 'fill-current')} />
                                {note.pinned ? 'Lepas sematan' : 'Sematkan'}
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onSelect={() => setDeleteTarget(note)}
                                className="gap-2 py-2.5 text-destructive focus:text-destructive"
                              >
                                <Trash2 aria-hidden="true" className="h-4 w-4" />
                                Hapus catatan
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </>
                      )}
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
        <AlertDialog open={deleteTarget !== null} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Hapus catatan ini?</AlertDialogTitle>
              <AlertDialogDescription>
                {deleteTarget
                  ? `"${deleteTarget.text.length > 80 ? `${deleteTarget.text.slice(0, 80)}…` : deleteTarget.text}" akan dihapus permanen dan tidak bisa dikembalikan.`
                  : 'Catatan akan dihapus permanen dan tidak bisa dikembalikan.'}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Batal</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (deleteTarget) void deleteNote(deleteTarget);
                }}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Hapus catatan
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>
    );
  }
}
