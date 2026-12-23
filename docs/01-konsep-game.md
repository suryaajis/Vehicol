# 01 Konsep game

## Inti

**Jalan, temui kendaraan khas daerahmu, ajak ke garasi, lengkapi katalog Nusantara.**

Kendaraan di game ini adalah karakter hidup bernama **Vehi**: becak yang pemalu, angkot yang suka ngetem, bus malam yang mengantuk. Lampu depan menjadi matanya. Pemain bukan membeli atau mencuri kendaraan, melainkan mengajak Vehi yang tersesat pulang ke garasi.

### Kenapa bukan sekadar "foto mobil jadi kartu"

Genre itu sudah ramai: CarDex, GrailCARd, Revlo, Spotterdex, Blindspot, Dibs, dan lainnya. Fokusnya mobil, terutama supercar, dan keluhan yang berulang adalah paywall serta AI yang salah kenal. Sumber pihak ketiga mencatat Blindspot hanya menghasilkan sekitar US$389 per bulan. Saya tidak menemukan satu pun yang berfokus pada kendaraan Indonesia.

| | Aplikasi foto mobil | Pokémon GO | Vehicol |
|---|---|---|---|
| Isi peta | Riwayat foto | Makhluk virtual | Vehi virtual sesuai daerah |
| Bisa main di gang sepi | Tidak, butuh mobil langka lewat | Tergantung titik | Ya, tiap sel peta dijamin terisi |
| Daya tarik lokal | Rendah | Rendah | Angkot, becak, bentor, bus telolet |
| Harus banyak jalan kaki | Tidak | Ya | Tidak, tiba di tempat baru sudah dihargai |

Foto kendaraan nyata tetap menarik, tetapi masuk belakangan (Fase 5) sebagai fitur tambahan.

## Empat prinsip desain

1. **Cocok dengan cara orang Indonesia bergerak.** Studi langkah kaki global mencatat Indonesia paling rendah dari 46 negara (3.513 langkah per hari), sementara 83,7% kendaraan terdaftar adalah motor. Game yang menuntut jalan 5 km akan ditinggal. Yang dihargai adalah *tiba* di tempat baru, bukan jarak tempuh.
2. **Tidak pernah menguntungkan orang yang bermain sambil berkendara.** Lihat bagian Keselamatan.
3. **Kendaraan biasa harus tetap berarti.** Pikap dan motor bebek dibutuhkan untuk Order, jadi tidak jadi sampah koleksi.
4. **Yang sudah ditemui boleh dimiliki.** Tidak ada tangkapan yang dikunci di balik bayaran.

## Putaran permainan

| Skala | Yang dilakukan pemain | Hadiah |
|---|---|---|
| 45 detik | Ketuk Vehi, mainkan perjumpaan, berhasil atau lepas | Vehi, suku cadang, koin |
| 5-10 menit | Habiskan Vehi di sekitar, ambil isi Bengkel, kirim Order | Bahan untuk naik level |
| Harian | Bonus Baru Sampai, 3 misi harian, panen Order | Perjumpaan pasti minimal "Jarang" |
| Mingguan | Tema minggu, Konvoi bersama di Terminal | Vehi khusus |
| Bulanan | Lengkapi set daerah, kumpulkan pelat wilayah baru | Lencana, hiasan garasi |

## Perjumpaan

Tiap golongan punya gerakan khas. Semua dimainkan satu jempol, 10-15 detik, tanpa kamera dan tanpa suara wajib.

| Golongan | Gerakan | Rilis |
|---|---|---|
| Mobil dan motor | **Gas**: tahan sampai jarum RPM masuk zona hijau, lepas. Tiga kali | MVP |
| Angkot | **"Kiri, Bang!"**: geser ke kiri tepat saat angkot lewat | Fase 2 |
| Bus | **Telolet**: tiru irama klakson 4-6 ketukan | Fase 2 |
| Becak dan andong | **Kayuh**: ketuk dengan irama tetap | Fase 3 |
| Truk | **Mundur**: arahkan bak ke garis parkir | Fase 3 |

Mekanik melempar bola sengaja dihindari. Selain meniru, paten tangkap-makhluk milik Nintendo dan The Pokémon Company sedang disengketakan melawan Palworld.

Hasil ditentukan server: peluang dasar per kelangkaan, ditambah bonus kecil dari tiga tingkat ketepatan (Meleset, Pas, Sempurna). Klien yang dicurangi paling jauh mendapat bonus "Sempurna".

## Kelangkaan

Dasarnya kelangkaan nyata di jalanan Indonesia, bukan harga.

