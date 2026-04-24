# Q-Predict — Cara Kerja Aplikasi (Panduan untuk Mahasiswa)

> **Konteks Kuliah:** Ini adalah studi kasus nyata dari materi **Klasifikasi Industri** — bagaimana sebuah model machine learning di-_deploy_ ke dalam sistem produksi yang sesungguhnya.

---

## 1. Apa yang dilakukan Q-Predict?

Q-Predict adalah **dashboard prediksi kualitas produksi** berbasis web. Ia menerima satu angka dari sensor (disebut **probabilitas**), lalu secara otomatis memutuskan: apakah produk ini **OK** atau **DEFECT (cacat)**?

Bayangkan sebuah lini produksi pabrik. Setiap produk yang melewati sensor menghasilkan sebuah skor antara 0 dan 1 — semakin mendekati 1, semakin besar kemungkinan produk itu cacat. Q-Predict membaca skor itu dan memberikan keputusan instan.

---

## 2. Alur Data: dari Sensor ke Keputusan

```
Sensor fisik
    │
    │  menghasilkan skor P (misal 0.72)
    ▼
[ Input di Dashboard ]
    │
    │  dikirim ke API via HTTP POST
    ▼
[ Backend: lib/classify.ts ]
    │
    │  membandingkan P dengan threshold T
    │  → P ≥ T  →  label = DEFECT
    │  → P < T  →  label = OK
    │
    │  menghitung confidence (seberapa yakin?)
    ▼
[ Database PostgreSQL ]
    │
    │  hasil disimpan permanen oleh Prisma ORM
    ▼
[ Dashboard diperbarui ]
    │
    │  riwayat prediksi, grafik ROC, KPI stats
    ▼
Operator / Manajer mengambil keputusan
```

---

## 3. Inti Logika: Fungsi `classify()`

File: `lib/classify.ts`

```typescript
function classify(probability: number, threshold: number) {
  const label = probability >= threshold ? 'DEFECT' : 'OK'

  const distance = Math.abs(probability - threshold)
  const maxDistance = label === 'DEFECT' ? 1 - threshold : threshold
  const confidence = distance / maxDistance   // 0–1, makin tinggi makin yakin

  return { probability, threshold, label, confidence }
}
```

### Contoh konkret

| P (sensor) | T (threshold) | Keputusan | Confidence |
|:---:|:---:|:---:|:---:|
| 0.42 | 0.50 | ✅ OK | 84% |
| 0.72 | 0.50 | 🔴 DEFECT | 44% |
| 0.72 | 0.70 | 🔴 DEFECT | 13% |
| 0.68 | 0.70 | ✅ OK | 27% |

**Insight penting:** dengan menggeser threshold, kamu mengubah seberapa sensitif sistem terhadap cacat. Ini adalah _trade-off_ klasik antara **presisi** dan **recall** yang akan kamu pelajari di materi ROC Curve.

---

## 4. Threshold Dinamis — Kenapa Penting?

Threshold **bukan** angka mati. Dalam industri nyata, nilainya bergantung pada konteks:

- **Threshold rendah (0.3):** sistem lebih agresif menandai produk sebagai cacat → lebih banyak false alarm, tapi lebih sedikit produk cacat yang lolos. Cocok untuk industri farmasi atau alat kesehatan.
- **Threshold tinggi (0.7):** sistem lebih toleran → lebih sedikit false alarm, tapi risiko ada produk cacat yang lolos. Cocok untuk produk dengan toleransi cacat minor.

Di Q-Predict, operator bisa menggeser threshold **secara real-time** menggunakan slider, dan sistem langsung menghitung ulang label. Pengaturan threshold disimpan ke database sehingga semua operator di shift berikutnya memakai nilai yang sama.

---

## 5. ROC Curve dan Precision-Recall Curve — Alat Evaluasi Model

Dashboard menampilkan dua grafik evaluasi model:

### ROC Curve (Receiver Operating Characteristic)
- Sumbu X = **False Positive Rate** (FPR): seberapa sering produk OK salah dilabeli DEFECT
- Sumbu Y = **True Positive Rate** (TPR): seberapa sering produk DEFECT berhasil terdeteksi
- **AUC (Area Under Curve):** ukuran kebaikan model, bernilai 0–1. AUC = 0.87 artinya model lebih baik dari tebakan acak (0.5)

### Precision-Recall Curve
- Sumbu X = **Recall:** dari semua produk cacat, berapa persen yang berhasil ditemukan?
- Sumbu Y = **Precision:** dari semua yang dilabeli DEFECT, berapa persen yang benar-benar cacat?
- Lebih berguna ketika data **tidak seimbang** (misalnya 95% produk OK, 5% DEFECT)

> Saat data historis prediksi < 10 sampel, kurva menggunakan data sintetis (simulasi). Setelah cukup data nyata terkumpul, kurva otomatis beralih ke data aktual.

---

## 6. Arsitektur Teknis (5 Lapisan)

