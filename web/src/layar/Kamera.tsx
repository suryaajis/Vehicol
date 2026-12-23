import { useEffect, useRef, useState } from 'react';
import { BATAS_KECEPATAN_KMJ, LENCANA } from '../../../shared/aturan.ts';
import { namaModel } from '../../../shared/katalog.ts';
import { GalatApi, api, segarkan, useData, useSaya, type Hadiah, type HasilScan, type KartuRinci, type Konfigurasi, type ModelKatalog } from '../api.ts';
import { Ilustrasi } from '../ilustrasi.tsx';
import { KartuBesar } from '../Kartu.tsx';
import { lokasiSekarang, nyalakanLokasi, useLokasi } from '../lokasi.ts';
import { buatTopeng, siapkanStiker } from '../stiker.ts';
import { Garis, Ikon, Pelat, angka, mundur, pergi, useAksi } from '../ui.tsx';

type Tahap =
  | { t: 'bidik' }
  | { t: 'proses'; beku: string }
  | { t: 'pilih'; beku: string; scanId: string; fotoId: string; hasil: HasilScan | null }
  | { t: 'dapat'; hadiah: Hadiah; kartu: KartuRinci };

const ZOOM = [1, 2, 3];

export function Kamera({ konfig }: { konfig: Konfigurasi }) {
  const { data: saya } = useSaya();
  const { melaju, status } = useLokasi();
  const video = useRef<HTMLVideoElement>(null);
  const [izin, setIzin] = useState<'tunggu' | 'ada' | 'ditolak' | 'tidak_ada'>('tunggu');
  const [ulangIzin, setUlangIzin] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [tahap, setTahap] = useState<Tahap>({ t: 'bidik' });
  const [galat, setGalat] = useState<GalatApi | null>(null);
  const habis = saya?.jatah.sisa === 0;
  const tanpaAi = konfig.pengenal === 'mati';
  const [sendiri, setSendiri] = useState(false);
  const mode = sendiri || tanpaAi || habis ? 'sendiri' : 'otomatis';
  const topeng = useRef<Promise<string | null>>(Promise.resolve(null));

  useEffect(() => { if (status === 'belum') nyalakanLokasi(); }, []);

  const bidik = tahap.t === 'bidik' && !melaju;
  useEffect(() => {
    if (!bidik) return;
    let aliran: MediaStream | null = null, batal = false;
    if (!navigator.mediaDevices?.getUserMedia) { setIzin('tidak_ada'); return; }
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } })
      .then((s) => {
        if (batal) { s.getTracks().forEach((t) => t.stop()); return; }
        aliran = s; setIzin('ada');
        if (video.current) { video.current.srcObject = s; void video.current.play().catch(() => {}); }
      }).catch((e) => setIzin(e?.name === 'NotFoundError' ? 'tidak_ada' : 'ditolak'));
    return () => { batal = true; aliran?.getTracks().forEach((t) => t.stop()); };
  }, [bidik, ulangIzin]);

  async function jepret() {
    const v = video.current;
    if (!v?.videoWidth) return;
    setGalat(null);
    // Yang disimpan sama dengan yang terlihat: potong sesuai bingkai layar dan zoom.
    const layar = v.getBoundingClientRect(), wadah = v.parentElement!.getBoundingClientRect();
    const skala = Math.max(layar.width / v.videoWidth, layar.height / v.videoHeight);
    const w = Math.min(v.videoWidth, wadah.width / skala), h = Math.min(v.videoHeight, wadah.height / skala);
    const besar = Math.min(1, 1280 / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.round(w * besar); c.height = Math.round(h * besar);
    c.getContext('2d')!.drawImage(v, (v.videoWidth - w) / 2, (v.videoHeight - h) / 2, w, h, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.86));
    if (!blob) return;
    navigator.vibrate?.(30);
    const beku = c.toDataURL('image/jpeg', 0.7);
    setTahap({ t: 'proses', beku });
    siapkanStiker().catch(() => {});
    try {
      const { id } = await api<{ id: string }>('POST', '/api/scan', { mode, lokasi: lokasiSekarang() });
      const f = new FormData();
      f.append('foto', blob, 'foto.jpg');
      const r = await api<{ fotoId: string; hasil: HasilScan | null }>('POST', `/api/scan/${id}/foto`, f);
      topeng.current = (async () => {
        const g = new Image();
        g.src = `/api/foto/${r.fotoId}`;
        await g.decode();
        return buatTopeng(g);
      })().catch(() => null);
      setTahap({ t: 'pilih', beku, scanId: id, fotoId: r.fotoId, hasil: r.hasil });
    } catch (e) {
      setGalat(e as GalatApi);
      setTahap({ t: 'bidik' });
    }
    segarkan('/api/saya');
  }

  async function simpan(scanId: string, pilih: { calon?: number; modelId?: string }) {
    const t = await Promise.race([topeng.current, new Promise<null>((ok) => setTimeout(() => ok(null), 10_000))]);
    const hadiah = await api<Hadiah>('POST', `/api/scan/${scanId}/simpan`, { ...pilih, ...(t ? { topeng: t } : {}) });
    const kartu = await api<KartuRinci>('GET', `/api/kartu/${hadiah.kartuId}`);
    navigator.vibrate?.([20, 40, 60]);
    segarkan();
    setTahap({ t: 'dapat', hadiah, kartu });
  }
  const lagi = () => { setGalat(null); setTahap({ t: 'bidik' }); };

  if (tahap.t === 'dapat') return <Dapat hadiah={tahap.hadiah} kartu={tahap.kartu} lagi={lagi} />;
  if (tahap.t === 'pilih') return <Pilih tahap={tahap} demo={konfig.pengenal === 'demo'} simpan={(p) => simpan(tahap.scanId, p)}
    batal={() => { void api('POST', `/api/scan/${tahap.scanId}/batal`).catch(() => {}); lagi(); }} />;

  return <main className="kamera">
    <div className="bidikan">
      {tahap.t === 'proses' ? <img src={tahap.beku} alt="Foto yang sedang dikenali" /> : <video ref={video} playsInline muted autoPlay style={{ transform: `scale(${zoom})` }} aria-label="Bidikan kamera" />}
      <div className={`sudut ${tahap.t === 'proses' ? 'jalan' : ''}`} aria-hidden="true"><i /><i /><i /><i /></div>
    </div>
    <div className="kamera-atas">
      <button className="bulat" onClick={mundur} aria-label="Tutup kamera"><Ikon n="tutup" /></button>
      <span className="jatah">{mode === 'sendiri' ? 'Catat sendiri' : `Sisa ${saya?.jatah.sisa ?? '…'} scan`}</span>
      {konfig.pengenal === 'demo' && <span className="jatah demo">Mode demo</span>}
    </div>
    <div className="kamera-bawah">
      {tahap.t === 'proses' ? <p role="status">{mode === 'otomatis' ? 'Mengenali kendaraan…' : 'Menyiapkan foto…'}</p>
        : galat ? <div className="kamera-galat" role="alert"><p>{galat.message}</p>{['pengenal_sibuk', 'pengenal_penuh', 'tidak_dikenal'].includes(galat.kode) && <button className="tombol dua" onClick={() => { setSendiri(true); setGalat(null); }}>Catat sendiri</button>}</div>
        : izin === 'ditolak' ? <div className="kamera-galat"><p>Vehicol butuh izin kamera. Nyalakan di setelan browser, lalu coba lagi.</p><button className="tombol dua" onClick={() => setUlangIzin((n) => n + 1)}>Coba lagi</button></div>
        : izin === 'tidak_ada' ? <p>Kamera tidak ditemukan di perangkat ini. Buka Vehicol lewat ponselmu.</p>
        : <p>{habis && !sendiri ? 'Scan otomatis hari ini habis. Foto tetap jadi, namanya kamu pilih sendiri.' : 'Berdiri di tempat aman, lalu masukkan seluruh kendaraan ke bingkai.'}</p>}
      <div className="rana-baris">
        <div className="zoom" role="group" aria-label="Zoom">{ZOOM.map((z) => <button key={z} aria-pressed={zoom === z} onClick={() => setZoom(z)}>{z}×</button>)}</div>
        <button className="rana" onClick={() => void jepret()} disabled={tahap.t === 'proses' || izin !== 'ada' || melaju} aria-label="Ambil foto"><i /></button>
        {tanpaAi || habis ? <span className="ganti" /> : <button className="ganti" aria-pressed={sendiri} onClick={() => setSendiri(!sendiri)}>{sendiri ? 'Pakai otomatis' : 'Catat sendiri'}</button>}
      </div>
    </div>
    {melaju && <Melaju />}
  </main>;
}

