import { useSyncExternalStore } from 'react';
import { BATAS_KECEPATAN_KMJ, jarakM } from '../../shared/aturan.ts';

export interface Titik { lat: number; lng: number; akurasi: number; kecepatan: number | null; waktu: number }
interface Keadaan { titik: Titik | null; status: 'belum' | 'mencari' | 'ada' | 'ditolak' | 'gagal'; melaju: boolean }

let keadaan: Keadaan = { titik: null, status: 'belum', melaju: false };
const pendengar = new Set<() => void>();
const ubah = (k: Partial<Keadaan>) => { keadaan = { ...keadaan, ...k }; pendengar.forEach((f) => f()); };
let pantau: number | null = null, cepat = 0, pelan = 0;

export function nyalakanLokasi() {
  if (pantau !== null) return;
  if (!('geolocation' in navigator)) return ubah({ status: 'gagal' });
  ubah({ status: 'mencari' });
  pantau = navigator.geolocation.watchPosition((p) => {
    const t: Titik = { lat: p.coords.latitude, lng: p.coords.longitude, akurasi: p.coords.accuracy, kecepatan: p.coords.speed, waktu: p.timestamp };
    const l = keadaan.titik;
    if (t.kecepatan === null && l && t.waktu - l.waktu > 1500 && t.akurasi < 50 && l.akurasi < 50) t.kecepatan = jarakM(l, t) / ((t.waktu - l.waktu) / 1000);
    const kmj = (t.kecepatan ?? 0) * 3.6;
    // Butuh beberapa pembacaan berturut-turut, supaya GPS yang loncat sekali tidak mengunci layar.
    if (kmj > BATAS_KECEPATAN_KMJ) { cepat++; pelan = 0; } else if (kmj < 8) { pelan++; cepat = 0; }
    ubah({ titik: t, status: 'ada', melaju: keadaan.melaju ? pelan < 3 : cepat >= 3 });
  }, (e) => {
    if (e.code === e.PERMISSION_DENIED) { if (pantau !== null) navigator.geolocation.clearWatch(pantau); pantau = null; ubah({ status: 'ditolak', titik: null, melaju: false }); }
    else if (!keadaan.titik) ubah({ status: 'gagal' });
  }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
}

export const useLokasi = () => useSyncExternalStore((f) => { pendengar.add(f); return () => { pendengar.delete(f); }; }, () => keadaan);
/** Posisi yang cukup baru dan cukup tepat untuk dikirim bersama temuan. */
export function lokasiSekarang() {
  const t = keadaan.titik;
  return t && Date.now() - t.waktu < 120_000 && t.akurasi < 500 ? { lat: t.lat, lng: t.lng, kecepatan: t.kecepatan } : null;
}
