import { useState } from 'react';
import { DAFTAR_GOLONGAN, GOLONGAN, PELAT, type Golongan } from '../../../shared/aturan.ts';
import { namaModel } from '../../../shared/katalog.ts';
import { api, segarkan, useData, type ModelKatalog } from '../api.ts';
import { Ilustrasi } from '../ilustrasi.tsx';
import { Bilah, Garis, Ikon, Kepala, Lembar, Muat, Pelat, tanggal, useAksi } from '../ui.tsx';

/** Menggulung daftar golongan ke pilihan yang sedang aktif, tanpa menggeser halaman. */
const keTengah = (el: HTMLElement | null) => { const d = el?.parentElement; if (el && d) d.scrollLeft = el.offsetLeft - d.offsetLeft - (d.clientWidth - el.clientWidth) / 2; };

export function Katalog() {
  const { data, galat, coba } = useData<{ model: ModelKatalog[]; pelat: { kode: string; pertama: string }[] }>('/api/katalog');
  const [bagian, setBagian] = useState<'model' | 'pelat'>('model');
  const [pilihan, setGolongan] = useState<Golongan | 'incaran' | null>(null);
  const [buka, setBuka] = useState<string | null>(null);
  const [sibuk, jalan] = useAksi();
  if (!data) return <main className="layar"><Kepala judul="Katalog" /><Muat galat={galat} coba={coba} /></main>;
  const bawaan = data.model.filter((m) => m.sumber === 'katalog');
  const jumlah = (d: ModelKatalog[]) => d.filter((m) => m.jumlah).length;
  // Bawaannya golongan pertama yang sudah ada isinya, supaya pemain langsung melihat kemajuannya.
  const golongan = pilihan ?? DAFTAR_GOLONGAN.find((g) => bawaan.some((m) => m.golongan === g && m.jumlah)) ?? 'mpv';
  const tampil = golongan === 'incaran' ? data.model.filter((m) => m.incaran) : data.model.filter((m) => m.golongan === golongan);
  const m = data.model.find((x) => x.id === buka);
  const pelat = new Map(data.pelat.map((p) => [p.kode, p.pertama]));
  return <main className="layar">
    <Kepala judul="Katalog" anak={<div className="pilih-bagian" role="group" aria-label="Bagian katalog"><button aria-pressed={bagian === 'model'} onClick={() => setBagian('model')}>Kendaraan {jumlah(bawaan)}/{bawaan.length}</button><button aria-pressed={bagian === 'pelat'} onClick={() => setBagian('pelat')}>Pelat {pelat.size}/{Object.keys(PELAT).length}</button></div>} />
    {bagian === 'pelat' ? <><p>Setiap kode depan pelat yang kamu temui tercatat di sini. Nomor lengkapnya tidak pernah disimpan.</p><ul className="pelat-daftar">{Object.entries(PELAT).map(([k, d]) => <li key={k} className={pelat.has(k) ? '' : 'belum'}><Pelat kode={k} redup={!pelat.has(k)} /><span>{d}</span></li>)}</ul></> : <>
      <div className="gol-daftar" role="group" aria-label="Golongan">
        <button aria-pressed={golongan === 'incaran'} onClick={() => setGolongan('incaran')}><Ikon n="bidik" /><b>Incaran</b><span>{data.model.filter((x) => x.incaran).length}/5</span></button>
        {DAFTAR_GOLONGAN.map((g) => { const d = bawaan.filter((x) => x.golongan === g); return <button key={g} ref={golongan === g ? keTengah : undefined} aria-pressed={golongan === g} onClick={() => setGolongan(g)}><Ilustrasi golongan={g} siluet={!jumlah(d)} /><b>{GOLONGAN[g]}</b><span>{jumlah(d)}/{d.length}</span></button>; })}
      </div>
      {golongan !== 'incaran' && <Bilah nilai={jumlah(tampil)} dari={tampil.length} label={`Kemajuan ${GOLONGAN[golongan]}`} />}
      {tampil.length === 0 && <p className="tengah">Belum ada incaran. Buka satu kendaraan di katalog, lalu tandai.</p>}
      <div className="dex">{tampil.map((x) => <button key={x.id} className={x.jumlah ? `k${x.kelangkaan}` : 'belum'} onClick={() => setBuka(x.id)}>
        <span className="panggung"><Ilustrasi golongan={x.golongan} siluet={!x.jumlah} />{x.incaran && <span className="tanda"><Ikon n="bidik" /></span>}</span><b>{namaModel(x)}</b><Garis t={x.kelangkaan} /></button>)}</div>
    </>}
    {m && <Lembar judul={namaModel(m)} tutup={() => setBuka(null)}>
      <div className={`panggung dex-besar ${m.jumlah ? `k${m.kelangkaan}` : ''}`}><Ilustrasi golongan={m.golongan} siluet={!m.jumlah} /></div>
      <div className="baris"><Garis t={m.kelangkaan} /><span className="cip">{GOLONGAN[m.golongan]}</span>{m.tahun && <span className="cip">Sejak {m.tahun}</span>}</div>
      {m.fakta && <p>{m.fakta}</p>}
      <p className="kecil-teks">{m.jumlah ? `Ketemu ${m.jumlah} kali. Pertama ${tanggal(m.pertama!)}.${m.terverifikasi ? '' : ' Baru dari catatan sendiri, belum dari scan otomatis.'}` : 'Belum pernah kamu temukan.'}</p>
      {(!m.terverifikasi || m.incaran) && <button className={`tombol ${m.incaran ? 'dua' : ''}`} disabled={sibuk} onClick={() => jalan(async () => { await api(m.incaran ? 'DELETE' : 'PUT', `/api/incaran/${m.id}`); segarkan('/api/katalog'); })}>{m.incaran ? 'Lepas dari incaran' : 'Jadikan incaran (bonus 25%)'}</button>}
    </Lembar>}
  </main>;
}
