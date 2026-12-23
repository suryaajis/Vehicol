import { Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-700.css';
import '@fontsource/barlow-condensed/latin-700.css';
import './gaya.css';
import { useData, useSaya, type Konfigurasi } from './api.ts';
import { Ilustrasi } from './ilustrasi.tsx';
import { useLokasi } from './lokasi.ts';
import { Ikon, Kabar, Muat, angka, pergi, useJalur } from './ui.tsx';
import { Ketentuan, Privasi } from './layar/Dokumen.tsx';
import { Garasi, RinciKartu } from './layar/Garasi.tsx';
import { Kamera, Melaju } from './layar/Kamera.tsx';
import { Katalog } from './layar/Katalog.tsx';
import { Masuk } from './layar/Masuk.tsx';
import { Misi } from './layar/Misi.tsx';
import { Papan } from './layar/Papan.tsx';
import { Profil } from './layar/Profil.tsx';
import { GarasiTeman, Teman } from './layar/Teman.tsx';

const Peta = lazy(() => import('./layar/Peta.tsx'));
const TAB = [['/', 'peta', 'Peta'], ['/garasi', 'garasi', 'Garasi'], ['/kamera', 'kamera', 'Scan'], ['/katalog', 'katalog', 'Katalog'], ['/klasemen', 'piala', 'Klasemen']] as const;

function Beranda({ konfig }: { konfig: Konfigurasi }) {
  const { data: s } = useSaya();
  return <main className="beranda">
    <Suspense fallback={<div className="peta-layar" />}><Peta konfig={konfig} /></Suspense>
    {s && <div className="beranda-atas">
      <button className="keping-profil" onClick={() => pergi('/profil')} aria-label={`Profil ${s.nama}, level ${s.level}`}><Ilustrasi golongan={s.avatar} /><b>{s.level}</b>{s.ajakan + s.tawaran > 0 && <i className="titik-baru" />}</button>
      <span className="keping"><Ikon n="kamera" />{s.jatah.sisa}</span><span className="keping"><Ikon n="koin" />{angka(s.koin)}</span>
      <button className="keping tekan" onClick={() => pergi('/misi')}><Ikon n="misi" />Misi</button>
    </div>}
  </main>;
}

function Aplikasi() {
  const jalur = useJalur();
  const { data: konfig, galat: g1, coba: c1 } = useData<Konfigurasi>('/api/konfigurasi');
  const { data: saya, galat, coba } = useSaya();
  const { melaju } = useLokasi();
  if (!konfig) return <Muat galat={g1} coba={c1} />;
  if (jalur === '/privasi') return <Privasi konfig={konfig} />;
  if (jalur === '/ketentuan') return <Ketentuan konfig={konfig} />;
  if (saya === null || galat?.status === 401) return <Masuk />;
  if (!saya) return <Muat galat={galat} coba={coba} />;
  const [, bagian, id] = jalur.split('/');
  const layar = bagian === 'kamera' ? <Kamera konfig={konfig} /> : bagian === 'garasi' ? <Garasi /> : bagian === 'kartu' && id ? <RinciKartu key={id} id={id} /> : bagian === 'katalog' ? <Katalog />
    : bagian === 'klasemen' ? <Papan konfig={konfig} /> : bagian === 'misi' ? <Misi /> : bagian === 'teman' ? (id ? <GarasiTeman key={id} id={id} /> : <Teman />) : bagian === 'profil' ? <Profil /> : <Beranda konfig={konfig} />;
  return <>{layar}
    {bagian !== 'kamera' && <nav className="tab" aria-label="Menu utama">{TAB.map(([ke, ikon, nama]) => <a key={ke} href={ke} className={ke === '/kamera' ? 'utama' : ''} aria-current={jalur === ke ? 'page' : undefined} onClick={(e) => { e.preventDefault(); pergi(ke); }}><Ikon n={ikon} /><span>{nama}</span></a>)}</nav>}
    {melaju && bagian !== 'kamera' && <Melaju />}
  </>;
}

createRoot(document.getElementById('akar')!).render(<><Aplikasi /><Kabar /></>);
if ('serviceWorker' in navigator && import.meta.env.PROD) addEventListener('load', () => { void navigator.serviceWorker.register('/sw.js'); });
