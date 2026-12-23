import { useEffect, useState } from 'react';
import { BINGKAI, DAFTAR_GOLONGAN, GOLONGAN, KELANGKAAN, type Bingkai } from '../../../shared/aturan.ts';
import { namaModel } from '../../../shared/katalog.ts';
import { api, segarkan, useData, useSaya, type Kartu, type KartuRinci } from '../api.ts';
import { bagikan } from '../bagi.ts';
import { Ilustrasi } from '../ilustrasi.tsx';
import { KartuBesar, KartuKecil } from '../Kartu.tsx';
import { Ikon, Kepala, Lembar, Muat, angka, juta, kabar, mundur, pergi, tanggal, useAksi } from '../ui.tsx';

export function Garasi() {
  const { data: saya } = useSaya();
  const [urut, setUrut] = useState('baru');
  const [golongan, setGolongan] = useState('');
  const dasar = `/api/kartu?urut=${urut}${golongan === 'favorit' ? '&favorit=1' : golongan ? `&golongan=${golongan}` : ''}`;
  const { data, galat, coba } = useData<{ kartu: Kartu[]; lagi: boolean }>(dasar);
  const [tambahan, setTambahan] = useState<Kartu[]>([]);
  const [masih, setMasih] = useState(false);
  const [sibuk, jalan] = useAksi();
  useEffect(() => { setTambahan([]); setMasih(data?.lagi ?? false); }, [data]);
  const lagi = () => jalan(async () => {
    const r = await api<{ kartu: Kartu[]; lagi: boolean }>('GET', `${dasar}&halaman=${1 + tambahan.length / 30}`);
    setTambahan((t) => [...t, ...r.kartu]); setMasih(r.lagi);
  });
  return <main className="layar">
    <Kepala judul="Garasi" anak={saya && saya.kartu > 0 && <div className="ringkas"><div><b>{angka(saya.kartu)}</b><span>kendaraan</span></div>{saya.taksiran > 0 && <div><b>{juta(saya.taksiran)}</b><span>taksiran isi garasi</span></div>}</div>} />
    <div className="saring">
      <select value={golongan} onChange={(e) => setGolongan(e.target.value)} aria-label="Golongan"><option value="">Semua golongan</option><option value="favorit">Favorit</option>{DAFTAR_GOLONGAN.map((g) => <option key={g} value={g}>{GOLONGAN[g]}</option>)}</select>
      <select value={urut} onChange={(e) => setUrut(e.target.value)} aria-label="Urutan"><option value="baru">Terbaru</option><option value="langka">Paling langka</option><option value="nama">Nama</option></select>
    </div>
    {!data ? <Muat galat={galat} coba={coba} /> : data.kartu.length === 0
      ? <div className="kosong"><Ilustrasi golongan="matik" siluet /><p>{golongan ? 'Belum ada yang cocok dengan saringan ini.' : 'Garasimu masih kosong. Mulai dari kendaraan yang lewat di depan rumah.'}</p>{!golongan && <button className="tombol" onClick={() => pergi('/kamera')}>Buka kamera</button>}</div>
      : <><div className="rak">{[...data.kartu, ...tambahan].map((k) => <KartuKecil key={k.id} k={k} />)}</div>{masih && <button className="tombol dua" disabled={sibuk} onClick={lagi}>Tampilkan lagi</button>}</>}
  </main>;
}

