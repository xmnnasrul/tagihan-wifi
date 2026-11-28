# PRD — Desain Login "Buku Tagihan"

Status: diterapkan di working tree, belum di-commit
Tanggal: 28 November 2026
Cakupan: halaman `/login` (light + dark, mobile-first)
Dokumen terkait: `app/login/page.tsx`, `app/login/loading.tsx`, `app/globals.css`, `app/layout.tsx`

## 1. Ringkasan

Ganti halaman login generik (kartu tengah + gradient) dengan halaman yang membaca seperti **sampul buku tagihan petugas WiFi**. Form login tampil sebagai lembar nota yang naik dari bawah layar; latar memakai kertas bergaris, butiran halus, dan busur sinyal WiFi yang juga berfungsi sebagai garis buku.

Tujuan visual bukan dekorasi. Bahasa dokumen dipakai supaya petugas langsung paham konteks: ini pintu masuk ke catatan pelanggan, tagihan, dan kunjungan.

## 2. Latar Belakang

Login lama berbentuk card terpusat dengan pola umum: hero gradient, form di tengah, tanpa kaitan visual ke isi aplikasi. Dua masalah:

1. **Tidak berkarakter.** Sulit dibedakan dari template login lain.
2. **Tidak menjelaskan produk.** Pengguna baru tidak dapat petunjuk bahwa aplikasi ini mengelola tagihan WiFi lapangan.

Halaman login adalah satu-satunya layar yang dilihat semua petugas setiap hari. Layar ini layak punya identitas, tetapi tidak boleh mengorbankan kecepatan masuk.

## 3. Tujuan

- Memberi identitas visual yang khas dan terkait domain tagihan WiFi.
- Menjaga login tetap cepat: dua field, satu tombol, tanpa langkah tambahan.
- Mobile-first; nyaman dipakai satu tangan di HP lapangan.
- Mendukung light dan dark mode secara setara.
- Memenuhi aksesibilitas: kontras, fokus keyboard, reduced motion, autofill.
- Tidak menambah dependency baru.

## 4. Non-tujuan

- Tidak membuat alur reset password atau "lupa password". Belum ada API-nya; tautan mati dilarang.
- Tidak menampilkan angka/statistik live di halaman login produksi.
- Tidak menambah login sosial, OTP, remember-me, atau captcha.
- Tidak mengubah kontrak `/api/auth/login`, validasi zod, maupun tujuan redirect.
- Tidak menambah font, ikon, atau library animasi baru.

## 5. Pengguna & Konteks

- **Petugas/admin** membuka aplikasi dari HP, sering di lapangan, satu tangan, cahaya berubah.
- **Desktop** dipakai saat rekap di kantor; bukan target utama.
- Login berulang; tolok ukur utama adalah waktu sampai dashboard, bukan kesan visual.

## 6. Konsep Desain

**"Sampul buku tagihan."**

- Latar: kertas ledger mint-krem, garis tipis horizontal, grain film.
- Tiga busur konsentris dari kiri bawah: sinyal WiFi sekaligus garis buku.
- Form: lembar nota (`ledger-sheet`) yang naik dari bawah, bukan kartu mengambang di tengah.
- Label mesin: teks mono huruf kapital berjarak lebar untuk metadata ("Akses petugas", "Hal. 01", strip domain).
- Aksen tunggal: teal brand, hanya untuk fokus, label aktif, dan CTA.
- Tipografi: Inter untuk UI/judul; mono sistem untuk label mesin. Hanya bobot 400/500.

Detail yang diterima: judul turun ke dua-tiga baris dengan tracking rapat, garis putus-putus sebagai pemisah dokumen, nomor halaman fiktif tetapi konsisten dengan metafora, tekan tombol terasa fisik (scale 0.97).

## 7. Persyaratan Fungsional

Tidak berubah dari implementasi lama:

| Kebutuhan | Perilaku |
|---|---|
| Validasi | `loginSchema` zod; pesan umum "Username atau password tidak valid." |
| Submit | `POST /api/auth/login`, kirim `{ username, password }` |
| Sukses | `router.replace('/dashboard')` |
| Gagal API | Tampilkan `data.error` atau "Login gagal" |
| Gagal jaringan | "Terjadi kesalahan. Coba lagi." |
| Anti double-submit | Ref `isSubmitting` + tombol disabled saat loading |
| Loading | Spinner + "Memeriksa akun...", `aria-busy="true"` |
| Error | Blok `role="alert"`, ikon `AlertCircle`, animasi masuk 220 ms |
| Password | Tombol tampil/sembunyi, `aria-pressed`, label Indonesia |
| Tema | `ThemeToggle` ukuran ikon 44×44 di header |
| Atribut input | `autocomplete`, `inputMode`, `enterKeyHint`, `minLength`, `maxLength`, `pattern` dipertahankan |

## 8. Persyaratan Visual

