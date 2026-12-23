import { useState } from 'react';
import type { Golongan } from '../../../shared/aturan.ts';
import { useData, type Konfigurasi } from '../api.ts';
import { Ilustrasi } from '../ilustrasi.tsx';
import { nyalakanLokasi, useLokasi } from '../lokasi.ts';
import { Ikon, Kepala, Muat, angka } from '../ui.tsx';
import { Lapor } from './Garasi.tsx';

interface Baris { id: string; nama: string; avatar: Golongan; level: number; poin: number; temuan: number; peringkat: number; aku: boolean }
interface Data { bulan: string; sisaHari: number; baris: Baris[]; podium: { bulan: string; juara: { peringkat: number; nama: string; poin: number }[] } }
const namaBulan = (b: string) => new Date(`${b}-15`).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });

export function Papan({ konfig }: { konfig: Konfigurasi }) {
  const [lingkup, setLingkup] = useState<'nasional' | 'sekitar' | 'teman'>('nasional');
  const [lapor, setLapor] = useState<Baris | null>(null);
  const { titik } = useLokasi();
  const url = lingkup === 'sekitar' ? (titik ? `/api/papan?lingkup=sekitar&lat=${titik.lat.toFixed(2)}&lng=${titik.lng.toFixed(2)}` : null) : `/api/papan?lingkup=${lingkup}`;
  const { data, galat, coba } = useData<Data>(url);
  return <main className="layar">
    <Kepala judul="Klasemen" anak={<div className="pilih-bagian" role="group" aria-label="Lingkup">{(['nasional', 'sekitar', 'teman'] as const).map((l) => <button key={l} aria-pressed={lingkup === l} onClick={() => setLingkup(l)}>{{ nasional: 'Nasional', sekitar: 'Sekitar', teman: 'Teman' }[l]}</button>)}</div>} />
    {!url ? <div className="kosong"><p>Klasemen sekitar menghitung temuan dalam jarak kira-kira 25 km darimu.</p><button className="tombol" onClick={nyalakanLokasi}>Nyalakan lokasi</button></div>
      : !data ? <Muat galat={galat} coba={coba} /> : <>
        <p><b>{namaBulan(data.bulan)}.</b> Ditutup {data.sisaHari} hari lagi, lalu mulai dari nol.</p>
        {data.baris.length ? <ol className="papan">{data.baris.map((b) => <li key={b.id} className={b.aku ? 'aku-baris' : ''}><span className="urut">{b.peringkat}</span><Ilustrasi golongan={b.avatar} /><span className="siapa"><b>{b.nama}</b><small>Level {b.level}, {b.temuan} temuan</small></span><span className="poin">{angka(b.poin)}</span>{!b.aku && <button className="titik" aria-label={`Laporkan ${b.nama}`} onClick={() => setLapor(b)}><Ikon n="bendera" /></button>}</li>)}</ol>
          : <div className="kosong"><Ilustrasi golongan="bus" siluet /><p>{konfig.pengenal === 'mati' ? 'Klasemen mulai berjalan setelah scan otomatis dinyalakan.' : 'Belum ada temuan bulan ini. Kamu bisa jadi yang pertama.'}</p></div>}
        {lingkup === 'nasional' && data.podium.juara.length > 0 && <section><h2>Podium {namaBulan(data.podium.bulan)}</h2><ol className="podium">{data.podium.juara.map((j) => <li key={j.peringkat} className={`p${j.peringkat}`}><b>{j.peringkat}</b><span>{j.nama}</span><small>{angka(j.poin)}</small></li>)}</ol></section>}
      </>}
    {lapor && <Lapor tutup={() => setLapor(null)} sasaran={{ pemainId: lapor.id }} pilihan={[['nama', 'Namanya tidak pantas'], ['curang', 'Kelihatannya curang']]} />}
  </main>;
}
