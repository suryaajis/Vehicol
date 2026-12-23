import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import sharp from 'sharp';
import { Pemain, aplikasi, foto, jawaban, kolam, siapkan } from './bantuan.ts';
import { GagalKenal } from '../server/pengenal.ts';
import { bersihkan } from '../server/permainan.ts';

let app: Awaited<ReturnType<typeof aplikasi>>['app'], kendali: Awaited<ReturnType<typeof aplikasi>>['kendali'];
before(async () => { await siapkan(); ({ app, kendali } = await aplikasi()); });
after(async () => { await app.close(); await kolam.end(); });
const setel = (u: Parameters<typeof jawaban>[0] = {}) => { kendali.jawab = jawaban(u); kendali.galat = null; };

test('akun: tamu, nama unik, amankan, masuk, pulihkan', async () => {
  const a = await Pemain.baru(app, 'Budi_1');
  assert.equal((await new Pemain(app).minta('POST', '/api/mulai', { nama: 'budi_1', dewasa: true })).status, 409);
  assert.equal((await new Pemain(app).minta('POST', '/api/mulai', { nama: 'Bocah', dewasa: false })).status, 400);
  assert.equal((await new Pemain(app).minta('POST', '/api/mulai', { nama: '4dm1n', dewasa: true })).status, 422);
  const { data } = await a.minta('POST', '/api/amankan', { sandi: 'rahasia-panjang' });
  assert.match(data.kodePemulihan, /^\w{5}-\w{5}-\w{5}$/);
  const b = new Pemain(app);
  assert.equal((await b.minta('POST', '/api/masuk', { nama: 'BUDI_1', sandi: 'salah' })).status, 401);
  assert.equal((await b.minta('POST', '/api/masuk', { nama: 'BUDI_1', sandi: 'rahasia-panjang' })).status, 200);
  assert.equal((await b.minta('GET', '/api/saya')).data.id, a.id);
  assert.equal((await a.minta('POST', '/api/amankan', { sandi: 'ganti-diam-diam' })).status, 403);
  const c = new Pemain(app);
  assert.equal((await c.minta('POST', '/api/pulihkan', { nama: 'Budi_1', kode: data.kodePemulihan.toLowerCase(), sandi: 'baru-sekali-ini' })).status, 200);
  assert.equal((await b.minta('GET', '/api/saya')).status, 401, 'sesi lama harus putus');
  const { rows } = await kolam.query('select sandi_hash from pemain where id = $1', [a.id]);
  assert.ok(!rows[0].sandi_hash.includes('baru'));
});

test('CSRF: tanpa kepala khusus ditolak, dan API butuh masuk', async () => {
  const r = await app.inject({ method: 'POST', url: '/api/keluar' });
  assert.equal(r.statusCode, 403);
  assert.equal((await new Pemain(app).minta('GET', '/api/kartu')).status, 401);
});

test('scan: foto jadi kartu, jatah berkurang, pelat disensor, EXIF hilang', async () => {
  setel();
  const p = await Pemain.baru(app, 'Scanner');
  const asli = await foto();
  const s = await p.scan({ isi: await sharp(asli).withExif({ IFD3: { GPSLatitude: '6/1 12/1 0/1' } }).jpeg().toBuffer() });
  assert.equal(s.status, 200);
  assert.equal(s.data.hasil.calon[0].model, 'Avanza');
  assert.equal(s.data.hasil.calon[0].baru, true);
  const gambar = (await p.minta('GET', `/api/foto/${s.data.fotoId}`)).mentah;
  assert.equal(gambar.headers['content-type'], 'image/webp');
  const meta = await sharp(gambar.rawPayload).metadata();
  assert.equal(meta.exif, undefined);

  const h = (await p.minta('POST', `/api/scan/${s.id}/simpan`, { calon: 0 })).data;
  assert.equal(h.xp, 90);
  assert.equal(h.modelBaru, true);
  assert.equal(h.pelatBaru, true);
  assert.equal(h.koin, 5);
  const ulang = (await p.minta('POST', `/api/scan/${s.id}/simpan`, { calon: 0 })).data;
  assert.equal(ulang.kartuId, h.kartuId, 'kirim ulang tidak membuat kartu kedua');
  assert.equal(ulang.ulang, true);
  const saya = (await p.minta('GET', '/api/saya')).data;
  assert.deepEqual([saya.jatah.sisa, saya.kartu, saya.model, saya.pelat, saya.beruntun, saya.taksiran], [9, 1, 1, 1, 1, 115]);
  const k = (await p.minta('GET', `/api/kartu/${h.kartuId}`)).data;
  assert.equal(k.kodePelat, 'B');
  assert.equal(k.lat, -6.2);
});

