import { useEffect, useState, useSyncExternalStore } from 'react';
import type { Golongan, Lencana } from '../../shared/aturan.ts';

export class GalatApi extends Error {
  kode: string; status: number;
  constructor(status: number, kode: string, pesan: string) { super(pesan); this.status = status; this.kode = kode; }
}

export async function api<T = any>(method: string, url: string, isi?: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(url, {
      method, headers: { ...(method === 'GET' ? {} : { 'x-vehicol': '1' }), ...(isi && !(isi instanceof FormData) ? { 'content-type': 'application/json' } : {}) },
      ...(isi ? { body: isi instanceof FormData ? isi : JSON.stringify(isi) } : {}),
    });
  } catch { throw new GalatApi(0, 'luring', 'Tidak ada sinyal. Cek koneksimu lalu coba lagi.'); }
  const d = await r.json().catch(() => null);
  if (!r.ok) {
    if (r.status === 401 && d?.kode === 'belum_masuk') buang();
    throw new GalatApi(r.status, d?.kode ?? 'galat', d?.pesan ?? 'Ada gangguan. Coba lagi sebentar.');
  }
  return d as T;
}

/** Simpanan data kecil. Data lama tetap tampil sampai penggantinya datang, supaya layar tidak terbongkar saat disegarkan. */
const simpanan = new Map<string, { data: unknown; basi: boolean }>();
const pendengar = new Set<() => void>();
const jalan = new Map<string, { sejak: number; janji: Promise<void> }>();
let versi = 0, putaran = 0;
const kabari = () => { versi++; pendengar.forEach((f) => f()); };
const langganan = (f: () => void) => { pendengar.add(f); return () => { pendengar.delete(f); }; };

/** Menandai data basi supaya diambil ulang. Tanpa argumen berarti semuanya. */
export function segarkan(...awalan: string[]) {
  for (const [k, v] of simpanan) if (!awalan.length || awalan.some((a) => k.startsWith(a))) v.basi = true;
  putaran++;
  kabari();
}
/** Mencoba ulang semuanya: saat sinyal hilang, biasanya lebih dari satu permintaan yang gagal. */
const coba = () => segarkan();
addEventListener('online', coba);
/** Membuang semua data, dipakai saat berganti akun. */
export function lupakan() { simpanan.clear(); putaran++; kabari(); }
function buang() {
  if (simpanan.get('/api/saya')?.data === null) return;
  lupakan();
  simpanan.set('/api/saya', { data: null, basi: false });
  kabari();
}

/** Komponen yang meminta alamat sama pada saat yang sama berbagi satu permintaan. */
function ambil(url: string): Promise<void> {
  const ada = jalan.get(url);
  if (ada?.sejak === putaran) return ada.janji;
  const sejak = putaran;
  const janji = api('GET', url).then((data) => {
    // Jawaban yang berangkat sebelum penyegaran mungkin sudah basi, jadi minta ulang.
    if (sejak !== putaran) return ambil(url);
    simpanan.set(url, { data, basi: false });
    kabari();
  }).finally(() => { if (jalan.get(url)?.sejak === sejak) jalan.delete(url); });
  jalan.set(url, { sejak, janji });
  return janji;
}

export function useData<T>(url: string | null) {
  useSyncExternalStore(langganan, () => versi);
  const [galat, setGalat] = useState<GalatApi | null>(null);
  const ada = url ? simpanan.get(url) : undefined;
  const perlu = !!url && (!ada || ada.basi);
  useEffect(() => {
    if (!url || !perlu) return;
    let batal = false;
    setGalat(null);
    ambil(url).catch((e) => { if (!batal) setGalat(e); });
    return () => { batal = true; };
  }, [url, perlu, putaran]);
  return { data: ada?.data as T | undefined, galat, coba };
}

export interface Saya {
  id: string; nama: string; kodeTeman: string; avatar: Golongan; xp: number; koin: number; level: number; xpLevel: number; xpBerikut: number;
  bingkai: string[]; beruntun: number; beruntunTerbaik: number; sudahMainHariIni: boolean; sembunyiPapan: boolean; aman: boolean;
  jatah: { total: number; sisa: number; bonus: number; beli: number }; kartu: number; model: number; pelat: number; ajakan: number; tawaran: number; taksiran: number;
}
export interface Spesifikasi { mesinCc?: number; tenagaHp?: number; negara?: string; hargaJuta?: [number, number] }
export interface Kartu {
  id: string; modelId: string; merek: string; model: string; golongan: Golongan; kelangkaan: number; generasi: string | null; tahunDari: number | null; tahunSampai: number | null;
  warna: string | null; kodePelat: string | null; lencana: Lencana[]; mutu: number; spesifikasi: Spesifikasi; catatan: string | null; xp: number; terverifikasi: boolean; dikoreksi: boolean;
  bingkai: string; favorit: boolean; dibuat: string; fotoId: string | null; stikerId: string | null; fakta: string | null;
}
export interface KartuRinci extends Kartu { milikku: boolean; temuanku: boolean; namaPenemu: string | null; lat: number | null; lng: number | null }
export interface ModelKatalog {
  id: string; merek: string; model: string; golongan: Golongan; kelangkaan: number; tahun: number | null; fakta: string | null; sumber: string;
  jumlah: number | null; terverifikasi: boolean | null; pertama: string | null; incaran: boolean;
}
export interface Konfigurasi { pengenal: 'claude' | 'demo' | 'mati'; gayaPeta: string; kontak: string }
export interface CalonHasil { merek: string; model: string; golongan: Golongan; kelangkaan: number; baru: boolean; incaran: boolean }
export interface HasilScan {
  calon: CalonHasil[]; keyakinan: number; golongan: Golongan; generasi: string | null; tahunDari: number | null; tahunSampai: number | null; warna: string;
  kodePelat: string | null; lencana: Lencana[]; mutu: number; spesifikasi: Spesifikasi; catatan: string;
}
export interface Hadiah { kartuId: string; xp: number; koin: number; modelBaru: boolean; pelatBaru: boolean; incaran: boolean; levelBaru: number | null; beruntun: number }
export const useSaya = () => useData<Saya | null>('/api/saya');
