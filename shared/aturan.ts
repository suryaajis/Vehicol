/** Aturan permainan. Dipakai server (penentu) dan web (tampilan). */

export const KELANGKAAN = [
  { tingkat: 1, nama: 'Harian', poin: 10, koin: 5 },
  { tingkat: 2, nama: 'Jarang', poin: 25, koin: 10 },
  { tingkat: 3, nama: 'Langka', poin: 60, koin: 20 },
  { tingkat: 4, nama: 'Istimewa', poin: 150, koin: 40 },
  { tingkat: 5, nama: 'Legenda', poin: 400, koin: 100 },
] as const;

export const namaKelangkaan = (t: number) => KELANGKAAN[Math.min(5, Math.max(1, t)) - 1]!.nama;

export const GOLONGAN = {
  hatchback: 'Hatchback',
  sedan: 'Sedan',
  mpv: 'MPV',
  suv: 'SUV',
  sport: 'Mobil sport',
  pikap: 'Pikap',
  van: 'Van & minibus',
  angkot: 'Angkot',
  bus: 'Bus',
  truk: 'Truk',
  bebek: 'Motor bebek',
  matik: 'Motor matik',
  motor_sport: 'Motor sport',
  skuter_klasik: 'Skuter klasik',
  roda_tiga: 'Roda tiga',
  tradisional: 'Tradisional',
  kereta: 'Kereta',
} as const;
export type Golongan = keyof typeof GOLONGAN;
export const DAFTAR_GOLONGAN = Object.keys(GOLONGAN) as Golongan[];
export const GOLONGAN_MOTOR: Golongan[] = ['bebek', 'matik', 'motor_sport', 'skuter_klasik'];
export const GOLONGAN_ANGKUTAN: Golongan[] = ['angkot', 'bus', 'roda_tiga', 'tradisional', 'kereta'];

export const LENCANA = {
  klasik: 'Klasik',
  modifikasi: 'Modifikasi',
  lukisan: 'Lukisan',
} as const;
export type Lencana = keyof typeof LENCANA;

export const BINGKAI = {
  polos: { nama: 'Polos', harga: 0 },
  aspal: { nama: 'Aspal', harga: 150 },
  pelat: { nama: 'Pelat kuning', harga: 150 },
  toska: { nama: 'Toska', harga: 250 },
  lukis: { nama: 'Bak lukis', harga: 400 },
  senja: { nama: 'Senja', harga: 400 },
} as const;
export type Bingkai = keyof typeof BINGKAI;

/** Jatah pengenalan otomatis. Mencatat sendiri tidak pernah dibatasi jatah ini. */
export const JATAH = { harian: 10, bonusPos: 1, maksBonusPos: 5, hargaBeli: 100, maksBeli: 3 };
export const BATAS_KECEPATAN_KMJ = 15;
export const RADIUS_POS_M = 400;
export const KOIN_POS = 10;
export const MAKS_TUKAR_HARIAN = 5;
export const MAKS_CATAT_SENDIRI_HARIAN = 30;
export const BONUS_MODEL_BARU = 50;
export const BONUS_PELAT_BARU = 30;

export interface HitungPoin {
  kelangkaan: number;
  modelBaru: boolean;
  pelatBaru: boolean;
  incaran: boolean;
  mutu: number;
  /** Berapa kartu model yang sama yang sudah didapat hari ini. */
  kembarHariIni: number;
  terverifikasi: boolean;
}

/** Poin satu temuan. Temuan yang dicatat sendiri dapat separuh dan tidak masuk klasemen. */
export function hitungPoin(h: HitungPoin): number {
  const dasar = KELANGKAAN[h.kelangkaan - 1]!.poin;
  const susut = h.kembarHariIni === 0 ? 1 : h.kembarHariIni <= 2 ? 0.5 : 0.1;
  let p = dasar * susut;
  if (h.mutu >= 3) p *= 1.1;
  if (h.incaran) p *= 1.25;
  if (h.modelBaru) p += BONUS_MODEL_BARU;
  if (h.pelatBaru) p += BONUS_PELAT_BARU;
  if (!h.terverifikasi) p *= 0.5;
  return Math.max(1, Math.round(p));
}