test('sensor benar-benar menghapus detail di kotak pelat', async () => {
  const { sensorDanPotong } = await import('../server/gambar.ts');
  const garis = Buffer.alloc(600 * 400 * 3);
  for (let y = 0; y < 400; y++) for (let x = 0; x < 600; x++) garis.fill(Math.floor(x / 4) % 2 ? 255 : 0, (y * 600 + x) * 3, (y * 600 + x) * 3 + 3);
  const jpeg = await sharp(garis, { raw: { width: 600, height: 400, channels: 3 } }).jpeg({ quality: 95 }).toBuffer();
  const jadi = await sensorDanPotong(jpeg, 600, 400, { x1: 0, y1: 0, x2: 600, y2: 400 }, [{ x1: 200, y1: 200, x2: 320, y2: 240 }]);
  const beda = async (l: number, t: number) => (await sharp(await sharp(jadi).extract({ left: l, top: t, width: 100, height: 30 }).png().toBuffer()).greyscale().stats()).channels[0]!.stdev;
  assert.ok((await beda(210, 205)) < 25, 'kotak pelat harus rata');
  assert.ok((await beda(400, 50)) > 60, 'di luar kotak tetap tajam');
});

test('layar, mainan, dan foto polos ditolak; gangguan AI mengembalikan jatah', async () => {
  const p = await Pemain.baru(app, 'Penipu');
  setel({ jenis_gambar: 'layar_atau_cetakan' });
  assert.equal((await p.scan()).data.kode, 'layar_atau_cetakan');
  setel({ aman: false });
  assert.equal((await p.scan()).data.kode, 'foto_tidak_pantas');
  const sebelum = (await p.minta('GET', '/api/saya')).data.jatah.sisa;
  assert.equal(sebelum, 8);
  const n = kendali.dipanggil;
  const hitam = await sharp({ create: { width: 600, height: 400, channels: 3, background: '#050505' } }).jpeg().toBuffer();
  assert.equal((await p.scan({ isi: hitam })).data.kode, 'foto_polos');
  assert.equal((await p.scan({ isi: Buffer.from('bukan gambar') })).data.kode, 'foto_rusak');
  assert.equal(kendali.dipanggil, n, 'foto buruk tidak boleh memanggil AI');
  kendali.galat = new GagalKenal('sibuk', 'x');
  assert.equal((await p.scan()).status, 503);
  assert.equal((await p.minta('GET', '/api/saya')).data.jatah.sisa, 8);
  setel();
});

test('foto yang sama tidak bisa dipakai dua kali', async () => {
  setel();
  const p = await Pemain.baru(app, 'Pengulang');
  const isi = await foto();
  await p.dapat({ isi });
  assert.equal((await p.scan({ isi: await sharp(isi).jpeg({ quality: 60 }).toBuffer() })).data.kode, 'foto_kembar');
});

test('jatah habis tetap bisa mencatat sendiri, dan jatah tidak bocor saat balapan', async () => {
  setel();
  const p = await Pemain.baru(app, 'Rajin');
  await kolam.query('insert into jatah (pemain_id, hari, dipakai) values ($1, $2, 8)', [p.id, new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10)]);
  const hasil = await Promise.all(Array.from({ length: 5 }, () => p.scan()));
  assert.equal(hasil.filter((h) => h.status === 200).length, 2);
  assert.ok(hasil.filter((h) => h.status !== 200).every((h) => h.data.kode === 'jatah_habis'));
  const c = await p.dapat({ mode: 'sendiri' }, { modelId: 'honda-beat' });
  assert.equal(c.xp, 30);
  assert.equal(c.koin, 0);
  const k = (await p.minta('GET', `/api/kartu/${c.kartuId}`)).data;
  assert.equal(k.terverifikasi, false);
});

