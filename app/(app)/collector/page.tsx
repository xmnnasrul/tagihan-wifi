'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { BadgeCheck, CalendarDays, Check, ChevronDown, Eye, EyeOff, Loader2, MapPin, Phone, Search, Users, WalletCards, X } from 'lucide-react';
import { toast } from 'sonner';
import { Checkbox } from '@/components/ui/checkbox';
import { DatePicker } from '@/components/ui/date-picker';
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
import { useCurrentUser, useCurrentUserLoading } from '@/components/CurrentUserProvider';
import PageSkeleton from '@/components/PageSkeleton';
import { getBillingOutstandingAmount, getBillingTotalDue } from '@/lib/billing-amounts';
import { MONTH_NAMES as months, MONTHS_SHORT as monthShortNames, getMonthPeriodIndex } from '@/lib/months';
import { invalidateApiCache } from '@/lib/api-cache.mjs';
import { formatAmountInput, formatRupiah } from '@/lib/utils';
import LedgerPage, { LedgerPageIntro } from '@/components/LedgerPage';

interface Package {
  name: string;
  price: number;
  speed?: string;
}

interface Customer {
  _id: string;
  name: string;
  address: string;
  phone?: string;
  packageId: Package | null;
}

interface Billing {
  _id: string;
  customerId: string;
  month: string;
  year: number;
  totalDue: number;
  paidAmount: number;
  packagePrice: number;
  carriedAmount: number;
  installmentAmount: number;
  status: 'TF' | 'Cash' | 'Nyicil' | 'Lunas' | 'Belum Bayar';
}

interface Visit {
  customerId: string;
  collectorUsername: string;
  visitedAt: string | null;
}

interface CollectionTransaction {
  id: string;
  customerName: string;
  month: string;
  year: number;
  amount: number;
  method: 'Cash' | 'TF' | null;
  status: string;
  collectorUsername: string;
  addedAt: string;
  note: string;
}

interface DailyCollectionSummary {
  date: string;
  totalAmount: number;
  cashAmount: number;
  transferAmount: number;
  installmentAmount: number;
  unclassifiedAmount: number;
  transactionCount: number;
  transactions: CollectionTransaction[];
}

interface PaymentReceipt {
  amount: number;
  addedAt: string;
  addedBy: string;
  status: string;
  method: 'Cash' | 'TF' | null;
  note: string;
  customerName: string;
  month: string;
  year: number;
}

function getCurrentJakartaPeriod() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(new Date());
  return {
    month: months[Number(parts.find((part) => part.type === 'month')?.value) - 1],
    year: Number(parts.find((part) => part.type === 'year')?.value),
  };
}

function getJakartaDate(value: string | Date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(value));
  return `${parts.find((part) => part.type === 'year')?.value}-${parts.find((part) => part.type === 'month')?.value}-${parts.find((part) => part.type === 'day')?.value}`;
}

function getCurrentJakartaDate() {
  return getJakartaDate();
}

