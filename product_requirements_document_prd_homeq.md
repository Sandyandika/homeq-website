# Product Requirements Document (PRD): Aplikasi Web Properti HomeQ

| Informasi Dokumen | Keterangan |
| :--- | :--- |
| **Nama Produk** | HomeQ (by Times Property) |
| **Versi Dokumen** | 1.0 (Baseline Pengembangan Sistem Baru / Greenfield) |
| **Basis Spesifikasi** | Blueprint HomeQ V26 – V28 |
| **Status** | Siap untuk Pengembangan |
| **Fokus Pengerjaan** | Pembangunan aplikasi web penuh berbasis *client-server* (Database Pusat, Backend API, RBAC, Cloud Storage, Audit Log) tanpa alur migrasi data lokal prototipe. |

---

## 1. Ringkasan Produk & Tujuan
**HomeQ** adalah platform portal properti terintegrasi yang melayani dua sisi utama:
1. **Halaman Publik:** Memungkinkan calon pembeli atau penyewa mencari properti (jual/sewa) dengan struktur hierarki *Proyek → Cluster → Tipe*, menghitung simulasi KPR (metode anuitas) serta DP, mengakses promo (*Hot Deals*), berpartisipasi dalam program *referral* (*HOMEQ REWARDS*), serta menghubungi agen atau layanan pengaduan konsumen via WhatsApp.
2. **Portal Internal (Admin & Agen):** Menyediakan sistem manajemen konten properti terpusat dengan alur validasi ketat, pengelolaan suku bunga bank, pengaturan *highlight*, *insight* analitik KPR/website, *checklist* laporan kerja admin, serta modul **Peringkat Agen** berbasis *Role-Based Access Control* (RBAC).

---

## 2. Arsitektur Teknis & Tech Stack
Sistem dibangun sebagai aplikasi web *full-stack* modern yang ringan, cepat, *type-safe*, dan mudah dipelihara:

* **Frontend & Backend API:** Next.js (App Router) dengan TypeScript.
* **Styling & UI:** Tailwind CSS (responsif untuk *desktop* dan *mobile*).
* **Database Pusat:** MySQL (versi 8.0+) dengan ORM (**Drizzle ORM** atau **Prisma**) untuk menjamin integritas relasi data dan keamanan dari *SQL Injection*.
* **Autentikasi & Otorisasi:** Auth.js / Better Auth dengan validasi sesi dan *Role-Based Access Control* (RBAC) wajib di sisi *server*/API.
* **Cloud Storage Media:** Cloudflare R2 atau AWS S3 (terintegrasi CDN) untuk menyimpan foto properti dan foto profil agen. Foto dikompresi ke format WebP sebelum/saat unggah (maksimal 10 foto per listing).
* **Ekspor Dokumen:** `PptxGenJS` untuk mengekspor grafik *Insight Website* dan *Insight Peringkat Agen* ke format PowerPoint (`.pptx`).
* **Integrasi Eksternal:** Tautan WhatsApp dinamis (`https://wa.me/...`) dengan pesan otomatis terformat. *(Catatan: Sistem tidak mengklaim penggunaan WhatsApp Business API).*

---

## 3. Manajemen Hak Akses (Role-Based Access Control / RBAC)
Keamanan hak akses **wajib diverifikasi di level Backend/API middleware**, bukan sekadar menyembunyikan tombol pada antarmuka (UI).

### 3.1 Definisi Peran (Roles)
1. **Admin (Super Admin / Admin Operasional):** Mengelola seluruh siklus hidup listing, bank, promosi, insight, report kerja, identitas agen, dan input/hapus data ranking.
2. **Agen:** Memiliki akun login khusus untuk memantau performa melalui **Dashboard Peringkat Agen** secara *read-only*. Agen **tidak memiliki akses** untuk menambah, mengedit, menyetujui, atau mempublikasikan listing maupun mengubah data ranking.
3. **Member (Pengunjung Terdaftar):** Pengunjung publik yang mendaftar/login untuk mengikuti program *HOMEQ REWARDS*, mendapatkan kode *referral* pribadi, serta memantau statistik *referral* dan tiket undian.
4. **Publik (Guest):** Pengunjung tanpa login yang dapat mencari properti, memakai kalkulator KPR/DP, dan menghubungi agen/layanan pengaduan.