test('koreksi: dihormati, tapi tidak bisa menaikkan kelangkaan atau golongan', async () => {
  setel();
  const p = await Pemain.baru(app, 'Korektor');
  const a = await p.dapat({}, { modelId: 'toyota-kijang-buaya' });
  const ka = (await p.minta('GET', `/api/kartu/${a.kartuId}`)).data;
  assert.deepEqual([ka.kelangkaan, ka.terverifikasi, ka.dikoreksi], [1, true, true]);
  const b = await p.dapat({}, { modelId: 'ferrari-semua-model' });
  const kb = (await p.minta('GET', `/api/kartu/${b.kartuId}`)).data;
  assert.deepEqual([kb.kelangkaan, kb.terverifikasi], [1, false]);
});

test('model di luar katalog masuk katalog sekali, dan kendaraan tua naik tingkat', async () => {
  setel({ utama: { katalog_id: null, merek: 'Peugeot', model: '504' }, alternatif: [], golongan: 'sedan', kelangkaan_usulan: 3, tahun_dari: 1968, tahun_sampai: 1983 });
  const p = await Pemain.baru(app, 'Kolektor');
  const a = await p.dapat();
  const k = (await p.minta('GET', `/api/kartu/${a.kartuId}`)).data;
  assert.deepEqual([k.modelId, k.kelangkaan], ['peugeot-504', 4]);
  assert.ok(k.lencana.includes('klasik'));
  setel({ utama: { katalog_id: 'ngawur', merek: 'Peugeot', model: '504' }, alternatif: [], golongan: 'sedan', kelangkaan_usulan: 5 });
  await p.dapat();
  const { rows } = await kolam.query(`select kelangkaan, sumber from model where id = 'peugeot-504'`);
  assert.deepEqual(rows, [{ kelangkaan: 3, sumber: 'ai' }]);
  assert.ok((await p.minta('GET', '/api/katalog')).data.model.some((m: any) => m.id === 'peugeot-504'));
  const lain = await Pemain.baru(app, 'OrangLain');
  assert.ok(!(await lain.minta('GET', '/api/katalog')).data.model.some((m: any) => m.id === 'peugeot-504'));
});

test('melaju dan lokasi melompat ditolak', async () => {
  setel();
  const p = await Pemain.baru(app, 'Pelari');
  assert.equal((await p.scan({ lokasi: { lat: -6.2, lng: 106.8, kecepatan: 9 } })).status, 423);
  await p.dapat({ lokasi: { lat: -6.2, lng: 106.8 } });
  assert.equal((await p.scan({ lokasi: { lat: -8.65, lng: 115.2 } })).data.kode, 'lokasi_melompat');
});

test('klasemen: hanya temuan terverifikasi dengan lokasi, kendaraan parkir tidak bisa diperah', async () => {
  setel({ utama: { katalog_id: 'nissan-gt-r', merek: 'Nissan', model: 'GT-R' }, golongan: 'sport', kelangkaan_usulan: 5 });
  const p = await Pemain.baru(app, 'Juara');
  const di = { lat: -7.25, lng: 112.75 };
  const a = await p.dapat({ lokasi: di });
  const b = await p.dapat({ lokasi: di });
  assert.ok(a.xp >= 450);
  assert.equal(b.xp, 40);
  await p.dapat({ lokasi: null });
  const baris = (await p.minta('GET', '/api/papan?lingkup=nasional')).data.baris;
  assert.equal(baris[0].nama, 'Juara');
  assert.equal(baris[0].poin, a.xp);
  const dekat = (await p.minta('GET', `/api/papan?lingkup=sekitar&lat=-7.25&lng=112.75`)).data.baris;
  assert.deepEqual(dekat.map((x: any) => x.nama), ['Juara']);
  assert.equal((await p.minta('GET', '/api/papan?lingkup=sekitar')).status, 400);
  await p.minta('PATCH', '/api/saya', { sembunyiPapan: true });
  const o = await Pemain.baru(app, 'Penonton');
  assert.ok(!(await o.minta('GET', '/api/papan')).data.baris.some((x: any) => x.nama === 'Juara'));
});

