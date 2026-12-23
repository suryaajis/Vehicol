import type { Konfigurasi } from '../api.ts';
import { Kepala } from '../ui.tsx';

const Kontak = ({ k }: { k: string }) => <p>{k ? <>Pertanyaan atau permintaan soal data: <b>{k}</b>.</> : 'Kontak pengelola belum diisi.'}</p>;

export const Privasi = ({ konfig }: { konfig: Konfigurasi }) => <main className="layar dokumen"><Kepala judul="Privasi" kembali />
  <h2>Yang kami simpan</h2><ul><li>Nama pemain, kemajuan permainan, dan kata sandi dalam bentuk teracak.</li><li>Foto kendaraan yang kamu simpan. Data tersembunyi di foto, termasuk koordinat GPS, dibuang.</li><li>Lokasi temuan kalau kamu mengizinkan, dibulatkan sampai sekitar 100 meter. Lokasi yang lebih tepat disimpan paling lama sekitar 2 jam untuk memeriksa kecurangan.</li><li>Huruf depan pelat nomor, misalnya B atau AB. Nomor lengkapnya tidak dicatat.</li></ul>
  <h2>Siapa yang bisa melihat</h2><ul><li>Titik temuanmu hanya terlihat olehmu.</li><li>Teman yang kamu terima bisa melihat kartu dan foto dari scan otomatis, tanpa lokasinya.</li><li>Pemain lain hanya melihat nama, gambar profil, level, dan poinmu di klasemen. Kamu bisa bersembunyi dari sana lewat Profil.</li><li>Pos Ngetem baru terlihat orang lain kalau minimal 3 pemain pernah menemukan kendaraan di sana.</li></ul>
  <h2>Pengenalan otomatis</h2><p>Saat scan otomatis dipakai, fotomu dikirim ke layanan AI Claude milik Anthropic untuk dikenali. Lokasi dan namamu tidak ikut dikirim. Anthropic dapat menyimpan data itu sementara sesuai kebijakannya. Wajah dan pelat yang terdeteksi lalu ditutup sebelum foto disimpan. Deteksinya bisa meleset, jadi hindari memotret orang.</p><p>Foto dari catat sendiri tidak dikirim ke AI dan tidak disensor. Karena itu hanya kamu yang bisa melihatnya.</p>
  <h2>Peta</h2><p>Gambar peta dimuat dari penyedia peta, yang menerima alamat IP dan area yang kamu lihat.</p>
  <h2>Hakmu</h2><p>Lewat Profil, kamu bisa mengunduh semua datamu atau menghapus akun kapan saja. Penghapusan langsung berlaku. Salinan di cadangan database hilang mengikuti jadwal cadangan pengelola.</p><Kontak k={konfig.kontak} />
</main>;

export const Ketentuan = ({ konfig }: { konfig: Konfigurasi }) => <main className="layar dokumen"><Kepala judul="Ketentuan" kembali />
  <h2>Keselamatan dulu</h2><ul><li>Jangan bermain sambil mengemudi atau menyeberang.</li><li>Jangan masuk ke lahan pribadi, rel, jalan tol, atau tempat terlarang.</li><li>Jangan menghalangi jalan atau kendaraan darurat.</li></ul>
  <h2>Hormati orang lain</h2><ul><li>Foto kendaraannya, bukan orangnya. Kalau pemilik keberatan, hapus fotonya.</li><li>Jangan memotret instalasi militer atau tempat yang melarang foto.</li><li>Jangan memakai nama atau foto yang tidak pantas.</li></ul>
  <h2>Main jujur</h2><p>Foto layar, cetakan, miniatur, dan lokasi palsu tidak dihitung. Akun yang curang atau mengganggu bisa diblokir.</p>
  <h2>Soal isi</h2><p>Nama merek dipakai hanya untuk menyebut kendaraan yang ditemukan. Vehicol tidak berafiliasi dengan pabrikan mana pun. Tahun, tenaga, dan harga adalah perkiraan, jangan dijadikan dasar jual beli.</p><Kontak k={konfig.kontak} />
</main>;