```
┌─────────────────────────────────────────────────┐
│  LAYER 1: FRONTEND (Next.js 15, App Router)      │
│  app/page.tsx — dashboard interaktif             │
│  app/login/page.tsx — autentikasi                │
│  Recharts — visualisasi ROC & PR curve           │
│  Tailwind CSS — dark mode premium                │
└──────────────────────┬──────────────────────────┘
                       │ HTTP (fetch API)
┌──────────────────────▼──────────────────────────┐
│  LAYER 2: API ROUTES (Next.js Server)            │
│  POST /api/predict   — klasifikasi + simpan      │
│  GET  /api/predict   — ambil riwayat prediksi    │
│  GET  /api/stats     — statistik + tren 7 hari   │
│  GET/PUT /api/threshold — baca/ubah threshold    │
│  POST /api/reports   — antri laporan otomatis    │
│  POST /api/auth/login — login, terbitkan JWT     │
└──────────────────────┬──────────────────────────┘
                       │ Prisma ORM (type-safe)
┌──────────────────────▼──────────────────────────┐
│  LAYER 3: DATABASE (PostgreSQL via Docker)       │
│  Tabel: users, prediction_results,               │
│         sensor_readings, threshold_configs,      │
│         quality_report_jobs                      │
└─────────────────────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────┐
│  LAYER 4: QUEUE (Redis + BullMQ)                 │
│  Job: "generate-quality-report"                  │
│  Retry otomatis 3x dengan exponential backoff    │
│  Worker berjalan terpisah (npm run worker)       │
└─────────────────────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────┐
│  LAYER 5: KEAMANAN                               │
│  JWT (HS256) — autentikasi stateless             │
│  bcrypt (cost=12) — hashing password             │
│  Content Security Policy — cegah XSS            │
│  Zod — validasi input di semua API               │
└─────────────────────────────────────────────────┘
```

---

## 7. Kenapa Riwayat Prediksi Terus Bertambah?

Setiap kali tombol **Prediksi** ditekan, ini yang terjadi:

1. Frontend mengirim `{ probability, threshold }` ke `POST /api/predict`
2. Backend menjalankan `classify()` → menghasilkan label + confidence
3. Hasilnya langsung disimpan ke tabel `prediction_results` di PostgreSQL
4. Frontend memperbarui state lokal (antrian `useState`) + me-refresh statistik dari `/api/stats`

Jadi **riwayat tidak hilang** saat halaman di-refresh karena tersimpan di database. Inilah perbedaan antara state sementara (RAM/browser) dengan state persisten (database).

---

## 8. Sistem Antrean untuk Laporan Otomatis

Laporan kualitas tidak dikirim secara langsung (synchronous) karena proses itu bisa memakan waktu lama (generate PDF, kirim email). Solusinya adalah **job queue**:

```
[Manajer klik "Buat Laporan"]
        │
        ▼
POST /api/reports
  → simpan record ke DB (status: PENDING)
  → masukkan job ke Redis queue
        │
        ▼ (asinkron, bisa detik hingga menit kemudian)
[Worker: npm run worker]
  → ambil job dari queue
  → generate laporan
  → update DB (status: COMPLETED)
  → kirim notifikasi / email
```

Ini adalah pola **Producer-Consumer** yang sangat umum di sistem produksi nyata.

---

## 9. Keamanan: Kenapa JWT?

Aplikasi ini menggunakan **JSON Web Token (JWT)** untuk autentikasi, bukan session konvensional. Alasannya:

- **Stateless:** server tidak perlu menyimpan session di memori/database. Token sudah mengandung semua informasi (userId, role, expiry)
- **Scalable:** bisa diverifikasi oleh server manapun selama mereka tahu secret key
- **Cookie HttpOnly:** token disimpan di cookie yang tidak bisa dibaca JavaScript di browser → mencegah serangan XSS mencuri token

```
[Login] → server verifikasi email+password
        → buat token: { userId, email, role } ditandatangani dengan SECRET
        → kirim sebagai HttpOnly cookie
        
[Request berikutnya] → middleware membaca cookie
                     → verifikasi tanda tangan token
                     → jika valid, lanjut; jika tidak, redirect ke /login
```

---

## 10. Konsep Kuliah yang Diimplementasikan

| Konsep Akademik | Implementasi di Q-Predict |
|---|---|
| Klasifikasi biner | `classify()` — label OK/DEFECT berdasarkan threshold |
| Decision boundary | Slider threshold dinamis |
| ROC Curve & AUC | Grafik interaktif di dashboard (`lib/classify.ts`) |
| Precision & Recall | PR Curve, diperbarui dari data historis |
| Confusion matrix implisit | TP/FP/TN/FN dihitung di `generateROCCurve()` |
| Data persistence | Prisma ORM + PostgreSQL |
| Asinkronisme | BullMQ job queue untuk laporan |
| Stateless auth | JWT + bcrypt |
| Input validation | Zod schema di semua endpoint API |
| Security hardening | CSP headers, HttpOnly cookie, sanitasi string |

---

## 11. Cara Menjalankan untuk Demo

```bash
# 1. Mulai database dan Redis
docker compose up -d

# 2. Jalankan migrasi skema
npm run db:migrate

# 3. Isi data demo (2 user + 50 prediksi awal)
npm run db:seed

# 4. Jalankan aplikasi
npm run dev

# 5. (Terminal terpisah) Jalankan worker laporan
npm run worker
```

Buka browser ke `http://localhost:3000`

**Login demo:**
- Email: `operator@q-predict.local`
- Password: `password123`

---

## 12. Pertanyaan untuk Diskusi

1. Apa yang terjadi jika threshold diset sangat rendah (0.1)? Bagaimana dampaknya terhadap precision?
2. Mengapa kita tidak langsung kirim laporan dari API route, melainkan menggunakan job queue?
3. Apa kelebihan menyimpan prediksi ke database dibanding hanya menyimpan di state React?
4. Dalam skenario nyata, bagaimana model machine learning menghasilkan angka probabilitas itu?
5. Apa risiko keamanan jika JWT secret lemah (misal `"secret"`)?

---

*Dibuat untuk keperluan pembelajaran mata kuliah Industri dan Automasi Data (IAD) — Minggu 10*