### 3.2 Matriks Hak Akses

| Fitur / Modul | Publik (Guest) | Member | Agen | Admin |
| :--- | :---: | :---: | :---: | :---: |
| Melihat halaman publik & listing dipublikasikan | Ya | Ya | Ya | Ya |
| Menggunakan Simulasi KPR & Kalkulator DP | Ya | Ya | Ya | Ya |
| Menghubungi Agen & Layanan Pengaduan (WA) | Ya | Ya | Ya | Ya |
| Akses Dashboard *HOMEQ REWARDS* & Kode Referral | Tidak | Ya | Tidak | Tidak |
| Melihat Dashboard Peringkat Seluruh Agen | Tidak | Tidak | Ya (*Read-Only*) | Ya |
| Menambah / Mengubah / Menghapus Data Ranking | Tidak | Tidak | **Tidak** | Ya |
| Input / Edit / Hapus / Arsip Data Listing | Tidak | Tidak | **Tidak** | Ya |
| Menyetujui (*Approve*) & Mempublikasikan Listing | Tidak | Tidak | **Tidak** | Ya |
| Mengubah Harga, Foto, Nomor WA, Status Listing | Tidak | Tidak | **Tidak** | Ya |
| Mengelola Suku Bunga Bank, Highlight, Report Kerja | Tidak | Tidak | **Tidak** | Ya |
| Melihat Audit Log Sistem | Tidak | Tidak | **Tidak** | Ya |

---

## 4. Spesifikasi Fungsional Halaman Publik

### 4.1 Pencarian & Filter Properti (`Cari Properti`)
* Hanya menampilkan listing dengan status publikasi **`PUBLISHED`** dan status ketersediaan **`AVAILABLE`**.
* **Mode Transaksi:**
  * **Dijual:** Filter berdasarkan Lokasi, Tipe Properti, Rentang Budget, Metode Pembayaran (KPR / Cash / Cicilan Bertahap), Nominal/Persentase DP, Target Cicilan Bulanan, dan Tenor (tahun). Filter DP, target cicilan, dan tenor ditampilkan saat metode KPR dipilih; DP yang dipilih harus memenuhi DP minimum listing.
  * **Estimasi cicilan pada pencarian:** Menggunakan metode anuitas dengan suku bunga fixed terendah dari program KPR aktif yang mendukung tenor. Untuk penyaringan, suku bunga fixed diasumsikan berlaku sepanjang tenor; hasil tetap merupakan estimasi, bukan penawaran atau persetujuan bank.
  * **Disewa:** Filter berdasarkan Lokasi, Tipe Properti, Budget Sewa per Bulan, dan Jangka Waktu Sewa (Bulanan/Tahunan).

### 4.2 Hierarki & Pengelompokan Tampilan (`Proyek → Cluster → Tipe`)
* **Tingkat Proyek:** Hasil pencarian mengelompokkan listing berdasarkan `project_id`. Proyek yang memiliki beberapa *cluster* atau tipe ditampilkan sebagai **satu kartu proyek utama** menggunakan data listing representatif/utama proyek tersebut.
* **Navigasi Cluster (Halaman Detail Proyek):** Sistem membangun tab/pilihan navigasi *cluster* secara dinamis dari nama *cluster* unik yang terdaftar pada proyek tersebut (jika proyek tidak memiliki *cluster*, langsung menampilkan daftar tipe).
* **Daftar Tipe/Ukuran:** Memilih *cluster* akan menampilkan kartu seluruh tipe/ukuran unit yang termasuk dalam *cluster* tersebut.
* **Halaman Detail Tipe:** Menampilkan galeri foto (maks. 10 foto), harga dasar, spesifikasi lengkap (dimensi tanah, LT, LB, jumlah lantai, KT, KM, fasilitas), skema pembayaran yang didukung (KPR, Cash, Cicilan Bertahap), info promo, dan tombol kontak WhatsApp agen penanggung jawab.

### 4.3 Kalkulator KPR & Kalkulator DP
* **Kalkulator KPR:**
  * Menggunakan rumus perhitungan cicilan tetap (**metode anuitas**).
  * Pengguna dapat memilih Program Bank & Suku Bunga (dari data yang dikelola Admin), mengatur nominal/persentase DP, dan memilih tenor.
  * Wajib menampilkan *disclaimer* jelas bahwa hasil perhitungan bersifat **estimasi**, bukan persetujuan resmi bank.
