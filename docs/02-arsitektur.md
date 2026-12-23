# 02 Arsitektur

Asumsi: tim 1-2 orang, latar belakang web, anggaran kecil, dan target awal ribuan pemain, bukan jutaan.

## Pilihan teknologi klien

| | Web + Capacitor (usulan) | Unity 6 | React Native / Flutter |
|---|---|---|---|
| Peta + model 3D | MapLibre GL JS + three.js, jalur resmi | Mapbox Unity SDK 3.2, ada contoh location game | MapLibre Native belum mendukung model 3D |
| Kecepatan iterasi | Tertinggi, bisa dibuka lewat tautan | Terendah | Sedang |
| Performa di ponsel murah | **Risiko utama, belum terbukti** | Terbaik | Baik untuk UI, lemah untuk 3D |
| AR nanti | Terbatas | Terbaik | Terbatas |
| Bahasa sama dengan server | Ya | Tidak | Ya / Tidak |
| Biaya | Gratis | Gratis di bawah US$200 ribu; Mapbox gratis sampai 25.000 pengguna aktif bulanan | Gratis |

**Usulan: web + Capacitor.** Risiko game ini lebih besar di "apakah seru" daripada di grafis, jadi iterasi cepat lebih berharga. Pola yang sama (MapLibre GL JS + three.js untuk Android, iOS, dan browser) sudah dipakai game lokasi WalkStreet.

**Syarat pindah ke Unity**: Fase 0 gagal mencapai 30 fps di ponsel uji RAM 4 GB setelah optimasi. Server, basis data, katalog, dan API tetap terpakai karena tidak bergantung pada klien.

SDK peta Niantic bukan pilihan: dukungannya berakhir Juli 2025 dan layanannya ditutup Oktober 2025.

## Gambaran sistem

```mermaid
flowchart LR
  subgraph HP[Ponsel]
    UI[UI React] --- MAP[MapLibre GL JS + three.js]
    UI --- NAT[Capacitor: GPS, getar, Play Integrity]
  end
  HP -->|HTTPS| API
  HP -->|ubin peta, model| CDN[CDN + object storage]
  subgraph SRV[Server tunggal, modul terpisah]
    API[API Fastify] --> DUNIA[Dunia: spawn dan tempat]
    API --> JUMPA[Perjumpaan]
    API --> GARASI[Garasi, order, dompet]
    API --> JAGA[Penjaga: gerak dan curang]
  end
  SRV --> PG[(PostgreSQL)]
  OSM[OpenStreetMap] -->|impor bulanan| PG
  OSM -->|olah ubin| CDN
  KAT[Katalog JSON di repo] --> SRV
  KAT --> CDN
```

| Lapisan | Pilihan | Catatan |
|---|---|---|
| Klien | TypeScript, Vite, React, MapLibre GL JS, three.js, Capacitor | Satu kode untuk browser, Android, iOS |
| Server | Node.js, Fastify, Zod | Satu aplikasi, modul terpisah; **bukan** microservice |
| Basis data | PostgreSQL terkelola, Drizzle | Semua hal penting transaksional |
| Grid lokasi | H3 (`h3-js`), resolusi 9 | Luas sel di Jakarta 0,107 km² |
| Peta | Data OSM jadi ubin PMTiles di CDN | OpenFreeMap publik cukup untuk Fase 0 |
| Masuk akun | Tamu, lalu tautkan Google atau Apple | Tamu dulu supaya langsung bisa main |
| Pantauan | Tabel kejadian sendiri + Sentry | Tanpa SDK iklan |

Redis, antrean pesan, dan Kubernetes sengaja tidak dipakai. Tambahkan saat ada angka yang membuktikannya perlu.

## Keputusan inti: kendaraan tidak disimpan di basis data

Isi peta adalah hasil hitungan:

```
isi_sel = acak( HMAC(rahasia_server, id_sel + jendela_30_menit) )
```

- Semua pemain melihat Vehi yang sama di tempat yang sama, tanpa cron, tanpa tabel, tanpa sinkronisasi.
- Server cukup menghitung ulang untuk memeriksa apakah tangkapan sah.
- Rahasia tidak pernah keluar dari server, jadi peta masa depan tidak bisa ditebak.
- Jendela tiap sel digeser supaya peta tidak berganti serentak.