test('podium bulan lalu disegel dan tidak berubah', async () => {
  setel();
  const p = await Pemain.baru(app, 'JuaraLama');
  const a = await p.dapat();
  await kolam.query(`update kartu set dibuat = date_trunc('month', now() at time zone 'Asia/Jakarta') - interval '3 days', poin_papan = 999 where id = $1`, [a.kartuId]);
  await kolam.query('delete from podium');
  const s = (await p.minta('GET', '/api/papan')).data.podium;
  assert.deepEqual(s.juara, [{ peringkat: 1, nama: 'JuaraLama', poin: 999 }]);
  await kolam.query('update kartu set poin_papan = 1 where id = $1', [a.kartuId]);
  assert.equal((await p.minta('GET', '/api/papan')).data.podium.juara[0].poin, 999);
});

test('Pos Ngetem: buka besoknya, tersembunyi sebelum ramai, sekali sehari', async () => {
  setel();
  const di = { lat: -6.9, lng: 107.6 };
  const [a, b, c] = [await Pemain.baru(app, 'PosA'), await Pemain.baru(app, 'PosB'), await Pemain.baru(app, 'PosC')];
  await a.dapat({ lokasi: di });
  const peta = async (p: Pemain) => (await p.minta('GET', '/api/peta?lat=-6.9&lng=107.6')).data.pos;
  assert.equal((await peta(a)).length, 0);
  await kolam.query(`update kartu set dibuat = dibuat - interval '1 day' where pemain_id = $1`, [a.id]);
  assert.equal((await peta(a)).length, 1);
  assert.equal((await peta(b)).length, 0, 'temuan satu orang tidak boleh terlihat orang lain');
  await b.dapat({ lokasi: di }); await c.dapat({ lokasi: di });
  await kolam.query(`update kartu set dibuat = dibuat - interval '1 day' where pemain_id in ($1, $2)`, [b.id, c.id]);
  const d = await Pemain.baru(app, 'PosD');
  const [pos] = await peta(d);
  assert.equal(pos.ramai, true);
  const titik = { lat: pos.lat, lng: pos.lng };
  assert.equal((await d.minta('POST', '/api/pos', { sel: pos.sel, lokasi: { lat: pos.lat + 0.01, lng: pos.lng } })).data.kode, 'terlalu_jauh');
  const dua = await Promise.all([1, 2].map(() => d.minta('POST', '/api/pos', { sel: pos.sel, lokasi: titik })));
  assert.deepEqual(dua.map((x) => x.status).sort(), [200, 409]);
  assert.equal((await d.minta('GET', '/api/saya')).data.jatah.sisa, 11);
});

test('misi: hadiah hanya sekali walau diklaim bersamaan', async () => {
  setel();
  const p = await Pemain.baru(app, 'Pemisi');
  const g = [['toyota-avanza', 'mpv'], ['honda-beat', 'matik'], ['bus-transjakarta', 'bus'], ['honda-civic', 'sedan'], ['yamaha-vixion', 'motor_sport']] as const;
  for (const [i, [id, gol]] of g.entries()) {
    setel({ utama: { katalog_id: id, merek: 'x', model: 'x' }, golongan: gol, mutu_foto: 3, kode_pelat: ['B', 'D', 'F', 'L', 'N'][i]! });
    await p.dapat();
  }
  const d = (await p.minta('GET', '/api/misi')).data;
  assert.equal(d.harian.length, 3);
  const m = d.harian.find((x: any) => x.selesai);
  assert.ok(m);
  const r = await Promise.all([1, 2, 3].map(() => p.minta('POST', `/api/misi/${m.id}/klaim`)));
  assert.equal(r.filter((x) => x.status === 200).length, 1);
  assert.equal((await p.minta('POST', '/api/misi/p_temuan20/klaim')).data.kode, 'belum_selesai');
});

async function berteman(a: Pemain, b: Pemain) {
  const kode = (await b.minta('GET', '/api/saya')).data.kodeTeman;
  assert.equal((await a.minta('POST', '/api/teman', { kode })).status, 200);
  const t = (await b.minta('GET', '/api/teman')).data.teman[0];
  assert.equal((await a.minta('POST', `/api/teman/${t.id}/terima`)).status, 404, 'pengajak tidak bisa menerima sendiri');
  assert.equal((await b.minta('POST', `/api/teman/${t.id}/terima`)).status, 200);
}

