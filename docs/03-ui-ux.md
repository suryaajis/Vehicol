# 03 UI dan UX

## Navigasi

Lima tujuan di bawah layar: Peta, Garasi, **Scan**, Katalog, Klasemen. Tombol Scan di tengah dan paling menonjol. Profil dan Misi dibuka dari Peta.

## Prinsip

1. **Dari buka aplikasi ke kamera: satu ketukan.** Kendaraan yang lewat tidak menunggu.
2. **AI boleh salah, pemain tidak boleh buntu.** Setiap tebakan punya pilihan lain, pencarian, dan catat sendiri.
3. **Izin diminta saat dibutuhkan**, dengan alasannya. Tanpa lokasi, game tetap bisa dimainkan.
4. **Bisa dipakai satu tangan, di bawah matahari.** Tombol minimal 48 px, kontras tinggi, dan tombol utama di bagian bawah.

## Gaya

| Unsur | Nilai |
|---|---|
| Warna | Toska angkot `#0B7F86`, putih pelat `#F6F7F2`, aspal `#13211F`, merah oranye `#D93A14`, kuning marka `#FFD95A` |
| Huruf | Barlow Condensed untuk judul dan angka, Barlow untuk isi |
| Ciri khas | Setiap kendaraan berdiri di atas aspal bermarka. Kode wilayah tampil seperti potongan pelat |
| Kelangkaan | Nama, warna, dan 1 sampai 5 garis miring, supaya tidak bergantung pada warna |
| Bahasa | Santai, memakai "kamu" |

Mengikuti mode terang dan gelap ponsel. Animasi mati kalau pemain memilih mengurangi gerakan.

## Keadaan khusus

| Keadaan | Yang tampil |
|---|---|
| Melaju di atas 15 km/jam | Layar terkunci dan terbuka sendiri setelah berhenti |
| Scan habis | Kamera tetap jalan dalam mode catat sendiri |
| AI sibuk | Pesan, jatah kembali, dan tombol catat sendiri |
| Sinyal hilang | Aplikasi tetap terbuka dan memuat ulang sendiri saat sinyal kembali |
| Peta gagal dimuat | Latar polos dengan titik temuan |
| Stiker gagal dipotong | Kartu memakai foto biasa |
| Akun tanpa kata sandi | Ajakan mengamankan akun di Profil |
