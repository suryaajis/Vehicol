# 04 Tahapan

Tiap fase punya **syarat lulus**. Tidak lulus berarti perbaiki atau ubah arah, bukan lanjut. Tanggal sengaja tidak dicantumkan: penulisan kode bukan bagian terlama, melainkan uji lapangan, rekrutmen penguji, dan proses perizinan.

| Fase | Pertanyaan yang dijawab | Hasil |
|---|---|---|
| 0 Bukti | Lancar di ponsel murah? Perjumpaannya enak? | Prototipe buang |
| 1 Inti | Putaran main utuh dan aman dari curang dasar? | Aplikasi internal, 12 Vehi |
| 2 Alpha | Orang kembali main? | 40 Vehi, 1-2 kota, 300 penguji |
| 3 Kedalaman | Ada alasan main di bulan kedua? | 120 Vehi, Order, beta terbuka |
| 4 Rilis | Bisa bertahan secara bisnis? | Google Play, Konvoi, monetisasi |
| 5 Perluasan | Foto, moda lain, iOS | |
| 6 Dunia | Apakah resepnya berlaku di negara lain? | Asia Tenggara |

## Fase 0: Bukti

- [ ] Peta miring + 12 model 3D di MapLibre dan three.js, dibuka di 3 ponsel sungguhan, salah satunya RAM 4 GB
- [ ] Mini-game Gas dalam tiga variasi
- [ ] Tiga gaya visual Vehi untuk 3 kendaraan yang sama
- [ ] Catat GPS di gang, mal, terminal, dan perumahan
- [ ] Cek nama "Vehicol" di pangkalan data merek DJKI, Google Play, dan App Store

**Syarat lulus**: minimal 30 fps di ponsel 4 GB; kesalahan GPS median di bawah 30 m; 7 dari 10 orang mau mengulang mini-game tanpa diminta.
**Kalau gagal**: fps kurang, turunkan ke ikon datar lalu uji Unity. Mini-game membosankan, ganti mekanik sebelum menulis server.

## Fase 1: Inti

Urutan tugas, masing-masing selesai dengan tes dan bisa dicoba:

1. Kerangka repo, CI, `packages/aturan` (pindahkan angka dari simulasi)
2. Skema katalog + 12 Vehi pertama
3. Server: sesi tamu, `/dunia/sekitar` dengan spawn deterministik
4. Klien: peta, izin lokasi, Vehi muncul, jarak dan jangkauan
5. Perjumpaan dari awal sampai hasil, dengan undian di server
6. Garasi dan katalog
7. Dompet berbasis catatan, suku cadang, naik tingkat
8. Kunci kecepatan dan zona terlarang dasar
9. Bungkus Capacitor, pasang di Android
10. Catatan kejadian untuk mengukur retensi

**Syarat lulus**: 5 orang main 7 hari tanpa kehilangan data; mengirim ulang permintaan tidak pernah menggandakan hadiah; layar terkunci di semua uji naik motor sebagai penumpang.

## Fase 2: Alpha tertutup

- [ ] 40 Vehi, termasuk kendaraan khas kota uji
- [ ] Impor tempat dari OSM, Bengkel cadangan untuk sel kosong
- [ ] Baru Sampai, Jaminan, misi harian
- [ ] Perjumpaan angkot ("Kiri, Bang!") dan bus (telolet)
- [ ] Deteksi pindah mustahil dan lokasi tiruan
- [ ] Pengujian tertutup Google Play (12 penguji, 14 hari)
- [ ] Penguji dari komunitas: bismania, klub motor, pencinta angkot

**Syarat lulus**

| Ukuran | Median industri 2025 | Target | Alasan |
|---|---|---|---|
| D1 | 22% | 30% | Penguji komunitas cenderung lebih setia, jadi target dinaikkan |
| D7 | di bawah 4% | 10% | Kuartil teratas 6-7% |
| D30 | di bawah 1% | 4% | |
| Sesi tanpa Vehi | | di bawah 5% | Simulasi: 6% untuk pemain santai, perlu disetel |

