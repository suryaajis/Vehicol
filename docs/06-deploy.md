# 06 Deploy

## Yang perlu disiapkan

| Hal | Keterangan |
|---|---|
| Domain | Kamera dan GPS hanya jalan lewat HTTPS |
| Server atau hosting kontainer | 1 vCPU dan 1 GB RAM cukup untuk mulai |
| Kunci API Claude | Dari [platform.claude.com](https://platform.claude.com). Tanpa kunci, pemain hanya bisa mencatat sendiri |

## Cara A: server sendiri

1. Pasang Docker di server, lalu arahkan domain (catatan A) ke alamat IP-nya. Buka port 80 dan 443.
2. Ambil repo ini di server, lalu:

```sh
cp .env.example .env
nano .env
docker compose up -d --build
docker compose logs -f app
```

HTTPS diurus Caddy secara otomatis. Tabel database dibuat saat server pertama kali menyala.

Memperbarui: `git pull && docker compose up -d --build`.

## Cara B: hosting kontainer

Berlaku untuk layanan yang bisa membangun `Dockerfile` dan menyediakan Postgres, misalnya Railway, Render, atau Fly.io.

1. Buat layanan web dari repo ini dan satu database Postgres versi 14 ke atas.
2. Isi variabel `DATABASE_URL`, `ANTHROPIC_API_KEY`, `KONTAK_OPERATOR`, dan `ADMIN_TOKEN`. Tambahkan `DATABASE_SSL=1` kalau database mewajibkan TLS.
3. Setel pemeriksaan kesehatan ke `/sehat`. Server membaca `PORT` dari hosting.

Kalau proxy hosting memakai alamat publik, isi `PROXY_TEPERCAYA` dengan rentang alamatnya. Kalau tidak, semua pemain terbaca sebagai satu alamat dan cepat terkena batas permintaan. Hal yang sama berlaku kalau kamu menaruh Cloudflare di depan server.

## Setelah menyala

1. Periksa kunci dan model dengan satu panggilan sungguhan. Biayanya beberapa sen dolar:

```sh
docker compose exec app node server/cek-ai.ts
```

   Di hosting kontainer, jalankan `node server/cek-ai.ts` dari terminal layanannya. Hasilnya harus diawali "Berhasil". Kalau gagal, alasannya tertulis di layar.
2. Buka domainnya di ponsel, scan satu kendaraan sungguhan, dan periksa apakah pelatnya tertutup di kartu.
3. Pasang ke layar utama lewat menu browser.

4. Sebelum mengundang banyak pemain, ukur akurasinya dengan foto jalanan milikmu. Beri nama berkas sesuai id katalog, misalnya `honda-beat__01.jpg`, lalu jalankan di komputermu:

```sh
ANTHROPIC_API_KEY=... node alat/uji-pengenal.ts folder-foto
```

   Laporannya memuat jumlah benar, waktu, dan biaya. Foto yang sudah disensor ada di `folder-foto/hasil`. Periksa satu per satu apakah semua wajah dan pelat tertutup.

## Biaya AI

Perkiraan kasar sekitar US$0,02 per scan dengan model bawaan. Ini hitungan dari harga token, belum diukur. Pemakaian token sebenarnya tercatat per hari di `/api/admin/ringkasan`.

`BATAS_AI_HARIAN` membatasi total scan semua pemain. Nilai bawaan 1000 berarti tagihan paling banyak sekitar US$20 per hari. Setel juga batas belanja di Claude Console.

Dua hal tentang layanan AI:

- Model bawaan mensyaratkan penyimpanan data 30 hari di sisi Anthropic. Kebijakan privasi di aplikasi sudah menyebut pengiriman foto ini.
- Model cadangan otomatis diaktifkan: kalau model utama menolak suatu foto, model lain mencoba.

## Moderasi

Semua perintah memakai `ADMIN_TOKEN`.

```sh
A="authorization: Bearer $ADMIN_TOKEN"; U=https://domainmu/api/admin

curl -H "$A" $U/ringkasan    # pemain, pemakaian AI, tebakan yang sering dikoreksi, model baru
curl -H "$A" $U/laporan      # laporan yang belum diperiksa

# aksi: abaikan, ganti_nama, hapus_foto, blokir
curl -X POST  -H "$A" -H 'x-vehicol: 1' -H 'content-type: application/json' -d '{"aksi":"hapus_foto"}' $U/laporan/ID

# merapikan model yang ditambahkan AI: merek, model, golongan, kelangkaan, aktif
curl -X PATCH -H "$A" -H 'x-vehicol: 1' -H 'content-type: application/json' -d '{"kelangkaan":3}' $U/model/ID
```

## Cadangan

```sh
docker compose exec -T db pg_dump -U vehicol -Fc vehicol > vehicol-$(date +%F).dump
docker compose exec -T db pg_restore -U vehicol -d vehicol --clean --if-exists < vehicol-2026-01-31.dump
```

Jadwalkan perintah pertama setiap hari dan simpan hasilnya di tempat lain. Foto ikut di dalamnya. Hapus cadangan lama secara berkala, karena data pemain yang menghapus akunnya masih ada di sana.

## Masalah umum

| Gejala | Penyebab |
|---|---|
| Kamera tidak menyala | Dibuka lewat HTTP, atau izin kamera ditolak |
| Layar kamera bertuliskan "Catat sendiri" terus | `ANTHROPIC_API_KEY` kosong |
| "Pengenalan otomatis sedang sibuk" terus-menerus | Kunci salah, saldo habis, atau batas belanja tercapai. Alasannya ada di log |
| Peta polos | OpenFreeMap sedang tidak bisa dijangkau. Ganti lewat `PETA_GAYA_URL` dan `PETA_HOST` |