* **Kalkulator DP:** Menghitung nominal uang muka secara *real-time* berdasarkan input harga properti dan persentase DP.
* **Pencatatan Lead/Insight:** Setiap simulasi KPR valid yang dijalankan pengguna dicatat ke database untuk kebutuhan analitik *Insight KPR* di area Admin.

### 4.4 Promosi (`Hot Deals` & `Listing Pilihan`)
* **Listing Pilihan (Featured):** Menampilkan listing yang ditandai sebagai *highlight* aktif oleh Admin sesuai rentang tanggal mulai/berakhir dan urutan prioritas.
* **Hot Deals:** Menampilkan daftar listing aktif yang memiliki penanda promo (`is_promo = true`) beserta detail promonya.

### 4.5 Pop-card Referral & Program `HOMEQ REWARDS`
* **Perilaku Pop-card:**
  * Muncul otomatis **5 detik** setelah halaman utama selesai dimuat.
  * Rasio tampilan **4:5**, posisi di tengah layar dengan *backdrop overlay* gelap.
  * Dapat ditutup melalui tombol `X` atau tombol `Escape` pada keyboard.
  * Menyimpan *flag* di `localStorage`/`cookie` browser agar tidak terus muncul berulang kali pada sesi/browser yang sama.
  * Mengklik tombol ajakan utama akan menutup *pop-card* dan membuka modal/halaman Login/Daftar Member.
* **Konten Pop-card:**
  * Label program: `HOMEQ REWARDS`
  * Judul: `"Login & Dapatkan Hadiah!"`
  * Deskripsi: Ajakan login/daftar untuk memperoleh kode *referral* pribadi dan kesempatan memenangkan hadiah.
  * Visual hadiah: Air Fryer, AC, TV, dan iPhone.
  * Tombol CTA: `"Login & Dapatkan Kode"`
  * Catatan kaki: Syarat dan ketentuan hadiah berlaku.
* **Dashboard Member:**
  * Setelah login/registrasi berhasil, sistem menghasilkan **kode referral unik** yang tersimpan di database pusat.
  * Menyediakan tombol *Salin Kode* dan *Bagikan*.
  * Menampilkan statistik tervalidasi dari server: jumlah *referral* masuk, jumlah transaksi valid, dan total tiket undian.

### 4.6 Penutup Website Publik (Layanan Pengaduan & Footer)
* **Kartu Layanan Pengaduan Konsumen (Di atas Footer Utama):**
  * Latar kartu terang dengan sudut membulat (*rounded*) dan bayangan halus (*subtle shadow*).
  * Judul: `"Layanan Pengaduan Konsumen"`
  * Keterangan singkat bahwa HomeQ menerima pertanyaan, masukan, dan pengaduan terkait layanan, disertai identitas `"HomeQ"` dan atribusi `"by Times Property"`.
  * **Aturan Ketat Nomor Telepon:** Nomor WhatsApp pengaduan (`0821 7425 6677`) **DILARANG keras ditampilkan sebagai teks** di antarmuka mana pun. Nomor hanya disematkan di dalam atribut tautan (`href="https://wa.me/6282174256677?text=Halo%20HomeQ%2C%20saya%20ingin%20menyampaikan%20pengaduan%20atau%20pertanyaan."`).
  * Tombol CTA: `"Hubungi Layanan Pengaduan"` (membuka tab baru `target="_blank" rel="noopener noreferrer"`).
  * Keterangan kecil: Layanan pengaduan ini merupakan layanan sementara melalui WhatsApp.
* **Footer Utama:**
  * Latar belakang berwarna **biru navy** dengan teks kontras tinggi dan tata letak responsif (kolom sejajar di *desktop*, tersusun vertikal rapi di *mobile*).
  * Menampilkan logo/identitas **HomeQ** dengan atribusi wajib **`"HomeQ by Times Property"`** (bukan *"Bagian dari Times Property"*).
  * Deskripsi singkat layanan HomeQ untuk pencarian properti dijual dan disewa.
  * Tautan navigasi: *Cari Properti*, *Properti Unggulan*, *Simulasi KPR*, *Pengaduan Konsumen*, dan *Hubungi Kami* (tautan *Hubungi Kami* juga mengarah ke tautan `wa.me` pengaduan tanpa menampilkan nomor teks).
  * Baris hak cipta paling bawah: `© [Tahun Berjalan Otomatis] HomeQ by Times Property. All rights reserved.`

