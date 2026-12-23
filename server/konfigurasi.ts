const e = process.env;
const angka = (n: string, bawaan: number) => {
  const v = e[n] === undefined || e[n] === '' ? bawaan : Number(e[n]);
  if (!Number.isFinite(v)) throw new Error(`${n} harus berupa angka`);
  return v;
};

export type ModePengenal = 'claude' | 'demo' | 'mati';

function modePengenal(): ModePengenal {
  const m = e.PENGENAL ?? '';
  if (m === 'claude' || m === 'demo' || m === 'mati') return m;
  if (m) throw new Error('PENGENAL harus claude, demo, atau mati');
  return e.ANTHROPIC_API_KEY ? 'claude' : 'mati';
}

export const konfigurasi = {
  port: angka('PORT', 3000),
  produksi: e.NODE_ENV === 'production',
  databaseUrl: e.DATABASE_URL ?? 'postgres://vehicol:vehicol@localhost:5432/vehicol',
  databaseSsl: e.DATABASE_SSL === '1',
  pengenal: modePengenal(),
  modelAi: e.MODEL_AI || 'claude-opus-5-6',
  batasAiGlobal: angka('BATAS_AI_HARIAN', 1000),
  gayaPeta: e.PETA_GAYA_URL || 'https://tiles.openfreemap.org/styles/positron',
  /** Host tambahan untuk ubin, huruf, dan ikon peta kalau berbeda dari host gaya. */
  hostPeta: (e.PETA_HOST ?? '').split(/[\s,]+/).filter(Boolean),
  adminToken: e.ADMIN_TOKEN ?? '',
  kontak: e.KONTAK_OPERATOR ?? '',
  /** Alamat proxy yang boleh mengisi X-Forwarded-For. Bawaannya hanya jaringan privat. */
  proxy: e.PROXY_TEPERCAYA || 'loopback,linklocal,uniquelocal,100.64.0.0/10',
};
export type Konfigurasi = typeof konfigurasi;