### 8.1 Token warna

| Token | Light | Dark |
|---|---|---|
| `--ll-ground-top` | `#d8eae1` | `#07191a` |
| `--ll-ground-bottom` | `#eef1e4` | `#0c2323` |
| `--ll-ink` | `#102e2e` | `#eef4ec` |
| `--ll-muted` | `#4a6862` | `#a9c3ba` |
| `--ll-sheet` | `#f8f8f0` | `#102728` |
| `--ll-field` | `#edf1e7` | `#163133` |
| `--ll-field-active` | `#e4ece2` | `#1a383a` |
| `--ll-placeholder` | `#546d67` | `#86a39c` |
| `--ll-accent` | `#0c6d66` | `#62d8c9` |
| `--ll-cta` | `#0f3b3a` | `#7fe3d2` |
| `--ll-cta-ink` | `#f4f7ec` | `#062524` |
| `--ll-cta-hover` | `#0a302f` | `#9cefe1` |
| `--ll-line` | `rgba(16,46,46,.16)` | `rgba(238,244,236,.16)` |
| `--ll-error-bg` | `#fbe3dc` | `#3d1d19` |
| `--ll-error-ink` | `#7a2316` | `#ffc9bd` |
| `--ll-arc` | `rgba(16,46,46,.26)` | `rgba(127,227,210,.34)` |
| `--ll-rules` | `rgba(16,46,46,.075)` | `rgba(238,244,236,.06)` |

Kontras teks terukur (rasio, target WCAG AA 4.5:1):

- Light: ink/sheet 13.55, muted/ground 4.87–5.32, accent/sheet 5.80, placeholder/field 4.63, error 8.23, CTA 11.34.
- Dark: ink/sheet 13.99, muted/sheet 8.34, muted/ground 9.63, accent/sheet 9.07, placeholder/field 5.08, error 10.33, CTA 10.65.

### 8.2 Tipografi

- Body/UI: Inter dari `next/font/google`, diekspos sebagai `--font-inter`, dipakai eksplisit di `body`. Fallback: `ui-sans-serif`, `system-ui`, `-apple-system`, `Segoe UI`, `Roboto`, `Helvetica Neue`, Arial, sans-serif.
- Judul: `clamp(2.65rem, 11.5vw, 3.4rem)`, bobot 500, line-height 0.98, tracking `-0.045em`, maksimum 11ch.
- Paragraf: 15 px, line-height 1.55, maksimum 31ch.
- Label mesin: `.ledger-mono`, 11 px, tracking 0.16em, uppercase, font mono sistem.
- Input: 16 px (mencegah zoom iOS), label field 13 px.
- Bobot hanya 400 dan 500.

### 8.3 Tata letak

- Root: `.ledger-page`, `min-h-dvh`, flex kolom, lebar konten maksimum 520 px.
- Padding tepi: 20 px.
- Header: logo WiFi + kata "Tagihan WiFi", ThemeToggle 44×44, safe-area atas.
- Hero: judul, paragraf, strip mono "Pelanggan / Tagihan / Kunjungan".
- Sheet: menempel bawah di mobile (`mt-auto`, radius atas 26 px, padding bawah + safe-area), menjadi kartu radius 26 px di ≥768 px dengan margin bawah 40 px.
- Input: tinggi 56 px, radius 14 px.
- CTA: tinggi 56 px, pil penuh, lebar 100%.
- Urutan tab: toggle tema → username → password → tampil password → submit.

### 8.4 Ornamen

- `ledger-rules`: garis tiap 32 px (31 px transparan + 1 px garis), tinggi 58vh, memudar ke bawah.
- `ledger-grain`: noise SVG `feTurbulence`, opacity 0.05 multiply (light), 0.08 overlay (dark).
- `ledger-signal`: SVG 640×640, `width: min(170vw, 760px)`, anchor kiri bawah, opacity 0.85, `aria-hidden`.
- Tiga busur: solid, putus-putus, jauh + breathe.
- Semua ornamen `pointer-events: none`, di bawah konten.

## 9. Motion

| Elemen | Durasi/Easing | Catatan |
|---|---|---|
| Sheet naik | 0.7 s `cubic-bezier(.16,1,.3,1)`, delay .05 s | geser 32 px |
| Hero reveal | 0.62 s ease-out, stagger .04/.12/.2 s | geser 10 px |
| Busur menggambar | 1.15 s / 1.4 s ease-out | `stroke-dashoffset` 900→0 |
| Napas busur luar | 6 s ease-in-out, mulai 1.6 s | opacity .35→.8 |
| Error masuk | 0.22 s | geser -4 px |
| CTA pressed | 180 ms | scale 0.97 |
| Field fokus | 150 ms | inset 2 px accent |

`prefers-reduced-motion: reduce` mematikan seluruh animasi/transisi halaman, mengisi busur penuh, dan menonaktifkan breathe. Satu elemen hidup saja (busur luar); sisanya berhenti setelah masuk.

