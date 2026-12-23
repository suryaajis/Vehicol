import { MAKS_TUKAR_HARIAN, hariWib } from '../shared/aturan.ts';
import { kolam, transaksi, type Db } from './db.ts';
import { Galat, awalHari, syaratTeman } from './permainan.ts';

const berteman = async (db: Db, a: string, b: string) =>
  (await db.query(`select ${syaratTeman('$1::uuid', '$2::uuid')} ya`, [a, b])).rows[0].ya as boolean;

/** Baris pemain selalu dikunci lebih dulu dan berurutan, supaya dua transaksi tidak saling menunggu. */
const kunciPemain = (db: Db, ...ids: string[]) => db.query('select 1 from pemain where id = any($1::uuid[]) order by id for update', [ids]);

/** Semua kartu harus milik orang yang benar, terverifikasi, dan belum dilepas. */
async function periksaKartu(db: Db, pemilik: string, ids: string[]) {
  const { rows } = await db.query(
    'select id, model_id from kartu where id = any($1::uuid[]) and pemain_id = $2 and terverifikasi and dilepas is null order by id for update', [ids, pemilik]);
  if (rows.length !== new Set(ids).size) throw new Galat(409, 'kartu_berubah', 'Ada kartu yang sudah tidak tersedia.');
  return rows as { id: string; model_id: string }[];
}

export async function ajukanTukar(dari: string, ke: string, kartuDari: string[], kartuKe: string[]) {
  return transaksi(async (db) => {
    await kunciPemain(db, dari, ke);
    if (!(await berteman(db, dari, ke))) throw new Galat(403, 'bukan_teman', 'Tukar kartu hanya bisa dengan teman.');
    const { rows: [n] } = await db.query(`select count(*) n from tukar where dari = $1 and status = 'menunggu'`, [dari]);
    if (n.n >= 10) throw new Galat(429, 'tawaran_penuh', 'Tawaranmu yang menunggu sudah 10. Batalkan salah satu dulu.');
    await periksaKartu(db, dari, kartuDari);
    await periksaKartu(db, ke, kartuKe);
    const { rows: [t] } = await db.query('insert into tukar (dari, ke, kartu_dari, kartu_ke) values ($1, $2, $3, $4) returning id', [dari, ke, kartuDari, kartuKe]);
    return { id: t.id as string };
  });
}

export async function terimaTukar(id: string, aku: string) {
  await transaksi(async (db) => {
    const { rows: [pihak] } = await db.query('select dari, ke from tukar where id = $1 and ke = $2', [id, aku]);
    if (!pihak) throw new Galat(404, 'tidak_ada', 'Tawaran tidak ditemukan.');
    await kunciPemain(db, pihak.dari, pihak.ke);
    const { rows: [t] } = await db.query('select * from tukar where id = $1 for update', [id]);
    if (t?.status !== 'menunggu') throw new Galat(409, 'sudah_selesai', 'Tawaran ini sudah tidak berlaku.');
    if (!(await berteman(db, t.dari, t.ke))) throw new Galat(403, 'bukan_teman', 'Kalian sudah tidak berteman.');
    for (const x of [t.dari, t.ke]) {
      const { rows: [n] } = await db.query(`select count(*) n from tukar where (dari = $1 or ke = $1) and status = 'selesai' and selesai >= $2`, [x, awalHari(hariWib())]);
      if (n.n >= MAKS_TUKAR_HARIAN) throw new Galat(429, 'batas_tukar', `Batas ${MAKS_TUKAR_HARIAN} penukaran per hari sudah tercapai.`);
    }
    const a = await periksaKartu(db, t.dari, t.kartu_dari);
    const b = await periksaKartu(db, t.ke, t.kartu_ke);
    for (const [kartu, pemilik] of [[a, t.ke], [b, t.dari]] as const) {
      await db.query('update kartu set pemain_id = $2, favorit = false where id = any($1::uuid[])', [kartu.map((k) => k.id), pemilik]);
      await db.query(
        `insert into penemuan (pemain_id, model_id, lewat_tukar, terverifikasi) select $1, m, true, true from unnest($2::text[]) m
         on conflict (pemain_id, model_id) do update set terverifikasi = true`, [pemilik, [...new Set(kartu.map((k) => k.model_id))]]);
    }
    await db.query(`update tukar set status = 'selesai', selesai = now() where id = $1`, [id]);
    await db.query(
      `update tukar set status = 'batal', selesai = now() where status = 'menunggu' and (kartu_dari && $1::uuid[] or kartu_ke && $1::uuid[])`,
      [[...t.kartu_dari, ...t.kartu_ke]]);
  });
}

export async function tutupTukar(id: string, aku: string) {
  const r = await kolam.query(
    `update tukar set status = case when dari = $2 then 'batal' else 'ditolak' end, selesai = now()
     where id = $1 and (dari = $2 or ke = $2) and status = 'menunggu'`, [id, aku]);
  if (!r.rowCount) throw new Galat(409, 'sudah_selesai', 'Tawaran ini sudah tidak berlaku.');
}
