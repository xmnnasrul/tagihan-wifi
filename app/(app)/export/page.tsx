'use client';

import { useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/responsive-dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { MONTH_NAMES as months, MONTHS_SHORT as monthShortNames } from '@/lib/months';
import { cn } from '@/lib/utils';

type ExportFormat = 'csv' | 'xlsx' | 'txt';

const exportFields = [
  { value: 'customerName', label: 'Nama pelanggan' },
  { value: 'address', label: 'Alamat' },
] as const;

const formatOptions: Array<{ value: ExportFormat; label: string; icon: typeof FileText }> = [
  { value: 'csv', label: 'CSV', icon: FileText },
  { value: 'xlsx', label: 'Excel (.xlsx)', icon: FileSpreadsheet },
  { value: 'txt', label: 'Teks (.txt)', icon: FileText },
];

export default function ExportPage() {
  const [month, setMonth] = useState('all');
  const [year, setYear] = useState('all');
  const [status, setStatus] = useState('all');
  const [format, setFormat] = useState<ExportFormat>('csv');
  const [columns, setColumns] = useState<string[]>(exportFields.map((field) => field.value));
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  const handleExport = async () => {
    const params = new URLSearchParams({ format });
    if (month !== 'all') params.set('month', month);
    if (year !== 'all') params.set('year', year);
    if (status !== 'all') params.set('status', status);
    if (format !== 'txt') params.set('columns', columns.join(','));

    setIsExporting(true);
    setExportError('');
    try {
      const response = await fetch(`/api/billings/export?${params.toString()}`);
      if (!response.ok) {
        const errorData = await response.json().catch(() => null) as { error?: string } | null;
        throw new Error(errorData?.error || 'Gagal mengekspor data.');
      }

      const blob = await response.blob();
      const filename = response.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1]
        || `tagihan.${format}`;
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
    } catch (error) {
      setExportError(error instanceof Error ? error.message : 'Gagal mengekspor data.');
    } finally {
      setIsExporting(false);
    }
  };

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
          <Download aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.2} />
          Ekspor Data
        </p>
        <ThemeToggle
          showLabel={false}
          size="icon"
          className="h-11 w-11 cursor-pointer text-[var(--ll-ink)] hover:bg-[var(--ll-chip)] dark:text-[var(--ll-ink)] dark:hover:bg-[var(--ll-chip)]"
        />
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-[520px] flex-1 flex-col pb-10 sm:max-w-none sm:px-8">
        <section aria-labelledby="export-title" className="px-5 pb-8 pt-6 sm:px-0">
          <h1
            id="export-title"
            className="ledger-title ledger-reveal max-w-[12ch] text-[clamp(2.65rem,11.5vw,3.4rem)] font-medium leading-[0.98]"
            style={{ '--ledger-delay': '0.04s' } as React.CSSProperties}
          >
            Ekspor Data.
          </h1>
          <p
            className="ledger-reveal mt-4 max-w-[34ch] text-[15px] leading-[1.55] text-[var(--ll-muted)]"
            style={{ '--ledger-delay': '0.12s' } as React.CSSProperties}
          >
            Unduh data tagihan sesuai periode dan format yang kamu perlukan.
          </p>
          <p
            className="ledger-mono ledger-reveal mt-7 flex flex-wrap items-center gap-x-2 gap-y-1 text-[var(--ll-muted)]"
            style={{ '--ledger-delay': '0.2s' } as React.CSSProperties}
          >
            <span>Periode</span>
            <span aria-hidden="true" className="text-[var(--ll-line)]">/</span>
            <span>Status</span>
            <span aria-hidden="true" className="text-[var(--ll-line)]">/</span>
            <span>Format</span>
          </p>
        </section>

        <section className="ledger-sheet mt-auto rounded-t-[26px] px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-6 sm:px-8 md:my-4 md:rounded-[26px] md:pb-8">
          <div className="space-y-6">
            <p className="text-[13px] leading-5 text-[var(--ll-muted)]">
              Pilih periode dan status tagihan. Kolom dapat diatur untuk CSV/Excel; TXT memakai format ringkasan tetap.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="group">
                <span id="export-month-label" className="mb-2 block text-[13px] font-medium text-[var(--ll-ink)]">Bulan tagihan</span>
                <button
                  type="button"
                  aria-labelledby="export-month-label"
                  aria-haspopup="dialog"
                  onClick={() => setMonthPickerOpen(true)}
                  className="ledger-field flex items-center justify-between"
                >
                  {month === 'all' ? 'Semua Bulan' : month}
                  <span aria-hidden="true" className="text-xs text-[var(--ll-muted)]">Pilih</span>
                </button>
              </div>
              <div className="group">
                <label htmlFor="export-year" className="mb-2 block text-[13px] font-medium text-[var(--ll-ink)]">Tahun tagihan</label>
                <Select value={year} onValueChange={setYear}>
                  <SelectTrigger id="export-year" className="ledger-field flex h-14 w-full items-center justify-between border-0 px-4 text-left outline-none ring-0 focus:ring-0 focus:ring-offset-0">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border border-[var(--ll-line)] bg-[var(--ll-sheet)] text-[var(--ll-ink)] shadow-lg">
                    <SelectItem value="all">Semua Tahun</SelectItem>
                    {Array.from({ length: 5 }, (_, index) => 2026 + index).map((item) => (
                      <SelectItem key={item} value={String(item)} className="focus:bg-[var(--ll-field-active)] focus:text-[var(--ll-ink)]">{item}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="group sm:col-span-2">
                <label htmlFor="export-status" className="mb-2 block text-[13px] font-medium text-[var(--ll-ink)]">Status pembayaran</label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger id="export-status" className="ledger-field flex h-14 w-full items-center justify-between border-0 px-4 text-left outline-none ring-0 focus:ring-0 focus:ring-offset-0">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border border-[var(--ll-line)] bg-[var(--ll-sheet)] text-[var(--ll-ink)] shadow-lg">
                    <SelectItem value="all">Semua Status</SelectItem>
                    <SelectItem value="Belum Bayar">Belum Bayar + Nyicil</SelectItem>
                    <SelectItem value="Cash">Cash / Tunai</SelectItem>
                    <SelectItem value="TF">Transfer</SelectItem>
                    <SelectItem value="Lunas">Lunas</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {format !== 'txt' && (
              <div className="space-y-3">
                <p id="export-columns-label" className="text-[13px] font-medium text-[var(--ll-ink)]">Kolom yang diekspor</p>
                <div role="group" aria-labelledby="export-columns-label" className="grid gap-3 rounded-2xl bg-[var(--ll-field)] p-3 sm:grid-cols-2 lg:grid-cols-3">
                  {exportFields.map((field) => (
                    <label key={field.value} htmlFor={`export-column-${field.value}`} className="flex cursor-pointer items-center gap-2 text-[13px] text-[var(--ll-ink)]">
                      <Checkbox
                        id={`export-column-${field.value}`}
                        checked={columns.includes(field.value)}
                        onCheckedChange={(checked) => setColumns((current) => (
                          checked
                            ? [...current, field.value]
                            : current.filter((column) => column !== field.value)
                        ))}
                      />
                      {field.label}
                    </label>
                  ))}
                </div>
                {columns.length === 0 && <p role="alert" className="text-[13px] text-[var(--ll-error-ink)]">Pilih minimal satu kolom.</p>}
              </div>
            )}

            <div className="space-y-3">
              <p id="export-format-label" className="text-[13px] font-medium text-[var(--ll-ink)]">Format file</p>
              <div role="group" aria-labelledby="export-format-label" className="grid gap-2 sm:grid-cols-3">
                {formatOptions.map((option) => {
                  const Icon = option.icon;
                  const active = format === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setFormat(option.value)}
                      className={cn(
                        'flex h-12 items-center justify-center gap-2 rounded-xl text-[13px] font-medium transition-colors sm:justify-start sm:px-4',
                        active
                          ? 'bg-[var(--ll-cta)] text-[var(--ll-cta-ink)]'
                          : 'bg-[var(--ll-field)] text-[var(--ll-ink)] hover:bg-[var(--ll-field-active)]',
                      )}
                    >
                      <Icon aria-hidden="true" className="h-4 w-4" />
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {exportError && (
              <div role="alert" className="ledger-error flex items-start gap-2.5 rounded-xl bg-[var(--ll-error-bg)] px-3.5 py-3 text-sm leading-5 text-[var(--ll-error-ink)]">
                {exportError}
              </div>
            )}

            <div className="border-t border-[var(--ll-line)] pt-5">
              <button
                type="button"
                onClick={() => void handleExport()}
                disabled={(format !== 'txt' && !columns.length) || isExporting}
                aria-busy={isExporting}
                className="ledger-cta flex h-14 w-full items-center justify-center gap-2 rounded-full font-medium"
              >
                <Download aria-hidden="true" className="h-4 w-4" />
                {isExporting ? 'Menyiapkan…' : 'Unduh file'}
              </button>
              {isExporting && <span role="status" className="sr-only">Menyiapkan ekspor...</span>}
            </div>
          </div>
        </section>
      </main>

      <Dialog open={monthPickerOpen} onOpenChange={setMonthPickerOpen}>
        <DialogContent className="ledger-sheet rounded-[26px] border-0 p-6 md:max-w-sm">
          <DialogHeader>
            <DialogTitle className="ledger-mono text-[var(--ll-muted)]">Pilih Bulan Tagihan</DialogTitle>
            <DialogDescription className="text-[var(--ll-ink)]">Pilih satu bulan atau semua data.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              aria-pressed={month === 'all'}
              onClick={() => {
                setMonth('all');
                setMonthPickerOpen(false);
              }}
              className={cn(
                'flex h-12 items-center justify-center rounded-xl text-[13px] font-medium transition-colors',
                month === 'all'
                  ? 'bg-[var(--ll-cta)] text-[var(--ll-cta-ink)]'
                  : 'bg-[var(--ll-field)] text-[var(--ll-ink)] hover:bg-[var(--ll-field-active)]',
              )}
            >
              Semua
            </button>
            {months.map((item, index) => (
              <button
                key={item}
                type="button"
                aria-pressed={month === item}
                onClick={() => {
                  setMonth(item);
                  setMonthPickerOpen(false);
                }}
                className={cn(
                  'flex h-12 items-center justify-center rounded-xl text-[13px] font-medium transition-colors',
                  month === item
                    ? 'bg-[var(--ll-cta)] text-[var(--ll-cta-ink)]'
                    : 'bg-[var(--ll-field)] text-[var(--ll-ink)] hover:bg-[var(--ll-field-active)]',
                )}
              >
                {monthShortNames[index]}
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
