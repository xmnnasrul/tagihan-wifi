# PRD — Design System "Buku Tagihan" (Acuan Multi-Halaman)

Status: acuan desain untuk semua halaman app
Tanggal: 28 November 2026
Cakupan: seluruh UI (mobile-first, light + dark)
Referensi skill: design-mastery (alur), anti-slop-design (anti-generic), modern-web-guidance (web best practice)
Dokumen terkait: `app/globals.css`, `app/layout.tsx`, `tailwind.config.ts`, `components/*`

## 1. Tujuan

Menyediakan acuan desain tunggal supaya setiap halaman terasa satu keluarga: karakter "buku tagihan petugas WiFi", konsisten, cepat, aksesibel, tanpa dekorasi berlebih. Login adalah implementasi pertama; halaman lain mengikuti token dan pola yang sama.

## 2. Prinsip (anti-slop)

- Identitas domain: setiap layar harus berkaitan dengan tagihan WiFi lapangan (pelanggan, tagihan, kunjungan), bukan template generik.
- Satu aksen: teal brand, hanya untuk fokus, label aktif, CTA.
- Tidak menambah dependency baru (font, ikon, animasi). Reuse `lucide-react`, CSS, `ThemeToggle`.
- Kecepatan utama: minimal langkah, target sentuh 44 px, input 16 px (anti zoom iOS).
- Mobile-first, satu tangan.
- Aksesibilitas wajib: kontras WCAG AA, fokus keyboard, reduced motion, autofill.

## 3. Token Warna (globals.css)

Gunakan variabel `--ll-*`. Nilai light/dark:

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

Kontras minimal: teks/latar >= 4.5:1.

## 4. Tipografi

- UI/judul: Inter (`--font-inter`), fallback sistem.
- Label mesin: `.ledger-mono`, 11 px, tracking 0.16em, uppercase, mono sistem.
- Judul: `clamp(2.65rem, 11.5vw, 3.4rem)`, bobot 500, line-height 0.98, tracking -0.045em, max 11ch.
- Paragraf: 15 px, line-height 1.55, max 31ch.
- Input: 16 px (anti zoom iOS), label field 13 px.
- Bobot hanya 400 dan 500.

## 5. Tata Letak

- Root: `.ledger-page`, `min-h-dvh`, flex kolom, max-width 520 px.
- Padding tepi: 20 px.
- Header: logo WiFi + "Tagihan WiFi", ThemeToggle 44x44, safe-area atas.
- Sheet: menempel bawah mobile (`mt-auto`, radius atas 26 px, padding bawah + safe-area); kartu radius 26 px di >=768 px margin bawah 40 px.
- Input: tinggi 56 px, radius 14 px.
- CTA: tinggi 56 px, pil penuh, lebar 100%.
- Urutan tab: toggle tema -> field utama -> ... -> submit.

## 6. Ornamen (web-guidance + anti-slop)

- `ledger-rules`: garis tiap 32 px, tinggi 58vh, memudar ke bawah.
- `ledger-grain`: noise SVG feTurbulence, opacity 0.05 multiply (light), 0.08 overlay (dark).
- `ledger-signal`: SVG 640x640, `width: min(170vw, 760px)`, anchor kiri bawah, opacity 0.85, `aria-hidden`.
- Semua ornamen `pointer-events: none`, di bawah konten.
- Reduced motion: matikan animasi/transisi, isi busur penuh, nonaktifkan breathe.

## 6.5. Custom Dropdown & Listbox (Design System)

- **Trigger Button**: Tinggi 40 px, radius 12 px (`rounded-xl`), border tipis `--ll-line`, latar belakang `--ll-field`, teks font medium/semibold, dilengkapi ikon panah berotasi halus (`transition-transform duration-200`).
- **Popover Menu**: Posisi absolut di bawah trigger, lebar menyesuaikan, sudut radius 16 px (`rounded-2xl`), border tipis `--ll-line`, latar belakang `--ll-sheet` dengan efek blur (`backdrop-blur-xl`), shadow tebal.
- **Item Option**: Padding vertikal/horizontal nyaman, radius 12 px (`rounded-xl`), item aktif menggunakan latar belakang aksen `--ll-accent` dan teks `--ll-cta-ink` dengan indikator titik kecil. Item hover menggunakan transisi warna halus tanpa merusak kontras.
- **Motion**: Menggunakan `framer-motion` durasi 0.16s ease-out dengan animasi scale (0.96 -> 1) dan fade-in. Handle klik di luar (`mousedown listener`) untuk menutup otomatis.