/** Kendaraan berumur 25 tahun ke atas naik satu tingkat, dan tidak pernah turun. */
export function kelangkaanKartu(dasar: number, tahunSampai: number | null, tahunIni: number): number {
  return tahunSampai !== null && tahunIni - tahunSampai >= 25 ? Math.min(5, dasar + 1) : dasar;
}

/** Level n butuh 50·n·(n−1) XP: 100, 300, 600, 1000, ... */
export const xpUntukLevel = (n: number) => 50 * n * (n - 1);
export const levelDari = (xp: number) => Math.floor((1 + Math.sqrt(1 + (4 * xp) / 50)) / 2);

/** Tanggal di zona Asia/Jakarta, YYYY-MM-DD. Semua reset harian memakai WIB. */
export const hariWib = (d = new Date()) => new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
export const bulanWib = (d = new Date()) => hariWib(d).slice(0, 7);
export const geserHari = (hari: string, n: number) =>
  new Date(Date.parse(hari + 'T00:00:00Z') + n * 86400_000).toISOString().slice(0, 10);
/** Senin pada pekan itu. */
export const awalPekan = (hari: string) => geserHari(hari, -((new Date(hari + 'T00:00:00Z').getUTCDay() + 6) % 7));

/** Sel peta 0,005 derajat, kira-kira 550 m. Dipakai untuk mengaburkan lokasi. */
export const UKURAN_SEL = 0.005;
export const selDari = (lat: number, lng: number) => `${Math.floor(lat / UKURAN_SEL + 1e-9)}:${Math.floor(lng / UKURAN_SEL + 1e-9)}`;
export function pusatSel(sel: string) {
  const [a, b] = sel.split(':').map(Number) as [number, number];
  return { lat: (a + 0.5) * UKURAN_SEL, lng: (b + 0.5) * UKURAN_SEL };
}

export function jarakM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = Math.PI / 180;
  const x = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 +
    Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return 12742000 * Math.asin(Math.min(1, Math.sqrt(x)));
}

/** Kode wilayah pelat nomor dan daerah ringkasnya. */
export const PELAT: Record<string, string> = {
  A: 'Banten', B: 'Jakarta & sekitarnya', D: 'Bandung', E: 'Cirebon', F: 'Bogor, Sukabumi, Cianjur',
  G: 'Pekalongan, Tegal', H: 'Semarang', K: 'Pati, Kudus', L: 'Surabaya', M: 'Madura',
  N: 'Malang, Pasuruan', P: 'Besuki, Banyuwangi', R: 'Banyumas', S: 'Bojonegoro, Lamongan',
  T: 'Karawang, Purwakarta, Subang', W: 'Sidoarjo, Gresik', Z: 'Garut, Tasikmalaya, Sumedang',
  AA: 'Kedu, Magelang', AB: 'Yogyakarta', AD: 'Surakarta', AE: 'Madiun', AG: 'Kediri, Blitar',
  BA: 'Sumatera Barat', BB: 'Sumatera Utara barat', BD: 'Bengkulu', BE: 'Lampung', BG: 'Sumatera Selatan',
  BH: 'Jambi', BK: 'Sumatera Utara timur', BL: 'Aceh', BM: 'Riau', BN: 'Bangka Belitung', BP: 'Kepulauan Riau',
  DA: 'Kalimantan Selatan', DB: 'Sulawesi Utara', DC: 'Sulawesi Barat', DD: 'Makassar', DE: 'Maluku',
  DG: 'Maluku Utara', DH: 'Timor', DK: 'Bali', DL: 'Sangihe, Talaud', DM: 'Gorontalo', DN: 'Sulawesi Tengah',
  DP: 'Sulawesi Selatan utara', DR: 'Lombok', DT: 'Sulawesi Tenggara', DW: 'Sulawesi Selatan timur',
  EA: 'Sumbawa', EB: 'Flores', ED: 'Sumba', KB: 'Kalimantan Barat', KH: 'Kalimantan Tengah',
  KT: 'Kalimantan Timur', KU: 'Kalimantan Utara', PA: 'Papua', PB: 'Papua Barat',
};

