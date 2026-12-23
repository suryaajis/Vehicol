import { bulanWib, geserHari, hariWib, JATAH, KOIN_POS, RADIUS_POS_M, type Misi, type StatMisi,
  GOLONGAN_ANGKUTAN, GOLONGAN_MOTOR, awalPekan, jarakM, levelDari, misiHariIni, MISI_PEKANAN, pusatSel, xpUntukLevel,
} from '../shared/aturan.ts';
import { kolam, type Db } from './db.ts';

export class Galat extends Error {
  status: number;
  kode: string;
  constructor(status: number, kode: string, pesan: string) {
    super(pesan);
    this.status = status;
    this.kode = kode;
  }
}

export interface Pemain {
  id: string; nama: string; sandi_hash: string | null; kode_teman: string; avatar: string; xp: number; koin: number;
  bingkai: string[]; beruntun: number; beruntun_terbaik: number; hari_terakhir: string | null; libur_terakhir: string | null;
  sembunyi_papan: boolean; diblokir: boolean; dibuat: Date;
}

export const awalHari = (hari: string) => `${hari}T00:00:00+07:00`;

/** Menambah XP dan koin, termasuk hadiah 50 koin setiap naik level. */
export async function beriHadiah(db: Db, id: string, xp: number, koin: number) {
  const { rows: [p] } = await db.query('select xp from pemain where id = $1 for update', [id]);
  const sebelum = levelDari(p.xp), sesudah = levelDari(p.xp + xp);
  const bonus = (sesudah - sebelum) * 50;
  await db.query('update pemain set xp = xp + $2, koin = koin + $3 where id = $1', [id, xp, koin + bonus]);
  return { levelBaru: sesudah > sebelum ? sesudah : null, koin: koin + bonus };
}

export async function jatahHari(db: Db, id: string, hari = hariWib()) {
  const { rows: [j] } = await db.query('select dipakai, bonus, beli from jatah where pemain_id = $1 and hari = $2', [id, hari]);
  const total = JATAH.harian + (j?.bonus ?? 0) + (j?.beli ?? 0);
  return { total, sisa: Math.max(0, total - (j?.dipakai ?? 0)), bonus: j?.bonus ?? 0, beli: j?.beli ?? 0 };
}

export async function ringkasPemain(p: Pemain) {
  const [jatah, h] = await Promise.all([
    jatahHari(kolam, p.id),
    kolam.query(
      `select (select count(*) from kartu where pemain_id = $1 and dilepas is null) kartu,
        (select count(*) from penemuan where pemain_id = $1) model,
        (select count(*) from pelat where pemain_id = $1) pelat,
        (select count(*) from teman where ke = $1 and not diterima) ajakan,
        (select count(*) from tukar where ke = $1 and status = 'menunggu') tawaran,
        (select coalesce(sum(((spesifikasi->'hargaJuta'->>0)::numeric + (spesifikasi->'hargaJuta'->>1)::numeric) / 2), 0)::float
          from kartu where pemain_id = $1 and dilepas is null and terverifikasi) taksiran`, [p.id]),
  ]);
  const level = levelDari(p.xp);
  const hari = hariWib();
  const masih = p.hari_terakhir !== null && p.hari_terakhir >= geserHari(hari, -2);
  return {
    id: p.id, nama: p.nama, kodeTeman: p.kode_teman, avatar: p.avatar, xp: p.xp, koin: p.koin, level,
    xpLevel: xpUntukLevel(level), xpBerikut: xpUntukLevel(level + 1), bingkai: p.bingkai,
    beruntun: masih ? p.beruntun : 0, beruntunTerbaik: p.beruntun_terbaik, sudahMainHariIni: p.hari_terakhir === hari,
    sembunyiPapan: p.sembunyi_papan, aman: p.sandi_hash !== null, dibuat: p.dibuat, jatah, ...h.rows[0],
  };
}