| Elemen | Durasi/Easing | Catatan |
|---|---|---|
| Sheet naik | 0.7 s cubic-bezier(.16,1,.3,1), delay .05 s | geser 32 px |
| Hero reveal | 0.62 s ease-out, stagger .04/.12/.2 s | geser 10 px |
| Busur menggambar | 1.15 s / 1.4 s ease-out | stroke-dashoffset 900->0 |
| Napas busur luar | 6 s ease-in-out, mulai 1.6 s | opacity .35->.8 |
| Error masuk | 0.22 s | geser -4 px |
| CTA pressed | 180 ms | scale 0.97 |
| Field fokus | 150 ms | inset 2 px accent |

`prefers-reduced-motion: reduce` mematikan seluruh animasi/transisi halaman.

## 8. Alur Desain (design-mastery)

1. Baca konteks domain (pelanggan, tagihan, kunjungan).
2. Pilih referensi nyata (buku tagihan petugas).
3. Terapkan token warna + tipografi.
4. Bangun layout mobile-first.
5. Tambah ornamen minimal (grain, rules, signal).
6. Validasi aksesibilitas (kontras, fokus, reduced motion, autofill).
7. Verifikasi state (default light/dark, fokus, error, loading, autofill, reduced motion, skeleton).

## 9. State Wajib

1. Default light
2. Default dark
3. Field fokus
4. Password terlihat (jika ada)
5. Error validasi/API
6. Loading (spinner + teks, tombol disabled, aria-busy)
7. Autofill
8. Reduced motion
9. Skeleton route (bentuk sama, tanpa animasi masuk)

## 10. Aksesibilitas

- Target minimal 44x44 px (toggle, tombol mata); CTA 56 px.
- Fokus terlihat: field inset accent; CTA dan tombol `ring-2` accent dengan offset sheet.
- Label via `htmlFor`/`id`; tidak mengandalkan placeholder.
- Error `role="alert"`, ikon dekoratif `aria-hidden`.
- SVG ornamen `aria-hidden` dan `focusable="false"`.
- Satu `h1` per halaman; judul form `h2` dengan `aria-labelledby`.
- Tidak ada tautan mati.
- Teks bisa diperbesar; tidak ada `overflow-x` pada 320-1440 px.

## 11. Performa & Teknis (modern-web-guidance)

- Server component layout; halaman interaktif `'use client'`.
- Tanpa dependency baru.
- Font via `next/font` (self-host).
- Ornamen hanya CSS/SVG inline; tidak ada raster.
- Grain data-URI ~0.5 KB.
- Satu keyframe hidup (breathe) pada elemen opacity, bukan layout.

## 12. Acceptance Criteria (umum)

- [ ] Halaman render di light + dark.
- [ ] `npx tsc --noEmit` lolos.
- [ ] `npx eslint` bersih untuk file yang diubah.
- [ ] Inter benar-benar termuat.
- [ ] Tidak ada overflow horizontal pada 320, 360, 390, 430, 768, 1024, 1440 px.
- [ ] Input 56 px, teks 16 px, CTA 56 px, target tema 44 px.
- [ ] Semua pasangan teks/latar >= 4.5:1.
- [ ] Fokus keyboard terlihat.
- [ ] Reduced motion mematikan animasi dan breathe.
- [ ] Autofill tidak menutupi teks.
- [ ] Skeleton memakai ground/sheet yang sama.

## 13. Risiko

| Risiko | Keputusan |
|---|---|
| Metafora terlalu "kertas" | Batasi grain 5-8%, garis 1 px, arc tipis 1.25 px |
| Ornamen mengganggu keterbacaan | Ornamen di belakang konten, opacity 0.85, area teks bersih |
| Animasi memperlambat | Total masuk <1 s, tidak ada animasi yang menahan interaksi |
| Dead link | Tidak dibuat karena belum ada alur |
| Angka palsu | Tidak ditampilkan |

## 14. Di Luar Cakupan

- Perubahan API, skema database, atau logika bisnis.
- Reset password, registrasi, MFA (belum ada API).
- Ilustrasi raster atau maskot.
- Rebranding halaman lain tanpa mengikuti token ini.