Dengan 300 penguji, D7 10% punya rentang ketidakpastian sekitar 7-13%. Kurang dari itu, angkanya terlalu goyah untuk mengambil keputusan.

**Kalau gagal**: D1 rendah, perbaiki lima menit pertama. D1 baik tetapi D7 rendah, tarik Order dari Fase 3. Keduanya rendah setelah dua putaran, pertimbangkan ulang konsep.

## Fase 3: Kedalaman dan beta terbuka

- [ ] 120 Vehi, minimal satu khas per provinsi
- [ ] Order dan sifat Vehi
- [ ] Pelat wilayah dan set daerah
- [ ] Lapisan admin: zona terlarang, tema minggu, laporan tempat
- [ ] Play Integrity
- [ ] Ekspor dan hapus akun
- [ ] Pendaftaran PSE, klasifikasi IGRS, penilaian mandiri PP Tunas
- [ ] Tinjauan konsultan hukum: merek, data pribadi, usia

**Syarat lulus**: D30 minimal 5%; bebas crash 99,5%; semua izin selesai.

## Fase 4: Rilis

- [ ] Konvoi, teman lewat kode, Klub
- [ ] Acara besar pertama. Mudik adalah momen paling alami: "Pulang Kampung", dengan pelat dari seluruh Indonesia
- [ ] Hiasan garasi dan tiket musim
- [ ] Sponsor tempat: satu mitra percobaan
- [ ] Alur izin orang tua kalau usia dibuka di bawah 18

**Syarat lulus**: pendapatan menutup biaya server dan layanan; laporan insiden keselamatan ditangani dalam 24 jam.

## Fase 5: Perluasan

- [ ] **Jepret**: foto kendaraan nyata memberi suku cadang atau perjumpaan. Wajah dan pelat disamarkan di ponsel sebelum diunggah. Pengenalan cukup sampai golongan ("angkot", "truk"), karena pengenalan model sering salah
- [ ] Moda rel, air, dan udara
- [ ] iOS
- [ ] Tukar-menukar, kalau anti-curang sudah terbukti

## Fase 6: Dunia

Urutan negara mengikuti kekayaan kendaraan lokal dan kemiripan perilaku: Filipina (jeepney, trisikel), Thailand (tuk-tuk, songthaew), Vietnam (xích lô), Malaysia (trishaw), lalu India dan Jepang.

Yang harus sudah siap sejak Fase 1 supaya ini murah: teks terpisah dari kode, daerah sebagai data, dan zona larangan per negara. Yang harus dikerjakan ulang tiap negara: aturan usia dan data, kurasi katalog bersama orang lokal, serta harga.

## Risiko terbesar

| Risiko | Peluang | Dampak | Tindakan |
|---|---|---|---|
| Kecelakaan pemain saat berkendara | Sedang | Sangat tinggi | Kunci kecepatan, tanpa titik di jalan, tanpa hadiah per kilometer |
| Retensi rendah | Tinggi | Tinggi | Syarat lulus Fase 2 sebelum membangun lebih banyak |
| Peta 3D berat di ponsel murah | Sedang | Tinggi | Uji pertama di Fase 0, Unity sebagai cadangan |
| Kehabisan konten | Tinggi | Sedang | Perakit komponen, varian pelat, tambah katalog tanpa pembaruan |
| Sengketa merek | Rendah dengan jalur A | Tinggi | Desain orisinal, tinjauan hukum |
| Aturan anak dan lokasi | Sedang | Tinggi | Uji coba 18+, tanpa obrolan, simpan data minimal |
| Data tempat kosong di luar kota besar | Tinggi | Sedang | Bengkel buatan sistem |
| Pemalsuan GPS | Pasti | Sedang | Hasil di server, tanggapan bertahap |

## Langkah berikutnya

Mulai Fase 0 dari tugas pertama: peta dengan 12 model, bisa dibuka lewat tautan di ponselmu. Itu menjawab risiko teknis terbesar dan sekaligus menentukan keputusan nomor 2 di [README](../../README.md).
