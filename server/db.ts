import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';
import { KATALOG } from '../shared/katalog.ts';
import { konfigurasi } from './konfigurasi.ts';

pg.types.setTypeParser(1082, (v) => v); // date tetap teks YYYY-MM-DD
pg.types.setTypeParser(20, Number); // bigint hasil count/sum

export const kolam = new pg.Pool({
  connectionString: konfigurasi.databaseUrl,
  max: 10,
  ...(konfigurasi.databaseSsl ? { ssl: { rejectUnauthorized: true } } : {}),
});
kolam.on('error', (err) => console.error('Koneksi database putus:', err.message));

export interface Db {
  query<T extends pg.QueryResultRow = any>(teks: string, nilai?: unknown[]): Promise<pg.QueryResult<T>>;
}

export async function transaksi<T>(kerja: (db: Db) => Promise<T>): Promise<T> {
  const k = await kolam.connect();
  try {
    await k.query('begin');
    const hasil = await kerja(k);
    await k.query('commit');
    return hasil;
  } catch (e) {
    await k.query('rollback').catch(() => {});
    throw e;
  } finally {
    k.release();
  }
}

/** Menjalankan migrasi yang belum pernah jalan, lalu menyamakan isi katalog. Aman dijalankan berulang. */
export async function migrasi() {
  await transaksi(async (db) => {
    await db.query('select pg_advisory_xact_lock(7240601)');
    await db.query('create table if not exists _migrasi (nama text primary key, kapan timestamptz not null default now())');
    const sudah = new Set((await db.query('select nama from _migrasi')).rows.map((r) => r.nama));
    const dir = new URL('./migrasi/', import.meta.url);
    for (const nama of (await readdir(dir)).filter((n) => n.endsWith('.sql')).sort()) {
      if (sudah.has(nama)) continue;
      await db.query(await readFile(new URL(nama, dir), 'utf8'));
      await db.query('insert into _migrasi (nama) values ($1)', [nama]);
    }
    await db.query(
      `insert into model (id, merek, model, golongan, kelangkaan, tahun, fakta, sumber, urut)
       select x.id, x.merek, x.model, x.golongan, x.kelangkaan, x.tahun, x.fakta, 'katalog', x.urut
       from jsonb_to_recordset($1::jsonb) as x(id text, merek text, model text, golongan text, kelangkaan int, tahun int, fakta text, urut int)
       on conflict (id) do update set merek = excluded.merek, model = excluded.model, golongan = excluded.golongan,
         kelangkaan = excluded.kelangkaan, tahun = excluded.tahun, fakta = excluded.fakta, sumber = 'katalog', urut = excluded.urut`,
      [JSON.stringify(KATALOG.map((k, urut) => ({ ...k, urut })))],
    );
  });
}
