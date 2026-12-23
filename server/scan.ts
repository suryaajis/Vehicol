import { BATAS_KECEPATAN_KMJ, JATAH, KELANGKAAN, MAKS_CATAT_SENDIRI_HARIAN, hariWib, hitungPoin, jarakM, kelangkaanKartu, lanjutBeruntun, selDari } from '../shared/aturan.ts';
import { idModel } from '../shared/katalog.ts';
import { kolam, transaksi, type Db } from './db.ts';
import { buatStiker, normalkan, sensorDanPotong, sidikGambar, terlaluPolos } from './gambar.ts';
import { konfigurasi } from './konfigurasi.ts';
import { GagalKenal, type CalonModel, type HasilKenal, type Pengenal } from './pengenal.ts';
import { Galat, beriHadiah, type Pemain } from './permainan.ts';

export interface Lokasi { lat: number; lng: number; kecepatan?: number | null | undefined }

export async function mulaiScan(p: Pemain, mode: 'otomatis' | 'sendiri', lokasi: Lokasi | null) {
  if (mode === 'otomatis' && konfigurasi.pengenal === 'mati')
    throw new Galat(409, 'pengenal_mati', 'Pengenalan otomatis belum aktif. Pakai catat sendiri dulu.');
  if (lokasi?.kecepatan && lokasi.kecepatan * 3.6 > BATAS_KECEPATAN_KMJ)
    throw new Galat(423, 'melaju', 'Kamu sedang melaju. Lanjutkan kalau sudah berhenti.');
  const hari = hariWib();
  if (lokasi) {
    const { rows: [akhir] } = await kolam.query(
      `select lat, lng, extract(epoch from now() - dibuat)::float detik from scan
       where pemain_id = $1 and lat is not null order by dibuat desc limit 1`, [p.id]);
    // Lebih cepat dari pesawat berarti lokasinya dipalsukan.
    if (akhir && jarakM(akhir, lokasi) > 20_000 && jarakM(akhir, lokasi) / Math.max(1, akhir.detik) > 280)
      throw new Galat(409, 'lokasi_melompat', 'Lokasimu berpindah terlalu jauh. Tunggu sebentar lalu coba lagi.');
  }
  if (mode === 'sendiri') {
    const { rows: [n] } = await kolam.query(
      `select count(*) n from scan where pemain_id = $1 and hari = $2 and mode = 'sendiri' and status in ('menunggu', 'disimpan')`, [p.id, hari]);
    if (n.n >= MAKS_CATAT_SENDIRI_HARIAN) throw new Galat(429, 'batas_catat', 'Catatan sendiri hari ini sudah penuh. Lanjut besok, ya.');
  }
  const { rows: [s] } = await kolam.query(
    'insert into scan (pemain_id, mode, hari, lat, lng, sel) values ($1, $2, $3, $4, $5, $6) returning id',
    [p.id, mode, hari, lokasi?.lat ?? null, lokasi?.lng ?? null, lokasi ? selDari(lokasi.lat, lokasi.lng) : null]);
  return { id: s.id as string };
}

async function ambilJatah(id: string, hari: string) {
  await transaksi(async (db) => {
    await db.query('insert into jatah (pemain_id, hari) values ($1, $2) on conflict do nothing', [id, hari]);
    const j = await db.query('update jatah set dipakai = dipakai + 1 where pemain_id = $1 and hari = $2 and dipakai < $3 + bonus + beli', [id, hari, JATAH.harian]);
    if (!j.rowCount) throw new Galat(429, 'jatah_habis', 'Scan otomatis hari ini habis. Kamu tetap bisa mencatat sendiri.');
    await db.query('insert into pemakaian_ai (hari) values ($1) on conflict do nothing', [hari]);
    const g = await db.query('update pemakaian_ai set jumlah = jumlah + 1 where hari = $1 and jumlah < $2', [hari, konfigurasi.batasAiGlobal]);
    if (!g.rowCount) throw new Galat(503, 'pengenal_penuh', 'Pengenalan otomatis sedang penuh hari ini. Kamu tetap bisa mencatat sendiri.');
  });
}

const PESAN_JENIS: Partial<Record<HasilKenal['jenis'], string>> = {
  layar_atau_cetakan: 'Ini kelihatannya foto dari layar atau cetakan. Cari kendaraan aslinya, yuk.',
  mainan_atau_gambar: 'Ini kelihatannya miniatur atau gambar. Yang masuk garasi harus kendaraan sungguhan.',
  bukan_kendaraan: 'Tidak ada kendaraan yang kelihatan jelas. Coba lebih dekat.',
};