export default function CollectorPage() {
  const router = useRouter();
  const currentUser = useCurrentUser();
  const currentUserLoading = useCurrentUserLoading();
  const canUseCollectorPage = currentUser?.roles.some((role) => role === 'admin' || role === 'superadmin') ?? false;
  const initialPeriod = getCurrentJakartaPeriod();
  const [month, setMonth] = useState(initialPeriod.month);
  const [year, setYear] = useState(String(initialPeriod.year));
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [billings, setBillings] = useState<Billing[]>([]);
  const [visits, setVisits] = useState<Record<string, Visit>>({});
  const [dailySummary, setDailySummary] = useState<DailyCollectionSummary | null>(null);
  const [dailySummaryLoading, setDailySummaryLoading] = useState(true);
  const [dailySummaryDate, setDailySummaryDate] = useState(getCurrentJakartaDate);
  const [setoranDates, setSetoranDates] = useState<Set<string>>(new Set());
  const fetchedSetoranMonthsRef = useRef<Set<string>>(new Set());
  const [dailyBreakdownOpen, setDailyBreakdownOpen] = useState(false);
  const [showTransactionHistory, setShowTransactionHistory] = useState(false);
  const [search, setSearch] = useState('');
  const [visitFilter, setVisitFilter] = useState('all');
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [savingVisitIds, setSavingVisitIds] = useState<string[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentSummary, setPaymentSummary] = useState<number | null>(null);
  const [loadingPaymentSummary, setLoadingPaymentSummary] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'TF'>('Cash');
  const [paymentNote, setPaymentNote] = useState('');
  const [savingPayment, setSavingPayment] = useState(false);
  const requestIdRef = useRef(0);
  const paymentSummaryRequestRef = useRef(0);
  const pendingVisitRequestsRef = useRef<Set<Promise<Visit>>>(new Set());
  const paymentSubmissionRef = useRef(false);
  const [selectedTransactionIds, setSelectedTransactionIds] = useState<Set<string>>(new Set());
  const selectionStorageKey = `setoran-pilihan-${dailySummaryDate}`;
  const prefersReducedMotion = useReducedMotion();
  const normalizedSearch = search.trim().toLocaleLowerCase('id-ID');

  useEffect(() => {
    if (currentUser && !currentUser.roles.some((role) => role === 'admin' || role === 'superadmin')) router.replace('/dashboard');
  }, [currentUser, router]);

  const loadData = useCallback(async (searchTerm: string, options: { silent?: boolean } = {}) => {
    const requestId = ++requestIdRef.current;
    if (!searchTerm.trim()) {
      setCustomers([]);
      setBillings([]);
      setVisits({});
      setLoading(false);
      return;
    }

    if (!options.silent) setLoading(true);
    try {
      const period = new URLSearchParams({ month, year });
      const [customerResponse, billingResponse, visitResponse] = await Promise.all([
        fetch(`/api/customers?search=${encodeURIComponent(searchTerm)}&searchFields=name,address`),
        fetch(`/api/billings?${period.toString()}`),
        fetch(`/api/collection-visits?${period.toString()}`),
      ]);
      const [customerData, billingData, visitData] = await Promise.all([
        customerResponse.json(), billingResponse.json(), visitResponse.json(),
      ]);
      if (!customerResponse.ok) throw new Error(customerData.error || 'Gagal mengambil data pelanggan');
      if (!billingResponse.ok) throw new Error(billingData.error || 'Gagal mengambil data tagihan');
      if (!visitResponse.ok) throw new Error(visitData.error || 'Gagal mengambil status kunjungan');

      if (requestId !== requestIdRef.current) return;
      setCustomers(Array.isArray(customerData) ? customerData : []);
      setBillings(Array.isArray(billingData) ? billingData : []);
      setVisits(Object.fromEntries((Array.isArray(visitData) ? visitData : []).map((visit: Visit) => [visit.customerId, visit])));
    } catch (error) {
      if (requestId === requestIdRef.current) {
        toast.error(error instanceof Error ? error.message : 'Gagal memuat data collector');
      }
    } finally {
      if (!options.silent && requestId === requestIdRef.current) setLoading(false);
    }
  }, [month, year]);

  const loadDailySummary = useCallback(async (options: { silent?: boolean } = {}) => {
    if (!canUseCollectorPage) return;
    if (!options.silent) setDailySummaryLoading(true);
    try {
      const response = await fetch(`/api/collector/summary?date=${encodeURIComponent(dailySummaryDate)}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal mengambil rekap setoran');
      setDailySummary(data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal mengambil rekap setoran');
    } finally {
      if (!options.silent) setDailySummaryLoading(false);
    }
  }, [canUseCollectorPage, dailySummaryDate]);

  useEffect(() => {
    const timeout = window.setTimeout(() => void loadData(normalizedSearch), normalizedSearch ? 250 : 0);
    return () => window.clearTimeout(timeout);
  }, [loadData, normalizedSearch]);

  useEffect(() => {
    void loadDailySummary();
  }, [loadDailySummary]);

  useEffect(() => {
    try {
      const stored = JSON.parse(window.localStorage.getItem(selectionStorageKey) || '[]') as unknown;
      setSelectedTransactionIds(new Set(Array.isArray(stored) ? stored.filter((id): id is string => typeof id === 'string') : []));
    } catch {
      setSelectedTransactionIds(new Set());
    }
  }, [selectionStorageKey]);

  const loadSetoranDates = useCallback((year: number, month: number) => {
    const key = `${year}-${String(month).padStart(2, '0')}`;
    if (fetchedSetoranMonthsRef.current.has(key)) return;
    fetchedSetoranMonthsRef.current.add(key);
    fetch(`/api/collector/dates?month=${key}`)
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error('Gagal memuat tanggal setoran'))))
      .then((data: { dates: string[] }) => {
        setSetoranDates((current) => new Set([...current, ...data.dates]));
      })
      .catch(() => {
        fetchedSetoranMonthsRef.current.delete(key);
      });
  }, []);

  const billingByCustomer = useMemo(() => new Map(billings.map((billing) => [billing.customerId, billing])), [billings]);
  const isSelectedDateToday = dailySummaryDate === getCurrentJakartaDate();
  const selectedCashTotal = useMemo(
    () => (dailySummary?.transactions || [])
      .filter((transaction) => selectedTransactionIds.has(transaction.id) && transaction.method === 'Cash')
      .reduce((total, transaction) => total + transaction.amount, 0),
    [dailySummary, selectedTransactionIds],
  );
  const selectedCashCount = useMemo(
    () => (dailySummary?.transactions || [])
      .filter((transaction) => selectedTransactionIds.has(transaction.id) && transaction.method === 'Cash').length,
    [dailySummary, selectedTransactionIds],
  );

  const toggleTransactionSelection = (id: string) => {
    setSelectedTransactionIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        window.localStorage.setItem(`setoran-pilihan-${dailySummaryDate}`, JSON.stringify([...next]));
      } catch {
      }
      return next;
    });
  };

  const clearTransactionSelection = () => {
    setSelectedTransactionIds(new Set());
    try {
      window.localStorage.removeItem(`setoran-pilihan-${dailySummaryDate}`);
    } catch {
    }
  };

  const visitedCount = customers.filter((customer) => Boolean(visits[customer._id]?.visitedAt)).length;
  const visibleCustomers = normalizedSearch
    ? customers.filter((customer) => {
        const matchesSearch = `${customer.name} ${customer.address || ''}`
          .toLocaleLowerCase('id-ID').includes(normalizedSearch);
        const isVisited = Boolean(visits[customer._id]?.visitedAt);
        return matchesSearch && (visitFilter === 'all' || (visitFilter === 'visited' ? isVisited : !isVisited));
      })
    : [];

  const handleVisitToggle = async (customer: Customer, visited: boolean) => {
    if (paymentSubmissionRef.current) return;

    setSavingVisitIds((current) => current.includes(customer._id) ? current : [...current, customer._id]);
    const request = (async () => {
      const response = await fetch('/api/collection-visits', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerId: customer._id, month, year: Number(year), visited }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal menyimpan kunjungan');
      return data as Visit;
    })();
    pendingVisitRequestsRef.current.add(request);
    try {
      const data = await request;
      setVisits((current) => ({ ...current, [customer._id]: data }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal menyimpan kunjungan');
    } finally {
      pendingVisitRequestsRef.current.delete(request);
      setSavingVisitIds((current) => current.filter((id) => id !== customer._id));
    }
  };

  const openPaymentDialog = async (customer: Customer) => {
    const requestId = ++paymentSummaryRequestRef.current;
    setSelectedCustomer(customer);
    setPaymentSummary(null);
    setLoadingPaymentSummary(true);
    setPaymentAmount('');
    setPaymentMethod('Cash');
    setPaymentNote('');

    try {
      const response = await fetch(`/api/billings?customerId=${encodeURIComponent(customer._id)}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal mengambil riwayat tagihan');

      const history = Array.isArray(data) ? data as Billing[] : [];
      const targetPeriod = getMonthPeriodIndex(month, Number(year));
      const currentBilling = history.find((billing) => billing.month === month && billing.year === Number(year));
      const previousOutstanding = history
        .filter((billing) => getMonthPeriodIndex(billing.month, billing.year) < targetPeriod)
        .reduce((total, billing) => total + getBillingOutstandingAmount(billing), 0);
      const currentOutstanding = currentBilling
        ? getBillingOutstandingAmount(currentBilling)
        : customer.packageId?.price || 0;

      if (requestId === paymentSummaryRequestRef.current) {
        setPaymentSummary(previousOutstanding + currentOutstanding);
      }
    } catch (error) {
      if (requestId === paymentSummaryRequestRef.current) {
        toast.error(error instanceof Error ? error.message : 'Gagal mengambil riwayat tagihan');
      }
    } finally {
      if (requestId === paymentSummaryRequestRef.current) setLoadingPaymentSummary(false);
    }
  };

  const paymentAmountValue = Number(paymentAmount.replace(/\D/g, ''));
  const paymentAmountError = paymentSummary !== null && paymentAmountValue > paymentSummary
    ? `Nominal melebihi sisa tagihan ${formatRupiah(paymentSummary)}.`
    : null;

  const handlePaymentSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedCustomer || paymentSubmissionRef.current) return;
    const amount = paymentAmountValue;
    if (amount <= 0) {
      toast.error('Nominal pembayaran harus lebih dari 0');
      return;
    }
    if (paymentSummary !== null && amount > paymentSummary) {
      toast.error(`Nominal tidak boleh melebihi sisa tagihan ${formatRupiah(paymentSummary)}.`);
      return;
    }

    paymentSubmissionRef.current = true;
    setSavingPayment(true);
    try {
      while (pendingVisitRequestsRef.current.size > 0) {
        const visitResults = await Promise.allSettled([...pendingVisitRequestsRef.current]);
        if (visitResults.some((result) => result.status === 'rejected')) {
          throw new Error('Status kunjungan gagal disimpan. Coba tandai ulang sebelum mencatat pembayaran.');
        }
      }

      const response = await fetch('/api/billings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: selectedCustomer._id,
          month,
          year: Number(year),
          status: paymentMethod,
          method: paymentMethod,
          paidAmount: amount,
          note: paymentNote,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal mencatat pembayaran');
      invalidateApiCache(['/api/billings', '/api/stats', '/api/arrears']);
      fetchedSetoranMonthsRef.current.clear();
      setSetoranDates(new Set());

      const allocationUpdates = Array.isArray(data.allocationUpdates)
        ? data.allocationUpdates as Billing[]
        : [];
      const currentPeriodUpdates = allocationUpdates.filter(
        (billing) => billing.month === month && billing.year === Number(year),
      );
      if (currentPeriodUpdates.length > 0) {
        setBillings((current) => {
          const updatedByCustomer = new Map(current.map((billing) => [billing.customerId, billing]));
          currentPeriodUpdates.forEach((billing) => updatedByCustomer.set(billing.customerId, billing));
          return Array.from(updatedByCustomer.values());
        });
      }

      const receipt = data.paymentReceipt as PaymentReceipt | null;
      if (receipt) {
        const receiptDate = getJakartaDate(receipt.addedAt);
        setDailySummary((current) => {
          if (!current || current.date !== receiptDate) return current;
          const transaction: CollectionTransaction = {
            id: `${selectedCustomer._id}-${new Date(receipt.addedAt).getTime()}`,
            customerName: receipt.customerName,
            month: receipt.month,
            year: receipt.year,
            amount: receipt.amount,
            method: receipt.method,
            status: receipt.status,
            collectorUsername: receipt.addedBy,
            addedAt: receipt.addedAt,
            note: receipt.note,
          };
          const isInstallment = receipt.status === 'Nyicil';
          return {
            ...current,
            totalAmount: current.totalAmount + receipt.amount,
            cashAmount: current.cashAmount + (!isInstallment && receipt.method === 'Cash' ? receipt.amount : 0),
            transferAmount: current.transferAmount + (!isInstallment && receipt.method === 'TF' ? receipt.amount : 0),
            installmentAmount: current.installmentAmount + (isInstallment ? receipt.amount : 0),
            unclassifiedAmount: current.unclassifiedAmount + (!isInstallment && !receipt.method ? receipt.amount : 0),
            transactionCount: current.transactionCount + 1,
            transactions: [transaction, ...current.transactions],
          };
        });
      }

      toast.success(`Pembayaran ${selectedCustomer.name} berhasil dicatat`);
      setSelectedCustomer(null);
      void loadData(normalizedSearch, { silent: true });
      void loadDailySummary({ silent: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal mencatat pembayaran');
    } finally {
      paymentSubmissionRef.current = false;
      setSavingPayment(false);
    }
  };

  if (currentUserLoading) return <PageSkeleton />;
  if (!canUseCollectorPage) return null;

  return (
    <LedgerPage
      header={
        <p className="ledger-mono flex items-center gap-2 text-[var(--ll-ink)]">
          <WalletCards aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.2} />
          Setoran & Kunjungan
        </p>
      }
    >
      <LedgerPageIntro
        id="collector-title"
        title="Setoran & Kunjungan."
        description="Cari pelanggan, tandai kunjungan, dan catat pembayaran dalam satu halaman."
        breadcrumb={['Kunjungan', 'Setoran', 'Pembayaran']}
      />

        <section className="ledger-sheet mt-auto rounded-t-sheet px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-6 sm:px-8 md:my-4 md:rounded-sheet md:pb-8">
          <div className="mx-auto w-full max-w-5xl space-y-6">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
              <div className="flex min-w-0 items-center gap-2 rounded-card border border-[var(--ll-line)] bg-[var(--ll-field)] p-3 sm:gap-3 sm:p-4">
                <Users aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--ll-accent)] sm:h-5 sm:w-5" />
                <div className="min-w-0">
                  <p className="text-xs text-[var(--ll-muted)]">Pelanggan ditemukan</p>
                  <p className="font-semibold tabular-nums text-[var(--ll-ink)]">{loading ? '...' : customers.length}</p>
                </div>
              </div>
              <div className="flex min-w-0 items-center gap-2 rounded-card border border-[var(--ll-line)] bg-[var(--ll-field)] p-3 sm:gap-3 sm:p-4">
                <BadgeCheck aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--ll-accent)] sm:h-5 sm:w-5" />
                <div className="min-w-0">
                  <p className="text-xs text-[var(--ll-muted)]">Sudah dikunjungi</p>
                  <p className="font-semibold tabular-nums text-[var(--ll-ink)]">{loading ? '...' : `${visitedCount} / ${customers.length}`}</p>
                </div>
              </div>
              <div className="col-span-2 flex min-w-0 items-center gap-2 rounded-card border border-[var(--ll-line)] bg-[var(--ll-field)] p-3 sm:col-span-1 sm:gap-3 sm:p-4">
                <CalendarDays aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--ll-muted)] sm:h-5 sm:w-5" />
                <div className="min-w-0">
                  <p className="text-xs text-[var(--ll-muted)]">Periode</p>
                  <p className="truncate font-semibold text-[var(--ll-ink)]">{month} {year}</p>
                </div>
              </div>
            </div>

      <section className="space-y-4 rounded-panel border border-[var(--ll-line)] bg-[var(--ll-field)] p-4 sm:p-5" aria-labelledby="daily-collection-title">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="daily-collection-title" className="text-lg font-medium text-[var(--ll-ink)]">{isSelectedDateToday ? 'Setoran Hari Ini' : 'Setoran Harian'}</h2>
            <p className="text-sm text-[var(--ll-muted)]">{dailySummary ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' }).format(new Date(`${dailySummary.date}T12:00:00+07:00`)) : 'Rekap transaksi pembayaran'}</p>
          </div>
          <div className="grid min-w-0 grid-cols-1 gap-3 sm:w-auto sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end sm:gap-5">
            <div className="min-w-0">
              <DatePicker
                value={dailySummaryDate}
                onChange={(value) => setDailySummaryDate(value || getCurrentJakartaDate())}
                ariaLabel="Pilih tanggal setoran"
                markedDates={setoranDates}
                onMonthChange={loadSetoranDates}
                className="ledger-field-sm w-full ring-1 ring-inset ring-[var(--ll-line)] sm:w-48"
              />
            </div>
            <div className="flex items-end justify-between gap-3 sm:flex-col sm:items-end sm:justify-end">
              <button
                type="button"
                className="flex min-h-11 max-w-full items-center whitespace-nowrap p-0 text-base font-semibold tabular-nums text-[var(--ll-accent)] min-[60rem]:min-h-0 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] disabled:opacity-60 sm:text-lg"
                aria-label="Lihat rincian setoran berdasarkan jenis pembayaran"
                aria-expanded={dailyBreakdownOpen}
                onClick={() => setDailyBreakdownOpen(true)}
                disabled={dailySummaryLoading}
              >
                {dailySummaryLoading ? 'Memuat...' : formatRupiah(dailySummary?.totalAmount || 0)}
                <ChevronDown aria-hidden="true" className="ml-1 h-4 w-4" />
              </button>
              <p className="shrink-0 text-xs text-[var(--ll-muted)]">Total · {dailySummaryLoading ? '...' : `${dailySummary?.transactionCount || 0} transaksi`}</p>
            </div>
          </div>
        </div>
        <Dialog open={dailyBreakdownOpen} onOpenChange={setDailyBreakdownOpen}>
          <DialogContent className="ledger-sheet rounded-sheet border-0 p-6 md:max-w-sm">
            <DialogHeader>
              <DialogTitle className="ledger-mono text-[var(--ll-muted)]">Rincian Setoran Harian</DialogTitle>
              <DialogDescription className="text-[var(--ll-ink)]">
                {dailySummary ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' }).format(new Date(`${dailySummary.date}T12:00:00+07:00`)) : 'Tanggal terpilih'}
              </DialogDescription>
            </DialogHeader>
            <dl className="space-y-3">
              <div className="flex items-center justify-between gap-4 border-b border-[var(--ll-line)] pb-3">
                <dt className="text-sm text-[var(--ll-muted)]">Cash / Tunai</dt>
                <dd className="text-base font-semibold tabular-nums text-[var(--ll-ink)]">{formatRupiah(dailySummary?.cashAmount || 0)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-[var(--ll-line)] pb-3">
                <dt className="text-sm text-[var(--ll-muted)]">Transfer / TF</dt>
                <dd className="text-base font-semibold tabular-nums text-[var(--ll-ink)]">{formatRupiah(dailySummary?.transferAmount || 0)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-sm text-[var(--ll-muted)]">Nyicil</dt>
                <dd className="text-base font-semibold tabular-nums text-[var(--ll-ink)]">{formatRupiah(dailySummary?.installmentAmount || 0)}</dd>
              </div>
            </dl>
          </DialogContent>
        </Dialog>
        {!dailySummaryLoading && (dailySummary?.unclassifiedAmount || 0) > 0 && (
          <p className="text-xs text-[var(--ll-muted)]">{formatRupiah(dailySummary?.unclassifiedAmount || 0)} belum memiliki catatan metode pembayaran.</p>
        )}
        <div className="space-y-3 border-t border-[var(--ll-line)] pt-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-medium text-[var(--ll-ink)]">Riwayat Transaksi</h3>
              <p className="text-xs text-[var(--ll-muted)]">{dailySummaryLoading ? 'Memuat...' : `${dailySummary?.transactionCount || 0} transaksi · ${isSelectedDateToday ? 'hari ini' : 'tanggal terpilih'}`}</p>
            </div>
            <button
              type="button"
              onClick={() => setShowTransactionHistory((visible) => !visible)}
              aria-expanded={showTransactionHistory}
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-[var(--ll-line)] px-3.5 text-xs font-medium text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-chip)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] min-[60rem]:min-h-10"
            >
              {showTransactionHistory ? <><span key="eye-off" className="ledger-icon-swap inline-flex"><EyeOff aria-hidden="true" className="h-3.5 w-3.5" /></span>Sembunyikan</> : <><span key="eye" className="ledger-icon-swap inline-flex"><Eye aria-hidden="true" className="h-3.5 w-3.5" /></span>Tampilkan</>}
            </button>
          </div>
          {showTransactionHistory && (dailySummaryLoading ? (
            <div className="flex min-h-16 items-center justify-center rounded-card border border-[var(--ll-line)] text-sm text-[var(--ll-muted)]"><Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />Memuat transaksi...</div>
          ) : dailySummary?.transactions.length ? (
            <div className="divide-y divide-[var(--ll-line)] overflow-hidden rounded-card border border-[var(--ll-line)]">
              {dailySummary.transactions.map((transaction) => {
                const isCash = transaction.method === 'Cash';
                const isSelected = isCash && selectedTransactionIds.has(transaction.id);
                return (
                  <button
                    key={transaction.id}
                    type="button"
                    disabled={!isCash}
                    aria-pressed={isSelected}
                    aria-label={isCash ? `${isSelected ? 'Batalkan pilihan' : 'Pilih'} setoran ${transaction.customerName} ${formatRupiah(transaction.amount)}` : `${transaction.customerName} dibayar transfer, tidak masuk hitungan cash`}
                    onClick={() => toggleTransactionSelection(transaction.id)}
                    className={`flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors sm:flex-row sm:items-center sm:justify-between sm:gap-4 ${isCash ? 'cursor-pointer hover:bg-[var(--ll-chip)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ll-accent)]' : 'cursor-default'} ${isSelected ? 'bg-[hsl(var(--status-positive)/0.08)]' : ''}`}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border transition-colors ${isSelected ? 'border-[var(--ll-cta)] bg-[var(--ll-cta)] text-[var(--ll-cta-ink)]' : 'border-[var(--ll-line)] bg-transparent'} ${!isCash ? 'opacity-40' : ''}`}
                      >
                        <AnimatePresence initial={false}>
                          {isSelected && (
                            <motion.span
                              initial={prefersReducedMotion ? false : { scale: 0.4, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              exit={prefersReducedMotion ? { opacity: 0 } : { scale: 0.4, opacity: 0 }}
                              transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                              className="inline-flex"
                            >
                              <Check className="h-3.5 w-3.5" strokeWidth={3} />
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-[var(--ll-ink)]">{transaction.customerName}</span>
                        <span className="block text-xs text-[var(--ll-muted)]">
                          {transaction.month} {transaction.year} · {transaction.status} · {transaction.collectorUsername} · {new Intl.DateTimeFormat('id-ID', { timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(new Date(transaction.addedAt))}
                        </span>
                      </span>
                    </span>
                    <span className={`shrink-0 font-semibold tabular-nums ${isCash ? 'text-[var(--ll-accent)]' : 'text-[var(--ll-muted)]'}`}>{formatRupiah(transaction.amount)}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="rounded-card border border-dashed border-[var(--ll-line)] px-4 py-5 text-sm text-[var(--ll-muted)]">{isSelectedDateToday ? 'Belum ada pembayaran yang dicatat hari ini.' : 'Tidak ada pembayaran yang dicatat pada tanggal ini.'}</div>
          ))}
          <AnimatePresence initial={false}>
            {selectedCashCount > 0 && (
              <motion.div
                initial={prefersReducedMotion ? false : { height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden"
              >
                <div
                  role="status"
                  aria-live="polite"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-[var(--ll-line)] bg-[var(--ll-chip)] px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-[var(--ll-muted)]">{selectedCashCount} transaksi cash dipilih</p>
                    <motion.p
                      key={selectedCashTotal}
                      initial={prefersReducedMotion ? false : { y: 6, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="text-lg font-semibold tabular-nums text-[var(--ll-accent)]"
                    >
                      {formatRupiah(selectedCashTotal)}
                    </motion.p>
                  </div>
                  <button
                    type="button"
                    onClick={clearTransactionSelection}
                    className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border border-[var(--ll-line)] bg-[var(--ll-field)] px-3.5 text-xs font-medium text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-field-active)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
                  >
                    <X aria-hidden="true" className="h-3.5 w-3.5" />
                    Kosongkan
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      <section className="space-y-4" aria-label="Cari dan kelola pelanggan">
        <div className="space-y-3">
          <div className="group">
            <label htmlFor="collector-search" className="mb-2 block text-label font-medium text-[var(--ll-ink)] transition-colors group-focus-within:text-[var(--ll-accent)]">Cari pelanggan</label>
            <div className="relative min-w-0">
              <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ll-placeholder)]" />
              <input
                id="collector-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari nama atau alamat"
                className="ledger-field ledger-field-with-icon"
                aria-label="Cari pelanggan berdasarkan nama atau alamat"
                autoComplete="off"
              />
            </div>
          </div>
          <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
            <Select value={visitFilter} onValueChange={setVisitFilter}>
              <SelectTrigger className="col-span-2 h-11 min-w-0 rounded-field border-[var(--ll-line)] bg-[var(--ll-field)] text-[var(--ll-ink)] shadow-none focus:ring-2 focus:ring-[var(--ll-accent)] focus:ring-offset-0 sm:col-span-1" aria-label="Filter status kunjungan">
                <SelectValue>{visitFilter === 'all' ? 'Semua kunjungan' : visitFilter === 'visited' ? 'Sudah dikunjungi' : 'Belum dikunjungi'}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua kunjungan</SelectItem>
                <SelectItem value="pending">Belum dikunjungi</SelectItem>
                <SelectItem value="visited">Sudah dikunjungi</SelectItem>
              </SelectContent>
            </Select>
            <button
              type="button"
              className="inline-flex h-11 min-w-0 w-full items-center justify-between rounded-card border border-[var(--ll-line)] bg-[var(--ll-field)] px-3 text-sm text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-field-active)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
              aria-label="Pilih bulan periode kunjungan"
              onClick={() => setMonthPickerOpen(true)}
            >
              <span className="truncate">{month}</span>
              <ChevronDown aria-hidden="true" className="ml-1 h-4 w-4 shrink-0 text-[var(--ll-muted)]" />
            </button>
            <Select value={year} onValueChange={setYear}>
              <SelectTrigger className="h-11 min-w-0 w-full rounded-field border-[var(--ll-line)] bg-[var(--ll-field)] text-[var(--ll-ink)] shadow-none focus:ring-2 focus:ring-[var(--ll-accent)] focus:ring-offset-0" aria-label="Periode tahun"><SelectValue>{year}</SelectValue></SelectTrigger>
              <SelectContent>{Array.from({ length: 5 }, (_, index) => 2026 + index).map((item) => <SelectItem key={item} value={String(item)}>{item}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>

        {!normalizedSearch ? (
          <div className="rounded-panel border border-dashed border-[var(--ll-line)] px-4 py-10 text-center sm:px-6 sm:py-12">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-field bg-[var(--ll-chip)] text-[var(--ll-accent)]">
              <Search aria-hidden="true" className="h-5 w-5" />
            </div>
            <p className="mt-3 font-medium text-[var(--ll-ink)]">Cari pelanggan untuk mulai</p>
            <p className="mt-1 text-sm text-[var(--ll-muted)]">Masukkan nama atau alamat pelanggan.</p>
          </div>
        ) : loading ? (
          <div role="status" className="flex min-h-48 items-center justify-center text-[var(--ll-muted)]"><Loader2 aria-hidden="true" className="mr-2 h-5 w-5 animate-spin" />Mencari pelanggan...</div>
        ) : visibleCustomers.length === 0 ? (
          <div className="rounded-panel border border-dashed border-[var(--ll-line)] px-4 py-10 text-center sm:px-6 sm:py-12">
            <p className="font-medium text-[var(--ll-ink)]">Tidak ada pelanggan yang cocok</p>
            <p className="mt-1 text-sm text-[var(--ll-muted)]">Ubah pencarian atau filter kunjungan.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {visibleCustomers.map((customer) => {
              const billing = billingByCustomer.get(customer._id);
              const visit = visits[customer._id];
              const isVisited = Boolean(visit?.visitedAt);
              const isPaid = billing && ['TF', 'Cash', 'Lunas'].includes(billing.status);
              const due = billing ? getBillingTotalDue(billing) : customer.packageId?.price || 0;
              const outstanding = billing ? getBillingOutstandingAmount(billing) : due;

              return (
                <article key={customer._id} className="grid min-w-0 gap-3 rounded-panel border border-[var(--ll-line)] bg-[var(--ll-field)] p-4 sm:grid-cols-[minmax(0,1.4fr)_minmax(150px,.8fr)_minmax(0,1fr)_auto] sm:items-center sm:gap-4">
                  <div className="min-w-0">
                    <h2 className="truncate font-medium text-[var(--ll-ink)]">
                      <Link href={`/customers/${customer._id}?name=${encodeURIComponent(customer.name)}`} className="transition-colors hover:text-[var(--ll-accent)] hover:underline">
                        {customer.name}
                      </Link>
                    </h2>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--ll-muted)]">
                      {customer.address && <span className="flex items-center gap-1"><MapPin aria-hidden="true" className="h-3 w-3" />{customer.address}</span>}
                      {customer.phone && <a href={`tel:${customer.phone}`} className="flex items-center gap-1 transition-colors hover:text-[var(--ll-ink)]"><Phone aria-hidden="true" className="h-3 w-3" />{customer.phone}</a>}
                    </div>
                    <p className="mt-2 text-xs text-[var(--ll-muted)]">{customer.packageId?.name || 'Paket belum dipilih'}{customer.packageId ? ` · ${formatRupiah(customer.packageId.price)}` : ''}</p>
                  </div>

                  <div>
                    <p className="text-xs text-[var(--ll-muted)]">Tagihan {month}</p>
                    {billing ? (
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-[var(--ll-ink)]">Sisa {formatRupiah(outstanding)}</span>
                        <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-micro font-semibold ${isPaid ? 'border-[hsl(var(--status-positive)/0.3)] bg-[hsl(var(--status-positive)/0.12)] text-[hsl(var(--status-positive))]' : 'border-[hsl(var(--status-warning)/0.3)] bg-[hsl(var(--status-warning)/0.12)] text-[hsl(var(--status-warning))]'}`}>{billing.status}</span>
                      </div>
                    ) : <p className="mt-1 text-sm text-[var(--ll-muted)]">Belum dibuat</p>}
                  </div>

                  {canUseCollectorPage ? (
                    <div className="flex min-w-0 items-center gap-3 rounded-field bg-[var(--ll-chip)] px-3 py-2 sm:bg-transparent sm:px-0 sm:py-0">
                      <Checkbox
                        id={`visit-${customer._id}`}
                        checked={isVisited}
                        disabled={savingPayment || savingVisitIds.includes(customer._id)}
                        onCheckedChange={(checked) => void handleVisitToggle(customer, checked === true)}
                      />
                      <div className="min-w-0">
                        <Label htmlFor={`visit-${customer._id}`} className="cursor-pointer text-sm font-medium text-[var(--ll-ink)]">Sudah dikunjungi</Label>
                        <p className="truncate text-xs text-[var(--ll-muted)]">
                          {savingVisitIds.includes(customer._id) ? 'Menyimpan...' : isVisited ? `${visit.collectorUsername} · ${new Intl.DateTimeFormat('id-ID', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(visit.visitedAt!))}` : 'Belum ada kunjungan'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--ll-ink)]">{isVisited ? 'Sudah dikunjungi' : 'Belum dikunjungi'}</p>
                      <p className="truncate text-xs text-[var(--ll-muted)]">
                        {isVisited ? `${visit.collectorUsername} · ${new Intl.DateTimeFormat('id-ID', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(visit.visitedAt!))}` : 'Status kunjungan'}
                      </p>
                    </div>
                  )}

                  {canUseCollectorPage && (
                    isPaid ? (
                      <span className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full border border-[var(--ll-line)] px-4 text-label font-medium text-[var(--ll-muted)] sm:w-auto sm:min-w-24">
                        <Check aria-hidden="true" className="h-4 w-4" />Lunas
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="ledger-cta inline-flex min-h-11 w-full items-center justify-center rounded-full px-4 text-label font-medium sm:w-auto sm:min-w-24"
                        disabled={!customer.packageId}
                        onClick={() => openPaymentDialog(customer)}
                      >
                        Catat
                      </button>
                    )
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
          </div>
        </section>

      <Dialog open={monthPickerOpen} onOpenChange={setMonthPickerOpen}>
        <DialogContent className="ledger-sheet rounded-sheet border-0 p-6 md:max-w-sm">
          <DialogHeader>
            <DialogTitle className="ledger-mono text-[var(--ll-muted)]">Pilih Bulan</DialogTitle>
            <DialogDescription className="text-[var(--ll-ink)]">Pilih periode kunjungan dan catat pembayaran pelanggan.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-3 gap-2">
            {months.map((item, index) => (
              <button
                key={item}
                type="button"
                aria-pressed={month === item}
                className={month === item
                  ? 'ledger-cta h-11 rounded-full text-label font-medium'
                  : 'h-11 rounded-full border border-[var(--ll-line)] text-label font-medium text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-chip)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]'}
                onClick={() => {
                  setMonth(item);
                  setMonthPickerOpen(false);
                }}
              >
                {monthShortNames[index]}
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(selectedCustomer)} onOpenChange={(open) => !open && setSelectedCustomer(null)}>
        <DialogContent
          className="ledger-sheet rounded-sheet border-0 p-6 md:max-h-[85dvh] md:max-w-lg md:overflow-y-auto"
          onOpenAutoFocus={(event) => {
            if (window.matchMedia('(max-width: 767px)').matches) event.preventDefault();
          }}
        >
          <DialogHeader>
            <DialogTitle className="ledger-mono text-[var(--ll-muted)]">Catat Pembayaran</DialogTitle>
            <DialogDescription className="text-[var(--ll-ink)]">
              {selectedCustomer?.name} · {month} {year}. Nominal pembayaran akan dialokasikan ke sisa tagihan sesuai aturan billing.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePaymentSubmit} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-[var(--ll-field)] px-4 py-3">
              <div className="min-w-0">
                <p className="text-xs text-[var(--ll-muted)]">Sisa tagihan</p>
                <p className="mt-1 text-base font-semibold tabular-nums text-[var(--ll-ink)]">
                  {loadingPaymentSummary ? 'Memuat...' : paymentSummary === null ? 'Tidak tersedia' : formatRupiah(paymentSummary)}
                </p>
              </div>
              <button
                type="button"
                className="inline-flex min-h-11 items-center rounded-full border border-[var(--ll-line)] px-3.5 text-xs font-medium text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-chip)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] disabled:pointer-events-none disabled:opacity-50"
                disabled={loadingPaymentSummary || paymentSummary === null || paymentSummary <= 0}
                onClick={() => paymentSummary !== null && setPaymentAmount(String(paymentSummary))}
              >
                Isi sisa
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_180px] sm:items-end">
              <div className="min-w-0 space-y-2">
                <Label htmlFor="collector-payment-amount" className="text-label font-medium text-[var(--ll-ink)]">Nominal diterima</Label>
                <input
                  id="collector-payment-amount"
                  inputMode="numeric"
                  autoComplete="off"
                  enterKeyHint="done"
                  aria-invalid={Boolean(paymentAmountError)}
                  aria-describedby={paymentAmountError ? 'collector-payment-amount-error' : undefined}
                  className="ledger-field tabular-nums"
                  value={formatAmountInput(paymentAmount)}
                  onChange={(event) => setPaymentAmount(event.target.value.replace(/\D/g, ''))}
                  placeholder="Masukkan nominal"
                  required
                />
                {paymentAmountError && (
                  <p id="collector-payment-amount-error" className="text-xs font-medium text-[var(--ll-error-ink)]">
                    {paymentAmountError}
                  </p>
                )}
              </div>
              <div className="min-w-0 space-y-2">
                <Label htmlFor="collector-payment-method" className="text-label font-medium text-[var(--ll-ink)]">Metode pembayaran</Label>
                <div className="grid grid-cols-2 gap-2 md:hidden" role="group" aria-label="Metode pembayaran">
                  {([{ value: 'Cash', label: 'Tunai' }, { value: 'TF', label: 'Transfer' }] as const).map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={paymentMethod === option.value}
                      onClick={() => setPaymentMethod(option.value)}
                      className={paymentMethod === option.value
                        ? 'ledger-cta h-14 rounded-full text-label font-medium'
                        : 'h-14 rounded-full border border-[var(--ll-line)] text-label font-medium text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-chip)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]'}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                <div className="hidden md:block">
                  <Select value={paymentMethod} onValueChange={(value) => setPaymentMethod(value as 'Cash' | 'TF')}>
                    <SelectTrigger id="collector-payment-method" className="h-14 w-full rounded-field border-[var(--ll-line)] bg-[var(--ll-field)] text-base text-[var(--ll-ink)] shadow-none focus:ring-2 focus:ring-[var(--ll-accent)] focus:ring-offset-0"><SelectValue /></SelectTrigger>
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
                {[150000, 200000, 250000, 300000].map((amount) => (
                  <button
                    key={amount}
                    type="button"
                    className="inline-flex h-11 items-center justify-center whitespace-nowrap rounded-full border border-[var(--ll-line)] px-2 text-xs text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-chip)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] disabled:pointer-events-none disabled:opacity-50 sm:text-sm"
                    disabled={loadingPaymentSummary || paymentSummary === null || paymentSummary < amount}
                    onClick={() => setPaymentAmount(String(amount))}
                  >
                    {formatRupiah(amount)}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="collector-payment-note" className="text-label font-medium text-[var(--ll-ink)]">Catatan</Label>
              <Textarea id="collector-payment-note" className="ledger-field ledger-textarea" value={paymentNote} onChange={(event) => setPaymentNote(event.target.value)} placeholder="Catatan pembayaran (opsional)" maxLength={500} rows={2} />
            </div>
            {savingVisitIds.length > 0 && <p className="text-xs text-[var(--ll-muted)]">Menunggu status kunjungan tersimpan...</p>}
            <DialogFooter className="sticky bottom-0 z-10 -mx-5 mt-2 grid-cols-2 items-center justify-end gap-2 border-t border-[var(--ll-line)] bg-[var(--ll-sheet)] px-5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:space-x-0 md:static md:m-0 md:border-0 md:bg-transparent md:p-0">
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                disabled={savingPayment}
                className="h-12 flex-1 rounded-full border border-[var(--ll-line)] bg-transparent px-5 text-label font-medium text-[var(--ll-ink)] transition-colors hover:bg-[var(--ll-chip)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] sm:flex-none"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingPayment || savingVisitIds.length > 0 || !paymentAmount || Boolean(paymentAmountError)}
                aria-busy={savingPayment}
                className="ledger-cta flex h-12 flex-1 items-center justify-center rounded-full px-5 text-label font-medium sm:flex-none"
              >
                {savingPayment ? <><Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />Menyimpan...</> : 'Simpan'}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </LedgerPage>
  );
}