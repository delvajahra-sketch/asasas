# FINTECH INSIGHT V2 — Gemini + Supabase + Vercel

Fitur:
- Tempel daftar pinjaman di web lalu baca dengan Gemini.
- Pratinjau dan konfirmasi sebelum menyimpan ke Supabase.
- Edit nama, nominal, tanggal, bunga, dan status Aktif/Lunas/Galbay pada tabel peminjam.
- Dashboard jumlah peminjam, pokok, galbay, dan estimasi pokok + bunga galbay.
- Target modal yang bisa diedit dan disimpan.
- Simulasi PUTAR/BACK yang dapat diatur: modal awal, pinjaman/orang, BACK/orang, tanggal mulai, jumlah putaran, dan dua potongan.
- Pengaturan tersimpan di Supabase.

## Supabase
1. Buka SQL Editor > New Query.
2. Jalankan seluruh isi `supabase-schema.sql`.
3. Pastikan tabel `loan_records`, `import_batches`, dan `app_settings` muncul di Table Editor.
4. Gunakan Project URL dan server-only Secret/Service Role Key sebagai environment variable Vercel. Jangan masukkan Secret Key ke browser atau GitHub.

Jika tabel lama sudah ada, skrip ini memakai `create table if not exists`; bila tabel lama tidak memiliki kolom yang baru, jalankan migrasi ALTER TABLE yang sesuai atau periksa error SQL.

## Gemini
Buat API key di Google AI Studio: https://aistudio.google.com/app/apikey

## Vercel
1. Upload seluruh isi folder project ini ke GitHub.
2. Import repository ke Vercel, Framework Preset `Other`, Root Directory `./`.
3. Set Environment Variables:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `GEMINI_API_KEY`
   - `FINTECH_ADMIN_PASSWORD`
   - `GEMINI_MODEL=gemini-2.5-flash`
   - `AMOUNT_UNIT=thousand` (angka 150 dibaca Rp150.000)
4. Deploy / Redeploy.
5. Buka website, login dengan FINTECH_ADMIN_PASSWORD, lalu klik Hubungkan database.

## Keamanan
- Endpoint Vercel dilindungi password admin sederhana. Gunakan password panjang dan unik. Untuk penggunaan multi-user/produksi, tingkatkan ke Supabase Auth dan RLS per pengguna.
- Secret/Service Role key dan Gemini API key hanya berada di environment server Vercel.
- Jangan pernah menempelkan atau mengirim key rahasia ke chat, screenshot, atau repository.
- AI bisa salah membaca angka/nama; selalu periksa pratinjau.
- Status galbay dan bunga harus didasarkan pada data/perjanjian nyata; dashboard hanya menghitung estimasi.

## V3 — Jadwal tambahan PNC
- Jadwal tambahan default: PNC 2 Desember 2026, jatuh tempo 4 Desember 2026.
- Jadwal PNC ini langsung tampil di rekap sebagai PNC 2 Desember 2026 dengan jatuh tempo 4 Desember 2026, terpisah dari simulasi modal karena nominal/modal khusus belum diberikan.
- Kolom jadwal dapat diedit dan disimpan di bagian Target.
- Untuk database V2, jalankan kembali `supabase-schema.sql`; migrasi memakai `ADD COLUMN IF NOT EXISTS`.