test('tukar: hanya teman, atomik, dan foto ikut izin baru', async () => {
  const [a, b, x] = [await Pemain.baru(app, 'TukarA'), await Pemain.baru(app, 'TukarB'), await Pemain.baru(app, 'TukarX')];
  setel();
  const ka = (await a.dapat()).kartuId;
  setel({ utama: { katalog_id: 'honda-beat', merek: 'Honda', model: 'BeAT' }, golongan: 'matik' });
  const kb = (await b.dapat()).kartuId;
  const sendiri = (await a.dapat({ mode: 'sendiri' }, { modelId: 'bemo-bemo' })).kartuId;
  const fotoB = (await b.minta('GET', `/api/kartu/${kb}`)).data.fotoId;
  assert.equal((await a.minta('POST', '/api/tukar', { ke: b.id, kartuDari: [ka], kartuKe: [kb] })).data.kode, 'bukan_teman');
  assert.equal((await a.minta('GET', `/api/foto/${fotoB}`)).status, 404);
  await berteman(a, b);
  assert.equal((await a.minta('GET', `/api/foto/${fotoB}`)).status, 200);
  assert.equal((await x.minta('GET', `/api/foto/${fotoB}`)).status, 404);
  const fs = (await a.minta('GET', `/api/kartu/${sendiri}`)).data.fotoId;
  assert.equal((await b.minta('GET', `/api/foto/${fs}`)).status, 404, 'foto catatan sendiri belum disensor, jadi tetap pribadi');
  assert.equal((await a.minta('POST', '/api/tukar', { ke: b.id, kartuDari: [sendiri], kartuKe: [kb] })).data.kode, 'kartu_berubah');
  const t1 = (await a.minta('POST', '/api/tukar', { ke: b.id, kartuDari: [ka], kartuKe: [kb] })).data.id;
  const t2 = (await a.minta('POST', '/api/tukar', { ke: b.id, kartuDari: [ka], kartuKe: [kb] })).data.id;
  assert.equal((await a.minta('POST', `/api/tukar/${t1}/terima`)).status, 404);
  const r = await Promise.all([t1, t2].map((t) => b.minta('POST', `/api/tukar/${t}/terima`)));
  assert.deepEqual(r.map((y) => y.status).sort(), [200, 409]);
  const punyaA = (await a.minta('GET', '/api/kartu')).data.kartu.map((k: any) => k.id);
  assert.ok(punyaA.includes(kb) && !punyaA.includes(ka));
  const d = (await a.minta('GET', `/api/kartu/${kb}`)).data;
  assert.equal(d.lat, null, 'lokasi temuan orang lain tidak ikut berpindah');
  assert.equal((await b.minta('POST', `/api/tukar/${t2}/tutup`)).data.kode, 'sudah_selesai');
});

test('kartu: favorit tidak bisa dilepas, bingkai harus dibeli, koin tidak bisa minus', async () => {
  setel();
  const p = await Pemain.baru(app, 'Belanja');
  const { kartuId } = await p.dapat();
  await p.minta('PATCH', `/api/kartu/${kartuId}`, { favorit: true });
  assert.equal((await p.minta('DELETE', `/api/kartu/${kartuId}`)).status, 409);
  assert.equal((await p.minta('PATCH', `/api/kartu/${kartuId}`, { bingkai: 'aspal' })).status, 403);
  await kolam.query('update pemain set koin = 250 where id = $1', [p.id]);
  const r = await Promise.all([1, 2, 3].map(() => p.minta('POST', '/api/toko/scan')));
  assert.equal(r.filter((x) => x.status === 200).length, 2);
  assert.equal((await p.minta('POST', '/api/toko/bingkai', { bingkai: 'aspal' })).data.kode, 'koin_kurang');
  await kolam.query('update pemain set koin = 400 where id = $1', [p.id]);
  await p.minta('POST', '/api/toko/bingkai', { bingkai: 'aspal' });
  assert.equal((await p.minta('PATCH', `/api/kartu/${kartuId}`, { bingkai: 'aspal' })).status, 200);
  await p.minta('PATCH', `/api/kartu/${kartuId}`, { favorit: false });
  assert.equal((await p.minta('DELETE', `/api/kartu/${kartuId}`)).status, 200);
  assert.equal((await p.minta('GET', '/api/kartu')).data.kartu.length, 0);
});

