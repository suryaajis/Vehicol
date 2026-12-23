import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import cookie from '@fastify/cookie';
import helmet from '@fastify/helmet';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import statis from '@fastify/static';
import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify';
import { z } from 'zod';
import { BINGKAI, DAFTAR_GOLONGAN, GOLONGAN, JATAH, KELANGKAAN, MISI_HARIAN, MISI_PEKANAN, bulanWib, geserHari, hariWib, type Bingkai } from '../shared/aturan.ts';
import { kolam, transaksi } from './db.ts';
import { acakSandi, cocokSandi, kodeAcak, namaBoleh, samaRahasia, sidikToken, tokenBaru } from './keamanan.ts';
import { konfigurasi } from './konfigurasi.ts';
import { pengenalBawaan, type Pengenal } from './pengenal.ts';
import { Galat, beriHadiah, daftarMisi, jatahHari, klaimPos, papan, podiumBulanLalu, posSekitar, ringkasPemain, syaratTeman, type Pemain } from './permainan.ts';
import { mulaiScan, prosesFoto, simpanScan } from './scan.ts';
import { ajukanTukar, terimaTukar, tutupTukar } from './tukar.ts';

declare module 'fastify' { interface FastifyRequest { pemain: Pemain | null } }

const Lokasi = z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180), kecepatan: z.number().nullish() });
const Nama = z.string().trim().regex(/^[A-Za-z0-9_]{3,16}$/, 'Nama 3 sampai 16 huruf, angka, atau garis bawah.');
const Sandi = z.string().min(8, 'Kata sandi minimal 8 karakter.').max(128);
const Id = z.object({ id: z.uuid() });
const HARI = 86400;

