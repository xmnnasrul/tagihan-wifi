'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, MapPin, Wifi, Loader2, Trash2, Pencil, AlertCircle, Archive, ChevronDown, CalendarDays, Plus, Pin } from 'lucide-react';
import { toast } from 'sonner';
import ThemeToggle from '@/components/ThemeToggle';
import { Button } from '@/components/ui/button';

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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/responsive-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { DatePicker } from '@/components/ui/date-picker';
import PageSkeleton from '@/components/PageSkeleton';
import { useCurrentUser } from '@/components/CurrentUserProvider';
import { getBillingOutstandingAmount, getBillingPaidAmount, getBillingTotalDue } from '@/lib/billing-amounts';
import { isPositiveAmount, isValidOptionalPhoneNumber } from '@/lib/form-validation';
import { MONTH_NAMES as months, MONTHS_SHORT as monthShortNames, getMonthPeriodIndex } from '@/lib/months';
import { formatDateKey, formatNoteDateTime, isOverdue, jakartaToday, sortNotes } from '@/lib/notes.mjs';
import { formatRupiah, cn } from '@/lib/utils';
import { API_CACHE_TTL, cachedFetch, invalidateApiCache } from '@/lib/api-cache.mjs';
import { useApiCacheSubscription } from '@/hooks/use-api-cache-subscription';
import LedgerPage from '@/components/LedgerPage';
interface Billing {
  _id: string;
  customerName: string;
  address: string;
  packageName: string;
  packagePrice: number;
  carriedAmount?: number;
  totalDue?: number;
  paidAmount: number;
  month: string;
  year: number;
  status: 'TF' | 'Cash' | 'Nyicil' | 'Lunas' | 'Belum Bayar';
  installmentAmount: number;
  note: string;
  createdAt: string;
  paymentHistory?: PaymentHistory[];
}

interface PaymentHistory {
  _id?: string;
  amount: number;
  addedAt: string;
  addedBy: string;
  status: 'TF' | 'Cash' | 'Nyicil' | 'Lunas';
  note: string;
  isSettlementAllocation?: boolean;
}

interface Package {
  _id: string;
  name: string;
  price: number;
  speed: string;
  description: string;
}

interface CustomerDetail {
  name: string;
  address: string;
  phone?: string;
  status?: 'active' | 'inactive';
  packageId?: Package | string | null;
  ownerId?: string;
}

interface CustomerNote {
  _id: string;
  text: string;
  completed: boolean;
  pinned: boolean;
  remindOn: string | null;
  createdAt: string;
  updatedAt: string;
}

