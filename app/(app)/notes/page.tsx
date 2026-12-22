'use client';

import { FormEvent, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  CalendarDays,
  Check,
  ChevronDown,
  Loader2,
  MoreVertical,
  NotebookPen,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DatePicker } from '@/components/ui/date-picker';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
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
import { useCurrentUser } from '@/components/CurrentUserProvider';
import { useMediaQuery } from '@/hooks/use-media-query';
import PageSkeleton from '@/components/PageSkeleton';
import LedgerPage, { LedgerPageIntro } from '@/components/LedgerPage';
import { cn } from '@/lib/utils';
import {
  formatDateKey,
  formatNoteDateTime,
  isEdited,
  isOverdue,
  jakartaToday,
  sortNotes,
} from '@/lib/notes.mjs';

interface NoteCustomer {
  _id: string;
  name: string;
  status: 'active' | 'inactive';
  archivedAt: string | null;
}

interface Note {
  _id: string;
  text: string;
  completed: boolean;
  pinned: boolean;
  remindOn: string | null;
  customer: NoteCustomer | null;
  createdAt: string;
  updatedAt: string;
}

interface CustomerOption {
  _id: string;
  name: string;
  address?: string;
  ownerId?: string;
}

type Filter = 'all' | 'open' | 'done';

function CustomerPicker({
  id,
  value,
  onChange,
  label = 'Pelanggan (opsional)',
}: {
  id: string;
  value: CustomerOption | null;
  onChange: (customer: CustomerOption | null) => void;
  label?: string;
}) {
  const currentUser = useCurrentUser();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CustomerOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams({ searchFields: 'name,address' });
        if (query.trim()) params.set('search', query.trim());
        const response = await fetch(`/api/customers?${params.toString()}`, { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Gagal memuat pelanggan');
        const list: CustomerOption[] = Array.isArray(data) ? data : [];
        setResults(
          currentUser?.role === 'superadmin' && currentUser.id
            ? list.filter((customer) => customer.ownerId === currentUser.id)
            : list
        );
      } catch (err) {
        if (controller.signal.aborted) return;
        setResults([]);
        setError(err instanceof Error ? err.message : 'Gagal memuat pelanggan');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 220);
    return () => {
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [open, query, currentUser?.role, currentUser?.id]);

  return (
    <div className="space-y-1.5">
      <span id={`${id}-label`} className="block text-mini font-medium text-[var(--ll-muted)]">
        {label}
      </span>
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setQuery('');
        }}
      >
        <div className="flex items-center gap-2">
          <PopoverTrigger asChild>
            <button
              id={id}
              type="button"
              aria-labelledby={`${id}-label`}
              className={cn(
                'ledger-field ledger-field-sm flex min-h-11 w-full items-center gap-2 text-left focus-visible:outline-none',
                !value && 'text-[var(--ll-placeholder)]'
              )}
            >
              <UserRound aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--ll-placeholder)]" />
              <span className="truncate">{value ? value.name : 'Tautkan pelanggan'}</span>
              <ChevronDown aria-hidden="true" className="ml-auto h-4 w-4 shrink-0 text-[var(--ll-muted)]" />
            </button>
          </PopoverTrigger>
          {value && (
            <button
              type="button"
              onClick={() => onChange(null)}
              aria-label={`Lepas pelanggan ${value.name}`}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--ll-muted)] transition-colors hover:bg-[var(--ll-field-active)] hover:text-[var(--ll-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          )}
        </div>
        <PopoverContent align="start" className="w-[min(24rem,calc(100vw-2rem))] p-2">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ll-muted)]"
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari nama atau alamat"
              aria-label="Cari pelanggan"
              autoFocus
              className="ledger-field ledger-field-with-icon ledger-field-sm pr-3 focus-visible:outline-none"
            />
          </div>
          <div className="mt-2 max-h-64 overflow-y-auto overscroll-contain" aria-live="polite">
            {loading ? (
              <p className="flex items-center gap-2 px-3 py-4 text-sm text-[var(--ll-muted)]">
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> Memuat pelanggan…
              </p>
            ) : error ? (
              <p className="px-3 py-4 text-sm text-[var(--ll-error-ink)]">{error}</p>
            ) : results.length === 0 ? (
              <p className="px-3 py-4 text-sm text-[var(--ll-muted)]">Pelanggan aktif tidak ditemukan.</p>
            ) : (
              <ul className="space-y-0.5">
                {results.map((customer) => (
                  <li key={customer._id}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(customer);
                        setOpen(false);
                        setQuery('');
                      }}
                      aria-pressed={value?._id === customer._id}
                      className={cn(
                        'flex min-h-11 w-full flex-col items-start justify-center rounded-lg px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]',
                        value?._id === customer._id
                          ? 'bg-[var(--ll-field-active)] text-[var(--ll-ink)]'
                          : 'text-[var(--ll-ink)] hover:bg-[var(--ll-field)]'
                      )}
                    >
                      <span className="truncate text-sm font-medium">{customer.name}</span>
                      {customer.address && (
                        <span className="w-full truncate text-mini text-[var(--ll-muted)]">{customer.address}</span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

function NotesPageContent() {
  const searchParams = useSearchParams();
  const currentUser = useCurrentUser();
  const linkedCustomerId = searchParams.get('customerId');
  const [notes, setNotes] = useState<Note[]>([]);
  const [text, setText] = useState('');
  const [formCustomer, setFormCustomer] = useState<CustomerOption | null>(null);
  const [formRemind, setFormRemind] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Note | null>(null);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [viewCustomer, setViewCustomer] = useState<CustomerOption | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [editRemind, setEditRemind] = useState('');
  const [editCustomer, setEditCustomer] = useState<CustomerOption | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const isDesktop = useMediaQuery('(min-width: 60rem)');
  const reduced = useReducedMotion();
  const today = jakartaToday();

  useEffect(() => {
    if (isDesktop) setComposerOpen(true);
  }, [isDesktop]);

  const loadNotes = useCallback(async () => {
    setLoadError(false);
    try {
      const response = await fetch('/api/notes');
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal memuat catatan');
      setNotes(sortNotes(Array.isArray(data) ? data : []));
    } catch (error) {
      setLoadError(true);
      toast.error(error instanceof Error ? error.message : 'Gagal memuat catatan');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotes();
  }, [loadNotes]);

  useEffect(() => {
    if (!linkedCustomerId || !currentUser) return;
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch(`/api/customers?id=${encodeURIComponent(linkedCustomerId)}`);
        const data = await response.json();
        if (!response.ok || !data?._id || cancelled) return;
        if (data.ownerId && data.ownerId !== currentUser.id) return;
        const customer: CustomerOption = {
          _id: data._id,
          name: data.name,
          address: data.address,
          ownerId: data.ownerId,
        };
        setViewCustomer(customer);
        setFormCustomer(customer);
      } catch {
        // Deep link is an enhancement; the page still works without it.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [linkedCustomerId, currentUser]);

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
        body: JSON.stringify({
          text: value,
          remindOn: formRemind || null,
          customerId: formCustomer?._id ?? null,
        }),
      });
      const note = await response.json();
      if (!response.ok) throw new Error(note.error || 'Gagal menyimpan catatan');
      setNotes((current) => sortNotes([note, ...current]));
      setText('');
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
    setEditRemind(note.remindOn ?? '');
    setEditCustomer(note.customer ? { _id: note.customer._id, name: note.customer.name } : null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditText('');
    setEditRemind('');
    setEditCustomer(null);
  };

  const saveEdit = async (note: Note) => {
    const value = editText.trim();
    if (!value) {
      toast.error('Catatan tidak boleh kosong.');
      return;
    }
    const remindOn = editRemind || null;
    const customerId = editCustomer?._id ?? null;
    const unchanged = value === note.text
      && remindOn === note.remindOn
      && customerId === (note.customer?._id ?? null);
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
        body: JSON.stringify({ id: note._id, text: value, remindOn, customerId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal menyimpan perubahan');
      setNotes((current) => sortNotes(current.map((item) => item._id === note._id ? data : item)));
      cancelEdit();
      toast.success('Catatan diperbarui');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal menyimpan perubahan');
    } finally {
      setSavingEdit(false);
    }
  };

  const scopedNotes = useMemo(
    () => (viewCustomer ? notes.filter((note) => note.customer?._id === viewCustomer._id) : notes),
    [notes, viewCustomer]
  );

  const searchedNotes = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return scopedNotes;
    return scopedNotes.filter((note) =>
      note.text.toLowerCase().includes(query)
      || note.customer?.name.toLowerCase().includes(query)
    );
  }, [scopedNotes, search]);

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
        description="Pengingat operasional pelanggan WiFi, privat untuk akun admin ini."
        breadcrumb={['Pengingat', 'Pelanggan', 'Pribadi']}
      />

      <section className="ledger-sheet mt-auto rounded-t-sheet px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-6 sm:px-8 md:my-4 md:rounded-sheet md:pb-8">
        <div className="grid gap-6 min-[60rem]:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] min-[60rem]:items-start min-[60rem]:gap-8">
          <div className="min-[60rem]:sticky min-[60rem]:top-6">
            {CardForm()}
          </div>
          <div className="min-w-0">
            {NotesList()}
          </div>
        </div>
      </section>
    </LedgerPage>
  );

  function CardForm() {
    return (
      <div className="rounded-panel border border-[var(--ll-line)] bg-[var(--ll-sheet)]">
        <div className="flex items-center gap-3 px-4 py-1.5 sm:px-5">
          <button
            type="button"
            aria-expanded={composerOpen}
            aria-controls="note-composer"
            onClick={() => setComposerOpen((value) => !value)}
            className="flex min-h-11 flex-1 items-center gap-2 rounded-sm text-left text-label font-medium text-[var(--ll-ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
          >
            <Plus aria-hidden="true" className="h-3.5 w-3.5 text-[var(--ll-accent)]" />
            Catatan baru
            <ChevronDown
              aria-hidden="true"
              className={cn('ml-auto h-4 w-4 text-[var(--ll-muted)] transition-transform duration-150', composerOpen && 'rotate-180')}
            />
          </button>
          {composerOpen && (
            <span id="note-text-counter" className="text-mini tabular-nums text-[var(--ll-muted)]">
              {text.length}/500
            </span>
          )}
        </div>
        <div id="note-composer">
          <AnimatePresence initial={false}>
            {composerOpen && (
              <motion.div
                key="composer"
                initial={reduced ? false : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={transition}
              >
                <form onSubmit={addNote} className="space-y-3 px-4 pb-4 pt-2 sm:px-5 sm:pb-5">
                  <label htmlFor="note-text" className="sr-only">Isi catatan baru</label>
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
                  <CustomerPicker id="note-customer" value={formCustomer} onChange={setFormCustomer} />
                  <div className="space-y-1.5">
                    <span className="block text-mini font-medium text-[var(--ll-muted)]">Pengingat (opsional)</span>
                    <DatePicker
                      id="note-remind"
                      value={formRemind}
                      onChange={setFormRemind}
                      ariaLabel="Pengingat catatan"
                      className="ledger-field-sm"
                    />
                  </div>
                  <div className="flex items-center justify-end">
                    <Button
                      type="submit"
                      disabled={!text.trim() || saving}
                      aria-busy={saving}
                      className="h-11 min-h-11 px-4 text-label"
                    >
                      {saving
                        ? <Loader2 aria-hidden="true" className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        : <Plus aria-hidden="true" className="mr-1.5 h-3.5 w-3.5" />}
                      Simpan
                    </Button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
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

          <AnimatePresence initial={false}>
            {viewCustomer && (
              <motion.div
                initial={reduced ? false : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={transition}
                className="flex items-center gap-2 rounded-field border border-[var(--ll-line)] bg-[var(--ll-field)] px-3 py-2 text-sm"
              >
                <UserRound aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--ll-accent)]" />
                <span className="min-w-0 flex-1 truncate">
                  Catatan untuk <span className="font-medium text-[var(--ll-ink)]">{viewCustomer.name}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setViewCustomer(null)}
                  aria-label="Tampilkan semua catatan"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--ll-muted)] transition-colors hover:bg-[var(--ll-field-active)] hover:text-[var(--ll-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="relative">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ll-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari catatan atau pelanggan"
              aria-label="Cari catatan atau pelanggan"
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
            className="mt-3 rounded-panel border border-dashed border-[var(--ll-line)] px-4 py-10 text-center text-sm text-[var(--ll-muted)]"
          >
            {search.trim()
              ? 'Tidak ada catatan yang cocok dengan pencarian.'
              : viewCustomer
                ? 'Belum ada catatan untuk pelanggan ini.'
                : filter === 'all'
                  ? 'Belum ada catatan. Tulis satu di samping untuk mulai.'
                  : filter === 'open'
                    ? 'Tidak ada catatan yang belum selesai. Bagus.'
                    : 'Belum ada catatan yang selesai.'}
          </motion.div>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--ll-line)] rounded-panel border border-[var(--ll-line)]">
            <AnimatePresence initial={false}>
              {visibleNotes.map((note) => {
                const editing = editingId === note._id;
                const overdue = isOverdue(note, today);
                const edited = isEdited(note);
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
                    {!editing && (
                      <div className="mt-0.5 shrink-0">
                        <motion.div
                          whileTap={reduced ? undefined : { scale: 0.92 }}
                          className="flex h-5 w-5 items-center justify-center"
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
                    )}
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
                            className={cn('ledger-textarea ledger-field [field-sizing:content] focus-visible:outline-none', fieldTransition)}
                          />
                          <CustomerPicker
                            id={`edit-customer-${note._id}`}
                            value={editCustomer}
                            onChange={setEditCustomer}
                          />
                          <div className="space-y-1">
                            <span className="block text-mini font-medium text-[var(--ll-muted)]">Pengingat</span>
                            <DatePicker
                              id={`edit-remind-${note._id}`}
                              value={editRemind}
                              onChange={setEditRemind}
                              ariaLabel="Pengingat catatan"
                              className="ledger-field-sm"
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              size="sm"
                              disabled={!editText.trim() || savingEdit}
                              aria-busy={savingEdit}
                              onClick={() => void saveEdit(note)}
                              className="h-11 px-4 text-xs sm:h-9 sm:px-3"
                            >
                              {savingEdit
                                ? <Loader2 aria-hidden="true" className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                : <Check aria-hidden="true" className="mr-1.5 h-3.5 w-3.5" />}
                              Simpan
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={cancelEdit}
                              className="h-11 px-4 text-xs sm:h-9 sm:px-3"
                            >
                              <X aria-hidden="true" className="mr-1.5 h-3.5 w-3.5" />
                              Batal
                            </Button>
                            <span className="ml-auto text-mini tabular-nums text-[var(--ll-muted)]">{editText.length}/500</span>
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
                            <span className="tabular-nums">{formatNoteDateTime(note.createdAt)}</span>
                            {edited && (
                              <span className="tabular-nums" title={formatNoteDateTime(note.updatedAt)}>
                                · diedit {formatNoteDateTime(note.updatedAt)}
                              </span>
                            )}
                            {note.customer && (
                              <Link
                                href={`/customers/${note.customer._id}?name=${encodeURIComponent(note.customer.name)}`}
                                className="inline-flex min-h-6 items-center gap-1 rounded-full bg-[var(--ll-chip)] px-2 py-0.5 font-medium text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-field-active)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
                              >
                                <UserRound aria-hidden="true" className="h-3 w-3" />
                                {note.customer.name}
                              </Link>
                            )}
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

export default function NotesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NotesPageContent />
    </Suspense>
  );
}
