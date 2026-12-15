'use client';

import * as React from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

// Monday-first 6-week grid so the panel height never jumps between months.
function buildMonth(year: number, month: number) {
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, index) => new Date(year, month, 1 - offset + index));
}

const pad = (value: number) => String(value).padStart(2, '0');
const toKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const parseKey = (value: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
};

const displayFormat = new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
const dayLabelFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'full' });

export interface DatePickerProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  /** Date keys (YYYY-MM-DD) that get a dot marker, e.g. days with recorded deposits. */
  markedDates?: ReadonlySet<string>;
  /** Called with the displayed month (1-12) when the panel opens or the month changes. */
  onMonthChange?: (year: number, month: number) => void;
}

export function DatePicker({
  id,
  value,
  onChange,
  placeholder = 'Pilih tanggal',
  ariaLabel,
  className,
  markedDates,
  onMonthChange,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const selected = React.useMemo(() => parseKey(value), [value]);
  const today = React.useMemo(() => new Date(), []);
  const [view, setView] = React.useState(() => {
    const base = selected ?? today;
    return { year: base.getFullYear(), month: base.getMonth() };
  });
  const [direction, setDirection] = React.useState<'left' | 'right'>('right');
  const [focusedKey, setFocusedKey] = React.useState<string | null>(null);
  const gridRef = React.useRef<HTMLDivElement | null>(null);

  const days = React.useMemo(() => buildMonth(view.year, view.month), [view]);
  const todayKey = toKey(today);
  const selectedKey = selected ? toKey(selected) : null;
  // Keep exactly one tab stop in the grid even after the month changes.
  const tabbableKey =
    focusedKey && days.some((date) => toKey(date) === focusedKey) ? focusedKey : toKey(days[0]);

  const syncView = React.useCallback((date: Date) => {
    setView({ year: date.getFullYear(), month: date.getMonth() });
  }, []);

  React.useEffect(() => {
    if (!open || !focusedKey) return;
    gridRef.current?.querySelector<HTMLElement>(`[data-date="${focusedKey}"]`)?.focus();
  }, [focusedKey, open]);

  const shiftMonth = (delta: number) => {
    const next = new Date(view.year, view.month + delta, 1);
    setDirection(delta > 0 ? 'right' : 'left');
    setView({ year: next.getFullYear(), month: next.getMonth() });
    onMonthChange?.(next.getFullYear(), next.getMonth() + 1);
  };

  const select = (date: Date) => {
    onChange(toKey(date));
    setOpen(false);
  };

  const onGridKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const base = parseKey(focusedKey ?? selectedKey ?? `${view.year}-${pad(view.month + 1)}-01`) ?? new Date();
    let next: Date | null = null;
    switch (event.key) {
      case 'ArrowLeft': next = new Date(base.getFullYear(), base.getMonth(), base.getDate() - 1); break;
      case 'ArrowRight': next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 1); break;
      case 'ArrowUp': next = new Date(base.getFullYear(), base.getMonth(), base.getDate() - 7); break;
      case 'ArrowDown': next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 7); break;
      case 'Home': next = new Date(base.getFullYear(), base.getMonth(), base.getDate() - ((base.getDay() + 6) % 7)); break;
      case 'End': next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + (6 - ((base.getDay() + 6) % 7))); break;
      case 'PageUp':
      case 'PageDown': {
        const delta = event.key === 'PageUp' ? -1 : 1;
        next = new Date(base.getFullYear(), base.getMonth() + delta, base.getDate());
        break;
      }
      default:
        return;
    }
    event.preventDefault();
    if (next.getMonth() !== view.month || next.getFullYear() !== view.year) {
      setDirection(next > base ? 'right' : 'left');
      syncView(next);
    }
    setFocusedKey(toKey(next));
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          const base = selected ?? today;
          syncView(base);
          setFocusedKey(toKey(base));
          onMonthChange?.(base.getFullYear(), base.getMonth() + 1);
        }
      }}
    >
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          aria-label={`${ariaLabel ?? 'Tanggal'}: ${value && selected ? displayFormat.format(selected) : placeholder}`}
          className={cn(
            'ledger-field flex items-center gap-3 text-left text-prose',
            !value && 'text-[var(--ll-placeholder)]',
            className
          )}
        >
          <CalendarDays aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--ll-placeholder)]" />
          <span className="truncate">{value && selected ? displayFormat.format(selected) : placeholder}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-[300px] max-w-[calc(100vw-2rem)] p-2.5 sm:w-[332px] sm:p-3"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          gridRef.current?.querySelector<HTMLElement>(`[data-date="${focusedKey ?? todayKey}"]`)?.focus();
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            aria-label="Bulan sebelumnya"
            onClick={() => shiftMonth(-1)}
            className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--ll-muted)] transition-colors hover:bg-[var(--ll-field)] hover:text-[var(--ll-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] sm:h-11 sm:w-11"
          >
            <ChevronLeft aria-hidden="true" className="h-4 w-4" />
          </button>
          <p aria-live="polite" className="text-[13px] font-medium text-[var(--ll-ink)] sm:text-sm">
            {MONTHS[view.month]} {view.year}
          </p>
          <button
            type="button"
            aria-label="Bulan berikutnya"
            onClick={() => shiftMonth(1)}
            className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--ll-muted)] transition-colors hover:bg-[var(--ll-field)] hover:text-[var(--ll-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] sm:h-11 sm:w-11"
          >
            <ChevronRight aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <div aria-hidden="true" className="grid grid-cols-7 text-center text-micro uppercase tracking-wider text-[var(--ll-muted)]">
          {WEEKDAYS.map((day, index) => (
            <span key={`${day}-${index}`} className="py-1">{day}</span>
          ))}
        </div>

        <div
          ref={gridRef}
          role="group"
          aria-label={`Kalender ${MONTHS[view.month]} ${view.year}`}
          onKeyDown={onGridKeyDown}
          className={cn(
            'grid grid-cols-7',
            direction === 'right' ? 'swap-in-from-right' : 'swap-in-from-left'
          )}
          key={`${view.year}-${view.month}`}
        >
          {days.map((date) => {
            const key = toKey(date);
            const isSelected = key === selectedKey;
            const isToday = key === todayKey;
            const outsideMonth = date.getMonth() !== view.month;
            const marked = markedDates?.has(key) ?? false;
            return (
              <button
                key={key}
                type="button"
                data-date={key}
                tabIndex={key === tabbableKey ? 0 : -1}
                aria-label={`${dayLabelFormat.format(date)}${isToday ? ' (hari ini)' : ''}${marked ? ' (ada setoran)' : ''}`}
                aria-current={isSelected ? 'date' : undefined}
                onFocus={() => setFocusedKey(key)}
                onClick={() => select(date)}
                className={cn(
                  'relative flex h-10 w-full items-center justify-center rounded-full text-[13px] tabular-nums transition-colors sm:h-11 sm:w-11 sm:text-sm',
                  'hover:bg-[var(--ll-field)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]',
                  isSelected
                    ? 'bg-[var(--ll-accent)] font-semibold text-[var(--ll-cta-ink)] hover:bg-[var(--ll-cta-hover)]'
                    : outsideMonth
                      ? 'text-[var(--ll-muted)]'
                      : 'text-[var(--ll-ink)]',
                  !isSelected && isToday && 'font-semibold ring-1 ring-inset ring-[var(--ll-line)]'
                )}
              >
                {date.getDate()}
                {marked && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full',
                      isSelected ? 'bg-[var(--ll-cta-ink)]' : 'bg-[var(--ll-accent)]'
                    )}
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-1 flex items-center justify-between border-t border-[var(--ll-line)] pt-1">
          <button
            type="button"
            onClick={() => {
              syncView(today);
              setDirection('right');
              select(today);
            }}
            className="inline-flex min-h-10 items-center rounded-lg px-2 text-xs font-medium text-[var(--ll-accent)] sm:min-h-11 transition-colors hover:bg-[var(--ll-field)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
          >
            Hari ini
          </button>
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange('');
                setOpen(false);
              }}
              className="inline-flex min-h-10 items-center rounded-lg px-2 text-xs font-medium text-[var(--ll-muted)] sm:min-h-11 transition-colors hover:bg-[var(--ll-field)] hover:text-[var(--ll-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
            >
              Hapus tanggal
            </button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