| Tingkat | Bobot muncul | Peluang berhasil rata-rata | Contoh |
|---|---|---|---|
| Harian | 60 | 90% | Matik, MPV keluarga, pikap |
| Jarang | 25 | 75% | Bajaj, angkot, truk bak |
| Langka | 11,5 | 60% | Bentor, cidomo, bus tingkat malam |
| Klasik | 3 | 45% | Bemo, oplet, skuter 60-an |
| Legenda | 0,5 | 30% | Becak Siantar, lokomotif uap |

**Penangkal nasib buruk** (sudah disimulasikan):
- **Baru Sampai**: 3 perjumpaan pasti per hari, minimal Jarang, saat membuka game di tempat yang berjarak lebih dari 1 km dari sesi terakhir. Yang tidak ke mana-mana tetap mendapat 1.
- **Jaminan**: setelah 100 tangkapan tanpa Klasik atau Legenda, berikutnya pasti salah satunya. Hitungannya terlihat oleh pemain.

### Hasil simulasi

Katalog alpha 40 jenis, 24 pemain tiruan per profil, 180 hari. Angka = hari median.

| Profil | Tangkapan per hari | Klasik lengkap, tanpa → dengan penangkal | Legenda pertama, tanpa → dengan |
|---|---|---|---|
| Santai (2 × 8 menit, 200 m) | 4,0 → 6,0 | 137 → 37 | 101 → 51 |
| Rutin (3 × 10 menit, 500 m) | 11,0 → 12,9 | 48 → 22 | 30 → 25 |
| Rajin (4 × 20 menit, 1,2 km) | 31,1 → 33,2 | 14 → 12 | 14 → 11 |

Artinya untuk desain:
- Penangkal paling menolong pemain santai dan hampir tidak mempercepat pemain rajin. Itu efek yang diinginkan.
- Pemain rajin menghabiskan semua Harian dalam **3 hari** dan hampir semuanya dalam sebulan. Jadi 40 jenis hanya cukup untuk alpha. Rilis butuh sekitar 120 jenis plus varian pelat.
- Keterbatasan: simulasi menganggap GPS sempurna, semua jenis muncul di semua daerah, dan pemain selalu mendapat 3 perjumpaan Baru Sampai per hari. Pemain yang tidak ke mana-mana akan lebih lambat. Angka nyata harus diukur di Fase 2.

## Pelat wilayah: kedalaman yang murah

Setiap Vehi membawa kode pelat tempat ia ditemui (B, D, L, DK, dan seterusnya; ada sedikitnya 55 kode). Angkot pelat D berbeda dari angkot pelat L di katalog.

- Mudik, liburan, dan perjalanan dinas jadi momen koleksi alami.
- 120 jenis × 55 pelat memberi ribuan kombinasi tanpa model baru.
- Yang ditampilkan hanya **kode wilayah**, bukan nomor lengkap, supaya tidak pernah cocok dengan pelat orang sungguhan.

Kendaraan khas daerah hanya muncul di wilayahnya, misalnya cidomo di Lombok dan bentor di Gorontalo. Supaya adil, tiap bulan satu daerah "berkunjung" ke seluruh Indonesia.

## Garasi dan Order

**Naik level**: tangkapan ganda berubah jadi suku cadang jenis itu. Lima tingkat, tiap tingkat membuka detail visual (stiker, lampu, lukisan bak truk).

**Order**: kirim Vehi mengerjakan tugas yang cocok, 30 menit sampai 8 jam, lalu panen hasilnya. Tiap Vehi punya empat sifat: Muatan, Lincah, Nyaman, Irit. "Antar sayur ke pasar jam 3 pagi" butuh Muatan, jadi pikap Harian mengalahkan sedan Klasik.

Order membuat game tetap berjalan saat pemain di rumah, saat hujan, atau di jam kerja.

## Tempat di peta

| Tempat | Sumber data | Fungsi |
|---|---|---|
| Bengkel | Bengkel, minimarket, taman, balai warga | Isi ulang, bisa dibuka tiap 5 menit |
| Terminal | Terminal dan stasiun (area penumpang) | Konvoi: 2-20 orang mengisi meter bersama |
| Museum | Museum, monumen, cagar budaya | Peluang Klasik lebih tinggi |

Data OpenStreetMap di luar kota besar sering jarang. Sel peta tanpa tempat mendapat satu Bengkel buatan sistem, supaya pemain di desa tidak dirugikan.

## Keselamatan

Studi Purdue atas sekitar 12.000 laporan polisi di satu county mengaitkan 134 kecelakaan tambahan dalam 148 hari dengan titik Pokémon GO yang bisa dimainkan sambil menyetir. Di Indonesia, memakai ponsel saat mengemudi juga melanggar UU LLAJ (kurungan sampai 3 bulan atau denda sampai Rp750.000). Untuk game bertema kendaraan, ini risiko nomor satu.

