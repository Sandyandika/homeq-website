# Progress Implementasi HomeQ

Dokumen ini mencatat progres penyelarasan implementasi dengan
[PRD HomeQ](../product_requirements_document_prd_homeq.md).

Terakhir diperbarui: 12 Desember 2026.

## Status Ringkas

| Area | Status | Catatan |
|---|---|---|
| Insight peringkat | Selesai | Empat kategori memiliki grafik historis terpisah dan ekspor PPT masing-masing. |
| Ekspor PPT peringkat | Selesai | PPT berisi ringkasan perbandingan, grafik, dan leaderboard setiap kategori. |
| Insight website | Selesai | Properti paling dilihat dan klik WhatsApp dihitung per listing. |
| Ekspor PPT insight | Selesai | PPT berisi KPI, tren trafik/KPR, grafik properti, dan leaderboard bank. |
| HOMEQ REWARDS | Selesai untuk alur yang telah disepakati | Pendaftaran tidak lagi memberi tiket/referral otomatis; transaksi disahkan Admin. |
| Status listing | Sebagian selesai | API sudah membatasi transisi linear, tetapi UI memiliki beberapa kontrol yang perlu diselaraskan. |
| Migrasi Prisma | Selesai | Histori migration baseline dan migration transaksi Rewards tersedia. |
| Backup harian | Sebagian selesai | Workflow, enkripsi, dan lifecycle 30 hari tersedia; konfigurasi cloud dan restore perlu dilakukan. |
| Pengujian penerimaan | Sebagian selesai | 12 unit/acceptance test tersedia; belum ada suite browser Playwright. |

## Perubahan yang Sudah Selesai

### Insight Peringkat Agen

- Grafik tren tunggal yang menjumlahkan empat kategori diganti dengan empat
  grafik terpisah:
  - `BEST_LISTING`
  - `BEST_UNIT`
  - `BEST_ACHIEVEMENT`
  - `BEST_SELLING`
- Setiap grafik menampilkan satuan yang relevan: jumlah listing, jumlah unit,
  atau nominal Rupiah.
- Ekspor ranking ke PPT menerima data seluruh kategori beserta tren historis,
  ringkasan perbandingan periode, dan leaderboard terpisah.
- Implementasi UI berada di
  [RankingManager.tsx](../src/components/admin/RankingManager.tsx).
- Implementasi API dan pembentukan leaderboard berada di
  [rankings/route.ts](../src/app/api/admin/rankings/route.ts).

### Insight Website

- Insight tidak lagi mengelompokkan interaksi hanya berdasarkan proyek.
- Sistem menghitung views dan klik WhatsApp untuk setiap listing/properti
  terpisah.
- Hasil diurutkan berdasarkan jumlah views, kemudian jumlah klik WhatsApp.
- Eksport PPT Insight memuat grafik tren harian, properti paling banyak dilihat,
  klik WhatsApp per properti, serta top bank/program KPR.
- Implementasi berada di:
  - [admin/insights/route.ts](../src/app/api/admin/insights/route.ts)
  - [website-insights.ts](../src/lib/website-insights.ts)
  - [InsightManager.tsx](../src/components/admin/InsightManager.tsx)

### HOMEQ REWARDS

Aturan yang disepakati:

- Member yang bertransaksi menerima **1 tiket undian** untuk setiap transaksi
  yang disahkan Admin sebagai `VALID`.
- `validTransactionsCount` bertambah 1 untuk setiap transaksi valid.
- Referral dihitung sebagai valid sekali pada transaksi valid pertama member
  yang menggunakan kode referral.
- Pendaftaran dengan kode referral tidak otomatis menambah referral dan tiket.
- Status transaksi tersedia sebagai `PENDING`, `VALID`, atau `REJECTED`.

Tambahan implementasi:

- Master Admin untuk mencatat dan meninjau transaksi.
- Validasi transaksi dilakukan atomik melalui transaksi database.
- Perubahan validasi dicatat ke Audit Log.
- Migration Membersihkan counter lama yang sebelumnya bertambah saat pendaftaran.
- Implementasi UI:
  [RewardTransactionManager.tsx](../src/components/admin/RewardTransactionManager.tsx)
- Implementasi API:
  - [reward-transactions/route.ts](../src/app/api/admin/reward-transactions/route.ts)
  - [reward-transactions/[id]/route.ts](../src/app/api/admin/reward-transactions/[id]/route.ts)

