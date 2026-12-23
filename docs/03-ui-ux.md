# 03 UI dan UX

Contoh yang bisa dimainkan: [prototipe/index.html](prototipe/index.html).

## Kondisi pemakaian menentukan desain

| Kenyataan | Akibat di desain |
|---|---|
| Dimainkan sambil berdiri di luar, satu tangan | Semua aksi utama di sepertiga bawah layar, target sentuh minimal 48 px |
| Terik matahari | Kontras teks minimal 4,5:1; peta terang, tidak abu-abu |
| Ponsel lama dan memori kecil | Mode hemat otomatis: ikon datar menggantikan 3D |
| Kuota dan sinyal terbatas | Ubin dan model disimpan di ponsel; semua layar punya keadaan "sinyal lemah" |
| Sering dimainkan tanpa suara | Suara tidak pernah jadi satu-satunya petunjuk, termasuk irama telolet |
| Sesi pendek, sering terputus | Buka aplikasi sampai Vehi pertama di bawah 10 detik; perjumpaan bisa dilanjutkan |

## Peta layar

```mermaid
flowchart TD
  A[Buka] --> P[Peta]
  P -->|ketuk Vehi| J[Perjumpaan] --> H[Hasil] --> P
  P -->|ketuk tempat| T[Bengkel atau Terminal]
  P --- K[Katalog] --> DK[Detail jenis]
  P --- G[Garasi] --> DV[Detail Vehi]
  P --- O[Order]
  P -->|bergerak cepat| L[Layar Jalan]
  L -->|berhenti| P
```

Empat tab di bawah: **Peta, Katalog, Garasi, Order**. Profil dan pengaturan ada di sudut kiri atas peta.

## Layar utama

**Peta.** Sudut pandang miring, pemain di tengah bawah. Lingkaran jangkauan 80 m terlihat. Vehi yang dalam jangkauan bergoyang dan berwarna penuh; yang di luar jangkauan lebih pudar dengan jarak dalam meter. Bilah tipis di bawah menunjukkan satu tujuan terdekat, bukan daftar misi panjang.

**Perjumpaan.** Vehi memenuhi 60% layar, satu tombol besar di bawah. Petunjuk hanya muncul pada tiga perjumpaan pertama. Gagal berarti Vehi "pergi dulu ya", tanpa bunyi atau warna yang menghukum.

**Hasil.** Yang baru untuk katalog dirayakan besar. Yang ganda selesai dalam satu detik dan bisa dilewati dengan satu ketukan.

**Katalog.** Yang belum ditemukan tampil sebagai siluet dengan petunjuk daerah. Kemajuan ditampilkan per set daerah ("Sulawesi 3 dari 5") supaya selalu ada target kecil. Ini layar paling mungkin dibagikan, jadi harus cantik saat ditangkap layar.

**Garasi.** Lantai garasi yang bisa dihias, bukan tabel. Saring menurut golongan, pelat, dan tingkat.

**Order.** Tiap order menampilkan sifat yang dibutuhkan dan menyarankan Vehi terbaik; satu ketukan untuk mengirim.

**Layar Jalan.** Gelap, satu kalimat: "Lagi di jalan. Vehicol nunggu kamu sampai." Tidak ada tombol, tidak ada angka yang berubah, tidak ada alasan untuk melihatnya.

## Lima menit pertama

1. Satu layar penjelasan lokasi, baru kemudian dialog izin sistem. Kalau ditolak, pemain tetap bisa melihat katalog dan mencoba satu perjumpaan contoh.
2. Tahun lahir.
3. Langsung peta, dengan satu Vehi Harian pasti muncul dalam jangkauan.
4. Perjumpaan pertama tidak bisa gagal.
5. Vehi kedua dipilih menurut daerah pemain: angkot untuk orang Bandung, bentor untuk orang Gorontalo. Ini momen "kok ada yang dari kotaku".
6. Nama pemain dan tautan akun baru diminta setelah tangkapan ketiga.

## Gaya visual

Bahannya dari jalanan Indonesia: cat angkot, huruf pelat, lukisan bak truk.

| Unsur | Pilihan |
|---|---|
| Warna utama | Toska angkot `#0B7F86` |
| Pendukung | Putih pelat `#F6F7F2`, aspal `#13211F` |
| Penekan | Merah-oranye `#D93A14`, hanya untuk aksi utama |
| Judul dan angka | Barlow Condensed 700, mirip huruf pelat dan rambu |
| Isi | Barlow |
| Bentuk | Sudut 6 px seperti pelat; tanpa bayangan lembut |

Kelangkaan memakai warna **dan** jumlah garis pada bingkai, supaya terbaca oleh pemain buta warna: Harian 1, Jarang 2, Langka 3, Klasik 4, Legenda 5.

**Bahasa**: santai dan pendek, pakai "kamu". Contoh: "Kejauhan. Jalan 40 m lagi." Bahasa Indonesia dulu; teks disimpan terpisah dari kode supaya Inggris dan bahasa daerah bisa menyusul.

## Aksesibilitas dan kenyamanan

- Mode **Ketuk Saja** untuk pemain yang sulit menahan atau mengikuti irama, dengan peluang setara tingkat "Pas".
- Getar dan animasi bisa dimatikan; menghormati pengaturan gerak ponsel.
- Teks mengikuti ukuran huruf sistem sampai 130%.
- Baterai: layar meredup saat ponsel dibalik, peta turun ke 30 fps, GPS jarang diambil saat diam.

## Yang diuji ke orang, bukan diperdebatkan

| Pertanyaan | Cara uji | Kapan |
|---|---|---|
| Vehi bermata lampu: lucu atau aneh? | Tunjukkan 3 gaya ke 15 orang | Fase 0 |
| Tahan-lepas RPM tetap enak setelah 30 kali? | 10 orang main 30 perjumpaan | Fase 0 |
| Orang paham lingkaran jangkauan tanpa penjelasan? | Amati 5 orang tanpa dibantu | Fase 1 |
| Kunci kecepatan mengganggu penumpang? | Uji di ojek, KRL, dan bus | Fase 2 |