export async function prosesFoto(p: Pemain, id: string, masuk: Buffer, pengenal: Pengenal) {
  const { rows: [s] } = await kolam.query(
    `update scan set status = 'diproses' where id = $1 and pemain_id = $2 and status = 'dibuka'
     and dibuat > now() - interval '3 minutes' returning mode, hari, sel`, [id, p.id]);
  if (!s) throw new Galat(409, 'scan_basi', 'Sesi kamera sudah lewat. Ambil foto lagi.');
  try {
    let g;
    try { g = await normalkan(masuk); } catch { throw new Galat(422, 'foto_rusak', 'Fotonya tidak terbaca. Coba ambil lagi.'); }
    if (g.lebar < 200 || g.tinggi < 200) throw new Galat(422, 'foto_kecil', 'Fotonya terlalu kecil.');
    if (await terlaluPolos(g.jpeg)) throw new Galat(422, 'foto_polos', 'Fotonya terlalu gelap atau polos. Coba lagi.');
    const sidik = await sidikGambar(g.jpeg);
    const kembar = await kolam.query(
      `select 1 from scan where sidik is not null and id <> $3 and status = 'disimpan' and (pemain_id = $1 or sel = $4)
       and bit_count(sidik # $2::bit(64)) <= 3 limit 1`, [p.id, sidik, id, s.sel]);
    if (kembar.rowCount) throw new Galat(409, 'foto_kembar', 'Foto ini sama dengan yang sudah pernah dipakai.');

    let hasil: HasilKenal | null = null;
    if (s.mode === 'otomatis') {
      await ambilJatah(p.id, s.hari);
      try {
        const r = await pengenal(g.jpeg, g.lebar, g.tinggi);
        hasil = r.hasil;
        await kolam.query('update pemakaian_ai set token_masuk = token_masuk + $2, token_keluar = token_keluar + $3 where hari = $1', [s.hari, r.pakai.masuk, r.pakai.keluar]);
      } catch (e) {
        await kolam.query('update jatah set dipakai = greatest(0, dipakai - 1) where pemain_id = $1 and hari = $2', [p.id, s.hari]);
        await kolam.query('update pemakaian_ai set gagal = gagal + 1 where hari = $1', [s.hari]);
        if (!(e instanceof GagalKenal)) throw e;
        if (e.sebab === 'ditolak') throw new Galat(422, 'foto_ditolak', 'Foto ini tidak bisa diproses. Coba sudut lain. Jatahmu tidak berkurang.');
        throw new Galat(503, 'pengenal_sibuk', 'Pengenalan otomatis sedang sibuk. Jatahmu tidak berkurang.');
      }
      if (!hasil.aman) throw new Galat(422, 'foto_tidak_pantas', 'Foto ini tidak bisa dipakai. Arahkan ke kendaraannya saja, ya.');
      const tolak = PESAN_JENIS[hasil.jenis];
      if (tolak) throw new Galat(422, hasil.jenis, tolak);
      if (!hasil.calon.length) throw new Galat(422, 'tidak_dikenal', 'Kendaraannya belum bisa dikenali. Coba dari depan atau belakang.');
    }
    const isi = await sensorDanPotong(g.jpeg, g.lebar, g.tinggi,
      hasil?.kotakKendaraan ?? { x1: 0, y1: 0, x2: g.lebar, y2: g.tinggi }, hasil?.kotakSensor ?? []);
    const { rows: [f] } = await kolam.query(`insert into foto (pemain_id, mime, isi) values ($1, 'image/webp', $2) returning id`, [p.id, isi]);
    await kolam.query(`update scan set status = 'menunggu', sidik = $2::bit(64), hasil = $3, foto_id = $4 where id = $1`,
      [id, sidik, hasil ? JSON.stringify(hasil) : null, f.id]);
    return { fotoId: f.id as string, hasil: hasil && await lihatHasil(p.id, hasil) };
  } catch (e) {
    await kolam.query(`update scan set status = 'gagal' where id = $1`, [id]);
    throw e;
  }
}

