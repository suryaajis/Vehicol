# 02 Arsitektur

```
Ponsel (React, PWA)                       Server (Node + Fastify)            Luar
  Kamera ── foto ───────────────────────▶ cek mutu, foto kembar, jatah
                                          kirim foto ──────────────────────▶ Claude API
  tampilkan tebakan ◀──────────────────── tutup wajah dan pelat, simpan
  potong stiker (MediaPipe, di ponsel)
  pilihan + bentuk stiker ──────────────▶ hitung hadiah dalam satu transaksi
  Peta ◀─────────────────────────────────────────────────────────────────── OpenFreeMap
                                          Postgres: data, foto, klasemen
```

## Pilihan teknologi

| Bagian | Pilihan | Alasan |
|---|---|---|
| Klien | React, Vite, MapLibre GL | Langsung jalan di Android dan iPhone lewat tautan, tanpa menunggu toko aplikasi |
| Server | Node menjalankan TypeScript langsung, Fastify | Aturan main yang sama dipakai klien dan server |
| Data | Postgres saja | Satu hal untuk dirawat dan dicadangkan. Foto ±80 KB per lembar |
| Pengenalan | Claude dengan jawaban terstruktur | Mengenali angkot dan motor tanpa melatih model sendiri |
| Potong stiker | DeepLab v3 di ponsel | Tidak ada biaya server |

## Satu scan, langkah demi langkah

1. `POST /api/scan` membuka scan yang berlaku 3 menit dan mencatat lokasi.
2. `POST /api/scan/:id/foto` membuang data tersembunyi di foto, menolak foto polos atau kembar, memotong jatah, lalu memanggil pengenalan. Jatah dikembalikan kalau layanan gagal.
3. Jawaban AI dirapikan: id dicocokkan ke katalog, angka dijepit ke rentang wajar, dan pelat dipangkas jadi huruf depannya.
4. Kotak wajah dan pelat dirusak pikselnya, baru foto disimpan.
5. `POST /api/scan/:id/simpan` menghitung hadiah. Mengirim ulang permintaan yang sama tidak menggandakan hadiah.

Ponsel hanya mengirim bentuk stiker. Server memotong foto yang sudah disensor, jadi stiker tidak bisa dipakai menyelundupkan gambar lain.

## Anti-curang

| Celah | Penangkal |
|---|---|
| Foto dari layar atau poster | AI menandai jenis gambar, lalu ditolak |
| Foto yang sama dipakai ulang | Sidik gambar 64 bit dibandingkan dengan milik sendiri dan temuan di sekitar |
| Mengoreksi ke model langka | Kelangkaan hasil koreksi tidak bisa melebihi tebakan AI |
| Lokasi palsu | Perpindahan mustahil ditolak. Aplikasi lokasi tiruan yang rapi masih bisa lolos |
| Permintaan bersamaan untuk melewati jatah | Jatah dipotong dengan kunci baris di database |
| Klien yang dimodifikasi | Semua hadiah dihitung server |

Yang belum tertutup: klien yang dimodifikasi bisa mengirim foto dari luar kamera. Pencegahan penuh butuh aplikasi asli dengan Play Integrity dan App Attest.

## Keamanan

- Sesi berupa kuki httpOnly. Database hanya menyimpan sidiknya. Kata sandi memakai scrypt.
- Permintaan yang mengubah data wajib membawa kepala khusus, sehingga situs lain tidak bisa memicunya.
- CSP ketat: skrip hanya dari server sendiri.
- Log tidak memuat alamat IP, kuki, atau koordinat.
- Lokasi tepat dibulatkan ke ±100 m paling lama sekitar 2 jam setelah scan.

## Kapasitas

Uji di mesin pengembangan dengan 40 pemain serentak: sekitar 24 foto per detik tanpa galat, permintaan lain di bawah 40 ms (persentil 95). Waktu tunggu AI tidak termasuk. Server memakai sekitar 75 MB memori saat diam.

Urutan peningkatan kalau pemain bertambah:

1. Pindahkan foto ke penyimpanan objek. Cukup mengubah penulisan dan pembacaan tabel `foto`. Lakukan sebelum database melewati ±50 GB, kira-kira 300 ribu temuan.
2. Jalankan lebih dari satu salinan server. Batas permintaan per IP saat ini dihitung per salinan, jadi pindahkan ke Redis.
3. Simpan hasil klasemen selama satu menit.
