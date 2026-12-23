import { useState } from 'react';
import { levelDari, type Golongan } from '../../../shared/aturan.ts';
import { api, segarkan, useData, useSaya, type Kartu } from '../api.ts';
import { Ilustrasi } from '../ilustrasi.tsx';
import { KartuKecil } from '../Kartu.tsx';
import { Ikon, Kepala, Lembar, Muat, kabar, mundur, pergi, useAksi } from '../ui.tsx';
import { Lapor } from './Garasi.tsx';

interface T { id: string; diterima: boolean; dariku: boolean; pemainId: string; nama: string; avatar: Golongan; xp: number; model: number }
interface Tk { id: string; status: string; dariku: boolean; nama: string; kartuDari: Kartu[]; kartuKe: Kartu[] }
const STATUS: Record<string, string> = { selesai: 'Selesai', ditolak: 'Ditolak', batal: 'Batal' };

export function Teman() {
  const { data: saya } = useSaya();
  const { data, galat, coba } = useData<{ teman: T[] }>('/api/teman');
  const { data: tk } = useData<{ tukar: Tk[] }>('/api/tukar');
  const [kode, setKode] = useState('');
  const [sibuk, jalan] = useAksi();
  const aksi = (f: () => Promise<unknown>, teks?: string) => jalan(async () => { await f(); if (teks) kabar(teks); segarkan('/api/teman', '/api/tukar', '/api/saya', '/api/kartu', '/api/katalog'); });
  return <main className="layar">
    <Kepala judul="Teman" kembali />
    <section className="kode-kotak"><p>Kode temanmu</p><p className="kode">{saya?.kodeTeman}</p>
      <button className="tombol dua" onClick={() => jalan(async () => {
        const teks = `Tambah aku di Vehicol. Kodeku ${saya!.kodeTeman}. ${location.origin}`;
        if (navigator.share) { try { await navigator.share({ text: teks }); } catch { /* dibatalkan */ } } else { await navigator.clipboard.writeText(teks); kabar('Kode disalin.'); }
      })}>Bagikan kode</button></section>
    <form className="sebaris" onSubmit={(e) => { e.preventDefault(); void aksi(async () => { const r = await api('POST', '/api/teman', { kode }); setKode(''); kabar(r.diterima ? `${r.nama} sekarang temanmu.` : `Ajakan terkirim ke ${r.nama}.`); }); }}>
      <input value={kode} onChange={(e) => setKode(e.target.value.toUpperCase())} placeholder="Kode teman" aria-label="Kode teman" maxLength={8} autoComplete="off" required /><button className="tombol pendek" disabled={sibuk}>Tambah</button></form>
    {tk && tk.tukar.length > 0 && <section><h2>Penukaran</h2>{tk.tukar.map((t) => <article key={t.id} className="tawaran">
      <p><b>{t.dariku ? `Tawaranmu ke ${t.nama}` : `Tawaran dari ${t.nama}`}</b>{t.status !== 'menunggu' && <span className="cip">{STATUS[t.status]}</span>}</p>
      <div className="tukar-dua"><div><small>Kamu lepas</small>{(t.dariku ? t.kartuDari : t.kartuKe).map((k) => <KartuKecil key={k.id} k={k} />)}</div><Ikon n="tukar" /><div><small>Kamu dapat</small>{(t.dariku ? t.kartuKe : t.kartuDari).map((k) => <KartuKecil key={k.id} k={k} />)}</div></div>
      {t.status === 'menunggu' && <div className="dua-tombol">{!t.dariku && <button className="tombol" disabled={sibuk} onClick={() => aksi(() => api('POST', `/api/tukar/${t.id}/terima`), 'Kartu sudah bertukar.')}>Terima</button>}<button className="tombol dua" disabled={sibuk} onClick={() => aksi(() => api('POST', `/api/tukar/${t.id}/tutup`))}>{t.dariku ? 'Batalkan' : 'Tolak'}</button></div>}
    </article>)}</section>}
    <h2>Daftar teman</h2>
    {!data ? <Muat galat={galat} coba={coba} /> : data.teman.length === 0 ? <p>Belum ada. Bagikan kodemu ke teman yang juga suka memperhatikan jalan.</p>
      : <ul className="orang">{data.teman.map((t) => <li key={t.id}>
        <button className="orang-isi" disabled={!t.diterima} onClick={() => pergi(`/teman/${t.pemainId}`)}><Ilustrasi golongan={t.avatar} /><span className="siapa"><b>{t.nama}</b><small>{t.diterima ? `Level ${levelDari(t.xp)}, ${t.model} model` : t.dariku ? 'Menunggu diterima' : 'Mengajakmu berteman'}</small></span>{t.diterima && <Ikon n="panah" />}</button>
        {!t.diterima && <span className="orang-aksi">{!t.dariku && <button className="tombol pendek" disabled={sibuk} onClick={() => aksi(() => api('POST', `/api/teman/${t.id}/terima`))}>Terima</button>}<button className="bulat" aria-label={`Hapus ajakan ${t.nama}`} onClick={() => aksi(() => api('DELETE', `/api/teman/${t.id}`))}><Ikon n="tutup" /></button></span>}
      </li>)}</ul>}
  </main>;
}