## 10. State

Wajib ada dan sudah diverifikasi:

1. Default light — sheet, judul, field, CTA.
2. Default dark — ground `#07191a`, CTA terang `#7fe3d2` dengan teks gelap.
3. Field fokus — cincin inset 2 px accent, background field aktif, label ikut accent.
4. Password terlihat — ikon berubah, `aria-pressed` benar.
5. Error validasi/API — blok `role="alert"` + ikon, tombol kembali aktif.
6. Loading — spinner, teks "Memeriksa akun...", tombol disabled, `aria-busy`.
7. Autofill — latar field dipertahankan, teks terbaca, cincin accent.
8. Reduced motion — semua diam.
9. Skeleton route (`loading.tsx`) — bentuk ground, header, hero, sheet sama; tanpa animasi masuk.

## 11. Aksesibilitas

- Target minimal 44×44 px untuk toggle tema dan tombol mata; CTA 56 px.
- Fokus terlihat: field inset accent; CTA dan tombol mata `ring-2` accent dengan offset sheet.
- Label terhubung via `htmlFor`/`id`; tidak mengandalkan placeholder.
- Error `role="alert"`, ikon dekoratif `aria-hidden`.
- SVG ornamen `aria-hidden` dan `focusable="false"`.
- Judul halaman satu `h1`; judul form `h2` dengan `aria-labelledby`.
- Tidak ada tautan mati.
- Teks tetap bisa diperbesar; tidak ada `overflow-x` pada 320–1440 px.

## 12. Performa & Teknis

- Server component layout; halaman login `'use client'` karena state form.
- Tanpa dependency baru. Ikon dari `lucide-react`; animasi CSS; tema lewat `ThemeToggle` yang sudah ada.
- Font via `next/font` (self-host, tanpa request ke Google saat runtime).
- Ornamen hanya CSS/SVG inline; tidak ada gambar raster.
- Grain data-URI ±0.5 KB.
- Satu keyframe hidup (breathe) pada elemen opacity, bukan layout.

## 13. Acceptance Criteria

- [ ] `/login` mengembalikan 200 dan render di light + dark.
- [ ] `npx tsc --noEmit` lolos.
- [ ] `npx eslint app/login/page.tsx app/login/loading.tsx` bersih.
- [ ] Inter benar-benar termuat (`document.fonts` menunjukkan face `loaded`), bukan fallback.
- [ ] Tidak ada overflow horizontal pada 320, 360, 390, 430, 768, 1024, 1440 px.
- [ ] Input 56 px, teks 16 px, CTA 56 px, target tema 44 px.
- [ ] Semua pasangan teks/latar ≥4.5:1.
- [ ] Fokus keyboard terlihat pada toggle tema, username, password, tombol mata, CTA.
- [ ] Error API 401 menampilkan pesan server di blok alert.
- [ ] Loading menonaktifkan tombol dan mencegah submit ganda.
- [ ] Sukses login redirect ke `/dashboard`.
- [ ] Reduced motion mematikan animasi dan breathe.
- [ ] Autofill tidak menutupi teks atau mengubah latar jadi putih.
- [ ] Skeleton `loading.tsx` memakai ground/sheet yang sama.

## 14. Risiko & Keputusan

| Risiko | Keputusan |
|---|---|
| Metafora ledger terasa terlalu "kertas" | Batasi grain 5–8%, garis 1 px, arc tipis 1.25 px |
| Busur mengganggu keterbacaan hero | Busur di belakang konten, opacity 0.85, warna low-alpha, area teks tetap bersih |
| CTA terang di dark mode menyilaukan | Hanya 1 elemen terang; teks gelap 10.65:1; tidak ada permukaan besar lain yang terang |
| Animasi memperlambat login | Total masuk <1 s, tidak ada animasi yang menahan interaksi; reduced motion dihormati |
| Dead link "lupa password" | Tidak dibuat karena belum ada alur reset |
| Angka palsu di halaman produksi | Tidak ditampilkan |

## 15. Metrik

Belum ada analytics di halaman login. Usulan saat instrumentasi tersedia:

- Waktu dari render sampai submit sukses (p50/p95).
- Rasio submit gagal per perangkat.
- Jumlah submit ganda (target 0, sudah dicegah guard).
- Proporsi login dark mode.

## 16. Di Luar Cakupan

- Perubahan dashboard, API auth, atau skema database.
- Reset password, registrasi, MFA.
- Ilustrasi raster atau maskot.
- Rebranding halaman lain agar seragam dengan login.

## 17. Pertanyaan Terbuka

- Apakah metafora buku tagihan akan dipakai juga di halaman dashboard, atau berhenti di login?
- Perlu analytics login untuk mengukur metrik bagian 15?
- Perlu versi copy Inggris, atau tetap Indonesia saja?
