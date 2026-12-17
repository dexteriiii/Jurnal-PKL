# Jurnal PKL Digital

Aplikasi web pencatatan dan rekapitulasi jurnal kegiatan Praktik Kerja Lapangan (PKL) harian berbasis **Next.js** dan **Supabase**.

🌐 **Live Demo:** [https://jurnal-pkl-nine.vercel.app/](https://jurnal-pkl-nine.vercel.app/)

---

## ✨ Fitur Utama

- **Autentikasi Pengguna (Admin-Managed)**
  - Login aman menggunakan Supabase Auth (tanpa registrasi mandiri; akun dikelola langsung oleh admin).
- **Dashboard Aktivitas Harian**
  - Catat jurnal harian lengkap dengan tanggal, status kehadiran (`Hadir`, `Izin`, `Sakit`, `Libur`), uraian kegiatan, dan catatan/kendala.
  - Upload lampiran foto dengan **pratinjau langsung** sebelum disimpan.
  - **Edit & Hapus Jurnal** termasuk fitur **Lihat Gambar** (modal pratinjau ukuran penuh), ganti foto, serta **Hapus Gambar** tersimpan (otomatis membersihkan file di Supabase Storage).
- **Rekap & Download Word (`/rekap`)**
  - Filter berdasarkan **rentang waktu tanggal** (*Dari Tanggal* – *Sampai Tanggal* atau preset cepat *Semua Data*, *7 Hari Terakhir*, *Bulan Ini*).
  - Filter berdasarkan **status kehadiran** (`Semua Status`, `Masuk (Hadir)`, `Sakit`, `Izin`, `Libur`).
  - Ringkasan statistik kehadiran dan opsi menyertakan lampiran foto.
  - Unduh langsung sebagai file **Microsoft Word (`.doc`)** berukuran A4 yang siap dibuka dan diedit di Microsoft Word maupun Google Docs.
- **Optimasi Performa**
  - Optimasi Core Web Vitals (LCP, INP, CLS) dengan `next/image` (AVIF/WebP), `next/font/google`, lazy-loading modal, memoized history list, dan query kolom spesifik.

---

## 🛠️ Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack)
- **UI & Styling:** React 19, Tailwind CSS v4
- **Backend & Database:** Supabase (PostgreSQL, Auth, Storage)
- **Hosting:** Vercel

---

## 🚀 Menjalankan Secara Lokal

1. **Clone repository**
   ```bash
   git clone https://github.com/dexteriiii/Jurnal-PKL.git
   cd Jurnal-PKL
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Konfigurasi Environment Variables**
   Buat file `.env.local` di root project:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```

4. **Setup Database & Storage di Supabase**
   - Pastikan tabel `public.journals` memiliki kolom: `id`, `user_id`, `tanggal` (`date`), `status` (`text`), `kegiatan` (`text`), `catatan` (`text`), `image_url` (`text`).
   - Buat bucket Storage bernama `journal-images` (centang **Public**) dan tambahkan RLS policy untuk `SELECT` (public) serta `INSERT`, `UPDATE`, `DELETE` (authenticated).

5. **Jalankan server development**
   ```bash
   npm run dev
   ```
   Buka [http://localhost:3000](http://localhost:3000) di browser.