export async function buatAplikasi(opsi: { pengenal?: Pengenal; log?: boolean } = {}) {
  const pengenal = opsi.pengenal ?? pengenalBawaan;
  // Log tidak memuat parameter alamat (berisi lokasi) maupun alamat IP.
  const app = Fastify({ logger: opsi.log ? { level: 'info', serializers: { req: (q: any) => ({ method: q.method, url: q.url?.split('?')[0] }) } } : false, trustProxy: konfigurasi.proxy, bodyLimit: 1_500_000 });

  const hostPeta = [new URL(konfigurasi.gayaPeta).origin, ...konfigurasi.hostPeta];
  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"], scriptSrc: ["'self'", "'wasm-unsafe-eval'"], styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:', ...hostPeta], connectSrc: ["'self'", ...hostPeta], mediaSrc: ["'self'", 'blob:'],
        workerSrc: ["'self'", 'blob:'], fontSrc: ["'self'"], frameAncestors: ["'none'"], objectSrc: ["'none'"],
        upgradeInsecureRequests: konfigurasi.produksi ? [] : null,
      },
    },
    crossOriginEmbedderPolicy: false,
    strictTransportSecurity: { includeSubDomains: false },
  });
  app.addHook('onSend', async (_q, r) => { r.header('permissions-policy', 'camera=(self), geolocation=(self), microphone=()'); });
  await app.register(cookie);
  await app.register(multipart, { limits: { fileSize: 8_000_000, files: 1, fields: 0 } });
  // Longgar per IP karena operator seluler menaruh banyak pelanggan di balik satu alamat. Aksi mahal dibatasi per pemain.
  await app.register(rateLimit, { max: 1500, timeWindow: '1 minute', allowList: (q) => !q.url.startsWith('/api/') });

  app.setErrorHandler((err: any, _q, r) => {
    if (err instanceof Galat) return r.status(err.status).send({ kode: err.kode, pesan: err.message });
    if (err instanceof z.ZodError) return r.status(400).send({ kode: 'isian_salah', pesan: err.issues[0]?.message ?? 'Isian belum benar.' });
    if (err.statusCode === 429) return r.status(429).send({ kode: 'terlalu_sering', pesan: 'Terlalu sering. Tunggu sebentar lalu coba lagi.' });
    if (err.statusCode && err.statusCode < 500) return r.status(err.statusCode).send({ kode: 'permintaan_salah', pesan: 'Permintaan tidak bisa diproses.' });
    console.error(err);
    return r.status(500).send({ kode: 'galat', pesan: 'Ada gangguan di server. Coba lagi sebentar.' });
  });

  app.decorateRequest('pemain', null);
  const buatSesi = async (r: FastifyReply, id: string) => {
    const t = tokenBaru();
    await kolam.query(`insert into sesi (token_hash, pemain_id, kedaluwarsa) values ($1, $2, now() + interval '180 days')`, [sidikToken(t), id]);
    r.setCookie('sesi', t, { httpOnly: true, sameSite: 'lax', secure: konfigurasi.produksi, path: '/', maxAge: 180 * HARI });
  };

  app.addHook('preHandler', async (q) => {
    if (!q.url.startsWith('/api/')) return;
    // Kepala khusus ini tidak bisa dikirim lintas situs tanpa izin CORS, jadi menutup pintu CSRF.
    if (q.method !== 'GET' && q.method !== 'HEAD' && q.headers['x-vehicol'] !== '1') throw new Galat(403, 'asal_salah', 'Permintaan ditolak.');
    const t = q.cookies.sesi;
    if (!t) return;
    const { rows: [p] } = await kolam.query<Pemain>(
      'select p.* from sesi s join pemain p on p.id = s.pemain_id where s.token_hash = $1 and s.kedaluwarsa > now()', [sidikToken(t)]);
    if (p?.diblokir) throw new Galat(403, 'diblokir', 'Akun ini diblokir. Hubungi pengelola kalau menurutmu ini keliru.');
    q.pemain = p ?? null;
  });
  const aku = (q: FastifyRequest): Pemain => {
    if (!q.pemain) throw new Galat(401, 'belum_masuk', 'Masuk dulu, ya.');
    return q.pemain;
  };

  app.get('/sehat', async () => { await kolam.query('select 1'); return { ok: true }; });
  app.get('/api/konfigurasi', async () => ({ pengenal: konfigurasi.pengenal, gayaPeta: konfigurasi.gayaPeta, kontak: konfigurasi.kontak }));

  // ---------- Akun ----------
  app.post('/api/mulai', { config: { rateLimit: { max: 60, timeWindow: '1 hour' } } }, async (q, r) => {
    const b = z.object({ nama: Nama, dewasa: z.literal(true, 'Uji coba ini untuk usia 18 tahun ke atas.') }).parse(q.body);
    if (!namaBoleh(b.nama)) throw new Galat(422, 'nama_ditolak', 'Nama itu tidak bisa dipakai.');
    for (let i = 0; ; i++) {
      try {
        const { rows: [p] } = await kolam.query('insert into pemain (nama, kode_teman) values ($1, $2) returning id', [b.nama, kodeAcak(8)]);
        await buatSesi(r, p.id);
        return { ok: true };
      } catch (e: any) {
        if (e.code !== '23505') throw e;
        if (e.constraint === 'pemain_nama') throw new Galat(409, 'nama_dipakai', 'Nama itu sudah dipakai.');
        if (i > 3) throw e;
      }
    }
  });

  app.post('/api/amankan', async (q) => {
    const p = aku(q);
    const b = z.object({ sandi: Sandi, sandiLama: z.string().optional() }).parse(q.body);
    if (p.sandi_hash && !(await cocokSandi(b.sandiLama ?? '', p.sandi_hash))) throw new Galat(403, 'sandi_salah', 'Kata sandi lama tidak cocok.');
    const kode = `${kodeAcak(5)}-${kodeAcak(5)}-${kodeAcak(5)}`;
    await kolam.query('update pemain set sandi_hash = $2, pemulihan_hash = $3 where id = $1', [p.id, await acakSandi(b.sandi), await acakSandi(kode)]);
    // Sesi lain diputus supaya ganti sandi benar-benar mengusir perangkat lama.
    await kolam.query('delete from sesi where pemain_id = $1 and token_hash <> $2', [p.id, sidikToken(q.cookies.sesi!)]);
    return { kodePemulihan: kode };
  });

  const batasMasuk = { config: { rateLimit: { max: 10, timeWindow: '15 minutes', keyGenerator: (q: FastifyRequest) => `${q.ip}|${String((q.body as any)?.nama ?? '').toLowerCase()}`, hook: 'preHandler' as const } } };
  app.post('/api/masuk', batasMasuk, async (q, r) => {
    const b = z.object({ nama: Nama, sandi: z.string().max(128) }).parse(q.body);
    const { rows: [p] } = await kolam.query('select id, sandi_hash from pemain where lower(nama) = lower($1)', [b.nama]);
    if (!(await cocokSandi(b.sandi, p?.sandi_hash))) throw new Galat(401, 'salah', 'Nama atau kata sandi tidak cocok.');
    await buatSesi(r, p.id);
    return { ok: true };
  });
  app.post('/api/pulihkan', batasMasuk, async (q, r) => {
    const b = z.object({ nama: Nama, kode: z.string().max(40), sandi: Sandi }).parse(q.body);
    const { rows: [p] } = await kolam.query('select id, pemulihan_hash from pemain where lower(nama) = lower($1)', [b.nama]);
    if (!(await cocokSandi(b.kode.trim().toUpperCase(), p?.pemulihan_hash))) throw new Galat(401, 'salah', 'Nama atau kode pemulihan tidak cocok.');
    const kode = `${kodeAcak(5)}-${kodeAcak(5)}-${kodeAcak(5)}`;
    await kolam.query('update pemain set sandi_hash = $2, pemulihan_hash = $3 where id = $1', [p.id, await acakSandi(b.sandi), await acakSandi(kode)]);
    await kolam.query('delete from sesi where pemain_id = $1', [p.id]);
    await buatSesi(r, p.id);
    return { kodePemulihan: kode };
  });
  app.post('/api/keluar', async (q, r) => {
    if (q.cookies.sesi) await kolam.query('delete from sesi where token_hash = $1', [sidikToken(q.cookies.sesi)]);
    r.clearCookie('sesi', { path: '/' });
    return { ok: true };
  });

  app.get('/api/saya', async (q) => ringkasPemain(aku(q)));
  app.patch('/api/saya', async (q) => {
    const p = aku(q);
    const b = z.object({ avatar: z.enum(DAFTAR_GOLONGAN as [string, ...string[]]).optional(), sembunyiPapan: z.boolean().optional() }).parse(q.body);
    await kolam.query('update pemain set avatar = coalesce($2, avatar), sembunyi_papan = coalesce($3, sembunyi_papan) where id = $1', [p.id, b.avatar ?? null, b.sembunyiPapan ?? null]);
    return { ok: true };
  });

  app.get('/api/ekspor', { config: { rateLimit: { max: 5, timeWindow: '1 hour' } } }, async (q, r) => {
    const p = aku(q);
    const ambil = async (t: string) => (await kolam.query(t, [p.id])).rows;
    r.header('content-disposition', 'attachment; filename="vehicol-data-saya.json"');
    const { sandi_hash: _a, pemulihan_hash: _b, ...akun } = p as any;
    return {
      dibuat: new Date(), akun,
      kartu: (await ambil('select * from kartu where pemain_id = $1 order by dibuat')).map((k) => ({ ...k, foto: k.foto_id && `/api/foto/${k.foto_id}` })),
      scan: await ambil('select id, status, mode, hari, lat, lng, hasil, dibuat from scan where pemain_id = $1 order by dibuat'),
      penemuan: await ambil('select * from penemuan where pemain_id = $1'), pelat: await ambil('select * from pelat where pemain_id = $1'),
      incaran: await ambil('select model_id from incaran where pemain_id = $1'), jatah: await ambil('select * from jatah where pemain_id = $1'),
      teman: await ambil('select id, diterima, dibuat from teman where dari = $1 or ke = $1'),
      tukar: await ambil('select * from tukar where dari = $1 or ke = $1'), laporan: await ambil('select * from laporan where pelapor = $1'),
    };
  });
  app.delete('/api/akun', async (q, r) => {
    const p = aku(q);
    const b = z.object({ nama: z.string() }).parse(q.body);
    if (b.nama !== p.nama) throw new Galat(400, 'nama_beda', 'Ketik nama pemainmu persis untuk menghapus akun.');
    await transaksi(async (db) => {
      await db.query(`update podium set nama = 'Pemain terhapus' where pemain_id = $1`, [p.id]);
      // Kartu yang sudah ditukar ke orang lain tetap ada, tetapi foto dan jejak lokasinya ikut terhapus.
      await db.query('update kartu set lat = null, lng = null, sel = null where penemu_id = $1', [p.id]);
      await db.query('delete from pemain where id = $1', [p.id]);
    });
    r.clearCookie('sesi', { path: '/' });
    return { ok: true };
  });

  // ---------- Scan ----------
  const perPemain = (max: number) => ({ config: { rateLimit: { max, timeWindow: '1 minute', hook: 'preHandler' as const, keyGenerator: (q: FastifyRequest) => q.pemain?.id ?? q.ip } } });
  app.post('/api/scan', perPemain(20), async (q) => {
    const p = aku(q);
    const b = z.object({ mode: z.enum(['otomatis', 'sendiri']), lokasi: Lokasi.nullable() }).parse(q.body);
    return mulaiScan(p, b.mode, b.lokasi);
  });
  app.post('/api/scan/:id/foto', perPemain(12), async (q) => {
    const p = aku(q);
    const { id } = Id.parse(q.params);
    const f = await q.file();
    if (!f) throw new Galat(400, 'tanpa_foto', 'Fotonya belum terkirim.');
    return prosesFoto(p, id, await f.toBuffer(), pengenal);
  });
  app.post('/api/scan/:id/simpan', perPemain(20), async (q) => {
    const p = aku(q);
    const { id } = Id.parse(q.params);
    const b = z.object({ calon: z.number().int().min(0).max(5).optional(), modelId: z.string().max(100).optional(), topeng: z.base64().max(1_000_000).optional() }).parse(q.body);
    return simpanScan(p, id, { ...b, topeng: b.topeng ? Buffer.from(b.topeng, 'base64') : undefined });
  });
  app.post('/api/scan/:id/batal', async (q) => {
    const p = aku(q);
    const { id } = Id.parse(q.params);
    const { rows: [s] } = await kolam.query(`update scan set status = 'batal' where id = $1 and pemain_id = $2 and status in ('dibuka', 'menunggu') returning foto_id`, [id, p.id]);
    if (s?.foto_id) await kolam.query('delete from foto where id = $1', [s.foto_id]);
    return { ok: true };
  });

  app.get('/api/foto/:id', async (q, r) => {
    const p = aku(q);
    const { id } = Id.parse(q.params);
    const { rows: [f] } = await kolam.query(
      `select f.mime, f.isi from foto f where f.id = $1 and (
         exists (select 1 from scan s where s.foto_id = f.id and s.pemain_id = $2 and s.status = 'menunggu')
         or exists (select 1 from kartu k where (k.foto_id = f.id or k.stiker_id = f.id) and k.dilepas is null
           and (k.pemain_id = $2 or (k.terverifikasi and ${syaratTeman('k.pemain_id', '$2')}))))`, [id, p.id]);
    if (!f) throw new Galat(404, 'tidak_ada', 'Foto tidak ditemukan.');
    return r.header('content-type', f.mime).header('cache-control', 'private, max-age=86400').send(f.isi);
  });

  // ---------- Kartu ----------
  const KARTU = `k.id, k.model_id "modelId", m.merek, m.model, m.golongan, k.kelangkaan, k.generasi, k.tahun_dari "tahunDari", k.tahun_sampai "tahunSampai",
    k.warna, k.kode_pelat "kodePelat", k.lencana, k.mutu, k.spesifikasi, k.catatan, k.xp, k.terverifikasi, k.dikoreksi, k.bingkai, k.favorit, k.dibuat,
    case when k.terverifikasi or k.pemain_id = $1 then k.foto_id end "fotoId", k.stiker_id "stikerId", m.fakta`;
  app.get('/api/kartu', async (q) => {
    const p = aku(q);
    const b = z.object({ halaman: z.coerce.number().int().min(0).max(10_000).default(0), urut: z.enum(['baru', 'langka', 'nama']).default('baru'), golongan: z.string().optional(), favorit: z.string().optional() }).parse(q.query);
    const urut = { baru: 'k.dibuat desc', langka: 'k.kelangkaan desc, k.dibuat desc', nama: 'm.merek, m.model, k.dibuat desc' }[b.urut];
    const { rows } = await kolam.query(
      `select ${KARTU} from kartu k join model m on m.id = k.model_id where k.pemain_id = $1 and k.dilepas is null
       and ($2::text is null or m.golongan = $2) and (not $3 or k.favorit) order by ${urut}, k.id limit 31 offset $4`,
      [p.id, b.golongan && b.golongan in GOLONGAN ? b.golongan : null, b.favorit === '1', b.halaman * 30]);
    return { kartu: rows.slice(0, 30), lagi: rows.length > 30 };
  });
  app.get('/api/kartu/:id', async (q) => {
    const p = aku(q);
    const { id } = Id.parse(q.params);
    const { rows: [k] } = await kolam.query(
      `select ${KARTU}, k.pemain_id = $1 "milikku", k.penemu_id = $1 "temuanku", pn.nama "namaPenemu",
         case when k.pemain_id = $1 and k.penemu_id = $1 then k.lat end lat, case when k.pemain_id = $1 and k.penemu_id = $1 then k.lng end lng
       from kartu k join model m on m.id = k.model_id left join pemain pn on pn.id = k.penemu_id
       where k.id = $2 and k.dilepas is null and (k.pemain_id = $1 or (k.terverifikasi and ${syaratTeman('k.pemain_id', '$1')}))`, [p.id, id]);
    if (!k) throw new Galat(404, 'tidak_ada', 'Kartu tidak ditemukan.');
    return k;
  });
  app.patch('/api/kartu/:id', async (q) => {
    const p = aku(q);
    const { id } = Id.parse(q.params);
    const b = z.object({ favorit: z.boolean().optional(), bingkai: z.string().optional() }).parse(q.body);
    if (b.bingkai && !p.bingkai.includes(b.bingkai)) throw new Galat(403, 'bingkai_terkunci', 'Bingkai itu belum kamu punya.');
    const r = await kolam.query('update kartu set favorit = coalesce($3, favorit), bingkai = coalesce($4, bingkai) where id = $1 and pemain_id = $2 and dilepas is null', [id, p.id, b.favorit ?? null, b.bingkai ?? null]);
    if (!r.rowCount) throw new Galat(404, 'tidak_ada', 'Kartu tidak ditemukan.');
    return { ok: true };
  });
  app.delete('/api/kartu/:id', async (q) => {
    const p = aku(q);
    const { id } = Id.parse(q.params);
    return transaksi(async (db) => {
      await db.query('select 1 from pemain where id = $1 for update', [p.id]);
      const { rows: [k] } = await db.query(
        `update kartu set dilepas = now(), lat = null, lng = null where id = $1 and pemain_id = $2 and dilepas is null and not favorit
         returning kelangkaan, terverifikasi, foto_id, stiker_id`, [id, p.id]);
      if (!k) throw new Galat(409, 'tidak_bisa', 'Kartu favorit tidak bisa dilepas.');
      await db.query('delete from foto where id = any($1::uuid[])', [[k.foto_id, k.stiker_id].filter(Boolean)]);
      const koin = k.terverifikasi ? KELANGKAAN[k.kelangkaan - 1]!.koin : 0;
      if (koin) await beriHadiah(db, p.id, 0, koin);
      return { koin };
    });
  });

  // ---------- Katalog ----------
  app.get('/api/katalog', async (q) => {
    const p = aku(q);
    const { rows } = await kolam.query(
      `select m.id, m.merek, m.model, m.golongan, m.kelangkaan, m.tahun, m.fakta, m.sumber, d.jumlah, d.terverifikasi, d.pertama,
         i.pemain_id is not null incaran
       from model m left join penemuan d on d.model_id = m.id and d.pemain_id = $1 left join incaran i on i.model_id = m.id and i.pemain_id = $1
       where m.aktif and (m.sumber = 'katalog' or d.model_id is not null) order by m.urut, m.merek, m.model`, [p.id]);
    const { rows: pelat } = await kolam.query('select kode, pertama from pelat where pemain_id = $1', [p.id]);
    return { model: rows, pelat };
  });
  const IdModel = z.object({ id: z.string().max(100) });
  app.put('/api/incaran/:id', async (q) => {
    const p = aku(q);
    const { id } = IdModel.parse(q.params);
    return transaksi(async (db) => {
      await db.query('select 1 from pemain where id = $1 for update', [p.id]);
      const { rows: [n] } = await db.query('select count(*) n from incaran where pemain_id = $1', [p.id]);
      if (n.n >= 5) throw new Galat(409, 'incaran_penuh', 'Incaran maksimal 5. Lepas salah satu dulu.');
      const r = await db.query('insert into incaran (pemain_id, model_id) select $1, id from model where id = $2 and aktif on conflict do nothing', [p.id, id]);
      return { ok: true, baru: !!r.rowCount };
    });
  });
  app.delete('/api/incaran/:id', async (q) => {
    await kolam.query('delete from incaran where pemain_id = $1 and model_id = $2', [aku(q).id, IdModel.parse(q.params).id]);
    return { ok: true };
  });

  // ---------- Peta, misi, klasemen ----------
  app.get('/api/peta', async (q) => {
    const p = aku(q);
    const b = z.object({ lat: z.coerce.number().min(-90).max(90), lng: z.coerce.number().min(-180).max(180) }).parse(q.query);
    const [temuan, pos] = await Promise.all([
      kolam.query(
        `select k.id, k.lat, k.lng, k.kelangkaan, m.golongan, m.merek, m.model from kartu k join model m on m.id = k.model_id
         where k.pemain_id = $1 and k.penemu_id = $1 and k.dilepas is null and k.lat is not null order by k.dibuat desc limit 500`, [p.id]),
      posSekitar(kolam, p.id, b.lat, b.lng),
    ]);
    return { temuan: temuan.rows, pos };
  });
  app.post('/api/pos', perPemain(20), async (q) => {
    const p = aku(q);
    const b = z.object({ sel: z.string().regex(/^-?\d+:-?\d+$/), lokasi: Lokasi }).parse(q.body);
    if (b.lokasi.kecepatan && b.lokasi.kecepatan * 3.6 > 15) throw new Galat(423, 'melaju', 'Kamu sedang melaju. Mampir kalau sudah berhenti.');
    return transaksi((db) => klaimPos(db, p.id, b.sel, b.lokasi.lat, b.lokasi.lng));
  });

  app.get('/api/misi', async (q) => daftarMisi(kolam, aku(q).id));
  app.post('/api/misi/:id/klaim', async (q) => {
    const p = aku(q);
    const id = z.object({ id: z.string() }).parse(q.params).id;
    if (![...MISI_HARIAN, ...MISI_PEKANAN].some((m) => m.id === id)) throw new Galat(404, 'tidak_ada', 'Misi tidak ditemukan.');
    return transaksi(async (db) => {
      await db.query('select 1 from pemain where id = $1 for update', [p.id]);
      const d = await daftarMisi(db, p.id);
      const m = [...d.harian, ...d.pekanan].find((x) => x.id === id);
      if (!m) throw new Galat(404, 'tidak_ada', 'Misi ini bukan misimu hari ini.');
      if (!m.selesai) throw new Galat(409, 'belum_selesai', 'Misi ini belum selesai.');
      const r = await db.query('insert into misi_klaim (pemain_id, periode, misi) values ($1, $2, $3) on conflict do nothing', [p.id, m.periode, id]);
      if (!r.rowCount) throw new Galat(409, 'sudah_diklaim', 'Hadiah misi ini sudah diambil.');
      return { xp: m.xp, ...(await beriHadiah(db, p.id, m.xp, m.koin)) };
    });
  });

  app.get('/api/papan', async (q) => {
    const p = aku(q);
    const b = z.object({ lingkup: z.enum(['nasional', 'sekitar', 'teman']).default('nasional'), lat: z.coerce.number().min(-90).max(90).optional(), lng: z.coerce.number().min(-180).max(180).optional() }).parse(q.query);
    const bulan = bulanWib();
    const [t, m] = bulan.split('-').map(Number) as [number, number];
    const tutup = geserHari(m === 12 ? `${t + 1}-01-01` : `${t}-${String(m + 1).padStart(2, '0')}-01`, 0);
    const [baris, podium] = await Promise.all([
      papan(p.id, b.lingkup, bulan, b.lat !== undefined && b.lng !== undefined ? { lat: b.lat, lng: b.lng } : undefined), podiumBulanLalu()]);
    return { bulan, sisaHari: Math.round((Date.parse(tutup) - Date.parse(hariWib())) / 86400_000), baris, podium };
  });

  // ---------- Teman dan tukar ----------
  app.get('/api/teman', async (q) => {
    const p = aku(q);
    const { rows } = await kolam.query(
      `select t.id, t.diterima, t.dari = $1 "dariku", o.id "pemainId", o.nama, o.avatar, o.xp,
         (select count(*) from penemuan d where d.pemain_id = o.id and d.terverifikasi) model
       from teman t join pemain o on o.id = case when t.dari = $1 then t.ke else t.dari end
       where (t.dari = $1 or t.ke = $1) and not o.diblokir order by t.diterima, lower(o.nama)`, [p.id]);
    return { teman: rows };
  });
  app.post('/api/teman', perPemain(10), async (q) => {
    const p = aku(q);
    const b = z.object({ kode: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{8}$/, 'Kode teman terdiri dari 8 huruf dan angka.') }).parse(q.body);
    const { rows: [o] } = await kolam.query('select id, nama from pemain where kode_teman = $1 and not diblokir', [b.kode]);
    if (!o) throw new Galat(404, 'tidak_ada', 'Kode itu tidak ditemukan.');
    if (o.id === p.id) throw new Galat(400, 'diri_sendiri', 'Itu kodemu sendiri.');
    const { rows: [n] } = await kolam.query('select count(*) n from teman where dari = $1 or ke = $1', [p.id]);
    if (n.n >= 100) throw new Galat(409, 'teman_penuh', 'Daftar temanmu sudah 100.');
    const r = await kolam.query('insert into teman (dari, ke) values ($1, $2) on conflict do nothing', [p.id, o.id]);
    // Kalau dia sudah lebih dulu mengajak, memasukkan kodenya berarti menerima.
    const s = r.rowCount ? { rowCount: 0 } : await kolam.query('update teman set diterima = true where dari = $1 and ke = $2 and not diterima', [o.id, p.id]);
    if (!r.rowCount && !s.rowCount) throw new Galat(409, 'sudah_ada', 'Dia sudah ada di daftarmu.');
    return { nama: o.nama, diterima: !!s.rowCount };
  });
  app.post('/api/teman/:id/terima', async (q) => {
    const r = await kolam.query('update teman set diterima = true where id = $1 and ke = $2 and not diterima', [Id.parse(q.params).id, aku(q).id]);
    if (!r.rowCount) throw new Galat(404, 'tidak_ada', 'Ajakan tidak ditemukan.');
    return { ok: true };
  });
  app.delete('/api/teman/:id', async (q) => {
    const p = aku(q);
    const { rows: [t] } = await kolam.query('delete from teman where id = $1 and (dari = $2 or ke = $2) returning dari, ke', [Id.parse(q.params).id, p.id]);
    if (t) await kolam.query(`update tukar set status = 'batal', selesai = now() where status = 'menunggu' and dari in ($1, $2) and ke in ($1, $2)`, [t.dari, t.ke]);
    return { ok: true };
  });
  app.get('/api/pemain/:id/kartu', async (q) => {
    const p = aku(q);
    const { id } = Id.parse(q.params);
    const { rows: [t] } = await kolam.query(`select ${syaratTeman('$1::uuid', '$2::uuid')} ya`, [p.id, id]);
    if (!t.ya && id !== p.id) throw new Galat(403, 'bukan_teman', 'Garasinya hanya bisa dilihat teman.');
    const { rows } = await kolam.query(
      `select ${KARTU} from kartu k join model m on m.id = k.model_id where k.pemain_id = $2 and k.terverifikasi and k.dilepas is null and $1::uuid is not null
       order by k.kelangkaan desc, k.dibuat desc limit 200`, [p.id, id]);
    return { kartu: rows };
  });

  app.get('/api/tukar', async (q) => {
    const p = aku(q);
    const { rows } = await kolam.query(
      `select t.id, t.status, t.dibuat, t.dari = $1 "dariku", o.nama, o.avatar, t.kartu_dari "kartuDari", t.kartu_ke "kartuKe"
       from tukar t join pemain o on o.id = case when t.dari = $1 then t.ke else t.dari end
       where (t.dari = $1 or t.ke = $1) and (t.status = 'menunggu' or t.selesai > now() - interval '7 days') order by t.status = 'menunggu' desc, t.dibuat desc limit 50`, [p.id]);
    const ids = [...new Set(rows.flatMap((r) => [...r.kartuDari, ...r.kartuKe]))];
    const { rows: kartu } = await kolam.query(`select ${KARTU} from kartu k join model m on m.id = k.model_id where k.id = any($2::uuid[]) and $1::uuid is not null`, [p.id, ids]);
    const peta = new Map(kartu.map((k) => [k.id, k]));
    return { tukar: rows.map((r) => ({ ...r, kartuDari: r.kartuDari.map((i: string) => peta.get(i)).filter(Boolean), kartuKe: r.kartuKe.map((i: string) => peta.get(i)).filter(Boolean) })) };
  });
  const Kumpulan = z.array(z.uuid()).min(1, 'Pilih minimal 1 kartu dari tiap pihak.').max(3, 'Maksimal 3 kartu dari tiap pihak.').refine((a) => new Set(a).size === a.length, 'Kartu tidak boleh dobel.');
  app.post('/api/tukar', perPemain(10), async (q) => {
    const b = z.object({ ke: z.uuid(), kartuDari: Kumpulan, kartuKe: Kumpulan }).parse(q.body);
    return ajukanTukar(aku(q).id, b.ke, b.kartuDari, b.kartuKe);
  });
  app.post('/api/tukar/:id/terima', async (q) => { await terimaTukar(Id.parse(q.params).id, aku(q).id); return { ok: true }; });
  app.post('/api/tukar/:id/tutup', async (q) => { await tutupTukar(Id.parse(q.params).id, aku(q).id); return { ok: true }; });

  // ---------- Toko ----------
  app.post('/api/toko/scan', async (q) => {
    const p = aku(q);
    return transaksi(async (db) => {
      const b = await db.query('update pemain set koin = koin - $2 where id = $1 and koin >= $2', [p.id, JATAH.hargaBeli]);
      if (!b.rowCount) throw new Galat(409, 'koin_kurang', 'Koinmu belum cukup.');
      const hari = hariWib();
      if ((await jatahHari(db, p.id, hari)).beli >= JATAH.maksBeli) throw new Galat(409, 'batas_beli', `Maksimal beli ${JATAH.maksBeli} scan per hari.`);
      await db.query('insert into jatah (pemain_id, hari, beli) values ($1, $2, 1) on conflict (pemain_id, hari) do update set beli = jatah.beli + 1', [p.id, hari]);
      return { ok: true };
    });
  });
  app.post('/api/toko/bingkai', async (q) => {
    const p = aku(q);
    const { bingkai } = z.object({ bingkai: z.enum(Object.keys(BINGKAI) as [Bingkai, ...Bingkai[]]) }).parse(q.body);
    const r = await kolam.query('update pemain set koin = koin - $2, bingkai = array_append(bingkai, $3) where id = $1 and koin >= $2 and not ($3 = any(bingkai))', [p.id, BINGKAI[bingkai].harga, bingkai]);
    if (!r.rowCount) throw new Galat(409, 'koin_kurang', p.bingkai.includes(bingkai) ? 'Bingkai itu sudah kamu punya.' : 'Koinmu belum cukup.');
    return { ok: true };
  });

  // ---------- Laporan dan admin ----------
  app.post('/api/laporan', perPemain(5), async (q) => {
    const p = aku(q);
    const b = z.object({ pemainId: z.uuid().optional(), kartuId: z.uuid().optional(), alasan: z.enum(['nama', 'foto', 'curang', 'privasi']) })
      .refine((x) => x.pemainId || x.kartuId, 'Pilih yang dilaporkan.').parse(q.body);
    const r = await kolam.query(
      `insert into laporan (pelapor, sasaran_pemain, sasaran_kartu, alasan)
       select $1, coalesce($2::uuid, (select penemu_id from kartu where id = $3)), $3::uuid, $4
       where ($2::uuid is null or exists (select 1 from pemain where id = $2)) and ($3::uuid is null or exists (select 1 from kartu where id = $3))`,
      [p.id, b.pemainId ?? null, b.kartuId ?? null, b.alasan]);
    if (!r.rowCount) throw new Galat(404, 'tidak_ada', 'Yang dilaporkan tidak ditemukan.');
    return { ok: true };
  });

  await app.register(async (a) => {
    a.addHook('preHandler', async (q) => {
      const t = q.headers.authorization?.replace(/^Bearer /, '') ?? '';
      if (konfigurasi.adminToken.length < 24 || !samaRahasia(t, konfigurasi.adminToken)) throw new Galat(404, 'tidak_ada', 'Tidak ditemukan.');
    });
    a.get('/ringkasan', async () => ({
      pemain: (await kolam.query(`select count(*) total, count(*) filter (where hari_terakhir >= $1::date) aktif_7_hari from pemain`, [geserHari(hariWib(), -6)])).rows[0],
      ai: (await kolam.query('select * from pemakaian_ai order by hari desc limit 14')).rows,
      seringDikoreksi: (await kolam.query(
        `select s.hasil->'calon'->0->>'merek' merek_ai, s.hasil->'calon'->0->>'model' model_ai, k.model_id pilihan_pemain, count(*) jumlah
         from kartu k join scan s on s.id = k.scan_id where k.dikoreksi group by 1, 2, 3 order by 4 desc limit 50`)).rows,
      modelBaruDariAi: (await kolam.query(
        `select m.id, m.merek, m.model, m.golongan, m.kelangkaan, count(d.*) ditemukan from model m left join penemuan d on d.model_id = m.id
         where m.sumber = 'ai' and m.aktif group by m.id order by count(d.*) desc limit 100`)).rows,
    }));
    a.get('/laporan', async () => ({ laporan: (await kolam.query(
      `select l.*, p.nama sasaran_nama from laporan l left join pemain p on p.id = l.sasaran_pemain where l.status = 'baru' order by l.dibuat limit 100`)).rows }));
    a.post('/laporan/:id', async (q) => {
      const { id } = Id.parse(q.params);
      const { aksi } = z.object({ aksi: z.enum(['abaikan', 'ganti_nama', 'hapus_foto', 'blokir']) }).parse(q.body);
      return transaksi(async (db) => {
        const { rows: [l] } = await db.query(`update laporan set status = 'selesai' where id = $1 returning *`, [id]);
        if (!l) throw new Galat(404, 'tidak_ada', 'Laporan tidak ditemukan.');
        if (aksi === 'ganti_nama') await db.query('update pemain set nama = $2 where id = $1', [l.sasaran_pemain, `Pemain${kodeAcak(8)}`]);
        if (aksi === 'blokir') {
          await db.query('update pemain set diblokir = true where id = $1', [l.sasaran_pemain]);
          await db.query('delete from sesi where pemain_id = $1', [l.sasaran_pemain]);
        }
        if (aksi === 'hapus_foto' && l.sasaran_kartu)
          await db.query('delete from foto where id in (select unnest(array[foto_id, stiker_id]) from kartu where id = $1)', [l.sasaran_kartu]);
        return { ok: true };
      });
    });
    a.patch('/model/:id', async (q) => {
      const { id } = IdModel.parse(q.params);
      const b = z.object({ merek: z.string().min(1).max(30).optional(), model: z.string().min(1).max(40).optional(), kelangkaan: z.number().int().min(1).max(5).optional(), golongan: z.enum(DAFTAR_GOLONGAN as [string, ...string[]]).optional(), aktif: z.boolean().optional() }).parse(q.body);
      const r = await kolam.query(
        `update model set merek = coalesce($2, merek), model = coalesce($3, model), kelangkaan = coalesce($4, kelangkaan), golongan = coalesce($5, golongan), aktif = coalesce($6, aktif) where id = $1 and sumber = 'ai'`,
        [id, b.merek ?? null, b.model ?? null, b.kelangkaan ?? null, b.golongan ?? null, b.aktif ?? null]);
      if (!r.rowCount) throw new Galat(404, 'tidak_ada', 'Hanya model dari pengenalan yang bisa diubah di sini. Katalog bawaan diubah lewat kode.');
      return { ok: true };
    });
  }, { prefix: '/api/admin' });

  // ---------- Berkas web ----------
  const akar = fileURLToPath(new URL('../dist', import.meta.url));
  if (existsSync(akar)) {
    await app.register(statis, {
      root: akar, preCompressed: true, cacheControl: false,
      setHeaders: (r, jalur) => {
        const tetap = /[\\/](aset|vision)[\\/]/.test(jalur);
        r.header('cache-control', tetap ? 'public, max-age=31536000, immutable' : 'no-cache');
      },
    });
  }
  app.setNotFoundHandler((q, r) => {
    if (q.method === 'GET' && !q.url.startsWith('/api/') && !/\.[a-z0-9]+(\?|$)/i.test(q.url) && existsSync(akar)) return r.header('cache-control', 'no-cache').sendFile('index.html');
    return r.status(404).send({ kode: 'tidak_ada', pesan: 'Tidak ditemukan.' });
  });
  return app;
}