Sudah diuji di [simulasi](simulasi/spawn.mjs): rata-rata **5,9 Vehi terlihat** dalam 200 m dan 1 dalam jangkauan 80 m, dengan **sekitar 0,15 ms** per permintaan pada satu inti prosesor.

Urutan penyaringan setelah hitungan: buang yang jatuh di zona terlarang, pilih jenis menurut daerah, terapkan tema minggu.

## Alur satu tangkapan

```mermaid
sequenceDiagram
  participant K as Klien
  participant S as Server
  participant D as PostgreSQL
  K->>S: GET /dunia/sekitar (posisi, akurasi)
  S->>S: periksa gerak, hitung isi sel
  S-->>K: daftar Vehi + tempat
  K->>S: POST /perjumpaan (id Vehi, posisi)
  S->>S: hitung ulang, cek jarak 80 m
  S->>D: simpan perjumpaan (unik: pemain + Vehi)
  S-->>K: token, tingkat kesulitan
  Note over K: mini-game 10-15 detik
  K->>S: POST /perjumpaan/:id/selesai (ketepatan)
  S->>S: undi hasil di server
  S->>D: satu transaksi: Vehi, suku cadang, koin, catatan
  S-->>K: hasil
```

Kalau sinyal putus sebelum "selesai", klien mengirim ulang permintaan yang sama dan mendapat hasil yang sama, karena undian hanya terjadi sekali per perjumpaan.

## Basis data

| Tabel | Kolom penting |
|---|---|
| `pemain` | id, nama, tahun_lahir, status_izin, sel_terakhir, waktu_terakhir, tingkat_percaya |
| `identitas` | pemain_id, penyedia, id_penyedia |
| `perjumpaan` | id, pemain_id, vehi_id, jenis, status, hasil, dibuat. **Unik (pemain_id, vehi_id)** |
| `koleksi` | id, pemain_id, jenis, pelat, tingkat, sifat, waktu |
| `katalog_pemain` | pemain_id, jenis, pelat, pertama_kali, jumlah |
| `dompet_catatan` | id, pemain_id, mata_uang, jumlah, alasan, rujukan. **Hanya tambah, tidak pernah diubah** |
| `order_jalan` | id, pemain_id, koleksi_id, order_id, selesai_pada, diambil |
| `tempat` | id, osm_id, jenis, nama, lat, lng, sel, aktif |
| `zona_terlarang` | id, alasan, sel_awal[], jam_berlaku |
| `kejadian` | waktu, pemain_id, nama, isi (partisi bulanan) |

Saldo koin adalah jumlah dari `dompet_catatan`, disimpan juga sebagai angka jadi yang diperbarui dalam transaksi yang sama. Kalau ada selisih, catatan yang benar.

Katalog **tidak** di basis data. Ia berupa JSON di repo dengan skema tervalidasi, dirilis ke CDN dengan nomor versi:

```json
{
  "id": "bentor",
  "nama": "Bentor",
  "golongan": "tradisional",
  "kelangkaan": "langka",
  "daerah": ["DM"],
  "sifat": { "muatan": 2, "lincah": 4, "nyaman": 2, "irit": 3 },
  "perjumpaan": "gas",
  "model": "bentor@1",
  "cerita": "Becak yang bosan dikayuh."
}
```

## API

| Metode | Jalur | Fungsi |
|---|---|---|
| POST | `/sesi/tamu`, `/sesi/tautkan` | Masuk |
| GET | `/dunia/sekitar` | Vehi dan tempat; dipanggil saat pindah sel atau tiap 20 detik |
| POST | `/perjumpaan`, `/perjumpaan/:id/selesai` | Tangkap |
| POST | `/tempat/:id/buka` | Isi ulang |
| GET | `/garasi`, `/katalog` | Koleksi |
| POST | `/koleksi/:id/naik` | Naik tingkat |
| POST | `/order`, `/order/:id/ambil` | Order |
| GET/DELETE | `/akun/data`, `/akun` | Unduh dan hapus data |

Setiap POST membawa `Idempotency-Key`.

## Anti-curang

Pemalsuan GPS pasti terjadi. Tujuannya membuat curang tidak menguntungkan, bukan mustahil.