export function GarasiTeman({ id }: { id: string }) {
  const { data: d } = useData<{ teman: T[] }>('/api/teman');
  const t = d?.teman.find((x) => x.pemainId === id);
  const { data: mereka, galat, coba } = useData<{ kartu: Kartu[] }>(`/api/pemain/${id}/kartu`);
  const { data: saya } = useSaya();
  const { data: punyaku } = useData<{ kartu: Kartu[] }>(saya ? `/api/pemain/${saya.id}/kartu` : null);
  const [mau, setMau] = useState<string[]>([]);
  const [beri, setBeri] = useState<string[]>([]);
  const [tahap, setTahap] = useState<'lihat' | 'mau' | 'beri'>('lihat');
  const [lembar, setLembar] = useState<'' | 'hapus' | 'lapor'>('');
  const [sibuk, jalan] = useAksi();
  const pilih = (a: string[], set: (x: string[]) => void, k: string) => (a.includes(k) ? set(a.filter((x) => x !== k)) : a.length < 3 ? set([...a, k]) : kabar('Maksimal 3 kartu.'));
  const kirim = () => jalan(async () => { await api('POST', '/api/tukar', { ke: id, kartuDari: beri, kartuKe: mau }); kabar('Tawaran terkirim.'); segarkan('/api/tukar'); pergi('/teman', true); });
  return <main className={`layar ${tahap !== 'lihat' ? 'ada-bilah' : ''}`}>
    <Kepala judul={tahap === 'beri' ? 'Kartu yang kamu beri' : tahap === 'mau' ? 'Kartu yang kamu mau' : `Garasi ${t?.nama ?? ''}`} kembali />
    {tahap === 'beri' ? (punyaku?.kartu.length ? <div className="rak">{punyaku.kartu.map((k) => <KartuKecil key={k.id} k={k} terpilih={beri.includes(k.id)} onClick={() => pilih(beri, setBeri, k.id)} />)}</div> : <p>Kamu belum punya kartu dari scan otomatis untuk ditukar.</p>)
      : !mereka ? <Muat galat={galat} coba={coba} /> : mereka.kartu.length === 0 ? <p>Belum ada kartu yang bisa ditukar di sini.</p> : <>
        {tahap === 'lihat' && <button className="tombol" onClick={() => setTahap('mau')}><Ikon n="tukar" />Ajak tukar</button>}
        <div className="rak">{mereka.kartu.map((k) => <KartuKecil key={k.id} k={k} {...(tahap === 'mau' ? { terpilih: mau.includes(k.id), onClick: () => pilih(mau, setMau, k.id) } : {})} />)}</div></>}
    {tahap === 'lihat' && t && <div className="aksi"><button onClick={() => setLembar('lapor')}><Ikon n="bendera" />Laporkan</button><button onClick={() => setLembar('hapus')}><Ikon n="sampah" />Hapus teman</button></div>}
    {tahap !== 'lihat' && <div className="bilah-aksi"><button className="tombol dua" onClick={() => setTahap(tahap === 'beri' ? 'mau' : 'lihat')}>Kembali</button>{tahap === 'mau' ? <button className="tombol" disabled={!mau.length} onClick={() => { setTahap('beri'); scrollTo(0, 0); }}>Lanjut ({mau.length})</button> : <button className="tombol" disabled={!beri.length || sibuk} onClick={kirim}>Kirim tawaran ({beri.length})</button>}</div>}
    {lembar === 'hapus' && t && <Lembar judul={`Hapus ${t.nama}?`} tutup={() => setLembar('')}><p>Kalian tidak bisa saling melihat garasi atau bertukar lagi. Tawaran yang menunggu ikut batal.</p><button className="tombol bahaya" disabled={sibuk} onClick={() => jalan(async () => { await api('DELETE', `/api/teman/${t.id}`); mundur(); segarkan(); })}>Hapus teman</button></Lembar>}
    {lembar === 'lapor' && <Lapor tutup={() => setLembar('')} sasaran={{ pemainId: id }} pilihan={[['nama', 'Namanya tidak pantas'], ['curang', 'Kelihatannya curang'], ['foto', 'Foto di garasinya tidak pantas']]} />}
  </main>;
}