async function lihatHasil(pemainId: string, h: HasilKenal) {
  const tahunIni = new Date().getUTCFullYear();
  const ids = h.calon.map((c) => c.katalogId ?? idModel(c.merek, c.model));
  const { rows } = await kolam.query(
    `select m.id, m.kelangkaan, m.golongan, exists (select 1 from penemuan where pemain_id = $2 and model_id = m.id and terverifikasi) punya,
       exists (select 1 from incaran where pemain_id = $2 and model_id = m.id) incaran from model m where m.id = any($1)`, [ids, pemainId]);
  return {
    calon: h.calon.map((c, i) => {
      const m = rows.find((r) => r.id === ids[i]);
      return {
        merek: c.merek, model: c.model, golongan: m?.golongan ?? h.golongan, baru: !m?.punya, incaran: !!m?.incaran,
        kelangkaan: kelangkaanKartu(m?.kelangkaan ?? h.kelangkaanUsulan, h.tahunSampai, tahunIni),
      };
    }),
    keyakinan: h.keyakinan, golongan: h.golongan, generasi: h.generasi, tahunDari: h.tahunDari, tahunSampai: h.tahunSampai,
    warna: h.warna, kodePelat: h.kodePelat, lencana: h.lencana, mutu: h.mutu, spesifikasi: h.spesifikasi, catatan: h.catatan,
  };
}

async function pastikanModel(db: Db, c: CalonModel, h: HasilKenal) {
  if (c.katalogId) return c.katalogId;
  const id = idModel(c.merek, c.model);
  if (!id) throw new Galat(422, 'tidak_dikenal', 'Nama modelnya tidak terbaca.');
  await db.query(
    `insert into model (id, merek, model, golongan, kelangkaan, sumber, urut) values ($1, $2, $3, $4, $5, 'ai', 100000) on conflict (id) do nothing`,
    [id, c.merek, c.model, h.golongan, h.kelangkaanUsulan]);
  return id;
}

export interface Pilihan { calon?: number | undefined; modelId?: string | undefined; topeng?: Buffer | undefined }