---

## 5. Spesifikasi Fungsional Area Admin & Dashboard Agen

### 5.1 Pengelolaan Listing & Alur Validasi (`Admin > Listing`)
Untuk menjamin konsistensi data, alur perubahan status listing wajib mengikuti siklus tunggal yang terkontrol:
**`DRAFT` → `APPROVED` → `PUBLISHED` → `ARCHIVED`**

1. **Input / Edit Form Listing:**
   * **Identitas:** Kode listing (unik), Nama Proyek, Nama Cluster (opsional, dinormalisasi agar tidak terjadi duplikasi karena salah ketik/spasi), Nama/Tipe Rumah, Kode Tipe, Lokasi, Jenis Properti, Jenis Transaksi (Jual/Sewa), Periode Sewa.
   * **Spesifikasi:** Dimensi tanah, Luas Tanah ($m^2$), Luas Bangunan ($m^2$), Jumlah Lantai, Kamar Tidur, Kamar Mandi, Fasilitas.
   * **Harga & Pembayaran:** Harga dasar, DP minimum, Sumber harga, Status ketersediaan (`AVAILABLE` / `SOLD` / `RENTED`), Opsi pembayaran (KPR, Cash, Cicilan Bertahap), Tenor cicilan bertahap, DP cicilan bertahap, Catatan.
   * **Media:** Unggah maksimal 10 foto asli properti ke *Cloud Storage*.
   * **Agen & Promosi:** Pemilihan Agen Penanggung Jawab (Nama, Kode Agen, Nomor WhatsApp valid), Penanda Promo (`Hot Deals`), *Featured/Highlight*, Detail promo.
2. **Validasi Persetujuan (`DRAFT` → `APPROVED`):**
   * Sistem menolak perubahan status ke `APPROVED` jika salah satu syarat berikut belum terpenuhi: harga dasar terisi ($> 0$), centang konfirmasi harga valid, minimal 1 foto terunggah, nama agen & nomor WA valid terisi, status ketersediaan `AVAILABLE`, serta nama proyek dan lokasi terisi.
3. **Publikasi (`APPROVED` → `PUBLISHED`):**
   * Hanya listing berstatus `APPROVED` yang dapat dipublikasikan ke halaman publik.
4. **Penarikan & Penghapusan:**
   * **Tarik Publikasi (`PUBLISHED` → `ARCHIVED`):** Menyembunyikan listing dari halaman publik tanpa menghapus riwayat datanya.
   * **Hapus Permanen:** Hanya dapat dilakukan oleh Admin berwenang dari status `DRAFT` atau `ARCHIVED` melalui dialog konfirmasi ganda dan wajib tercatat di *Audit Log*.

### 5.2 Suku Bunga Bank (`Admin > Suku Bunga Bank`)
* CRUD daftar bank rekanan dan program suku bunga KPR (nama bank, nama program, suku bunga *fixed* %, masa *fixed* tahun, estimasi bunga *floating* %, minimal tenor, status aktif).

### 5.3 Highlight (`Admin > Highlight`)
* Memilih listing berstatus `PUBLISHED` untuk ditampilkan pada area *Listing Pilihan*.
* Mengatur tanggal mulai, tanggal berakhir (otomatis nonaktif jika melewati tanggal berakhir), urutan tampil (*sorting order*), dan status aktif.

### 5.4 Modul Peringkat Agen & Dashboard Agen (`Admin > Peringkat Agent` & `Agent Portal`)
Modul ini berfungsi murni untuk transparansi pencapaian tim penjualan dan **terpisah dari pengelolaan listing**.

* **4 Kategori Peringkat Terpisah (Dilarang menggabungkan menjadi satu skor umum):**
  1. **Best Listing:** Urutan berdasarkan nilai/jumlah pencapaian listing yang diinput Admin.
  2. **Best Unit:** Urutan berdasarkan jumlah unit terjual/tersewa yang diinput Admin.
  3. **Best Achievement:** Urutan berdasarkan nilai pencapaian dalam nominal Rupiah (`Rp`).
  4. **Best Selling:** Urutan berdasarkan nilai penjualan dalam nominal Rupiah (`Rp`).
