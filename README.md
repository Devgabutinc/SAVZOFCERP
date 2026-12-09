# savz.ofc ERP

> **Your Solution For Every Custom Need** — Sistem Operasi Bisnis (ERP) end-to-end untuk manajemen order konveksi, sablon, bordir, dan fabrikasi pakaian custom.

---

## Ringkasan

**savz.ofc ERP** mengelola alur kerja bisnis apparel custom dari tahap penawaran hingga pelunasan dan laporan laba rugi dalam satu aplikasi web yang tersinkronisasi secara real-time di berbagai perangkat (desktop dan mobile) menggunakan **Firebase Firestore**.

---

## Fitur Utama

### 1. Penjualan & Dokumen Komersial
- **CRM / Customers**: Manajemen data pelanggan, riwayat order, dan kontak.
- **Quotation & Proposal**: Pembuatan penawaran harga lengkap dengan detail bahan, warna, sablon/bordir, breakdown ukuran, serta cetak PDF otomatis dengan *text wrapping* rapi dan blok *Syarat & Ketentuan Berlaku* berformat rich-text (tebal, miring, garis bawah, daftar angka, dan poin).
- **Sales Orders (SO)**: Konversi penawaran menjadi Sales Order resmi lengkap dengan cetak PDF SO.
- **Invoice DP & Pelunasan**: Pelacakan multi-tahap DP dan sisa tagihan yang terhitung dinamis dari riwayat transaksi keuangan, beserta cetak PDF Invoice DP & Pelunasan.

### 2. Operasional Produksi & Vendor
- **Project Management**: Pantau seluruh proyek aktif, deadline, dan status pembayaran.
- **SPK (Surat Perintah Kerja Vendor)**: Penerbitan dan cetak PDF SPK untuk vendor jahit (CMT), sablon, dan bordir, lengkap dengan pelacakan pembayaran ongkos vendor.
- **Jadwal Produksi (Kanban)**: Papan kanban interaktif untuk memantau progres produksi per tahapan.
- **Live Chat & Diskusi Team**: Komunikasi internal lintas peran (Owner, Finance, Vendor, dan Tim Produksi).
- **Update Progress & Portal Tracking Customer**: Notifikasi WhatsApp (via Fonnte) serta portal tracking publik untuk pelanggan memantau progres pesanan.

### 3. Material, Gudang & Keuangan
- **BOM & Pembelian Material**: Pengelolaan kebutuhan material (*Bill of Materials*) per proyek dan pemenuhan dari stok atau pembelian baru.
- **Stok Material & Gudang (Inventory)**: Pencatatan mutasi masuk/keluar dengan pemisahan alur **Beli Baru** (memotong saldo kas/bank & tercatat sebagai beban material) dan **Sisa Stok / Stock Opname** (menambah aset stok tanpa memotong kas/bank).
- **Keuangan & Kas/Bank**:
  - Jurnal mutasi lintas rekening/dompet & transfer antar akun.
  - Monitoring **Hutang & Piutang** (piutang order customer, hutang ongkos SPK vendor, pinjaman pemilik, serta hutang supplier/bank).
  - Neraca, Arus Kas, Aset Tetap, Evaluasi Kategori Bulanan, dan **Audit & Sinkronisasi DB** 1-klik untuk rekonsiliasi otomatis proyek dan transaksi.
- **HPP & Laporan Profit**: Perhitungan Harga Pokok Produksi (HPP) dan margin keuntungan per proyek.

### 4. Konfigurasi Toko Tersinkronisasi Cloud
- Pengaturan nama toko, alamat workshop, logo, tanda tangan digital, rekening pembayaran resmi, footer PDF, serta template *Syarat & Ketentuan* tersimpan di Cloud Database Firestore sehingga perubahan dari satu perangkat langsung aktif di seluruh perangkat lain.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide React, Recharts, Motion
- **Backend / Dev Server**: Node.js, Express, Vite
- **Database**: Firebase Firestore (real-time sync)
- **Dokumen PDF**: jsPDF

---

## Menjalankan Proyek Secara Lokal

### Prasyarat
- Node.js 18+ (disarankan Node 20+)
- `npm` atau `bun`

### 1. Instalasi Dependensi
```bash
npm install
```

### 2. Konfigurasi Environment Variables
Salin `.env.example` menjadi `.env` lalu sesuaikan nilainya:
```bash
cp .env.example .env
```

Variabel lingkungan yang digunakan (lihat `.env.example`):
- `GEMINI_API_KEY` — API key untuk integrasi server-side (opsional jika menggunakan fitur terkait).
- `APP_URL` — URL aplikasi yang sedang berjalan.

Konfigurasi Firebase client dimuat dari `firebase-applet-config.json`.

### 3. Jalankan Mode Development
Server development berjalan di port `3000`:
```bash
npm run dev
```

### 4. Build & Jalankan Mode Production
```bash
npm run build
npm start
```

### 5. Type-check / Lint
```bash
npm run lint
```

---

## Struktur Direktori Utama

```text
├── server.ts                   # Express server + Vite middleware (port 3000)
├── firestore.rules             # Aturan keamanan Firebase Firestore
├── firebase-applet-config.json # Konfigurasi project Firebase
├── src/
│   ├── App.tsx                 # Shell aplikasi & navigasi peran
│   ├── types.ts                # Definisi tipe TypeScript ERP
│   ├── context/ERPContext.tsx  # State management & sinkronisasi Firestore
│   ├── components/             # Modul-modul UI (Finance, Inventory, Quotation, SPK, dll.)
│   └── utils/                  # Generator PDF, formatter rich-text, & helper profil toko
└── package.json
```

---

## Credits

Built with **Google AI Studio**.
