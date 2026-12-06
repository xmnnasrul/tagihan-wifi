'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Loader2, NotebookPen, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';

interface Note {
  _id: string;
  text: string;
  completed: boolean;
  createdAt: string;
}

type Filter = 'all' | 'open' | 'done';

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const reduced = useReducedMotion();

  const loadNotes = useCallback(async () => {
    try {
      const response = await fetch('/api/notes');
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal memuat catatan');
      setNotes(data);
    } catch (error) {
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
    if (saving) return;
    setSaving(true);
    try {
      const response = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: value }),
      });
      const note = await response.json();
      if (!response.ok) throw new Error(note.error || 'Gagal menyimpan catatan');
      setNotes((current) => [note, ...current]);
      setText('');
      toast.success('Catatan ditambahkan');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal menyimpan catatan');
    } finally {
      setSaving(false);
    }
  };

  const toggleNote = async (note: Note, completed: boolean) => {
    setNotes((current) => current.map((item) => item._id === note._id ? { ...item, completed } : item));
    try {
      const response = await fetch('/api/notes', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: note._id, completed }),
      });
      if (!response.ok) throw new Error('Gagal memperbarui checklist');
      setNotes((current) => current
        .toSorted((a, b) => Number(a.completed) - Number(b.completed) || Date.parse(b.createdAt) - Date.parse(a.createdAt)));
    } catch {
      setNotes((current) => current.map((item) => item._id === note._id ? { ...item, completed: note.completed } : item));
      toast.error('Gagal memperbarui checklist');
    }
  };

  const deleteNote = async (note: Note) => {
    try {
      const response = await fetch(`/api/notes?id=${encodeURIComponent(note._id)}`, { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal menghapus catatan');
      setNotes((current) => current.filter((item) => item._id !== note._id));
      toast.success('Catatan dihapus');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal menghapus catatan');
    }
  };

  const openCount = notes.filter((note) => !note.completed).length;
  const doneCount = notes.filter((note) => note.completed).length;
  const totalCount = notes.length;

  const visibleNotes = useMemo(() => {
    if (filter === 'open') return notes.filter((note) => !note.completed);
    if (filter === 'done') return notes.filter((note) => note.completed);
    return notes;
  }, [notes, filter]);

  const filterOptions: Array<{ key: Filter; label: string; count: number }> = [
    { key: 'all', label: 'Semua', count: totalCount },
    { key: 'open', label: 'Belum', count: openCount },
    { key: 'done', label: 'Selesai', count: doneCount },
  ];

  const transition = reduced ? { duration: 0 } : { duration: 0.22, ease: 'easeOut' as const };

  return (
    <div className="ledger-page flex min-h-dvh flex-col">
      <div aria-hidden="true" className="ledger-rules" />
      <div aria-hidden="true" className="ledger-grain" />

      <svg
        aria-hidden="true"
        focusable="false"
        className="ledger-signal"
        viewBox="0 0 640 640"
        fill="none"
      >
        <path className="ledger-arc" d="M0 360A280 280 0 0 1 280 640" />
        <path className="ledger-arc ledger-arc-soft" d="M0 220A420 420 0 0 1 420 640" />
        <path className="ledger-arc ledger-arc-far" d="M0 80A560 560 0 0 1 560 640" />
      </svg>

      <header className="relative z-10 mx-auto flex w-full max-w-[520px] items-center justify-between px-5 pb-1 pt-[calc(env(safe-area-inset-top)+0.75rem)] sm:max-w-none sm:px-8">
        <p className="ledger-mono flex items-center gap-2 text-[var(--ll-ink)]">
          <NotebookPen aria-hidden="true" className="h-3.5 w-3.5 strokeWidth={2.2}" />
          Catatan
        </p>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-[520px] flex-1 flex-col pb-10 sm:max-w-none sm:px-8">
        <section aria-labelledby="notes-title" className="px-5 pb-8 pt-6 sm:px-0">
          <h1
            id="notes-title"
            className="ledger-title ledger-reveal max-w-[12ch] text-[clamp(2.65rem,11.5vw,3.4rem)] font-medium leading-[0.98]"
            style={{ '--ledger-delay': '0.04s' } as React.CSSProperties}
          >
            Catatan.
          </h1>
          <p
            className="ledger-reveal mt-4 max-w-[34ch] text-[15px] leading-[1.55] text-[var(--ll-muted)]"
            style={{ '--ledger-delay': '0.12s' } as React.CSSProperties}
          >
            Pengingat operasional pelanggan WiFi, tersimpan untuk akun admin ini.
          </p>
          <p
            className="ledger-mono ledger-reveal mt-7 flex flex-wrap items-center gap-x-2 gap-y-1 text-[var(--ll-muted)]"
            style={{ '--ledger-delay': '0.2s' } as React.CSSProperties}
          >
            <span>Pengingat</span>
            <span aria-hidden="true" className="text-[var(--ll-line)]">/</span>
            <span>Pelanggan</span>
            <span aria-hidden="true" className="text-[var(--ll-line)]">/</span>
            <span>Lapangan</span>
          </p>
        </section>

        <section className="ledger-sheet mt-auto rounded-t-[26px] px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-6 sm:px-8 md:my-4 md:rounded-[26px] md:pb-8">
          <div className="space-y-6">
            <CardForm />
            <NotesList />
          </div>
        </section>
      </main>
    </div>
  );

  function CardForm() {
    return (
      <Card className="border-[var(--ll-line)] bg-[var(--ll-sheet)]">
        <CardContent className="p-4 sm:p-5">
          <div className="space-y-3">
          <form onSubmit={addNote} className="space-y-3">
            <label htmlFor="note-text" className="block text-[13px] font-medium text-[var(--ll-ink)]">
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
            className={cn('ledger-textarea ledger-field focus-visible:outline-none', reduced ? '' : 'transition-[background-color,box-shadow] duration-150 ease-[cubic-bezier(0.4,0,0.2,1)]')}
          />
          <div className="flex items-center justify-between gap-3">
            <span id="note-text-counter" className="text-[11px] text-[var(--ll-muted)] tabular-nums">
              {text.length}/500 karakter
            </span>
            <Button type="submit" disabled={!text.trim() || saving} aria-busy={saving} className="min-h-auto h-10 px-3 text-[13px]">
              {saving ? <Loader2 aria-hidden="true" className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Plus aria-hidden="true" className="mr-1.5 h-3.5 w-3.5" />}
              Simpan
            </Button>
          </div>
          </form>
        </div>
        </CardContent>
      </Card>
    );
  }

  function NotesList() {
    return (
      <>
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-baseline sm:justify-between">
          <h2 id="notes-list-title" className="text-base font-medium text-[var(--ll-ink)]">Daftar catatan</h2>
          <div className="inline-flex w-fit items-center gap-1 rounded-md border border-[var(--ll-line)] bg-[var(--ll-field)]/60 p-1" role="group" aria-label="Filter catatan">
            {filterOptions.map((option) => {
              const isActive = filter === option.key;
              return (
                <button
                  key={option.key}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setFilter(option.key)}
                  className={`relative rounded-sm px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ll-sheet)] ${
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

        {loading ? (
          <div role="status" className="flex items-center gap-2 py-10 text-sm text-[var(--ll-muted)]">
            <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> Memuat catatan…
          </div>
        ) : visibleNotes.length === 0 ? (
          <motion.div
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={transition}
            className="rounded-xl border border-dashed border-[var(--ll-line)] px-4 py-10 text-center text-sm text-[var(--ll-muted)]"
          >
            {filter === 'all'
              ? 'Belum ada catatan. Tulis satu di atas untuk mulai.'
              : filter === 'open'
                ? 'Tidak ada catatan yang belum selesai. Bagus.'
                : 'Belum ada catatan yang selesai.'}
          </motion.div>
        ) : (
          <ul className="relative divide-y divide-[var(--ll-line)] rounded-xl border border-[var(--ll-line)]/40">
              <AnimatePresence initial={false}>
              {visibleNotes.map((note) => (
                <motion.li
                  key={note._id}
                  layout
                  initial={reduced ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, x: -12 }}
                  transition={transition}
                  className={cn(
                    'group relative flex items-start gap-3 px-3 py-3.5 rounded-xl border border-transparent transition-colors duration-150',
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
                        className="h-5 w-5"
                      />
                    </motion.div>
                  </div>
                  <div className="min-w-0 flex-1">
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
                    {note.completed && (
                      <motion.span
                        initial={reduced ? false : { opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={reduced ? { duration: 0 } : { duration: 0.2, ease: 'easeOut' }}
                        className="mt-1.5 flex items-center gap-1 shrink-0 text-[10px] font-medium text-[var(--ll-accent)]"
                        aria-hidden="true"
                      >
                        <Check className="h-3 w-3 shrink-0" />
                        Selesai
                      </motion.span>
                    )}
                  </div>
                  <div className="shrink-0 flex items-start">
                    <motion.div whileTap={reduced ? undefined : { scale: 0.92 }}>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => void deleteNote(note)}
                        aria-label="Hapus catatan"
                        className="text-[var(--ll-muted)] group-hover:text-destructive transition-colors duration-150"
                      >
                        <Trash2 aria-hidden="true" className="h-4 w-4" />
                      </Button>
                    </motion.div>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </>
    );
  }
}
