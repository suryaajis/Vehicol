import { useState } from 'react';
import { DAFTAR_GOLONGAN, GOLONGAN, JATAH } from '../../../shared/aturan.ts';
import { api, lupakan, segarkan, useSaya } from '../api.ts';
import { Ilustrasi } from '../ilustrasi.tsx';
import { Bilah, Ikon, Kepala, Lembar, Muat, angka, kabar, pergi, useAksi } from '../ui.tsx';
import { KodePemulihan } from './Masuk.tsx';

export function Profil() {
  const { data: s, galat, coba } = useSaya();
  const [lembar, setLembar] = useState<'' | 'avatar' | 'sandi' | 'hapus' | 'keluar'>('');
  const [sandi, setSandi] = useState('');
  const [lama, setLama] = useState('');
  const [nama, setNama] = useState('');
  const [kode, setKode] = useState('');
  const [sibuk, jalan] = useAksi();
  if (!s) return <main className="layar"><Kepala judul="Profil" kembali /><Muat galat={galat} coba={coba} /></main>;
  const tutup = () => { setLembar(''); setSandi(''); setLama(''); setNama(''); };
  const ubah = (isi: object) => jalan(async () => { await api('PATCH', '/api/saya', isi); segarkan('/api/saya', '/api/papan'); tutup(); });
  return <main className="layar">
    <Kepala judul="Profil" kembali />
    <section className="profil"><button className="avatar" onClick={() => setLembar('avatar')} aria-label="Ganti gambar profil"><Ilustrasi golongan={s.avatar} /></button>
      <div><h2>{s.nama}</h2><p>Level {s.level}</p><Bilah nilai={s.xp - s.xpLevel} dari={s.xpBerikut - s.xpLevel} label="XP menuju level berikutnya" /><small>{angka(s.xpBerikut - s.xp)} XP lagi ke level {s.level + 1}</small></div></section>
    <div className="ringkas"><div><b>{angka(s.model)}</b><span>model</span></div><div><b>{angka(s.pelat)}</b><span>kode pelat</span></div><div><b>{s.beruntunTerbaik}</b><span>beruntun terbaik</span></div></div>
    {!s.aman && <div className="ajak"><p><b>Akunmu belum punya kata sandi.</b> Kalau data browser terhapus atau ponsel ganti, koleksimu ikut hilang.</p><button className="tombol" onClick={() => setLembar('sandi')}>Buat kata sandi</button></div>}
    <section><h2>Koin: {angka(s.koin)}</h2><div className="toko"><div><b>1 scan tambahan</b><small>{JATAH.hargaBeli} koin. Sudah beli {s.jatah.beli} dari {JATAH.maksBeli} hari ini</small></div><button className="tombol pendek" disabled={sibuk || s.koin < JATAH.hargaBeli || s.jatah.beli >= JATAH.maksBeli} onClick={() => jalan(async () => { await api('POST', '/api/toko/scan'); kabar('Scan bertambah satu.'); segarkan('/api/saya'); })}>Beli</button></div><p className="kecil-teks">Bingkai kartu dibeli dari halaman kartu. Koin tidak dijual dengan uang.</p></section>
    <ul className="setelan">
      <li><button onClick={() => pergi('/teman')}><Ikon n="teman" />Teman dan tukar{s.ajakan + s.tawaran > 0 && <span className="angka">{s.ajakan + s.tawaran}</span>}<Ikon n="panah" /></button></li>
      <li><label><span>Sembunyikan aku dari klasemen</span><input type="checkbox" role="switch" checked={s.sembunyiPapan} disabled={sibuk} onChange={(e) => ubah({ sembunyiPapan: e.target.checked })} /></label></li>
      {s.aman && <li><button onClick={() => setLembar('sandi')}>Ganti kata sandi<Ikon n="panah" /></button></li>}
      <li><a href="/api/ekspor" download>Unduh dataku<Ikon n="panah" /></a></li>
      <li><button onClick={() => pergi('/privasi')}>Kebijakan privasi<Ikon n="panah" /></button></li>
      <li><button onClick={() => pergi('/ketentuan')}>Ketentuan<Ikon n="panah" /></button></li>
      <li><button onClick={() => setLembar('keluar')}>Keluar<Ikon n="panah" /></button></li>
      <li><button className="merah" onClick={() => setLembar('hapus')}>Hapus akun<Ikon n="panah" /></button></li>
    </ul>
    {lembar === 'avatar' && <Lembar judul="Gambar profil" tutup={tutup}><div className="avatar-pilih">{DAFTAR_GOLONGAN.map((g) => <button key={g} aria-pressed={s.avatar === g} aria-label={GOLONGAN[g]} disabled={sibuk} onClick={() => ubah({ avatar: g })}><Ilustrasi golongan={g} /></button>)}</div></Lembar>}
    {lembar === 'sandi' && <Lembar judul={s.aman ? 'Ganti kata sandi' : 'Buat kata sandi'} tutup={tutup}><form onSubmit={(e) => { e.preventDefault(); void jalan(async () => { const r = await api('POST', '/api/amankan', { sandi, ...(s.aman ? { sandiLama: lama } : {}) }); tutup(); setKode(r.kodePemulihan); segarkan('/api/saya'); }); }}>
      <input type="text" name="username" autoComplete="username" value={s.nama} readOnly hidden />
      {s.aman && <label>Kata sandi lama<input type="password" autoComplete="current-password" value={lama} onChange={(e) => setLama(e.target.value)} required /></label>}
      <label>Kata sandi baru, minimal 8 karakter<input type="password" autoComplete="new-password" minLength={8} value={sandi} onChange={(e) => setSandi(e.target.value)} required /></label><button className="tombol" disabled={sibuk}>Simpan</button></form></Lembar>}
    {lembar === 'keluar' && <Lembar judul="Keluar dari akun?" tutup={tutup}><p>{s.aman ? 'Kamu bisa masuk lagi dengan nama dan kata sandi.' : 'Akun ini belum punya kata sandi, jadi kamu tidak akan bisa masuk lagi. Buat kata sandi dulu.'}</p>{s.aman ? <button className="tombol" onClick={() => jalan(async () => { await api('POST', '/api/keluar'); pergi('/', true); lupakan(); })}>Keluar</button> : <button className="tombol" onClick={() => setLembar('sandi')}>Buat kata sandi</button>}</Lembar>}
    {lembar === 'hapus' && <Lembar judul="Hapus akun" tutup={tutup}><p>Semua foto, kartu, lokasi, dan kemajuanmu dihapus permanen. Kartu yang sudah kamu tukar tetap ada di pemain lain, tanpa fotomu.</p><form onSubmit={(e) => { e.preventDefault(); void jalan(async () => { await api('DELETE', '/api/akun', { nama }); pergi('/', true); lupakan(); }); }}><label>Ketik <b>{s.nama}</b> untuk melanjutkan<input value={nama} onChange={(e) => setNama(e.target.value)} autoComplete="off" required /></label><button className="tombol bahaya" disabled={sibuk || nama !== s.nama}>Hapus permanen</button></form></Lembar>}
    {kode && <KodePemulihan kode={kode} tutup={() => setKode('')} />}
  </main>;
}