### Status Listing

- API PATCH listing membatasi transisi berdasarkan alur:

  `DRAFT -> APPROVED -> PUBLISHED -> ARCHIVED`

- Transisi yang tidak linear ditolak.
- Implementasi shared lifecycle berada di
  [listing-status.ts](../src/lib/listing-status.ts).
- Pengujian lifecycle tercakup dalam
  [listing-status.test.ts](../src/lib/listing-status.test.ts).

### Migrasi dan Data

- Migration baseline MySQL awal tersedia di
  [20261212130000_initial_schema](../prisma/migrations/20261212130000_initial_schema).
- Migration reward transaksi tersedia di
  [20261212141000_reward_transactions](../prisma/migrations/20261212141000_reward_transactions).
- Migration Rewards mereset counter lama yang tidak berasal dari transaksi
  valid agar data dashboard tidak memunculkan angka historis palsu.
- Schema Prisma divalidasi dengan `npx prisma validate`.
- Instruksi deploy migration dan baseline database terdokumentasi di
  [operations.md](operations.md).

### Backup dan Pemulihan

- Workflow GitHub Actions harian tersedia pada pukul 18:17 UTC.
- Backup menggunakan `mysqldump --single-transaction`.
- Dump dikompresi dengan gzip dan dienkripsi GPG AES256.
- Backup disimpan ke prefix `homeq/daily/`.
- Lifecycle bucket 30 hari tersedia di
  [backup-lifecycle.json](../infra/backup-lifecycle.json).
- Script backup tersedia di
  [backup_mysql.py](../scripts/backup_mysql.py).
- Panduan secrets, variables, lifecycle bucket, dan restore tersedia di
  [operations.md](operations.md).

### RBAC dan Footer

- API Route mengembalikan:
  - `401 Unauthorized` untuk guest.
  - `403 Forbidden` untuk role terotentikasi yang tidak berwenang.
- Middleware menjaga halaman dan API Admin/Agen/Member.
- Kartu pengaduan dan footer menampilkan identitas
  `HomeQ by Times Property`.
- Nomor WhatsApp pengaduan hanya digunakan pada atribut `href` dan tidak
  dirender sebagai teks.
- Implementasi footer berada di
  [ComplaintAndFooter.tsx](../src/components/public/ComplaintAndFooter.tsx).

### Pengelompokan Cluster

- Pencarian menampilkan satu kartu per `project_id`.
- Nama cluster unik dibangun dari listing aktif pada proyek.
- Halaman detail proyek hanya menampilkan cluster yang memiliki listing aktif.
- Helper shared tersedia di
  [project-listings.ts](../src/lib/project-listings.ts).

## Keputusan dan Konvensi

- Kriteria transaksi valid: Admin mengonfirmasi transaksi berstatus
  `VALID`; transaksi `PENDING` belum dihitung dan `REJECTED` tidak dihitung.
- Referral valid dihitung sekali pada transaksi valid pertama member.
- Setiap transaksi valid memberi satu tiket kepada member yang bertransaksi.
- Status listing hanya dapat bergerak maju linear sesuai PRD.
- Penghapusan permanen hanya diperbolehkan untuk status `DRAFT` atau
  `ARCHIVED`, dengan konfirmasi kode listing.
- File gambar dikonversi ke WebP maksimal 1600 x 1200 dengan kualitas 82,
  dibatasi 5 MB asli dan 10 file per listing.

## Verifikasi yang Sudah Dijalankan

Berikut hasil verifikasi pada 12 Desember 2026:

- `npm run typecheck`: lulus.
- `npm test`: 12 dari 12 test lulus.
- `npx prisma validate`: lulus.
- `npm run build`: lulus untuk Next.js 16.5.0.
- Uji HTTP lokal:
  - endpoint Admin oleh guest: `401`.
  - endpoint Admin oleh role `AGENT`: `403`.
- Ekspor ranking PPT:
  - respons `200`.
  - MIME PPTX benar.
  - signature file dimulai dengan `504B0304` (format ZIP/PPTX).
- Backup script, lifecycle JSON, dan encoding migration diperiksa dan valid.

Test tersedia di [src/lib](../src/lib) mencakup:

- Footer dan nomor telepon pengaduan.
- Status lifecycle listing.
- Pengelompokan satu kartu proyek dengan cluster.
- Kalkulasi dan filter pencarian KPR.
- Grafik kategori ranking terpisah.
- RBAC dan respons 401/403.
- Ranking dashboard agent.
- Insight properti paling banyak dilihat.

## Sisa Pekerjaan Sebelum Rilis Produksi

### Prioritas Tinggi

1. Sinkronkan tombol UI listing dengan alur API:
   - Hilangkan `APPROVED -> ARCHIVED` dari aksi UI.
   - Hilangkan `ARCHIVED -> DRAFT`.
   - Pertahankan `PUBLISHED -> ARCHIVED`.
2. Hentikan fallback penyimpanan gambar lokal pada produksi.
   - Saat ini storage akan menyimpan ke `public/uploads` jika kredensial cloud
     belum tersedia.
   - Produksi sebaiknya gagal dengan error konfigurasi dan tidak menulis media
     ke filesystem aplikasi.
3. Perkuat validasi server KPR:
   - Tolak tenor di luar `minTenorYears`–`maxTenorYears`.
   - Validasi DP terhadap minimum DP listing saat `listingId` diberikan.
4. Terapkan migration Prisma ke database produksi setelah backup dan baseline
   schema benar-benar diverifikasi.

### Prioritas Sedang

1. Tambahkan retention policy/bucket retention untuk AuditLog minimal 2 tahun.
2. Tambahkan perlindungan append-only pada database atau role database yang
   tidak dapat melakukan UPDATE/DELETE pada audit log.
3. Tambahkan tahap konfirmasi eksplisit kedua pada hapus permanen listing.
4. Konfigurasi secrets dan variables GitHub untuk backup:
   - `HOMEQ_DATABASE_URL`
   - `BACKUP_ACCESS_KEY_ID`
   - `BACKUP_SECRET_ACCESS_KEY`
   - `BACKUP_ENCRYPTION_PASSPHRASE`
   - `BACKUP_S3_BUCKET`
   - `BACKUP_AWS_REGION`
   - `BACKUP_S3_ENDPOINT` apabila menggunakan R2/S3-compatible storage
5. Terapkan lifecycle object bucket dengan aturan 30 hari.
6. Jalankan restore database dari backup terenkripsi dan periksa integritas data.
7. Tambahkan suite acceptance browser untuk:
   - Footer dan nomor telepon tidak tampil sebagai teks.
   - Respons 401/403 pada endpoint mutasi.
   - Alur cluster multi-cluster.
   - Pop-card 5 detik, Escape, close, dan localStorage.
   - PPT/PPTX unduh dari UI.
   - Perilaku desktop/mobile.

### Prioritas Rendah

1. Migrasikan `src/middleware.ts` ke konfigurasi proxy Next.js 16 untuk
   menghilangkan peringatan build deprekasi.
2. Tambahkan validasi nomor WhatsApp member secara konsisten jika diputuskan
   bahwa nomor member perlu format yang sama dengan agen.
3. Tambahkan tes DB/integrasi nyata dengan database MySQL untuk migration,
   transaksi Rewards, dan status listing.

## Riwayat Perubahan Dokumen

### 12 Desember 2026

- Insight peringkat diselesaikan menjadi empat grafik terpisah.
- Ekspor PPT ranking dan insight website diperluas dengan grafik.
- Insight website dipindahkan dari ranking proyek ke ranking listing.
- Modul transaksional HOMEQ REWARDS ditambahkan.
- Counter referral/tiket lama didokumentasikan untuk migration/reset.
- Status listing diselaraskan pada alur linear API.
- Migration Prisma dan workflow backup harian ditambahkan.
- Test 401/403, footer, cluster, ranking, dan insight ditambahkan.
- Gap UI, storage, KPR, AuditLog, browser test, dan rilis produksi dicatat.

## Catatan Deploy

- Jangan jalankan migration sebelum database produksi dibackup.
- Untuk database baru: `npx prisma migrate deploy`.
- Untuk database lama yang sudah ada tetapi belum memiliki histori migration:
  baca instruksi baseline di [operations.md](operations.md) dan periksa drift
  sebelum menandai migration baseline sebagai applied.
- Pastikan `AUTH_SECRET` produksi kuat dan unik.
- Pastikan storage production tidak menggunakan fallback lokal.
- Pastikan bucket backup terpisah dari server/database utama.