export async function statMisi(db: Db, id: string, dari: string, sampai: string): Promise<StatMisi> {
  const { rows: [s] } = await db.query(
    `with k as (
       select k.*, m.golongan from kartu k join model m on m.id = k.model_id
       where k.penemu_id = $1 and k.dibuat >= $2 and k.dibuat < $3)
     select count(*) temuan, count(distinct golongan) golongan,
       count(*) filter (where golongan = any($4)) motor,
       count(*) filter (where golongan = any($5)) angkutan,
       count(*) filter (where golongan in ('hatchback','sedan','mpv','suv','sport','pikap','van')) mobil,
       count(*) filter (where kelangkaan >= 2) jarang,
       count(*) filter (where mutu >= 3) "mutuBagus",
       count(distinct kode_pelat) pelat,
       count(distinct (dibuat at time zone 'Asia/Jakarta')::date) "hariMain",
       (select count(*) from penemuan where pemain_id = $1 and not lewat_tukar and pertama >= $2 and pertama < $3) "modelBaru",
       (select count(*) from pos_klaim where pemain_id = $1 and hari >= $6::date and hari < $7::date) pos
     from k`,
    [id, awalHari(dari), awalHari(sampai), GOLONGAN_MOTOR, GOLONGAN_ANGKUTAN, dari, sampai]);
  return s;
}

export async function daftarMisi(db: Db, id: string) {
  const hari = hariWib(), pekan = awalPekan(hari);
  const [sh, sp, klaim] = [
    await statMisi(db, id, hari, geserHari(hari, 1)),
    await statMisi(db, id, pekan, geserHari(pekan, 7)),
    await db.query('select misi, periode from misi_klaim where pemain_id = $1 and periode >= $2', [id, pekan]),
  ];
  const isi = (m: Misi, s: StatMisi, periode: string) => ({
    ...m, periode, maju: Math.min(m.target, s[m.stat]), selesai: s[m.stat] >= m.target,
    diklaim: klaim.rows.some((r) => r.misi === m.id && r.periode === periode),
  });
  return {
    harian: misiHariIni(id, hari).map((m) => isi(m, sh, hari)),
    pekanan: MISI_PEKANAN.map((m) => isi(m, sp, pekan)),
    resetPekan: geserHari(pekan, 7),
  };
}

/**
 * Pos Ngetem: sel tempat ada temuan sebelum hari ini. Milik orang lain baru terlihat kalau
 * minimal 3 pemain berbeda pernah menemukan sesuatu di sana, supaya kebiasaan satu orang tidak terbaca.
 */
export async function posSekitar(db: Db, id: string, lat: number, lng: number, rentang = 0.06) {
  const { rows } = await db.query(
    `select k.sel, count(distinct k.penemu_id) >= 3 ramai,
       exists (select 1 from pos_klaim c where c.pemain_id = $1 and c.hari = $6 and c.sel = k.sel) diklaim
     from kartu k where k.lat between $2 and $3 and k.lng between $4 and $5
       and k.dibuat > now() - interval '30 days' and k.dibuat < $7
     group by k.sel having count(distinct k.penemu_id) >= 3 or bool_or(k.penemu_id = $1) limit 300`,
    [id, lat - rentang, lat + rentang, lng - rentang, lng + rentang, hariWib(), awalHari(hariWib())]);
  return rows.map((r) => ({ sel: r.sel as string, ...pusatSel(r.sel), ramai: r.ramai as boolean, diklaim: r.diklaim as boolean }));
}

export async function klaimPos(db: Db, id: string, sel: string, lat: number, lng: number) {
  await db.query('select 1 from pemain where id = $1 for update', [id]);
  const pos = (await posSekitar(db, id, lat, lng)).find((p) => p.sel === sel);
  if (!pos) throw new Galat(404, 'pos_tidak_ada', 'Pos ini belum buka.');
  if (jarakM(pos, { lat, lng }) > RADIUS_POS_M) throw new Galat(409, 'terlalu_jauh', 'Kamu belum sampai di pos ini.');
  if (pos.diklaim) throw new Galat(409, 'sudah_diklaim', 'Pos ini sudah kamu kunjungi hari ini.');
  const hari = hariWib();
  const j = await jatahHari(db, id, hari);
  const dapatScan = j.bonus < JATAH.maksBonusPos;
  await db.query('insert into pos_klaim (pemain_id, hari, sel) values ($1, $2, $3)', [id, hari, sel]);
  if (dapatScan)
    await db.query(`insert into jatah (pemain_id, hari, bonus) values ($1, $2, $3)
      on conflict (pemain_id, hari) do update set bonus = jatah.bonus + $3`, [id, hari, JATAH.bonusPos]);
  // Setelah batas scan tercapai, koin juga berhenti supaya tidak jadi ladang.
  const h = dapatScan ? await beriHadiah(db, id, 5, KOIN_POS) : { levelBaru: null, koin: 0 };
  return { scan: dapatScan ? JATAH.bonusPos : 0, ...h };
}

