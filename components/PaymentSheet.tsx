'use client';

import type { FormEvent, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/responsive-dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { formatAmountInput, formatRupiah } from '@/lib/utils';

const QUICK_AMOUNTS = [150000, 200000, 250000, 300000];

interface PaymentSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  description: ReactNode;
  summary: number | null;
  summaryLoading?: boolean;
  amount: string;
  onAmountChange: (value: string) => void;
  method: 'Cash' | 'TF';
  onMethodChange: (value: 'Cash' | 'TF') => void;
  note: string;
  onNoteChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  saving: boolean;
  submitDisabled?: boolean;
  footerNotice?: ReactNode;
}

export default function PaymentSheet({
  open,
  onOpenChange,
  description,
  summary,
  summaryLoading = false,
  amount,
  onAmountChange,
  method,
  onMethodChange,
  note,
  onNoteChange,
  onSubmit,
  saving,
  submitDisabled = false,
  footerNotice,
}: PaymentSheetProps) {
  const amountValue = Number(amount.replace(/\D/g, ''));
  const amountError = summary !== null && amountValue > summary
    ? `Nominal melebihi sisa tagihan ${formatRupiah(summary)}.`
    : null;
  const summaryUnavailable = summaryLoading || summary === null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="ledger-sheet rounded-sheet border-0 p-6 md:max-h-[85dvh] md:max-w-lg md:overflow-y-auto"
        onOpenAutoFocus={(event) => {
          if (window.matchMedia('(max-width: 767px)').matches) event.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle className="ledger-mono text-[var(--ll-muted)]">Catat Pembayaran</DialogTitle>
          <DialogDescription className="text-[var(--ll-ink)]">{description}</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-[var(--ll-field)] px-4 py-3">
            <div className="min-w-0">
              <p className="text-xs text-[var(--ll-muted)]">Sisa tagihan</p>
              <p className="mt-1 text-base font-semibold tabular-nums text-[var(--ll-ink)]">
                {summaryLoading ? 'Memuat...' : summary === null ? 'Tidak tersedia' : formatRupiah(summary)}
              </p>
            </div>
            <button
              type="button"
              className="inline-flex min-h-11 items-center rounded-full border border-[var(--ll-line)] px-3.5 text-xs font-medium text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-chip)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] disabled:pointer-events-none disabled:opacity-50"
              disabled={summaryUnavailable || (summary ?? 0) <= 0}
              onClick={() => summary !== null && onAmountChange(String(summary))}
            >
              Isi sisa
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_180px] sm:items-end">
            <div className="min-w-0 space-y-2">
              <Label htmlFor="payment-amount" className="text-label font-medium text-[var(--ll-ink)]">Nominal diterima</Label>
              <input
                id="payment-amount"
                inputMode="numeric"
                autoComplete="off"
                enterKeyHint="done"
                aria-invalid={Boolean(amountError)}
                aria-describedby={amountError ? 'payment-amount-error' : undefined}
                className="ledger-field tabular-nums"
                value={formatAmountInput(amount)}
                onChange={(event) => onAmountChange(event.target.value.replace(/\D/g, ''))}
                placeholder="Masukkan nominal"
                required
              />
              {amountError && (
                <p id="payment-amount-error" role="alert" className="text-xs font-medium text-[var(--ll-error-ink)]">
                  {amountError}
                </p>
              )}
            </div>
            <div className="min-w-0 space-y-2">
              <Label htmlFor="payment-method" className="text-label font-medium text-[var(--ll-ink)]">Metode pembayaran</Label>
              <div className="grid grid-cols-2 gap-2 md:hidden" role="group" aria-label="Metode pembayaran">
                {([{ value: 'Cash', label: 'Tunai' }, { value: 'TF', label: 'Transfer' }] as const).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={method === option.value}
                    onClick={() => onMethodChange(option.value)}
                    className={method === option.value
                      ? 'ledger-cta h-14 rounded-full text-label font-medium'
                      : 'h-14 rounded-full border border-[var(--ll-line)] text-label font-medium text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-chip)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]'}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <div className="hidden md:block">
                <Select value={method} onValueChange={(value) => onMethodChange(value as 'Cash' | 'TF')}>
                  <SelectTrigger id="payment-method" className="h-14 w-full rounded-field border-[var(--ll-line)] bg-[var(--ll-field)] text-base text-[var(--ll-ink)] shadow-none focus:ring-2 focus:ring-[var(--ll-accent)] focus:ring-offset-0"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Cash">Tunai</SelectItem>
                    <SelectItem value="TF">Transfer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-label font-medium text-[var(--ll-ink)]">Nominal cepat</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {QUICK_AMOUNTS.map((quickAmount) => (
                <button
                  key={quickAmount}
                  type="button"
                  className="inline-flex h-11 items-center justify-center whitespace-nowrap rounded-full border border-[var(--ll-line)] px-2 text-xs text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-chip)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] disabled:pointer-events-none disabled:opacity-50 sm:text-sm"
                  disabled={summaryUnavailable || (summary ?? 0) < quickAmount}
                  onClick={() => onAmountChange(String(quickAmount))}
                >
                  {formatRupiah(quickAmount)}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="payment-note" className="text-label font-medium text-[var(--ll-ink)]">Catatan</Label>
            <Textarea id="payment-note" className="ledger-field ledger-textarea" value={note} onChange={(event) => onNoteChange(event.target.value)} placeholder="Catatan pembayaran (opsional)" maxLength={500} rows={2} />
          </div>
          {footerNotice}
          <DialogFooter className="sticky bottom-0 z-10 -mx-6 mt-2 grid-cols-2 items-center justify-end gap-2 border-t border-[var(--ll-line)] bg-[var(--ll-sheet)] px-6 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:space-x-0 md:static md:m-0 md:border-0 md:bg-transparent md:p-0">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              disabled={saving}
              className="h-12 flex-1 rounded-full border border-[var(--ll-line)] bg-transparent px-5 text-label font-medium text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-chip)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] sm:flex-none"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving || submitDisabled || amountValue <= 0 || Boolean(amountError)}
              aria-busy={saving}
              className="ledger-cta flex h-12 flex-1 items-center justify-center rounded-full px-5 text-label font-medium sm:flex-none"
            >
              {saving ? <><Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />Menyimpan...</> : 'Simpan'}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
