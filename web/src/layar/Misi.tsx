import type { Misi as M } from '../../../shared/aturan.ts';
import { api, segarkan, useData, useSaya } from '../api.ts';
import { Bilah, Ikon, Kepala, Muat, kabar, useAksi } from '../ui.tsx';

type Baris = M & { periode: string; maju: number; selesai: boolean; diklaim: boolean };
export function Misi() {
  const { data, galat, coba } = useData<{ harian: Baris[]; pekanan: Baris[] }>('/api/misi');
  const { data: saya } = useSaya();
  const [sibuk, jalan] = useAksi();
  const klaim = (m: Baris) => jalan(async () => { const h = await api('POST', `/api/misi/${m.id}/klaim`); kabar(`Dapat ${h.koin} koin dan ${h.xp} XP.`); segarkan('/api/misi', '/api/saya'); });
  const daftar = (d: Baris[]) => <ul className="misi">{d.map((m) => <li key={m.id} className={m.diklaim ? 'sudah' : ''}>
    <div><b>{m.judul}</b><Bilah nilai={m.maju} dari={m.target} label={m.judul} /><small>{m.maju} dari {m.target}. Hadiah {m.koin} koin, {m.xp} XP</small></div>
    {m.diklaim ? <span className="beres" aria-label="Sudah diambil"><Ikon n="cek" /></span> : m.selesai && <button className="tombol pendek" disabled={sibuk} onClick={() => klaim(m)}>Ambil</button>}
  </li>)}</ul>;
  return <main className="layar">
    <Kepala judul="Misi" kembali />
    {saya && <div className="beruntun"><Ikon n="api" isi={saya.sudahMainHariIni} /><div><b>{saya.beruntun} hari beruntun</b><small>{saya.sudahMainHariIni ? 'Hari ini sudah tercatat.' : 'Temukan satu kendaraan hari ini untuk melanjutkan.'} Bolong satu hari dalam sepekan masih dimaafkan.</small></div></div>}
    {!data ? <Muat galat={galat} coba={coba} /> : <><h2>Hari ini</h2>{daftar(data.harian)}<h2>Pekan ini</h2>{daftar(data.pekanan)}</>}
  </main>;
}