export function Melaju() {
  return <div className="melaju" role="alert"><svg viewBox="0 0 200 120" aria-hidden="true"><path d="M80 10 20 120h160L120 10z" /><path className="marka" d="M100 14v18m0 14v22m0 16v30" /></svg>
    <h2>Lagi di jalan</h2><p>Vehicol berhenti di atas {BATAS_KECEPATAN_KMJ} km/jam. Lanjut lagi kalau kamu sudah berhenti.</p></div>;
}

function Pilih({ tahap, simpan, batal, demo }: { tahap: Extract<Tahap, { t: 'pilih' }>; simpan: (p: { calon?: number; modelId?: string }) => Promise<void>; batal: () => void; demo: boolean }) {
  const h = tahap.hasil;
  const [cari, setCari] = useState(!h);
  const [sibuk, jalan] = useAksi();
  const ambil = (p: { calon?: number; modelId?: string }) => jalan(() => simpan(p));
  const u = h?.calon[0];
  return <main className="pilih">
    <div className="pilih-foto"><img src={`/api/foto/${tahap.fotoId}`} alt="Kendaraan yang kamu foto" /><button className="bulat" onClick={batal} aria-label="Buang foto"><Ikon n="tutup" /></button></div>
    {sibuk ? <div className="pilih-isi"><p className="tengah" role="status">Memotong stiker…</p><div className="memuat"><i /><i /><i /></div></div>
      : cari || !h || !u ? <CariModel golongan={h?.golongan} pilih={(id) => ambil({ modelId: id })} kembali={h ? () => setCari(false) : undefined} />
      : <div className="pilih-isi">
        {demo && <p className="demo-info">Mode demo: ini tebakan acak, bukan hasil melihat fotomu.</p>}
        <div className="besar-nama"><h1>{namaModel(u)}</h1>{h.kodePelat && <Pelat kode={h.kodePelat} />}</div>
        <p className="rinci">{[h.generasi, h.tahunDari && (h.tahunSampai && h.tahunSampai !== h.tahunDari ? `${h.tahunDari}–${h.tahunSampai}` : h.tahunDari), h.warna].filter(Boolean).join(' · ')}</p>
        <div className="baris"><Garis t={u.kelangkaan} />{h.lencana.map((l) => <span key={l} className="cip">{LENCANA[l]}</span>)}{u.baru && <span className="cip baru">Baru di katalogmu</span>}{u.incaran && <span className="cip baru">Incaranmu</span>}</div>
        <button className="tombol" onClick={() => ambil({ calon: 0 })}>Benar, simpan</button>
        <p className="yakin">{h.keyakinan >= 85 ? 'Cukup yakin.' : h.keyakinan >= 60 ? 'Lumayan yakin, tapi cek dulu.' : 'Kurang yakin. Bandingkan dengan pilihan di bawah.'}</p>
        {h.calon.length > 1 && <div className="alternatif">{h.calon.slice(1).map((c, i) => <button key={i} onClick={() => ambil({ calon: i + 1 })}><Ilustrasi golongan={c.golongan} /><span><b>{namaModel(c)}</b><Garis t={c.kelangkaan} /></span></button>)}</div>}
        <button className="tombol dua" onClick={() => setCari(true)}>Bukan ini, cari sendiri</button>
      </div>}
  </main>;
}

