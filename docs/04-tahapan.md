# 04 Tahapan

## Selesai

Aplikasi utuh: scan, stiker, Garasi, Katalog, paspor pelat, peta, Pos Ngetem, misi, klasemen, teman, tukar, akun, moderasi, dan berkas deploy.

## Sebelum dibuka untuk umum

- [ ] Uji pengenalan dengan minimal 100 foto jalanan sungguhan, termasuk motor, angkot, dan malam hari. Target: 85% benar di tebakan pertama, dan semua wajah serta pelat tertutup
- [ ] Coba di 3 ponsel, salah satunya RAM 4 GB, dan satu iPhone. Catat waktu dari jepret sampai stiker jadi
- [ ] Cek nama "Vehicol" di pangkalan data merek DJKI, Google Play, dan App Store
- [ ] Minta ahli hukum memeriksa kebijakan privasi, terutama UU PDP dan pengiriman foto ke luar negeri
- [ ] Isi kontak pengelola dan tentukan siapa yang memeriksa laporan setiap hari
- [ ] Daftarkan sebagai PSE lingkup privat di Komdigi, kalau hasil pemeriksaan hukum mewajibkannya

## Uji tertutup, 50 sampai 300 pemain

Ajak komunitas bus, klub motor, dan pencinta angkot. Ukur tiga hal: berapa persen kembali di hari ke-7, berapa persen tebakan dikoreksi, dan biaya AI per pemain aktif. Data koreksi tersedia di `/api/admin/ringkasan`.

## Berikutnya

| Kapan | Apa | Alasan |
|---|---|---|
| Pemain mulai kembali rutin | Bungkus dengan Capacitor untuk Google Play dan App Store | Notifikasi, kamera lebih cepat, dan pencegahan curang yang lebih kuat |
| Katalog mulai habis dijelajahi | Tambah varian daerah dan edisi musiman, misalnya mudik | Alasan main di bulan ketiga |
| Biaya AI terasa | Uji model yang lebih murah lewat `MODEL_AI`, bandingkan dengan 100 foto tadi | Biaya terbesar ada di sini |
| Indonesia stabil | Katalog dan kode pelat per negara, mulai dari Malaysia dan Thailand | Katalog dan pelat terpisah dari aturan main |