* **Kartu Peringkat:** Menampilkan nomor urut peringkat dalam kategori, foto profil agen, nama agen, nama tim, periode pencapaian, dan nilai pencapaian sesuai satuan kategori.
* **Pengelolaan oleh Admin:**
  * Admin mengelola master profil agen (Nama, Tim, Foto profil di *Cloud Storage*, Akun Login Agen).
  * Admin menginput, mengedit, dan menghapus catatan pencapaian agen lengkap dengan **tanggal pencatatan** (wajib untuk perhitungan grafik historis).
* **Dashboard Agen (*Read-Only*):**
  * Saat Agen login, sistem langsung mengarahkan ke **Dashboard Peringkat Agen**.
  * Agen dapat melihat peringkat **seluruh agen HomeQ** pada keempat kategori (bukan hanya diri sendiri atau timnya).
  * Agen tidak memiliki tombol/akses edit maupun akses ke menu admin lainnya.
* **Insight Ranking & Ekspor PPT:**
  * Menampilkan grafik terpisah untuk masing-masing dari 4 kategori.
  * Filter rentang waktu: **Harian (7 hari terakhir)**, **Bulanan (12 bulan terakhir)**, dan **Tahunan (5 tahun terakhir)**.
  * Menampilkan metrik perbandingan antara periode berjalan dengan periode sebelumnya yang setara (persentase kenaikan/penurunan).
  * Menyediakan tombol **Ekspor ke PowerPoint (`.pptx`)** untuk mengunduh grafik dan ringkasan ranking.

### 5.5 Insight Website & Insight KPR (`Admin > Insight`)
* **Insight Website:** Grafik trafik kunjungan halaman publik, properti paling banyak dilihat, dan klik tombol WhatsApp agen, dilengkapi fitur ekspor ke `.pptx`.
* **Insight KPR:** Statistik jumlah simulasi KPR valid, bank dan program bunga yang paling diminati, serta tren permintaan KPR berdasarkan periode waktu.

### 5.6 Report Kerja Admin (`Admin > Report Kerja`)
* Fitur *checklist* tugas operasional harian/berkala untuk Admin berdasarkan tanggal, dilengkapi kolom status penyelesaian dan catatan kerja harian.

---

## 6. Struktur Data Konseptual (Skema MySQL)

Berikut rancangan tabel utama pada database MySQL (`utf8mb4_unicode_ci`):