function CariModel({ golongan, pilih, kembali }: { golongan?: string; pilih: (id: string) => void; kembali?: () => void }) {
  const { data } = useData<{ model: ModelKatalog[] }>('/api/katalog');
  const [q, setQ] = useState('');
  const kata = q.toLowerCase().split(/\s+/).filter(Boolean);
  const cocok = (data?.model ?? []).filter((m) => (kata.length ? kata.every((k) => `${m.merek} ${m.model} ${m.golongan}`.toLowerCase().includes(k)) : !golongan || m.golongan === golongan));
  return <div className="pilih-isi">
    <h1>Ini kendaraan apa?</h1>
    <label className="cari"><Ikon n="cari" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Avanza, BeAT, angkot Bogor" aria-label="Cari di katalog" /></label>
    <div className="alternatif">{cocok.slice(0, 40).map((m) => <button key={m.id} onClick={() => pilih(m.id)}><Ilustrasi golongan={m.golongan} /><span><b>{namaModel(m)}</b><Garis t={m.kelangkaan} /></span></button>)}</div>
    {data && !cocok.length && <p className="tengah">Tidak ada yang cocok. Coba nama mereknya saja.</p>}
    {kembali && <button className="tombol dua" onClick={kembali}>Kembali ke tebakan</button>}
  </div>;
}

function Dapat({ hadiah: h, kartu, lagi }: { hadiah: Hadiah; kartu: KartuRinci; lagi: () => void }) {
  return <main className={`dapat k${kartu.kelangkaan}`}>
    <h1>{h.modelBaru ? 'Baru di katalogmu' : 'Ketemu lagi'}</h1>
    <KartuBesar k={kartu} animasi />
    <ul className="hadiah">
      {h.levelBaru && <li className="naik">Naik ke level <b>{h.levelBaru}</b></li>}<li><b>+{angka(h.xp)}</b> XP</li>{h.koin > 0 && <li><b>+{angka(h.koin)}</b> koin</li>}
      {h.pelatBaru && <li>Kode pelat <b>{kartu.kodePelat}</b> baru</li>}{h.incaran && <li>Incaran ketemu</li>}{h.beruntun > 1 && <li><b>{h.beruntun}</b> hari beruntun</li>}
    </ul>
    {kartu.catatan && <p className="catatan">{kartu.catatan}</p>}
    <div className="dua-tombol"><button className="tombol" onClick={lagi}>Cari lagi</button><button className="tombol dua" onClick={() => pergi(`/kartu/${kartu.id}`, true)}>Lihat kartu</button></div>
  </main>;
}
