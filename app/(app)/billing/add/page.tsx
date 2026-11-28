'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FilePlus, Loader2, UserRound, MapPin, Phone, Check } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { useCurrentUser } from '@/components/CurrentUserProvider';
import { isValidOptionalPhoneNumber } from '@/lib/form-validation';

interface Package {
  _id: string;
  name: string;
  price: number;
  speed: string;
  description: string;
}

export default function AddCustomerPage() {
  const currentUser = useCurrentUser();
  const canManageData = currentUser?.roles.some((role) => role === 'admin' || role === 'superadmin') ?? false;
  const router = useRouter();
  const [packages, setPackages] = useState<Package[]>([]);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [packageId, setPackageId] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetch('/api/packages')
      .then((response) => response.json())
      .then(setPackages)
      .catch(() => toast.error('Gagal mengambil daftar paket'));
  }, []);


  const formatRupiah = (amount: number) => new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR', minimumFractionDigits: 0,
  }).format(amount);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !address.trim() || !packageId) {
      toast.error('Nama, alamat, dan paket wajib diisi');
      return;
    }
    if (!isValidOptionalPhoneNumber(phone)) {
      toast.error('Nomor HP harus berisi 8-15 angka; format +, spasi, titik, kurung, atau tanda hubung diperbolehkan.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, address, phone, packageId }),
      });
      const data = await response.json();

      if (!response.ok) {
        toast.error(data.error || 'Gagal menambahkan pelanggan');
        return;
      }

      toast.success('Pelanggan berhasil ditambahkan');
      setSuccess(true);
      setName('');
      setAddress('');
      setPhone('');
      setPackageId('');
      setTimeout(() => setSuccess(false), 2400);
    } catch {
      toast.error('Terjadi kesalahan. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  if (!canManageData) {
    return (
      <Card className="mx-auto max-w-md border-border/60">
        <CardHeader>
          <CardTitle>Akses hanya baca</CardTitle>
          <CardDescription>Halaman ini hanya tersedia untuk akun admin.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-6 px-1">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Tambah Pelanggan</h1>
        <p className="text-sm text-muted-foreground">Daftarkan pelanggan sebelum menambahkan tagihan bulanannya</p>
      </div>

      <Card className="overflow-hidden border-border/60">
        <CardHeader className="space-y-2 border-b border-border/60 bg-muted/20 pb-5">
          <CardTitle className="flex items-center gap-3 text-lg font-semibold">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FilePlus className="h-5 w-5" />
            </span>
            Data Pelanggan
          </CardTitle>
          <CardDescription className="text-sm">Data pelanggan akan digunakan pada halaman detail pelanggan.</CardDescription>
        </CardHeader>
        <CardContent className="p-5 sm:p-6">
          <form onSubmit={handleSubmit} className="space-y-5" aria-live="polite">
            <div className="space-y-2">
              <Label htmlFor="customer-name" className="text-sm font-medium">
                Nama Pelanggan <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="customer-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder=""
                  className="h-12 pl-10 focus-visible:ring-primary/30"
                  required
                  minLength={2}
                  autoComplete="name"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="customer-address" className="text-sm font-medium">
                Alamat <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="customer-address"
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  placeholder=""
                  className="h-12 pl-10 focus-visible:ring-primary/30"
                  required
                  minLength={3}
                  autoComplete="street-address"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="customer-phone" className="text-sm font-medium">HP</Label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="customer-phone"
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder=""
                  autoComplete="tel"
                  inputMode="tel"
                  maxLength={24}
                  aria-describedby="customer-phone-hint"
                  className="h-12 pl-10 focus-visible:ring-primary/30"
                />
              </div>
              <p id="customer-phone-hint" className="text-xs text-muted-foreground">Opsional. Jika diisi, gunakan 8-15 angka.</p>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">
                Paket <span className="text-destructive">*</span>
              </Label>
              <div className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {packages.map((pkg) => {
                  const active = packageId === pkg._id;
                  return (
                    <button
                      key={pkg._id}
                      type="button"
                      onClick={() => setPackageId(pkg._id)}
                      className={`min-w-[78%] snap-center flex flex-col items-start gap-1 rounded-xl border p-4 text-left transition-all duration-150 sm:min-w-[48%] ${
                        active
                          ? 'border-primary bg-primary/5 shadow-sm'
                          : 'border-border/60 bg-background hover:border-primary/40 hover:bg-accent/30'
                      }`}
                    >
                      <span className="flex w-full items-center justify-between">
                        <span className="text-sm font-semibold">{pkg.name}</span>
                        <span className={`text-xs ${active ? 'text-primary' : 'text-muted-foreground'}`}>{pkg.speed}</span>
                      </span>
                      <span className="text-lg font-bold tabular-nums">{formatRupiah(pkg.price)}</span>
                      <span className="text-xs text-muted-foreground line-clamp-2">{pkg.description}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="sticky bottom-0 -mx-5 -mb-5 mt-2 flex flex-row gap-3 border-t border-border/60 bg-background/95 p-5 backdrop-blur sm:static sm:mx-0 sm:mb-0 sm:border-0 sm:bg-transparent sm:p-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push('/dashboard')}
                className="h-12 flex-1"
              >
                Batal
              </Button>
              <Button type="submit" disabled={loading} className="h-12 flex-1">
                {success ? (
                  <>
                    <Check className="h-4 w-4 mr-2" />
                    Tersimpan
                  </>
                ) : loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  'Simpan'
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}