| Lapis | Cara | Fase |
|---|---|---|
| 1 | Semua hasil dan saldo dihitung server | 1 |
| 2 | Pindah mustahil: jarak dibagi waktu melebihi batas, lalu jeda sesuai jarak | 2 |
| 3 | Tanda lokasi tiruan dari Android | 2 |
| 4 | Play Integrity saat mulai sesi (kuota bawaan 10.000 per hari) | 3 |
| 5 | Pola: akurasi selalu sama, garis lurus sempurna, 20 jam sehari | 4 |

Tanggapannya bertahap: hanya Harian yang muncul, lalu Konvoi ditutup, lalu akun diblokir. Jangan langsung blokir, karena GPS di antara gedung sering meloncat. Akurasi yang buruk (lebih dari 100 m) menghasilkan pesan "sinyal lemah", bukan hukuman.

## Privasi dan kepatuhan

| Kewajiban | Yang dibangun |
|---|---|
| **UU PDP**, aturan pelaksana PP 33/2026 berlaku 16 Januari 2027 | Koordinat mentah hanya di memori; yang disimpan sel terakhir (ditimpa) dan kode pelat. Ekspor dan hapus akun di dalam aplikasi |
| **PP Tunas** (PP 17/2025) | Pasal 18 melarang pengumpulan lokasi presisi anak secara baku kecuali inti layanan, dan harus ada tanda jelas. Uji coba 18+; tanda GPS aktif selalu terlihat |
| **IGRS** | Klasifikasi mandiri sebelum rilis. Tanpa judi, tanpa kekerasan, tanpa obrolan |
| **PSE lingkup privat** | Daftar sebelum beta terbuka. Sepanjang 2026 Komdigi menegur puluhan layanan, termasuk Strava |
| **OpenStreetMap (ODbL)** | Atribusi tampil di peta; data tempat turunan dipisah dari data pemain |
| **Google Play** | Akun perorangan baru butuh 12 penguji selama 14 hari. Hanya minta izin lokasi saat aplikasi dipakai, tanpa lokasi latar belakang |

Ini bacaan orang teknis atas sumber sekunder, bukan nasihat hukum. Minta konsultan hukum memeriksa sebelum beta terbuka.

## Kapasitas dan biaya

Perkiraan untuk 10.000 pemain harian, masing-masing 20 menit:

| Ukuran | Hitungan | Hasil |
|---|---|---|
| Permintaan sekitar | 10.000 × 60 per hari | 600.000, rata-rata 7 per detik |
| Puncak (8× rata-rata) | | sekitar 56 per detik |
| Tangkapan | 10.000 × 13 | 130.000 per hari |
| Penyimpanan | 130.000 × 200 byte | sekitar 26 MB per hari, 10 GB per tahun |

Satu server kecil cukup, dengan server kedua untuk cadangan. Sebagai pembanding, basis data terkelola seperti Supabase Pro mulai US$25 per bulan. Pengeluaran terbesar justru aset gambar dan promosi.

Pokémon GO memakai sekitar 5.000 node Spanner pada 2021. Itu skala yang tidak perlu dikejar sekarang; pembagian per sel H3 membuat jalur ke sana tetap terbuka.

## Model 3D

- Gaya mainan low-poly, warna rata, satu palet bersama, paling banyak 3.000 segitiga per Vehi.
- Dibangun dari **komponen**: 10-12 badan dasar, roda, lampu, muatan, stiker. Empat puluh Vehi dirakit dari situ, bukan dibuat satu per satu.
- Peta menampilkan paling banyak 12 model; sisanya ikon datar.
- Target unduhan awal di bawah 15 MB.

## Struktur repo

```
apps/
  klien/        aplikasi Vite + Capacitor
  server/       Fastify
packages/
  aturan/       peluang, jarak, ekonomi; dipakai server, simulasi, dan tes
  katalog/      JSON Vehi + skema + pemeriksa
  model/        perakit Vehi dari komponen three.js
alat/
  impor-osm/    tempat dan zona terlarang
docs/
```

## Mutu

- `packages/aturan` diuji otomatis: peluang, jaminan, jarak, dan saldo.
- Simulasi dijalankan ulang di CI saat angka ekonomi berubah, supaya perubahan kecil tidak merusak laju koleksi.
- Alur utama diuji di browser dengan GPS tiruan.
- Uji lapangan memakai daftar periksa dan ponsel sungguhan; tidak bisa digantikan emulator.