export async function simpanScan(p: Pemain, id: string, pilih: Pilihan) {
  // Stiker dibuat di luar transaksi karena mengolah gambar makan waktu.
  const { rows: [awal] } = await kolam.query(
    `select s.status, f.isi from scan s left join foto f on f.id = s.foto_id where s.id = $1 and s.pemain_id = $2`, [id, p.id]);
  if (!awal) throw new Galat(404, 'tidak_ada', 'Scan tidak ditemukan.');
  let stiker: Buffer | null = null;
  if (pilih.topeng && awal.status === 'menunggu' && awal.isi) {
    try { stiker = await buatStiker(awal.isi, pilih.topeng); } catch { stiker = null; }
  }
  return transaksi(async (db) => {
    const { rows: [pm] } = await db.query<Pemain>('select * from pemain where id = $1 for update', [p.id]);
    const { rows: [s] } = await db.query('select * from scan where id = $1 and pemain_id = $2 for update', [id, p.id]);
    if (s.status === 'disimpan') {
      const { rows: [k] } = await db.query('select id, xp from kartu where scan_id = $1', [id]);
      if (k) return { kartuId: k.id as string, xp: k.xp as number, koin: 0, modelBaru: false, pelatBaru: false, incaran: false, levelBaru: null, beruntun: pm!.beruntun, ulang: true };
    }
    if (s.status !== 'menunggu') throw new Galat(409, 'scan_basi', 'Hasil scan ini sudah tidak berlaku.');
    const h = s.hasil as HasilKenal | null;
    const tahunIni = new Date().getUTCFullYear();

    let modelId: string, dikoreksi = false, terverifikasi = h !== null;
    if (h && pilih.calon !== undefined) {
      const c = h.calon[pilih.calon];
      if (!c) throw new Galat(400, 'pilihan_salah', 'Pilihan tidak dikenal.');
      modelId = await pastikanModel(db, c, h);
    } else if (pilih.modelId) {
      modelId = pilih.modelId;
      dikoreksi = h !== null;
    } else throw new Galat(400, 'pilihan_salah', 'Pilih dulu kendaraannya.');
    const { rows: [m] } = await db.query('select * from model where id = $1 and aktif', [modelId]);
    if (!m) throw new Galat(404, 'model_tidak_ada', 'Model itu tidak ada di katalog.');

    let dasar = m.kelangkaan as number;
    if (h && dikoreksi) {
      // Koreksi dihormati, tetapi tidak bisa dipakai menaikkan kelangkaan.
      const ids = h.calon.map((c) => c.katalogId ?? idModel(c.merek, c.model));
      const { rows } = await db.query('select max(kelangkaan) k from model where id = any($1)', [ids]);
      dasar = Math.min(dasar, Math.max(rows[0].k ?? 1, h.kelangkaanUsulan));
      if (m.golongan !== h.golongan) terverifikasi = false;
    }
    const kelangkaan = kelangkaanKartu(dasar, h?.tahunSampai ?? null, tahunIni);

    const { rows: [st] } = await db.query(
      `select (select count(*) from kartu where penemu_id = $1 and model_id = $2 and (dibuat at time zone 'Asia/Jakarta')::date = $3::date) kembar,
        exists (select 1 from kartu where penemu_id = $1 and model_id = $2 and sel = $4 and dibuat > now() - interval '7 days') tempat_sama,
        exists (select 1 from penemuan where pemain_id = $1 and model_id = $2 and (terverifikasi or not $5)) punya,
        exists (select 1 from incaran where pemain_id = $1 and model_id = $2) incaran`,
      [p.id, modelId, s.hari, s.sel, terverifikasi]);
    let pelatBaru = false;
    if (h?.kodePelat && terverifikasi)
      pelatBaru = !!(await db.query('insert into pelat (pemain_id, kode) values ($1, $2) on conflict do nothing', [p.id, h.kodePelat])).rowCount;
    const modelBaru = !st.punya;
    const xp = hitungPoin({
      kelangkaan, modelBaru, pelatBaru, incaran: st.incaran, mutu: h?.mutu ?? 1,
      kembarHariIni: st.tempat_sama ? Math.max(3, st.kembar) : st.kembar, terverifikasi,
    });
    const poinPapan = terverifikasi && s.lat !== null && !st.tempat_sama ? xp : 0;

    let stikerId: string | null = null;
    if (stiker) stikerId = (await db.query(`insert into foto (pemain_id, mime, isi) values ($1, 'image/webp', $2) returning id`, [p.id, stiker])).rows[0].id;
    const bulat = (n: number | null) => (n === null ? null : Math.round(n * 1000) / 1000);
    const { rows: [k] } = await db.query(
      `insert into kartu (pemain_id, penemu_id, scan_id, model_id, foto_id, stiker_id, kelangkaan, generasi, tahun_dari, tahun_sampai, warna,
         kode_pelat, lencana, mutu, spesifikasi, catatan, lat, lng, sel, xp, poin_papan, terverifikasi, dikoreksi)
       values ($1,$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22) returning id`,
      [p.id, id, modelId, s.foto_id, stikerId, kelangkaan, dikoreksi ? null : h?.generasi, h?.tahunDari, h?.tahunSampai, h?.warna,
        h?.kodePelat, h?.lencana ?? [], h?.mutu ?? 1, JSON.stringify(dikoreksi ? {} : h?.spesifikasi ?? {}), dikoreksi ? null : h?.catatan,
        bulat(s.lat), bulat(s.lng), s.sel, xp, poinPapan, terverifikasi, dikoreksi]);
    await db.query(
      `insert into penemuan (pemain_id, model_id, terverifikasi) values ($1, $2, $3)
       on conflict (pemain_id, model_id) do update set jumlah = penemuan.jumlah + 1, terverifikasi = penemuan.terverifikasi or excluded.terverifikasi`,
      [p.id, modelId, terverifikasi]);
    if (st.incaran && terverifikasi) await db.query('delete from incaran where pemain_id = $1 and model_id = $2', [p.id, modelId]);
    // Posisi tepat hanya dibutuhkan sebentar untuk pemeriksaan lompatan lokasi.
    await db.query(`update scan set status = 'disimpan', lat = $2, lng = $3 where id = $1`, [id, bulat(s.lat), bulat(s.lng)]);

    const b = lanjutBeruntun({ beruntun: pm!.beruntun, hariTerakhir: pm!.hari_terakhir, liburTerakhir: pm!.libur_terakhir }, hariWib());
    await db.query('update pemain set beruntun = $2, hari_terakhir = $3, libur_terakhir = $4, beruntun_terbaik = greatest(beruntun_terbaik, $2) where id = $1',
      [p.id, b.beruntun, b.hariTerakhir, b.liburTerakhir]);
    const koin = terverifikasi && !st.tempat_sama ? KELANGKAAN[kelangkaan - 1]!.koin : 0;
    const hd = await beriHadiah(db, p.id, xp, koin);
    return { kartuId: k.id as string, xp, koin: hd.koin, modelBaru, pelatBaru, incaran: st.incaran as boolean, levelBaru: hd.levelBaru, beruntun: b.beruntun, ulang: false };
  });
}
