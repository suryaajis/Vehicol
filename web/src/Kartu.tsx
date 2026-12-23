import { LENCANA } from '../../shared/aturan.ts';
import { namaModel } from '../../shared/katalog.ts';
import type { Kartu } from './api.ts';
import { Ilustrasi } from './ilustrasi.tsx';
import { Garis, Ikon, Pelat, pergi } from './ui.tsx';

export function Gambar({ k }: { k: Pick<Kartu, 'stikerId' | 'fotoId' | 'golongan' | 'merek' | 'model'> }) {
  const alt = namaModel(k);
  if (k.stikerId) return <img className="stiker" src={`/api/foto/${k.stikerId}`} alt={alt} loading="lazy" />;
  if (k.fotoId) return <img className="foto" src={`/api/foto/${k.fotoId}`} alt={alt} loading="lazy" />;
  return <Ilustrasi golongan={k.golongan} />;
}

export function KartuKecil({ k, onClick, terpilih }: { k: Kartu; onClick?: () => void; terpilih?: boolean }) {
  return <button className={`kecil k${k.kelangkaan} b-${k.bingkai} ${terpilih ? 'terpilih' : ''}`} onClick={onClick ?? (() => pergi(`/kartu/${k.id}`))} aria-pressed={terpilih}>
    <span className="panggung"><Gambar k={k} />{k.kodePelat && <Pelat kode={k.kodePelat} />}{k.favorit && <span className="tanda"><Ikon n="bintang" isi /></span>}</span>
    <b>{namaModel(k)}</b><Garis t={k.kelangkaan} />
  </button>;
}

export function KartuBesar({ k, animasi }: { k: Kartu; animasi?: boolean }) {
  return <article className={`besar k${k.kelangkaan} b-${k.bingkai} ${animasi ? 'muncul' : ''}`}>
    <div className="panggung"><Gambar k={k} /></div>
    <div className="besar-isi">
      <div className="besar-nama"><h2>{namaModel(k)}</h2>{k.kodePelat && <Pelat kode={k.kodePelat} />}</div>
      <Garis t={k.kelangkaan} />
      {(k.lencana.length > 0 || !k.terverifikasi) && <p className="lencana">{k.lencana.map((l) => <span key={l}>{LENCANA[l]}</span>)}{!k.terverifikasi && <span className="samar">Catatan sendiri</span>}</p>}
    </div>
  </article>;
}
