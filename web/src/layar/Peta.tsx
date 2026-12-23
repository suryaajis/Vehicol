import { AttributionControl, Map as MapLibre, Marker, setWorkerUrl, type GeoJSONSource, type StyleSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import urlPekerja from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { useEffect, useRef, useState } from 'react';
import { JATAH, RADIUS_POS_M, jarakM } from '../../../shared/aturan.ts';
import { namaModel } from '../../../shared/katalog.ts';
import { api, segarkan, useData, type Konfigurasi } from '../api.ts';
import { lokasiSekarang, nyalakanLokasi, useLokasi } from '../lokasi.ts';
import { Ikon, Lembar, kabar, pergi, useAksi } from '../ui.tsx';

setWorkerUrl(urlPekerja);
interface Temuan { id: string; lat: number; lng: number; kelangkaan: number; golongan: string; merek: string; model: string }
interface Pos { sel: string; lat: number; lng: number; ramai: boolean; diklaim: boolean }

const POLOS: StyleSpecification = { version: 8, sources: {}, layers: [{ id: 'latar', type: 'background', paint: { 'background-color': '#dfe9df' } }] };
const JAKARTA = { lat: -6.2, lng: 106.82 };
let pandanganTerakhir: { center: [number, number]; zoom: number } | null = null;

/** Memberi warna game pada gaya peta bawaan yang abu-abu. Gaya lain dibiarkan kalau lapisannya berbeda. */
function warnai(m: MapLibre) {
  for (const l of m.getStyle().layers) {
    const isi = 'source-layer' in l ? l['source-layer'] : '';
    if (l.type === 'background') m.setPaintProperty(l.id, 'background-color', '#eaf0e4');
    else if (l.type === 'fill' && isi === 'water') m.setPaintProperty(l.id, 'fill-color', '#a5d6d6');
    else if (l.type === 'line' && isi === 'waterway') m.setPaintProperty(l.id, 'line-color', '#a5d6d6');
    else if (l.type === 'fill' && (isi === 'park' || isi === 'landcover')) m.setPaintProperty(l.id, 'fill-color', '#c5dfb4');
    else if (l.type === 'fill' && isi === 'building') m.setPaintProperty(l.id, 'fill-color', '#dcdfd2');
    else if (l.type === 'fill' && isi === 'landuse') m.setPaintProperty(l.id, 'fill-color', '#e3e9da');
  }
}

export default function Peta({ konfig }: { konfig: Konfigurasi }) {
  const tempat = useRef<HTMLDivElement>(null), peta = useRef<MapLibre | null>(null), aku = useRef<Marker | null>(null), penanda = useRef<Marker[]>([]);
  const { titik, status } = useLokasi();
  const [siap, setSiap] = useState(0);
  const [tanpaUbin, setTanpaUbin] = useState(false);
  const [buka, setBuka] = useState<Pos | null>(null);
  const [sibuk, jalan] = useAksi();
  // Dibulatkan supaya bergeser sedikit tidak memicu permintaan baru.
  const pusat = titik ?? JAKARTA;
  const { data } = useData<{ temuan: Temuan[]; pos: Pos[] }>(`/api/peta?lat=${pusat.lat.toFixed(2)}&lng=${pusat.lng.toFixed(2)}`);
  const sudahTerbang = useRef(pandanganTerakhir !== null);

  useEffect(() => {
    const m = new MapLibre({
      container: tempat.current!, style: konfig.gayaPeta, attributionControl: false,
      center: pandanganTerakhir?.center ?? [pusat.lng, pusat.lat], zoom: pandanganTerakhir?.zoom ?? (titik ? 14.5 : 10), maxZoom: 17, dragRotate: false, pitchWithRotate: false,
    });
    peta.current = m;
    m.addControl(new AttributionControl({ compact: false }), 'bottom-left');
    m.on('error', (e) => { if (!m.isStyleLoaded() && !m.getStyle()?.layers?.length) { setTanpaUbin(true); m.setStyle(POLOS); } console.warn(e.error?.message); });
    m.on('style.load', () => {
      warnai(m);
      m.addSource('temuan', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      m.addLayer({ id: 'temuan', type: 'circle', source: 'temuan', paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 9, 4, 15, 9], 'circle-stroke-width': 2.5, 'circle-stroke-color': '#fff',
        'circle-color': ['match', ['get', 'k'], 1, '#5e6f6b', 2, '#0b7f86', 3, '#2f5fb3', 4, '#d93a14', '#b8860b'] } });
      setSiap((n) => n + 1);
    });
    m.on('click', 'temuan', (e) => { const id = e.features?.[0]?.properties.id; if (id) pergi(`/kartu/${id}`); });
    m.on('moveend', () => { const c = m.getCenter(); pandanganTerakhir = { center: [c.lng, c.lat], zoom: m.getZoom() }; });
    return () => { peta.current = null; aku.current = null; m.remove(); };
  }, []);

  useEffect(() => {
    const m = peta.current;
    if (!m || !titik) return;
    if (!aku.current) {
      const el = document.createElement('div');
      el.className = 'aku';
      aku.current = new Marker({ element: el }).setLngLat([titik.lng, titik.lat]).addTo(m);
    } else aku.current.setLngLat([titik.lng, titik.lat]);
    if (!sudahTerbang.current) { sudahTerbang.current = true; m.jumpTo({ center: [titik.lng, titik.lat], zoom: 14.5 }); }
  }, [titik, siap]);

  useEffect(() => {
    const m = peta.current;
    if (!m || !siap || !data) return;
    m.getSource<GeoJSONSource>('temuan')?.setData({ type: 'FeatureCollection', features: data.temuan.map((t) => ({
      type: 'Feature', geometry: { type: 'Point', coordinates: [t.lng, t.lat] }, properties: { id: t.id, k: t.kelangkaan, nama: namaModel(t) } })) });
    penanda.current.forEach((p) => p.remove());
    penanda.current = data.pos.map((p) => {
      const el = document.createElement('button');
      el.className = `pos ${p.diklaim ? 'sudah' : ''}`;
      el.setAttribute('aria-label', p.diklaim ? 'Pos Ngetem, sudah dikunjungi' : 'Pos Ngetem');
      el.innerHTML = '<svg viewBox="0 0 40 44" aria-hidden="true"><path d="M20 43 8 30h24z"/><path d="M4 2h32v30H4z"/><path class="t" d="M12 9h16M20 9v16"/></svg>';
      el.onclick = (e) => { e.stopPropagation(); setBuka(p); };
      return new Marker({ element: el, anchor: 'bottom' }).setLngLat([p.lng, p.lat]).addTo(m);
    });
  }, [data, siap]);

  const klaim = (p: Pos) => jalan(async () => {
    const lokasi = lokasiSekarang();
    if (!lokasi) throw new Error('Lokasimu belum terbaca. Coba di tempat terbuka.');
    const h = await api('POST', '/api/pos', { sel: p.sel, lokasi });
    kabar(h.scan ? `Dapat ${h.scan} scan dan ${h.koin} koin.` : 'Tercatat. Bonus pos hari ini sudah penuh.');
    setBuka(null);
    segarkan('/api/peta', '/api/saya', '/api/misi');
  });
  const jarak = buka && titik ? jarakM(buka, titik) : null;

  return <div className="peta-layar">
    <div ref={tempat} className="peta" role="region" aria-label="Peta temuan" />
    {tanpaUbin && <p className="peta-info">Gambar peta sedang tidak bisa dimuat. Temuanmu tetap tampil.</p>}
    {status === 'belum' && <div className="peta-ajak"><p><b>Nyalakan lokasi</b> supaya temuanmu tercatat di peta dan ikut klasemen. Hanya kamu yang bisa melihat titiknya.</p><button className="tombol" onClick={nyalakanLokasi}>Nyalakan lokasi</button></div>}
    {(status === 'ditolak' || status === 'gagal') && <div className="peta-ajak"><p>{status === 'ditolak' ? 'Izin lokasi dimatikan. Kamu tetap bisa mengoleksi, tapi temuanmu tidak masuk peta dan klasemen.' : 'Lokasimu belum terbaca. Pastikan GPS menyala.'}</p><button className="tombol dua" onClick={nyalakanLokasi}>Coba lagi</button></div>}
    {titik && <button className="bulat peta-bidik" aria-label="Ke lokasiku" onClick={() => peta.current?.easeTo({ center: [titik.lng, titik.lat], zoom: 15 })}><Ikon n="bidik" /></button>}
    {buka && <Lembar judul="Pos Ngetem" tutup={() => setBuka(null)}>
      <p>{buka.ramai ? 'Banyak pemain menemukan kendaraan di sekitar sini.' : 'Kamu pernah menemukan kendaraan di sekitar sini.'} Mampir untuk dapat {JATAH.bonusPos} scan tambahan.</p>
      {buka.diklaim ? <p><b>Sudah kamu kunjungi hari ini.</b> Balik lagi besok.</p>
        : <button className="tombol" disabled={sibuk || jarak === null || jarak > RADIUS_POS_M} onClick={() => klaim(buka)}>{jarak === null ? 'Nyalakan lokasi dulu' : jarak > RADIUS_POS_M ? `Masih ${jarak < 1000 ? `${Math.round(jarak / 10) * 10} m` : `${(jarak / 1000).toFixed(1).replace('.', ',')} km`} lagi` : 'Mampir'}</button>}
    </Lembar>}
  </div>;
}