| Aturan | Nilai awal (disetel di Fase 2) |
|---|---|
| Layar terkunci saat bergerak cepat | Di atas 15 km/jam selama 10 detik |
| Terbuka lagi | Diam 2 menit, atau pola jalan kaki 30 detik |
| Tombol "saya penumpang" | **Tidak ada**. Pengemudi akan menekannya juga |
| Hadiah dari perjalanan | Sama untuk naik motor atau jalan, dan baru muncul setelah tiba |
| Zona tanpa Vehi dan tanpa tempat | Badan jalan besar, tol, rel (jarak 50 m), perairan, area militer, istana, rumah sakit, SPBU |
| Sekolah dan rumah ibadah | Tidak pernah dijadikan tempat; tanpa Vehi di jam sekolah |
| Malam hari | Pengingat pukul 22.00-05.00, tanpa hadiah khusus larut malam |

Istana Presiden, Polri, dan instansi pemerintah melarang Pokémon GO di lingkungan mereka pada 2016, jadi zona larangan harus siap sejak hari pertama dan bisa ditambah tanpa memperbarui aplikasi.

## Sosial

- **Tidak ada obrolan bebas dan tidak ada lokasi pemain lain.** Komunikasi memakai stiker dan frasa siap pakai. Ini menjaga peluang klasifikasi risiko rendah menurut PP Tunas; Roblox termasuk platform tahap awal yang akun di bawah 16 tahunnya dinonaktifkan.
- Fase 4: teman lewat kode, Konvoi, Klub.
- Tukar-menukar ditunda sampai anti-curang terbukti, karena memancing jual beli akun.

## Monetisasi

Baru dinyalakan setelah retensi lulus syarat (lihat dokumen 04).

| Boleh | Tidak |
|---|---|
| Hiasan garasi, cat, bingkai pelat | Kotak acak berbayar |
| Tempat garasi tambahan | Vehi yang hanya bisa dibeli |
| Tiket musim dengan isi yang terlihat | Mengunci tangkapan |
| Tempat bersponsor yang ditandai jelas | Iklan yang menyela |

Rata-rata belanja game mobile per pengguna Indonesia sekitar US$11 per **tahun**, jadi sponsor lokasi (kafe, bengkel, museum otomotif) kemungkinan sama pentingnya dengan pembelian dalam game.

## Nama dan merek

| Jalur | Untung | Rugi |
|---|---|---|
| **A. Desain orisinal (usulan)** | Tanpa lisensi, karakter jadi milik sendiri | Penggemar berat ingin nama model asli |
| B. Nama dan bentuk asli tanpa izin | Paling dikenali | Risiko sengketa merek dan desain industri di Indonesia |
| C. Lisensi resmi | Kredibel, bisa co-marketing | Butuh waktu, uang, dan bukti jumlah pemain |

Putusan pengadilan AS dan Prancis pernah berpihak pada game yang menampilkan kendaraan bermerek, tetapi saya tidak menemukan preseden Indonesia. Mulai dari A, lalu tawarkan C setelah ada pemain. Hati-hati dengan kata yang terdengar umum tetapi juga merek, seperti Bajaj, Vespa, Jeep, dan Kijang.

## Katalog alpha: 40 Vehi

Nama sementara. Kolom daerah kosong berarti muncul di mana saja.

| Harian (14) | Jarang (12) | Langka (8) | Klasik (4) | Legenda (2) |
|---|---|---|---|---|
| Matik Harian | Angkot Biru | Bentor (Gorontalo) | Bemo | Becak Siantar (Pematangsiantar) |
| Bebek Irit | Angkot Hijau | Cidomo (Lombok) | Oplet Tua | Lokomotif Uap |
| Matik Gede | Pete-pete (Makassar) | Andong (Yogya, Solo) | Skuter 60-an | |
| MPV Sejuta Umat | Sudako (Medan) | Bendi (Sumatera Barat) | Jip Kanvas | |
| Mobil Kota Mungil | Roda Tiga Oranye (Jakarta) | Bus Malam Tingkat | | |
| Pikap Sayur | Becak Kayuh | Angkot Modif (Padang) | | |
| Sedan Kantoran | Truk Bak Lukis | Jip Lautan Pasir (Bromo) | | |
| SUV Tujuh Kursi | Bus Telolet | Motor 2-Tak | | |
| Ojek Pangkalan | Bus Kota Oranye (Jakarta) | | | |
| Listrik Mungil | Motor Roda Tiga | | | |
| Motor Listrik | Odong-odong | | | |
| Mobil Boks Paket | Mobil Tangki Air | | | |
| Gerobak Motor Bakso | | | | |
| Taksi Kota | | | | |

Mobil listrik mungil sengaja masuk Harian: Chery Q dan BYD Atto 1 menempati dua posisi teratas penjualan November 2026. Katalog harus mengikuti jalanan, dan tiap kuartal bisa ditambah tanpa memperbarui aplikasi.

Setelah rilis: moda rel, air (kelotok, ketek, pinisi), dan udara.
