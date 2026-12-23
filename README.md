# Vehicol

Game koleksi kendaraan berbasis lokasi. Pemain berjalan di dunia nyata, bertemu kendaraan khas Indonesia di peta, lalu mengajaknya masuk garasi. Mulai dari Indonesia, lalu Asia Tenggara, lalu dunia.

Status: **perencanaan**. Belum ada kode game.

| Dokumen | Isi |
|---|---|
| [01 Konsep game](docs/01-konsep-game.md) | Cara main, kelangkaan, ekonomi, katalog awal, keselamatan |
| [02 Arsitektur](docs/02-arsitektur.md) | Teknologi, desain sistem, basis data, API, anti-curang, biaya |
| [03 UI dan UX](docs/03-ui-ux.md) | Alur, layar, gaya visual, aksesibilitas |
| [04 Tahapan](docs/04-tahapan.md) | Fase kerja, syarat lulus tiap fase, daftar tugas pertama |
| [05 Riset](docs/05-riset.md) | Temuan, sumber, dan hal yang belum terverifikasi |
| [Prototipe layar](docs/prototipe/index.html) | Contoh layar yang bisa dimainkan, buka di browser |
| [Simulasi](docs/simulasi/spawn.mjs) | Uji kepadatan kendaraan dan laju koleksi (`npm install && npm start`) |

## Keputusan yang menunggu pemilik produk

| # | Pertanyaan | Usulan | Alasan singkat |
|---|---|---|---|
| 1 | Pakai nama merek asli atau desain orisinal? | Orisinal untuk rilis awal | Tidak perlu lisensi pabrikan, dan karakternya jadi milik sendiri |
| 2 | Teknologi web atau Unity? | Web (TypeScript) dibungkus Capacitor, dengan uji performa di Fase 0 | Iterasi cepat; server tetap terpakai kalau nanti pindah ke Unity |
| 3 | Siapa yang boleh ikut uji coba? | 18 tahun ke atas dulu | Aturan data lokasi anak ketat; izin orang tua dibangun belakangan |