export function RinciKartu({ id }: { id: string }) {
  const { data: k, galat, coba } = useData<KartuRinci>(`/api/kartu/${id}`);
  const { data: saya } = useSaya();
  const [lembar, setLembar] = useState<'' | 'bingkai' | 'lepas' | 'lapor'>('');
  const [sibuk, jalan] = useAksi();
  if (!k) return <main className="layar"><Kepala judul="Kartu" kembali /><Muat galat={galat} coba={coba} /></main>;
  const s = k.spesifikasi;
  const ubah = (isi: object) => jalan(async () => { await api('PATCH', `/api/kartu/${id}`, isi); segarkan('/api/kartu'); setLembar(''); });
  const rincian: [string, string | null | undefined][] = [
    ['Generasi', k.generasi], ['Perkiraan tahun', k.tahunDari ? (k.tahunSampai && k.tahunSampai !== k.tahunDari ? `${k.tahunDari} sampai ${k.tahunSampai}` : String(k.tahunDari)) : null],
    ['Warna', k.warna], ['Mesin', s.mesinCc ? `${angka(s.mesinCc)} cc` : null], ['Tenaga', s.tenagaHp ? `${s.tenagaHp} hp` : null], ['Asal merek', s.negara],
    ['Kisaran harga bekas', s.hargaJuta ? `${juta(s.hargaJuta[0])} sampai ${juta(s.hargaJuta[1])}` : null],
  ];
  const ada = rincian.filter(([, v]) => v);
  return <main className="layar">
    <Kepala judul="Kartu" kembali kanan={k.milikku && <button className={`bulat ${k.favorit ? 'nyala' : ''}`} aria-pressed={k.favorit} aria-label="Favorit" onClick={() => ubah({ favorit: !k.favorit })}><Ikon n="bintang" isi={k.favorit} /></button>} />
    <KartuBesar k={k} />
    {(k.catatan || k.fakta) && <p className="catatan">{k.catatan ?? k.fakta}</p>}
    {ada.length > 0 && <section><dl className="spek">{ada.map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{v}</dd></div>)}</dl><p className="kecil-teks">Rincian ini perkiraan otomatis dari foto, bisa meleset.</p></section>}
    <p className="kecil-teks">{k.temuanku ? `Kamu temukan ${tanggal(k.dibuat)}` : `Ditemukan ${k.namaPenemu ?? 'pemain lain'}, ${tanggal(k.dibuat)}`}. Bernilai {angka(k.xp)} XP.{!k.terverifikasi && ' Catatan sendiri tidak masuk klasemen dan tidak bisa ditukar.'}</p>
    {k.milikku ? <div className="aksi">
      <button onClick={() => jalan(() => bagikan(k))} disabled={sibuk}><Ikon n="bagi" />Bagikan</button>
      <button onClick={() => setLembar('bingkai')}><Ikon n="bingkai" />Bingkai</button>
      <button onClick={() => (k.favorit ? kabar('Lepas tanda favorit dulu.') : setLembar('lepas'))}><Ikon n="sampah" />Lepas</button>
    </div> : <div className="aksi"><button onClick={() => setLembar('lapor')}><Ikon n="bendera" />Laporkan foto</button></div>}
    {lembar === 'bingkai' && <Lembar judul="Bingkai kartu" tutup={() => setLembar('')}><div className="bingkai-pilih">{(Object.keys(BINGKAI) as Bingkai[]).map((b) => {
      const punya = saya?.bingkai.includes(b);
      return <button key={b} className={`contoh b-${b}`} aria-pressed={k.bingkai === b} disabled={sibuk} onClick={() => (punya ? ubah({ bingkai: b }) : jalan(async () => { await api('POST', '/api/toko/bingkai', { bingkai: b }); await api('PATCH', `/api/kartu/${id}`, { bingkai: b }); segarkan('/api/saya', '/api/kartu'); setLembar(''); }))}><i /><b>{BINGKAI[b].nama}</b><span>{punya ? 'Punyamu' : `${BINGKAI[b].harga} koin`}</span></button>;
    })}</div><p className="kecil-teks">Koinmu {angka(saya?.koin ?? 0)}.</p></Lembar>}
    {lembar === 'lepas' && <Lembar judul={`Lepas ${namaModel(k)}?`} tutup={() => setLembar('')}><p>Kartu dan fotonya dihapus{k.terverifikasi ? `, dan kamu dapat ${KELANGKAAN[k.kelangkaan - 1]!.koin} koin` : ''}. Catatan di katalog tetap ada.</p>
      <button className="tombol bahaya" disabled={sibuk} onClick={() => jalan(async () => { await api('DELETE', `/api/kartu/${id}`); mundur(); segarkan(); })}>Lepas kartu</button></Lembar>}
    {lembar === 'lapor' && <Lapor tutup={() => setLembar('')} sasaran={{ kartuId: k.id }} pilihan={[['foto', 'Fotonya tidak pantas'], ['privasi', 'Wajah atau pelat terlihat'], ['curang', 'Bukan foto kendaraan asli']]} />}
  </main>;
}

export function Lapor({ tutup, sasaran, pilihan }: { tutup: () => void; sasaran: object; pilihan: [string, string][] }) {
  const [sibuk, jalan] = useAksi();
  return <Lembar judul="Laporkan" tutup={tutup}><p>Apa yang salah?</p>{pilihan.map(([a, t]) => <button key={a} className="tombol dua" disabled={sibuk} onClick={() => jalan(async () => { await api('POST', '/api/laporan', { ...sasaran, alasan: a }); kabar('Terima kasih. Laporanmu akan diperiksa.'); tutup(); })}>{t}</button>)}</Lembar>;
}
