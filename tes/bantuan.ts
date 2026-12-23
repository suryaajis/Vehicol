process.env.DATABASE_URL = process.env.DATABASE_URL_UJI ?? 'postgres://vehicol:vehicol@localhost:5432/vehicol_uji';
process.env.PENGENAL = 'demo';
process.env.ADMIN_TOKEN = 'token-admin-khusus-tes-0123456789';

import type { FastifyInstance } from 'fastify';
import sharp from 'sharp';

const { kolam, migrasi } = await import('../server/db.ts');
const { buatAplikasi } = await import('../server/app.ts');
const { rapikan } = await import('../server/pengenal.ts');
export { kolam, rapikan };
export type Jawab = Parameters<typeof rapikan>[0];

export async function siapkan() {
  if (!new URL(process.env.DATABASE_URL!).pathname.includes('uji')) throw new Error('Tes hanya boleh memakai database dengan nama berisi "uji".');
  await kolam.query('drop schema public cascade; create schema public');
  await migrasi();
}

export const jawaban = (ubah: Partial<Jawab> = {}): Jawab => ({
  jenis_gambar: 'kendaraan_nyata', aman: true, utama: { katalog_id: 'toyota-avanza', merek: 'Toyota', model: 'Avanza' }, keyakinan: 88,
  alternatif: [{ katalog_id: 'daihatsu-xenia', merek: 'Daihatsu', model: 'Xenia' }], golongan: 'mpv', generasi: 'F650', tahun_dari: 2011, tahun_sampai: 2015,
  warna: 'perak', kelangkaan_usulan: 1, kode_pelat: 'B', lencana: [], mutu_foto: 2,
  kotak_kendaraan: { x1: 40, y1: 40, x2: 560, y2: 360 }, kotak_sensor: [{ x1: 250, y1: 290, x2: 340, y2: 320 }],
  mesin_cc: 1329, tenaga_hp: 95, negara_asal: 'Jepang', harga_juta_min: 90, harga_juta_maks: 140, catatan: 'Mobil sejuta umat.', ...ubah,
});

/** Aplikasi dengan pengenal tiruan yang jawabannya ditentukan tes. */
export async function aplikasi() {
  const kendali = { jawab: jawaban(), galat: null as Error | null, dipanggil: 0 };
  const app = await buatAplikasi({
    pengenal: async (_j, l, t) => {
      kendali.dipanggil++;
      if (kendali.galat) throw kendali.galat;
      return { hasil: rapikan(kendali.jawab, l, t), pakai: { masuk: 10, keluar: 5 } };
    },
  });
  return { app, kendali };
}

let benih = 1;
/** Foto uji berbeda-beda: kisi blok acak, supaya sidiknya tidak saling mirip. */
export async function foto(b = benih++) {
  let x = b * 2654435761 >>> 0;
  const acak = () => ((x = Math.imul(x ^ (x >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 2 ** 32);
  const kecil = Buffer.from(Array.from({ length: 9 * 8 * 3 }, () => Math.floor(acak() * 256)));
  return sharp(kecil, { raw: { width: 9, height: 8, channels: 3 } }).resize(600, 400, { fit: 'fill', kernel: 'nearest' }).jpeg({ quality: 90 }).toBuffer();
}

export class Pemain {
  app: FastifyInstance;
  kuki = '';
  id = '';
  nama = '';
  ip: string;
  constructor(app: FastifyInstance, ip = `10.0.0.${1 + Math.floor(Math.random() * 250)}`) { this.app = app; this.ip = ip; }
  async minta(method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', url: string, isi?: unknown, kepala: Record<string, string> = {}) {
    const r = await this.app.inject({ method, url, remoteAddress: this.ip, headers: { 'x-vehicol': '1', cookie: this.kuki, ...kepala }, ...(isi === undefined ? {} : { payload: isi as any }) });
    const k = r.cookies.find((c) => c.name === 'sesi');
    if (k) this.kuki = `sesi=${k.value}`;
    let data: any = null;
    try { data = r.json(); } catch { /* bukan JSON */ }
    return { status: r.statusCode, data, mentah: r };
  }
  static async baru(app: FastifyInstance, nama: string) {
    const p = new Pemain(app);
    const r = await p.minta('POST', '/api/mulai', { nama, dewasa: true });
    if (r.status !== 200) throw new Error(JSON.stringify(r.data));
    p.id = (await p.minta('GET', '/api/saya')).data.id;
    p.nama = nama;
    return p;
  }
  async kirimFoto(id: string, isi: Buffer) {
    const batas = 'xBATASx';
    const badan = Buffer.concat([Buffer.from(`--${batas}\r\ncontent-disposition: form-data; name="foto"; filename="f.jpg"\r\ncontent-type: image/jpeg\r\n\r\n`), isi, Buffer.from(`\r\n--${batas}--\r\n`)]);
    return this.minta('POST', `/api/scan/${id}/foto`, badan, { 'content-type': `multipart/form-data; boundary=${batas}` });
  }
  async scan(o: { mode?: 'otomatis' | 'sendiri'; lokasi?: { lat: number; lng: number; kecepatan?: number } | null; isi?: Buffer } = {}) {
    const m = await this.minta('POST', '/api/scan', { mode: o.mode ?? 'otomatis', lokasi: o.lokasi === undefined ? { lat: -6.2, lng: 106.8 } : o.lokasi });
    if (m.status !== 200) return { ...m, id: '' };
    return { ...(await this.kirimFoto(m.data.id, o.isi ?? (await foto()))), id: m.data.id as string };
  }
  async dapat(o: Parameters<Pemain['scan']>[0] = {}, pilih: object = { calon: 0 }) {
    const s = await this.scan(o);
    if (s.status !== 200) throw new Error(JSON.stringify(s.data));
    const r = await this.minta('POST', `/api/scan/${s.id}/simpan`, pilih);
    if (r.status !== 200) throw new Error(JSON.stringify(r.data));
    return r.data;
  }
}