export interface StatMisi {
  temuan: number; golongan: number; motor: number; mobil: number; angkutan: number;
  jarang: number; modelBaru: number; mutuBagus: number; pos: number; pelat: number; hariMain: number;
}
export interface Misi { id: string; judul: string; stat: keyof StatMisi; target: number; koin: number; xp: number }

export const MISI_HARIAN: Misi[] = [
  { id: 'temuan3', judul: 'Temukan 3 kendaraan', stat: 'temuan', target: 3, koin: 30, xp: 30 },
  { id: 'temuan5', judul: 'Temukan 5 kendaraan', stat: 'temuan', target: 5, koin: 50, xp: 50 },
  { id: 'golongan3', judul: 'Temukan 3 golongan berbeda', stat: 'golongan', target: 3, koin: 45, xp: 45 },
  { id: 'motor2', judul: 'Temukan 2 motor', stat: 'motor', target: 2, koin: 30, xp: 30 },
  { id: 'mobil2', judul: 'Temukan 2 mobil', stat: 'mobil', target: 2, koin: 30, xp: 30 },
  { id: 'angkutan1', judul: 'Temukan 1 angkutan umum', stat: 'angkutan', target: 1, koin: 35, xp: 35 },
  { id: 'jarang1', judul: 'Temukan 1 kendaraan Jarang atau lebih', stat: 'jarang', target: 1, koin: 40, xp: 40 },
  { id: 'baru1', judul: 'Isi 1 model baru di katalog', stat: 'modelBaru', target: 1, koin: 35, xp: 35 },
  { id: 'mutu1', judul: 'Ambil 1 foto bermutu tinggi', stat: 'mutuBagus', target: 1, koin: 30, xp: 30 },
  { id: 'pos1', judul: 'Mampir ke 1 Pos Ngetem', stat: 'pos', target: 1, koin: 30, xp: 30 },
  { id: 'pelat2', judul: 'Temukan 2 kode pelat berbeda', stat: 'pelat', target: 2, koin: 40, xp: 40 },
];
export const MISI_PEKANAN: Misi[] = [
  { id: 'p_temuan20', judul: 'Temukan 20 kendaraan pekan ini', stat: 'temuan', target: 20, koin: 150, xp: 200 },
  { id: 'p_golongan7', judul: 'Temukan 7 golongan berbeda pekan ini', stat: 'golongan', target: 7, koin: 200, xp: 250 },
  { id: 'p_hari5', judul: 'Main di 5 hari berbeda pekan ini', stat: 'hariMain', target: 5, koin: 180, xp: 200 },
];

export function acakTetap(teks: string): number {
  let h = 2166136261;
  for (let i = 0; i < teks.length; i++) h = Math.imul(h ^ teks.charCodeAt(i), 16777619);
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return h >>> 0;
}

/** Tiga misi harian per pemain, tetap sepanjang hari, dengan jenis yang tidak berulang. */
export function misiHariIni(pemainId: string, hari: string): Misi[] {
  const urut = MISI_HARIAN.map((m) => ({ m, k: acakTetap(`${pemainId}|${hari}|${m.id}`) })).sort((a, b) => a.k - b.k);
  const hasil: Misi[] = [];
  for (const { m } of urut) if (hasil.length < 3 && !hasil.some((x) => x.stat === m.stat)) hasil.push(m);
  return hasil;
}

/** Hari beruntun. Satu hari bolong per pekan dimaafkan. */
export function lanjutBeruntun(
  s: { beruntun: number; hariTerakhir: string | null; liburTerakhir: string | null }, hari: string,
) {
  if (s.hariTerakhir === hari) return s;
  if (s.hariTerakhir === geserHari(hari, -1)) return { ...s, beruntun: s.beruntun + 1, hariTerakhir: hari };
  const kemarin = geserHari(hari, -1);
  const bolehLibur = !s.liburTerakhir || s.liburTerakhir <= geserHari(kemarin, -7);
  if (s.hariTerakhir === geserHari(hari, -2) && bolehLibur)
    return { beruntun: s.beruntun + 1, hariTerakhir: hari, liburTerakhir: kemarin };
  return { ...s, beruntun: 1, hariTerakhir: hari };
}