export const syaratTeman = (a: string, b: string) =>
  `exists (select 1 from teman t where t.diterima and ((t.dari = ${a} and t.ke = ${b}) or (t.dari = ${b} and t.ke = ${a})))`;

export type Lingkup = 'nasional' | 'sekitar' | 'teman';
const batasBulan = (bulan: string) => {
  const [t, b] = bulan.split('-').map(Number) as [number, number];
  const lanjut = b === 12 ? `${t + 1}-01` : `${t}-${String(b + 1).padStart(2, '0')}`;
  return [awalHari(`${bulan}-01`), awalHari(`${lanjut}-01`)] as const;
};

export async function papan(id: string, lingkup: Lingkup, bulan: string, titik?: { lat: number; lng: number }) {
  const [dari, sampai] = batasBulan(bulan);
  const nilai: unknown[] = [id, dari, sampai];
  let saring = '';
  if (lingkup === 'teman') saring = `and (k.penemu_id = $1 or ${syaratTeman('k.penemu_id', '$1')})`;
  if (lingkup === 'sekitar') {
    if (!titik) throw new Galat(400, 'butuh_lokasi', 'Nyalakan lokasi untuk melihat klasemen sekitar.');
    saring = 'and k.lat between $4 and $5 and k.lng between $6 and $7';
    nilai.push(titik.lat - 0.25, titik.lat + 0.25, titik.lng - 0.25, titik.lng + 0.25);
  }
  const { rows } = await kolam.query(
    `with s as (
       select k.penemu_id id, sum(k.poin_papan) poin, count(*) temuan, min(k.dibuat) awal
       from kartu k where k.poin_papan > 0 and k.dibuat >= $2 and k.dibuat < $3 and k.penemu_id is not null ${saring}
       group by k.penemu_id),
     r as (
       select s.*, p.nama, p.avatar, p.xp, row_number() over (order by s.poin desc, s.awal) peringkat
       from s join pemain p on p.id = s.id where not p.diblokir and (not p.sembunyi_papan or p.id = $1))
     select * from r where peringkat <= 50 or id = $1 order by peringkat`, nilai);
  return rows.map((r) => ({ id: r.id, nama: r.nama, avatar: r.avatar, level: levelDari(r.xp), poin: r.poin, temuan: r.temuan, peringkat: r.peringkat, aku: r.id === id }));
}

/** Podium bulan lalu disegel saat pertama kali dibuka, lalu tidak berubah lagi. */
export async function podiumBulanLalu() {
  const bulan = bulanWib(new Date(Date.parse(`${bulanWib()}-01T00:00:00+07:00`) - 3600_000));
  const baca = () => kolam.query('select peringkat, nama, poin from podium where bulan = $1 order by peringkat', [bulan]);
  let { rows } = await baca();
  if (!rows.length) {
    const [dari, sampai] = batasBulan(bulan);
    await kolam.query(
      `insert into podium (bulan, peringkat, pemain_id, nama, poin)
       select $1, row_number() over (order by x.poin desc, x.awal), x.id, x.nama, x.poin from (
         select p.id, p.nama, sum(k.poin_papan) poin, min(k.dibuat) awal from kartu k join pemain p on p.id = k.penemu_id
         where k.poin_papan > 0 and k.dibuat >= $2 and k.dibuat < $3 and not p.diblokir and not p.sembunyi_papan
         group by p.id order by poin desc, awal limit 3) x
       on conflict do nothing`, [bulan, dari, sampai]);
    ({ rows } = await baca());
  }
  return { bulan, juara: rows };
}

/** Pembersihan berkala: scan yang ditinggal, foto yatim, dan sesi kedaluwarsa. */
export async function bersihkan() {
  await kolam.query(`update scan set status = 'batal' where status in ('dibuka', 'diproses', 'menunggu') and dibuat < now() - interval '1 hour'`);
  await kolam.query(`delete from foto f where f.dibuat < now() - interval '2 hours'
    and not exists (select 1 from kartu k where k.foto_id = f.id or k.stiker_id = f.id)`);
  await kolam.query(`update scan set lat = round(lat::numeric, 3), lng = round(lng::numeric, 3)
    where lat is not null and dibuat between now() - interval '2 days' and now() - interval '1 hour'`);
  await kolam.query('delete from sesi where kedaluwarsa < now()');
}