test('incaran: maksimal 5 dan hilang saat ketemu', async () => {
  setel();
  const p = await Pemain.baru(app, 'Pengincar');
  for (const id of ['toyota-avanza', 'bemo-bemo', 'honda-beat', 'yamaha-nmax', 'honda-brio']) assert.equal((await p.minta('PUT', `/api/incaran/${id}`)).status, 200);
  assert.equal((await p.minta('PUT', '/api/incaran/honda-jazz')).data.kode, 'incaran_penuh');
  assert.equal((await p.dapat()).incaran, true);
  assert.equal((await p.minta('PUT', '/api/incaran/honda-jazz')).status, 200);
});

test('ekspor dan hapus akun: data dan foto hilang, sandi tidak ikut terekspor', async () => {
  setel();
  const p = await Pemain.baru(app, 'Pamit');
  await p.minta('POST', '/api/amankan', { sandi: 'rahasia-panjang' });
  await p.dapat();
  const e = await p.minta('GET', '/api/ekspor');
  assert.equal(e.data.kartu.length, 1);
  assert.ok(!JSON.stringify(e.data).includes('_hash'));
  assert.equal((await p.minta('DELETE', '/api/akun', { nama: 'salah' })).status, 400);
  assert.equal((await p.minta('DELETE', '/api/akun', { nama: 'Pamit' })).status, 200);
  for (const t of ['kartu', 'foto', 'scan', 'penemuan']) assert.equal((await kolam.query(`select count(*) n from ${t} where pemain_id = $1`, [p.id])).rows[0].n, 0, t);
  assert.equal((await p.minta('GET', '/api/saya')).status, 401);
});

test('admin: tertutup tanpa token, bisa menindak laporan', async () => {
  setel();
  const [a, b] = [await Pemain.baru(app, 'Pelapor'), await Pemain.baru(app, 'NamaJelek')];
  assert.equal((await a.minta('POST', '/api/laporan', { pemainId: b.id, alasan: 'nama' })).status, 200);
  assert.equal((await a.minta('GET', '/api/admin/laporan')).status, 404);
  const h = { authorization: 'Bearer token-admin-khusus-tes-0123456789' };
  const l = (await a.minta('GET', '/api/admin/laporan', undefined, h)).data.laporan;
  const x = l.find((y: any) => y.sasaran_nama === 'NamaJelek');
  assert.equal((await a.minta('POST', `/api/admin/laporan/${x.id}`, { aksi: 'blokir' }, h)).status, 200);
  assert.equal((await b.minta('GET', '/api/saya')).status, 401);
  assert.equal((await a.minta('GET', '/api/admin/ringkasan', undefined, h)).status, 200);
});

test('stiker dibuat dari topeng, dan pembersihan membuang foto yatim', async () => {
  setel();
  const p = await Pemain.baru(app, 'Stikerku');
  const topeng = await sharp({ create: { width: 200, height: 130, channels: 3, background: '#000' } })
    .composite([{ input: Buffer.from('<svg width="200" height="130"><ellipse cx="100" cy="65" rx="80" ry="45" fill="#fff"/></svg>') }]).png().toBuffer();
  const { kartuId } = await p.dapat({}, { calon: 0, topeng: topeng.toString('base64') });
  const k = (await p.minta('GET', `/api/kartu/${kartuId}`)).data;
  assert.ok(k.stikerId);
  const s = sharp((await p.minta('GET', `/api/foto/${k.stikerId}`)).mentah.rawPayload);
  assert.equal((await s.metadata()).hasAlpha, true);
  const { data, info } = await s.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.equal(data[3], 0, 'sudut stiker transparan');
  assert.equal(data[(Math.floor(info.height / 2) * info.width + Math.floor(info.width / 2)) * 4 + 3], 255);
  await p.scan();
  await kolam.query(`update foto set dibuat = now() - interval '3 hours'; `);
  await kolam.query(`update scan set dibuat = now() - interval '3 hours'`);
  await bersihkan();
  assert.equal((await kolam.query('select count(*) n from foto where pemain_id = $1', [p.id])).rows[0].n, 2);
});