export default function CustomerDetailPage() {
  const currentUser = useCurrentUser();
  const canManageData = currentUser?.roles.some((role) => role === 'admin' || role === 'superadmin') ?? false;
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const customerId = (params?.id as string) || '';
  const customerName = searchParams.get('name') || '';
  const isArchiveView = searchParams.get('archived') === 'true';
  const customerUrl = customerId ? `/api/customers?id=${customerId}` : '';
  const billingsUrl = customerId
    ? `/api/billings?customerId=${encodeURIComponent(customerId)}${isArchiveView ? '&includeArchived=true' : ''}`
    : '';
  const notesUrl = customerId ? `/api/notes?customerId=${encodeURIComponent(customerId)}` : '';
  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [packages, setPackages] = useState<Package[]>([]);
  const [billings, setBillings] = useState<Billing[]>([]);
  const [notes, setNotes] = useState<CustomerNote[]>([]);
  const [notesLoading, setNotesLoading] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [noteRemind, setNoteRemind] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingCustomer, setSavingCustomer] = useState(false);
  const [customerNameInput, setCustomerNameInput] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerPackageId, setCustomerPackageId] = useState('');
  const [billingMonth, setBillingMonth] = useState(months[new Date().getMonth()]);
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [billingYear, setBillingYear] = useState(String(new Date().getFullYear()));
  const [billingStatus, setBillingStatus] = useState<'TF' | 'Cash' | 'Nyicil' | 'Belum Bayar' | ''>('');
  const [billingAmount, setBillingAmount] = useState('');
  const [billingNote, setBillingNote] = useState('');
  const [savingBilling, setSavingBilling] = useState(false);
  const [showBillingForm, setShowBillingForm] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editBilling, setEditBilling] = useState<Billing | null>(null);
  const [editStatus, setEditStatus] = useState<string>('');
  const [editInstallment, setEditInstallment] = useState('');
  const [editNote, setEditNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [expandedBillingIds, setExpandedBillingIds] = useState<string[]>([]);
  const [selectedBillingId, setSelectedBillingId] = useState<string | null>(null);

  const applyCustomer = useCallback((data: CustomerDetail) => {
    setCustomer(data);
    setCustomerNameInput(data.name || '');
    setCustomerAddress(data.address || '');
    setCustomerPhone(data.phone || '');
    setCustomerPackageId(typeof data.packageId === 'object' && data.packageId ? data.packageId._id : data.packageId || '');
    if (data.packageId && typeof data.packageId === 'object') setBillingAmount(String(data.packageId.price));
  }, []);

  const fetchCustomer = useCallback(async () => {
    try {
      const res = await cachedFetch(customerUrl, API_CACHE_TTL.LONG_MS);
      const data = await res.json();
      if (!res.ok || !data) throw new Error(data?.error || 'Pelanggan tidak ditemukan');
      applyCustomer(data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal mengambil data pelanggan');
    }
  }, [customerUrl, applyCustomer]);

  const fetchPackages = useCallback(async () => {
    try {
      const res = await cachedFetch('/api/packages', API_CACHE_TTL.LONG_MS);
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Gagal mengambil daftar paket');
      setPackages(Array.isArray(data) ? data : []);
    } catch {
      toast.error('Gagal mengambil daftar paket');
    }
  }, []);

  const applyBillings = useCallback((data: unknown) => {
    if (!Array.isArray(data)) return;
    setBillings(data.filter(Boolean));
    if (data.length > 0) setShowBillingForm(true);
    setLoading(false);
  }, []);

  const fetchBillings = useCallback(async () => {
    try {
      const res = await cachedFetch(billingsUrl, API_CACHE_TTL.SHORT_MS);
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Gagal mengambil riwayat tagihan');
      applyBillings(data);
    } catch {
      toast.error('Gagal mengambil riwayat tagihan');
    } finally {
      setLoading(false);
    }
  }, [billingsUrl, applyBillings]);

  const fetchNotes = useCallback(async () => {
    if (!notesUrl) return;
    setNotesLoading(true);
    try {
      const res = await fetch(notesUrl);
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Gagal mengambil catatan');
      setNotes(sortNotes(Array.isArray(data) ? data : []));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal mengambil catatan');
    } finally {
      setNotesLoading(false);
    }
  }, [notesUrl]);

  useApiCacheSubscription(customerUrl, (json) => {
    if (json && typeof json === 'object') applyCustomer(json as CustomerDetail);
  });
  useApiCacheSubscription(billingsUrl, applyBillings);

  const ownsCustomer = Boolean(customer?.ownerId && currentUser?.id && customer.ownerId === currentUser.id);

  useEffect(() => {
    if (!customerId) return;
    fetchCustomer();
    fetchBillings();
    fetchPackages();
  }, [customerId, fetchCustomer, fetchBillings, fetchPackages]);

  useEffect(() => {
    if (ownsCustomer) void fetchNotes();
  }, [ownsCustomer, fetchNotes]);

  const handleSaveCustomer = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!customerNameInput.trim()) {
      toast.error('Nama pelanggan wajib diisi.');
      return;
    }
    if (!isValidOptionalPhoneNumber(customerPhone)) {
      toast.error('Nomor HP harus berisi 8-15 angka.');
      return;
    }
    setSavingCustomer(true);
    try {
      const res = await fetch('/api/customers', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: customerId, name: customerNameInput.trim(), address: customerAddress, phone: customerPhone, packageId: customerPackageId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memperbarui pelanggan');
      invalidateApiCache(['/api/customers', '/api/billings', '/api/stats', '/api/arrears']);
      applyCustomer(data);
      setEditingCustomer(false);
      toast.success('Data pelanggan berhasil diperbarui');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal memperbarui pelanggan');
    } finally {
      setSavingCustomer(false);
    }
  };

  const handleAddNote = async (event: React.FormEvent) => {
    event.preventDefault();
    const value = noteText.trim();
    if (!value) {
      toast.error('Catatan tidak boleh kosong.');
      return;
    }
    setSavingNote(true);
    try {
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: value, customerId, remindOn: noteRemind || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan catatan');
      setNotes((current) => sortNotes([data, ...current]));
      setNoteText('');
      setNoteRemind('');
      toast.success('Catatan ditambahkan');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal menyimpan catatan');
    } finally {
      setSavingNote(false);
    }
  };

  const handleAddBilling = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!billingStatus) {
      toast.error('Status pembayaran wajib dipilih');
      return;
    }
    if (billingStatus === 'Nyicil' && !billingAmount) {
      toast.error('Nominal yang sudah dibayar wajib diisi untuk cicilan');
      return;
    }
    const amount = getAmountValue(billingAmount);
    if (billingStatus !== 'Belum Bayar' && !isPositiveAmount(amount)) {
      toast.error('Nominal pembayaran harus lebih dari 0.');
      return;
    }
    const existingBilling = billings.find((billing) => billing.month === billingMonth && billing.year === Number(billingYear));
    const alreadyPaid = existingBilling?.paidAmount || existingBilling?.installmentAmount || 0;
    const remainingAmount = currentDueAmount - alreadyPaid;
    if (billingStatus === 'Nyicil' && amount > remainingAmount) {
      toast.error(`Cicilan terlalu besar. Maksimal ${formatRupiah(Math.max(0, remainingAmount))} untuk bulan ini.`);
      return;
    }

    setSavingBilling(true);
    try {
      const res = await fetch('/api/billings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId,
          month: billingMonth,
          year: Number(billingYear),
          status: billingStatus,
          paidAmount: billingStatus === 'Belum Bayar' ? 0 : Number(billingAmount) || 0,
          installmentAmount: billingStatus === 'Nyicil' ? Number(billingAmount) : 0,
          note: billingNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menambah tagihan');
      invalidateApiCache(['/api/billings', '/api/stats', '/api/arrears']);
      const receivedAmount = Number(data.paymentReceipt?.amount) || 0;
      const allocationSummary = (Array.isArray(data.allocationUpdates) ? data.allocationUpdates : [])
        .filter((item: { paidAmount?: number }) => Number(item.paidAmount) > 0)
        .map((item: { month: string; totalDue?: number; packagePrice?: number; paidAmount?: number }) => {
          const outstanding = Math.max(0, Number(item.totalDue || item.packagePrice || 0) - Number(item.paidAmount || 0));
          return `${item.month} ${outstanding > 0 ? `sisa ${formatRupiah(outstanding)}` : 'lunas'}`;
        })
        .join(', ');
      toast.success(receivedAmount > 0 && allocationSummary
        ? `${formatRupiah(receivedAmount)} diterima. Dialokasikan ke tagihan tertua: ${allocationSummary}.`
        : 'Tagihan berhasil ditambahkan');
      setBillingAmount('');
      setBillingNote('');
      setBillingStatus('');
      await fetchBillings();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal menambah tagihan');
    } finally {
      setSavingBilling(false);
    }
  };

  const cancelBilling = () => {
    setBillingStatus('');
    setBillingAmount('');
    setBillingNote('');
    setShowBillingForm(false);
  };
  void cancelBilling;

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      const res = await fetch(`/api/billings?id=${deleteId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus tagihan');
      invalidateApiCache(['/api/billings', '/api/stats', '/api/arrears']);
      toast.success(data.message || 'Tagihan berhasil dihapus');
      await fetchBillings();
      setDeleteId(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal menghapus tagihan');
    }
  };

  const handleArchiveCustomer = async () => {
    if (!customerId) return;
    try {
      const res = await fetch(`/api/customers?id=${customerId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengarsipkan pelanggan');
      }
      invalidateApiCache(['/api/customers', '/api/billings', '/api/stats', '/api/arrears']);
      router.push('/dashboard');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengarsipkan pelanggan');
    }
  };

  const openEdit = (billing: Billing) => {
    setEditBilling(billing);
    setEditStatus(billing.status);
    setEditInstallment(String(billing.installmentAmount || ''));
    setEditNote(billing.note || '');
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editBilling) return;
    if (editStatus === 'Nyicil' && !isPositiveAmount(editInstallment)) {
      toast.error('Total cicilan harus lebih dari 0.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/billings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editBilling._id,
          status: editStatus,
          installmentAmount: editStatus === 'Nyicil' ? Number(editInstallment) : 0,
          note: editNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengedit tagihan');
      invalidateApiCache(['/api/billings', '/api/stats', '/api/arrears']);
      setEditBilling(null);
      await fetchBillings();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal mengedit tagihan');
    } finally {
      setSaving(false);
    }
  };

  const formatDateTime = (value: string) => new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));

  const getPaymentHistory = (billing: Billing): PaymentHistory[] => billing.paymentHistory?.length
    ? billing.paymentHistory
    : billing.status === 'Belum Bayar' ? [] : [{
        amount: billing.paidAmount || billing.packagePrice,
        addedAt: billing.createdAt,
        addedBy: 'Data lama',
        status: billing.status,
        note: billing.note || '',
      }];

  // shortcut: alokasi dicocokkan lewat catatan pembayaran; simpan receiptId kalau butuh rincian per pembayaran.
  const getAllocationTargets = (billing: Billing) => {
    const sourcePeriod = `${billing.month} ${billing.year}`;
    const totals = new Map<string, number>();
    for (const other of billings) {
      for (const payment of other.paymentHistory || []) {
        if (!payment.isSettlementAllocation) continue;
        const match = /^(?:Alokasi dari|Pelunasan otomatis dari) pembayaran (.+ \d{4})$/.exec(payment.note || '');
        if (match?.[1] !== sourcePeriod) continue;
        const targetPeriod = `${other.month} ${other.year}`;
        totals.set(targetPeriod, (totals.get(targetPeriod) || 0) + payment.amount);
      }
    }
    return [...totals.entries()].map(([period, amount]) => ({ period, amount }));
  };

  const openBillingDetails = (billingId: string) => {
    setExpandedBillingIds((current) => current.includes(billingId) ? current : [...current, billingId]);
  };

  const handleBillingRowClick = (billingId: string) => {
    if (selectedBillingId === billingId && expandedBillingIds.includes(billingId)) {
      setSelectedBillingId(null);
      setExpandedBillingIds((current) => current.filter((id) => id !== billingId));
      return;
    }
    setSelectedBillingId(billingId);
    openBillingDetails(billingId);
  };

  const sortedBillings = billings.toSorted((a, b) => getMonthPeriodIndex(b.month, b.year) - getMonthPeriodIndex(a.month, a.year));
  const visibleBillings = selectedBillingId
    ? sortedBillings.filter((billing) => billing._id === selectedBillingId)
    : sortedBillings;

  const getStatusBadge = (status: string) => {
    const baseClassName = 'ledger-mono inline-flex px-2 py-0.5 rounded-full text-micro';

    if (status === 'TF' || status === 'Cash' || status === 'Lunas') {
      return <span className={`${baseClassName} bg-emerald-500/10 text-emerald-600 dark:text-emerald-400`}>{status === 'TF' ? 'Transfer' : status === 'Cash' ? 'Tunai' : 'Lunas'}</span>;
    }
    if (status === 'Nyicil') {
      return <span className={`${baseClassName} bg-amber-500/10 text-amber-600 dark:text-amber-400`}>Nyicil</span>;
    }
    if (status === 'Belum Bayar') {
      return <span className={`${baseClassName} bg-red-500/10 text-red-600 dark:text-red-400`}>Belum Bayar</span>;
    }
    return <span className={`${baseClassName} bg-[var(--ll-chip)] text-[var(--ll-muted)]`}>{status}</span>;
  };

  const formatAmountInput = (value: string) => {
    const digits = value.replace(/\D/g, '');
    return digits ? new Intl.NumberFormat('id-ID').format(Number(digits)) : '';
  };

  const getAmountValue = (value: string) => Number(value.replace(/\D/g, '')) || 0;

  if (loading) {
    return <PageSkeleton />;
  }

  const displayCustomerName = customer?.name || customerName;
  const isArchived = customer?.status === 'inactive';
  const today = jakartaToday();
  const currentPackage = customer?.packageId && typeof customer.packageId === 'object' ? customer.packageId : null;
  const selectedBilling = billings.find((billing) => billing.month === billingMonth && billing.year === Number(billingYear));
  const selectedPeriod = getMonthPeriodIndex(billingMonth, Number(billingYear));
  const previousOutstanding = billings
    .filter((billing) => getMonthPeriodIndex(billing.month, billing.year) < selectedPeriod)
    .reduce((sum, billing) => sum + getBillingOutstandingAmount(billing), 0);
  const currentDueAmount = (selectedBilling ? getBillingTotalDue(selectedBilling) : currentPackage?.price ?? 0) + previousOutstanding;
  const currentPaidAmount = selectedBilling ? getBillingPaidAmount(selectedBilling) : 0;
  const currentRemainingAmount = Math.max(0, currentDueAmount - currentPaidAmount);
  const totalPaid = billings.reduce((sum, billing) => sum + getBillingPaidAmount(billing), 0);
  const totalOutstanding = billings.reduce((sum, billing) => sum + getBillingOutstandingAmount(billing), 0);

  return (
    <LedgerPage
      contained
      mainClassName=""
      header={
        <Link
          href={isArchived ? '/archived' : '/dashboard'}
          className="ledger-mono flex items-center gap-2 text-[var(--ll-ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)] rounded-lg p-1 -ml-1"
        >
          <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.5} />
          {isArchived ? 'Arsip' : 'Kembali'}
        </Link>
      }
      headerRight={
        <ThemeToggle
          showLabel={false}
          size="icon"
          className="h-11 w-11 cursor-pointer text-[var(--ll-ink)] hover:bg-[var(--ll-chip)] dark:text-[var(--ll-ink)] dark:hover:bg-[var(--ll-chip)]"
        />
      }
    >
        <section className="px-5 pb-8 pt-6">
          <div className="flex items-start justify-between gap-4">
            <h1
              className="ledger-title ledger-reveal max-w-[12ch] ledger-hero font-medium"
              style={{ '--ledger-delay': '0.04s' } as React.CSSProperties}
            >
              {displayCustomerName}.
            </h1>
            {!isArchived && canManageData && (
              <Button
                variant="outline"
                size="icon"
                aria-label="Arsipkan pelanggan"
                className="ledger-reveal h-11 w-11 rounded-full border-[var(--ll-line)] bg-transparent text-destructive hover:bg-destructive/10"
                onClick={handleArchiveCustomer}
                style={{ '--ledger-delay': '0.1s' } as React.CSSProperties}
              >
                <Archive aria-hidden="true" className="h-4 w-4" />
              </Button>
            )}
          </div>

          <div
            className="ledger-reveal mt-4 flex flex-wrap items-center gap-x-4 gap-y-2"
            style={{ '--ledger-delay': '0.12s' } as React.CSSProperties}
          >
            {customer?.address && (
              <span className="flex items-center gap-1.5 text-sm text-[var(--ll-muted)]">
                <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
                {customer.address}
              </span>
            )}
            {currentPackage?.name && (
              <span className="flex items-center gap-1.5 text-sm text-[var(--ll-muted)]">
                <Wifi aria-hidden="true" className="h-3.5 w-3.5" />
                {currentPackage.name}
              </span>
            )}
          </div>

          <div
            className="ledger-mono ledger-reveal mt-7 grid grid-cols-2 gap-4 text-[var(--ll-muted)]"
            style={{ '--ledger-delay': '0.2s' } as React.CSSProperties}
          >
            <div>
              <p>Total Bayar</p>
              <p className="mt-1 text-prose font-medium text-[var(--ll-ink)] normal-case tracking-normal">{formatRupiah(totalPaid)}</p>
            </div>
            <div>
              <p>Sisa Cicilan</p>
              <p className="mt-1 text-prose font-medium text-[var(--ll-accent)] normal-case tracking-normal">{formatRupiah(totalOutstanding)}</p>
            </div>
          </div>
        </section>

        <div className="ledger-sheet mt-auto flex flex-col gap-8 rounded-t-sheet px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-8 md:mb-10 md:mt-8 md:rounded-sheet md:pb-10">
          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="ledger-mono text-[var(--ll-muted)]">Data Pelanggan</h2>
              {!isArchived && canManageData && (
                <button
                  type="button"
                  onClick={() => setEditingCustomer((v) => !v)}
                  className="text-xs font-medium text-[var(--ll-accent)] outline-none hover:underline"
                >
                  {editingCustomer ? 'Batal' : 'Edit Profil'}
                </button>
              )}
            </div>

            {editingCustomer ? (
              <form onSubmit={handleSaveCustomer} className="space-y-4">
                <div className="group">
                  <Label htmlFor="customer-name" className="mb-2 block text-label font-medium text-[var(--ll-ink)] group-focus-within:text-[var(--ll-accent)]">Nama</Label>
                  <input id="customer-name" value={customerNameInput} onChange={(e) => setCustomerNameInput(e.target.value)} className="ledger-field" required />
                </div>
                <div className="group">
                  <Label htmlFor="customer-address" className="mb-2 block text-label font-medium text-[var(--ll-ink)] group-focus-within:text-[var(--ll-accent)]">Alamat</Label>
                  <input id="customer-address" value={customerAddress} onChange={(e) => setCustomerAddress(e.target.value)} className="ledger-field" />
                </div>
                <div className="group">
                  <Label htmlFor="customer-phone" className="mb-2 block text-label font-medium text-[var(--ll-ink)] group-focus-within:text-[var(--ll-accent)]">Nomor HP</Label>
                  <input id="customer-phone" type="tel" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} autoComplete="tel" className="ledger-field" />
                </div>
                <div className="group">
                  <Label className="mb-2 block text-label font-medium text-[var(--ll-ink)]">Paket</Label>
                  <Select value={customerPackageId} onValueChange={setCustomerPackageId}>
                    <SelectTrigger className="ledger-field flex h-14 w-full items-center justify-between border-0 bg-[var(--ll-field)] px-4 text-left outline-none ring-0 focus:ring-0 focus:ring-offset-0">
                      <SelectValue placeholder="Pilih paket" />
                    </SelectTrigger>
                    <SelectContent>
                      {packages.map((pkg) => (
                        <SelectItem key={pkg._id} value={pkg._id} className="focus:bg-[var(--ll-field-active)] focus:text-[var(--ll-ink)]">
                          {pkg.name} - {formatRupiah(pkg.price)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <button
                  type="submit"
                  disabled={savingCustomer}
                  aria-busy={savingCustomer}
                  className="ledger-cta flex h-14 w-full items-center justify-center rounded-full font-medium"
                >
                  {savingCustomer ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin mr-2" /> : 'Simpan Perubahan'}
                </button>
              </form>
            ) : (
              <div className="grid grid-cols-2 gap-y-5 text-sm">
                <div>
                  <p className="ledger-mono text-micro text-[var(--ll-muted)]">Status</p>
                  <p className="mt-1 font-medium">{isArchived ? 'Arsip' : 'Aktif'}</p>
                </div>
                <div>
                  <p className="ledger-mono text-micro text-[var(--ll-muted)]">Paket</p>
                  <p className="mt-1 font-medium">{currentPackage?.name || '-'}</p>
                </div>
                <div className="col-span-2">
                  <p className="ledger-mono text-micro text-[var(--ll-muted)]">Tagihan Aktif</p>
                  <p className="mt-1 text-lg font-bold text-[var(--ll-cta)]">{formatRupiah(currentDueAmount)}</p>
                </div>
              </div>
            )}
          </section>

          {canManageData && ownsCustomer && (
            <section className="space-y-4 pt-4 border-t border-[var(--ll-line)]" aria-labelledby="customer-notes-title">
              <div className="flex items-center justify-between gap-3">
                <h2 id="customer-notes-title" className="ledger-mono text-[var(--ll-muted)]">Catatan Pelanggan</h2>
                <Link
                  href={`/notes?customerId=${encodeURIComponent(customerId)}`}
                  className="rounded-sm text-xs font-medium text-[var(--ll-accent)] outline-none hover:underline focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
                >
                  Kelola semua
                </Link>
              </div>

              {!isArchived && (
                <form onSubmit={handleAddNote} className="space-y-3 rounded-panel border border-[var(--ll-line)] p-3.5">
                  <label htmlFor="customer-note-text" className="sr-only">Catatan baru</label>
                  <textarea
                    id="customer-note-text"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value.slice(0, 500))}
                    rows={2}
                    maxLength={500}
                    placeholder="Tulis catatan untuk pelanggan ini…"
                    className="ledger-textarea ledger-field"
                  />
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                    <div className="min-w-0 flex-1 space-y-1">
                      <span className="block text-mini font-medium text-[var(--ll-muted)]">Pengingat (opsional)</span>
                      <DatePicker
                        id="customer-note-remind"
                        value={noteRemind}
                        onChange={setNoteRemind}
                        ariaLabel="Pengingat catatan"
                        className="ledger-field-sm"
                      />
                    </div>
                    <Button type="submit" disabled={!noteText.trim() || savingNote} aria-busy={savingNote} className="h-11 min-h-11 px-4 text-label">
                      {savingNote
                        ? <Loader2 aria-hidden="true" className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        : <Plus aria-hidden="true" className="mr-1.5 h-3.5 w-3.5" />}
                      Simpan
                    </Button>
                  </div>
                </form>
              )}

              {notesLoading ? (
                <p role="status" className="flex items-center gap-2 py-4 text-sm text-[var(--ll-muted)]">
                  <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> Memuat catatan…
                </p>
              ) : notes.length === 0 ? (
                <p className="rounded-panel border border-dashed border-[var(--ll-line)] px-4 py-6 text-center text-sm text-[var(--ll-muted)]">
                  Belum ada catatan untuk pelanggan ini.
                </p>
              ) : (
                <ul className="space-y-2">
                  {notes.map((note) => {
                    const overdue = isOverdue(note, today);
                    return (
                      <li key={note._id} className="rounded-panel border border-[var(--ll-line)] px-3.5 py-3">
                        <p className={cn(
                          'whitespace-pre-wrap break-words text-sm leading-6',
                          note.completed ? 'text-[var(--ll-muted)] line-through' : 'text-[var(--ll-ink)]'
                        )}>
                          {note.text}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-micro text-[var(--ll-muted)]">
                          <span className="tabular-nums">{formatNoteDateTime(note.createdAt)}</span>
                          {note.pinned && (
                            <span className="flex items-center gap-1 font-medium text-[var(--ll-accent)]">
                              <Pin aria-hidden="true" className="h-3 w-3 fill-current" /> Disematkan
                            </span>
                          )}
                          {note.remindOn && (
                            <span className={cn(
                              'flex items-center gap-1 rounded-full px-2 py-0.5',
                              overdue ? 'bg-[var(--ll-error-bg)] font-medium text-[var(--ll-error-ink)]' : 'bg-[var(--ll-chip)]'
                            )}>
                              <CalendarDays aria-hidden="true" className="h-3 w-3" />
                              {formatDateKey(note.remindOn)}{overdue ? ' (lewat)' : ''}
                            </span>
                          )}
                          {note.completed && <span className="font-medium text-[var(--ll-accent)]">Selesai</span>}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}

          {canManageData && !isArchived && showBillingForm && (
            <section className="space-y-6 pt-4 border-t border-[var(--ll-line)]">
              <h2 className="ledger-mono text-[var(--ll-muted)]">Input Tagihan</h2>
              <form onSubmit={handleAddBilling} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="group">
                    <Label htmlFor="billing-month" className="mb-2 block text-label font-medium text-[var(--ll-ink)]">Bulan</Label>
                    <button
                      id="billing-month"
                      type="button"
                      onClick={() => setMonthPickerOpen(true)}
                      className="ledger-field flex items-center justify-between"
                    >
                      {billingMonth}
                      <ChevronDown aria-hidden="true" className="h-4 w-4 text-[var(--ll-muted)]" />
                    </button>
                  </div>
                  <div className="group">
                    <Label className="mb-2 block text-label font-medium text-[var(--ll-ink)]">Tahun</Label>
                    <Select value={billingYear} onValueChange={setBillingYear}>
                      <SelectTrigger className="flex h-14 w-full items-center justify-between rounded-field border border-[var(--ll-line)] bg-[var(--ll-field)] px-4 text-[var(--ll-ink)] outline-none shadow-none focus:ring-0">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="z-50">
                        {[2024, 2025, 2026, 2027].map((y) => (
                          <SelectItem key={y} value={String(y)} className="cursor-pointer focus:bg-[var(--ll-field-active)] focus:text-[var(--ll-ink)]">{y}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="group">
                  <Label className="mb-2 block text-label font-medium text-[var(--ll-ink)]">Status Pembayaran</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'TF' as const, label: 'Transfer' },
                      { id: 'Cash' as const, label: 'Tunai' },
                      ...(!selectedBilling ? [{ id: 'Belum Bayar' as const, label: 'Belum Bayar' }] : []),
                    ].map((item) => {
                      const active = billingStatus === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            const nextStatus = item.id;
                            setBillingStatus(nextStatus);
                            if (nextStatus === 'Belum Bayar') setBillingAmount('');
                            else if (nextStatus === 'TF' || nextStatus === 'Cash') setBillingAmount(String(currentRemainingAmount));
                          }}
                          className={`flex h-12 items-center justify-center rounded-xl text-sm font-medium transition-colors ${
                            active
                              ? 'bg-[var(--ll-cta)] text-[var(--ll-cta-ink)]'
                              : 'bg-[var(--ll-field)] text-[var(--ll-ink)] hover:bg-[var(--ll-field-active)]'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {billingStatus !== 'Belum Bayar' && billingStatus !== '' && (
                  <div className="group animate-ledger-rise-in">
                    <Label htmlFor="billing-amount" className="mb-2 block text-label font-medium text-[var(--ll-ink)] group-focus-within:text-[var(--ll-accent)]">Nominal</Label>
                    <input
                      id="billing-amount"
                      inputMode="numeric"
                      value={formatAmountInput(billingAmount)}
                      onChange={(e) => setBillingAmount(e.target.value.replace(/\D/g, ''))}
                      className="ledger-field"
                      placeholder={formatRupiah(currentRemainingAmount)}
                      required
                    />
                  </div>
                )}

                <div className="group">
                  <Label htmlFor="billing-note" className="mb-2 block text-label font-medium text-[var(--ll-ink)] group-focus-within:text-[var(--ll-accent)]">Catatan</Label>
                  <textarea
                    id="billing-note"
                    value={billingNote}
                    onChange={(e) => setBillingNote(e.target.value)}
                    className="ledger-field ledger-textarea h-24"
                    placeholder="Keterangan (opsional)"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingBilling || !currentPackage}
                  aria-busy={savingBilling}
                  className="ledger-cta mt-2 flex h-14 w-full items-center justify-center rounded-full font-medium"
                >
                  {savingBilling ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin mr-2" /> : 'Simpan Tagihan'}
                </button>
              </form>
            </section>
          )}

          <section className="space-y-6 pt-4 border-t border-[var(--ll-line)]">
            <h2 className="ledger-mono text-[var(--ll-muted)]">Riwayat Tagihan</h2>

            {sortedBillings.length === 0 ? (
              <div className="py-10 text-center">
                <AlertCircle aria-hidden="true" className="mx-auto h-8 w-8 text-[var(--ll-line)] mb-2" />
                <p className="text-sm text-[var(--ll-muted)]">Belum ada riwayat tagihan.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {visibleBillings.map((billing) => {
                  const isExpanded = expandedBillingIds.includes(billing._id);
                  const paymentHistory = getPaymentHistory(billing);
                  const allocationTargets = getAllocationTargets(billing);

                  return (
                    <div key={billing._id} className="overflow-hidden">
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        aria-controls={`billing-details-${billing._id}`}
                        onClick={() => handleBillingRowClick(billing._id)}
                        className="flex w-full items-center justify-between rounded-panel bg-[var(--ll-field)] p-4 text-left outline-none transition-colors hover:bg-[var(--ll-field-active)] focus-visible:ring-2 focus-visible:ring-[var(--ll-accent)]"
                      >
                        <div>
                          <p className="text-sm font-medium">{billing.month} {billing.year}</p>
                          <p className="mt-0.5 text-xs text-[var(--ll-muted)]">{formatRupiah(getBillingPaidAmount(billing))}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          {getStatusBadge(billing.status)}
                          <ChevronDown aria-hidden="true" className={`h-4 w-4 text-[var(--ll-muted)] transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
                        </div>
                      </button>

                      {isExpanded && (
                        <div id={`billing-details-${billing._id}`} className="animate-fade-in mt-2 space-y-2 pl-4">
                          {paymentHistory.map((payment, idx) => (
                            <div key={idx} className="relative rounded-panel border border-[var(--ll-line)] p-3 text-xs">
                              <div className="flex justify-between font-medium">
                                <span>{payment.isSettlementAllocation ? 'Alokasi' : 'Diterima'}</span>
                                <span className="text-[var(--ll-accent)]">{formatRupiah(payment.amount)}</span>
                              </div>
                              <p className="mt-1 text-[var(--ll-muted)]">{formatDateTime(payment.addedAt)} oleh {payment.addedBy || 'Admin'}</p>
                              {payment.note && <p className="mt-1 italic text-[var(--ll-muted)]">&quot;{payment.note}&quot;</p>}

                              {!isArchived && canManageData && (
                                <div className="mt-3 flex justify-end gap-2">
                                  <button type="button" aria-label={`Edit tagihan ${billing.month} ${billing.year}`} onClick={(e) => { e.stopPropagation(); openEdit(billing); }} className="p-1 text-[var(--ll-muted)] hover:text-[var(--ll-accent)]"><Pencil aria-hidden="true" className="h-3.5 w-3.5" /></button>
                                  <button type="button" aria-label={`Hapus tagihan ${billing.month} ${billing.year}`} onClick={(e) => { e.stopPropagation(); setDeleteId(billing._id); }} className="p-1 text-[var(--ll-muted)] hover:text-destructive"><Trash2 aria-hidden="true" className="h-3.5 w-3.5" /></button>
                                </div>
                              )}
                            </div>
                          ))}
                          {allocationTargets.length > 0 && (
                            <p className="rounded-panel bg-[var(--ll-field)] p-3 text-xs text-[var(--ll-muted)]">
                              Pembayaran {billing.month} {billing.year} dialokasikan ke: {allocationTargets.map((target) => `${target.period} ${formatRupiah(target.amount)}`).join(', ')}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

      <Dialog open={monthPickerOpen} onOpenChange={setMonthPickerOpen}>
        <DialogContent className="ledger-sheet border-0 md:max-w-md rounded-sheet p-6">
          <DialogHeader className="sr-only">
            <DialogTitle>Pilih Bulan</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-3 gap-3 pt-2">
            {months.map((month, index) => {
              const active = billingMonth === month;
              return (
                <button
                  key={month}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setBillingMonth(month);
                    setMonthPickerOpen(false);
                  }}
                  className={`flex h-14 flex-col items-center justify-center rounded-field border text-sm font-medium transition-all ${
                    active
                      ? 'border-[var(--ll-accent)] bg-[var(--ll-cta)] text-[var(--ll-cta-ink)] shadow-sm'
                      : 'border-[var(--ll-line)] bg-[var(--ll-field)] text-[var(--ll-ink)] hover:bg-[var(--ll-field-active)]'
                  }`}
                >
                  <span className="text-sm font-semibold">{monthShortNames[index]}</span>
                  <span className="text-micro opacity-85">{month}</span>
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      {canManageData && <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent className="ledger-sheet border-0 rounded-sheet">
          <AlertDialogHeader>
            <AlertDialogTitle className="ledger-mono text-[var(--ll-muted)]">Hapus Tagihan?</AlertDialogTitle>
            <AlertDialogDescription className="text-[var(--ll-ink)]">
              Tindakan ini tidak dapat dibatalkan. Data tagihan akan dihapus permanen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="pt-4">
            <AlertDialogCancel className="rounded-full border-[var(--ll-line)] bg-transparent text-[var(--ll-ink)] hover:bg-[var(--ll-field)]">Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="rounded-full bg-destructive text-white hover:bg-destructive/90"
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>}

      {canManageData && <Dialog open={!!editBilling} onOpenChange={(open) => !open && setEditBilling(null)}>
        <DialogContent className="ledger-sheet border-0 rounded-sheet">
          <DialogHeader>
            <DialogTitle className="ledger-mono text-[var(--ll-muted)]">Edit Tagihan</DialogTitle>
            <DialogDescription className="text-[var(--ll-ink)]">
              {editBilling?.month} {editBilling?.year} — {editBilling?.customerName}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditSave} className="space-y-4 pt-2">
            <div className="group">
              <Label className="mb-2 block text-label font-medium text-[var(--ll-ink)]">Status Pembayaran</Label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'TF', label: 'Transfer' },
                  { id: 'Cash', label: 'Tunai' },
                  { id: 'Lunas', label: 'Lunas' },
                ].map((item) => {
                  const active = editStatus === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setEditStatus(item.id)}
                      className={`flex h-12 items-center justify-center rounded-xl text-sm font-medium transition-colors ${
                        active
                          ? 'bg-[var(--ll-cta)] text-[var(--ll-cta-ink)]'
                          : 'bg-[var(--ll-field)] text-[var(--ll-ink)] hover:bg-[var(--ll-field-active)]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {editStatus === 'Nyicil' && (
              <div className="group animate-fade-in">
                <Label htmlFor="edit-installment" className="mb-2 block text-label font-medium text-[var(--ll-ink)] group-focus-within:text-[var(--ll-accent)]">Total Cicilan Dibayar</Label>
                <input
                  id="edit-installment"
                  inputMode="numeric"
                  value={formatAmountInput(editInstallment)}
                  onChange={(e) => setEditInstallment(e.target.value.replace(/\D/g, ''))}
                  className="ledger-field"
                  placeholder="Contoh: 100.000"
                  required
                />
              </div>
            )}

            <div className="group">
              <Label htmlFor="edit-note" className="mb-2 block text-label font-medium text-[var(--ll-ink)] group-focus-within:text-[var(--ll-accent)]">Catatan</Label>
              <textarea
                id="edit-note"
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
                className="ledger-field ledger-textarea h-24"
              />
            </div>

            <div className="flex flex-col gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                aria-busy={saving}
                className="ledger-cta flex h-14 w-full items-center justify-center rounded-full font-medium"
              >
                {saving ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin mr-2" /> : 'Simpan Perubahan'}
              </button>
              <button
                type="button"
                onClick={() => setEditBilling(null)}
                className="h-10 text-sm text-[var(--ll-muted)] outline-none hover:underline"
              >
                Batal
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>}
    </LedgerPage>
  );
}