1. **`users`**: `id`, `name`, `email`, `password_hash`, `role` (`ADMIN`, `AGENT`, `MEMBER`), `is_active`, `created_at`, `updated_at`.
2. **`agent_profiles`**: `id`, `user_id` (FK ke `users`, opsional jika agen belum punya akun), `agent_code` (unik), `full_name`, `team_name`, `whatsapp_number`, `photo_url`, `created_at`.
3. **`member_profiles`**: `id`, `user_id` (FK ke `users`), `referral_code` (unik), `referred_by_code` (nullable), `valid_referrals_count`, `valid_transactions_count`, `lottery_tickets`, `created_at`.
4. **`projects`**: `id`, `name` (unik, ternormalisasi), `developer_name`, `location`, `description`, `created_at`, `updated_at`.
5. **`clusters`**: `id`, `project_id` (FK ke `projects`), `name`, `created_at` *(Constraint unik pada kombinasi `project_id` + `name` untuk mencegah cluster ganda)*.
6. **`listings`**: `id`, `listing_code` (unik), `project_id` (FK), `cluster_id` (FK, nullable), `agent_id` (FK ke `agent_profiles`), `title_type`, `type_code`, `property_category`, `transaction_type` (`SALE`, `RENT`), `rent_period` (`MONTHLY`, `YEARLY`, nullable), `land_dimension`, `land_area`, `building_area`, `floors`, `bedrooms`, `bathrooms`, `facilities` (JSON), `base_price`, `min_dp`, `price_source`, `is_price_confirmed` (boolean), `availability_status` (`AVAILABLE`, `SOLD`, `RENTED`), `admin_status` (`DRAFT`, `APPROVED`, `PUBLISHED`, `ARCHIVED`), `payment_methods` (JSON: KPR, Cash, Installment), `installment_tenor`, `installment_dp`, `is_promo` (boolean), `promo_details`, `notes`, `created_at`, `updated_at`.
7. **`listing_photos`**: `id`, `listing_id` (FK ke `listings`), `photo_url`, `sort_order`, `created_at`.
8. **`listing_highlights`**: `id`, `listing_id` (FK ke `listings`), `start_date`, `end_date`, `sort_order`, `is_active`, `created_at`.
9. **`bank_kpr_programs`**: `id`, `bank_name`, `program_name`, `fixed_rate_percent`, `fixed_years`, `floating_rate_percent`, `min_tenor_years`, `max_tenor_years`, `is_active`, `updated_at`.
10. **`kpr_simulations_log`**: `id`, `listing_id` (FK, nullable), `bank_program_id` (FK), `property_price`, `dp_amount`, `tenor_years`, `estimated_monthly_installment`, `created_at`.
11. **`agent_rankings`**: `id`, `agent_id` (FK ke `agent_profiles`), `category` (`BEST_LISTING`, `BEST_UNIT`, `BEST_ACHIEVEMENT`, `BEST_SELLING`), `metric_value` (Decimal), `period_label`, `recorded_date` (Date - wajib untuk grafik), `created_by` (FK ke `users`), `created_at`.
12. **`admin_work_reports`**: `id`, `report_date`, `task_title`, `is_completed` (boolean), `notes`, `admin_id` (FK ke `users`), `updated_at`.
13. **`audit_logs`**: `id`, `actor_user_id` (FK ke `users`), `actor_role`, `action` (misal: `CREATE_LISTING`, `APPROVE_LISTING`, `PUBLISH_LISTING`, `UPDATE_PRICE`, `DELETE_RANKING`), `entity_type`, `entity_id`, `old_values` (JSON), `new_values` (JSON), `ip_address`, `created_at`.

---

## 7. Kebutuhan Non-Fungsional (Keamanan, Audit, & Operasional)

1. **Audit Log Wajib:**
   * Setiap operasi mutasi penting (perubahan harga listing, perubahan nomor WhatsApp agen, perubahan status publikasi, penghapusan listing permanen, serta penambahan/perubahan/penghapusan data peringkat agen) wajib menyimpan rekaman sebelum (`old_values`) dan sesudah (`new_values`) ke tabel `audit_logs`.
   * Data `audit_logs` bersifat *append-only* (tidak dapat diubah atau dihapus melalui aplikasi) dan disimpan minimal selama **2 tahun**.
2. **Kebijakan Backup & Pemulihan:**
   * Konfigurasi *automated daily backup* untuk database MySQL dengan masa retensi minimal **30 hari** di lokasi penyimpanan terpisah dari server utama.
3. **Performa & Optimasi Gambar:**
   * Unggahan foto dibatasi maksimal 10 file per listing (maksimal 5MB per file sebelum kompresi) dan otomatis dikonversi ke format WebP oleh server/storage pipeline agar waktu muat halaman *Cari Properti* tetap cepat di jaringan seluler.
4. **Kualitas & Konsistensi Data:**
   * Input nama Proyek dan Cluster harus menerapkan pembersihan spasi berlebih (*trim & normalize*) serta fitur *autocomplete* dari data yang sudah ada agar tidak tercipta *cluster* terpisah akibat perbedaan huruf kapital atau spasi.
5. **Standar Pengujian (Acceptance Criteria Sebelum Rilis):**
   * Pengujian otorisasi API: memastikan token/sesi dengan peran `AGENT` dan `MEMBER` mendapatkan respons `403 Forbidden` saat mencoba mengakses *endpoint* mutasi listing atau mutasi ranking.
   * Pengujian UI Footer & Pengaduan: memastikan nomor `0821 7425 6677` tidak ter-render di DOM sebagai teks yang terlihat, atribut footer tertulis `"HomeQ by Times Property"`, dan tautan `wa.me` berfungsi baik di *desktop* maupun perangkat seluler.
   * Pengujian Relasi Cluster: memverifikasi proyek dengan multi-cluster hanya tampil sebagai satu kartu di halaman pencarian dan menampilkan seluruh tab *cluster* secara akurat di halaman detail proyek.