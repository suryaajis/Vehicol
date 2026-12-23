import { useState } from 'react';
import { api, lupakan } from '../api.ts';
import { Ilustrasi } from '../ilustrasi.tsx';
import { Lembar, pergi, useAksi } from '../ui.tsx';

export function KodePemulihan({ kode, tutup }: { kode: string; tutup: () => void }) {
  return <Lembar judul="Simpan kode ini" tutup={tutup}>
    <p>Kalau lupa kata sandi, hanya kode ini yang bisa mengembalikan akunmu. Kodenya tidak akan ditampilkan lagi.</p>
    <p className="kode">{kode}</p>
    <button className="tombol" onClick={() => navigator.clipboard?.writeText(kode).catch(() => {})}>Salin kode</button>
    <button className="tombol dua" onClick={tutup}>Sudah kusimpan</button>
  </Lembar>;
}

export function Masuk() {
  const [mode, setMode] = useState<'baru' | 'masuk' | 'pulih'>('baru');
  const [nama, setNama] = useState('');
  const [sandi, setSandi] = useState('');
  const [kode, setKode] = useState('');
  const [dewasa, setDewasa] = useState(false);
  const [kodeBaru, setKodeBaru] = useState('');
  const [sibuk, jalan] = useAksi();
  const kirim = () => jalan(async () => {
    if (mode === 'baru') await api('POST', '/api/mulai', { nama, dewasa });
    else if (mode === 'masuk') await api('POST', '/api/masuk', { nama, sandi });
    else { const r = await api('POST', '/api/pulihkan', { nama, kode, sandi }); return setKodeBaru(r.kodePemulihan); }
    lupakan();
  });
  return <main className="masuk">
    <div className="masuk-atas">
      <p className="merek">Vehicol</p>
      <div className="parade" aria-hidden="true"><Ilustrasi golongan="roda_tiga" /><Ilustrasi golongan="angkot" /><Ilustrasi golongan="skuter_klasik" /></div>
    </div>
    <form className="masuk-isi" onSubmit={(e) => { e.preventDefault(); void kirim(); }}>
      <h1>{mode === 'baru' ? 'Foto kendaraan yang kamu temui. Koleksi stikernya.' : mode === 'masuk' ? 'Masuk lagi' : 'Pulihkan akun'}</h1>
      <label>Nama pemain<input value={nama} onChange={(e) => setNama(e.target.value)} autoComplete="username" autoCapitalize="none" minLength={3} maxLength={16} pattern="[A-Za-z0-9_]+" title="Huruf, angka, atau garis bawah" required /></label>
      {mode === 'pulih' && <label>Kode pemulihan<input value={kode} onChange={(e) => setKode(e.target.value)} autoComplete="off" required /></label>}
      {mode !== 'baru' && <label>{mode === 'pulih' ? 'Kata sandi baru' : 'Kata sandi'}<input type="password" value={sandi} onChange={(e) => setSandi(e.target.value)} autoComplete={mode === 'pulih' ? 'new-password' : 'current-password'} minLength={mode === 'pulih' ? 8 : undefined} required /></label>}
      {mode === 'baru' && <label className="centang"><input type="checkbox" checked={dewasa} onChange={(e) => setDewasa(e.target.checked)} required /><span>Aku berumur 18 tahun ke atas dan setuju dengan <a href="/ketentuan" onClick={(e) => { e.preventDefault(); pergi('/ketentuan'); }}>ketentuan</a> serta <a href="/privasi" onClick={(e) => { e.preventDefault(); pergi('/privasi'); }}>kebijakan privasi</a>.</span></label>}
      <button className="tombol" disabled={sibuk}>{mode === 'baru' ? 'Mulai main' : mode === 'masuk' ? 'Masuk' : 'Ganti kata sandi'}</button>
      <p className="pilihan">
        {mode !== 'baru' && <button type="button" onClick={() => setMode('baru')}>Buat akun baru</button>}
        {mode !== 'masuk' && <button type="button" onClick={() => setMode('masuk')}>Sudah punya akun</button>}
        {mode === 'masuk' && <button type="button" onClick={() => setMode('pulih')}>Lupa kata sandi</button>}
      </p>
    </form>
    {kodeBaru && <KodePemulihan kode={kodeBaru} tutup={() => lupakan()} />}
  </main>;
}
