/**
 * Menjalankan aplikasi hasil build di Chromium ukuran ponsel, dari daftar sampai tukar kartu.
 * Butuh: npm run build, Postgres kosong di DATABASE_URL_UJI, dan paket playwright.
 * FOTO_UJI=/jalur/foto.jpg memakai foto sungguhan sebagai isi kamera, supaya pemotongan stiker ikut teruji.
 * PETA_ASLI=1 memuat peta dari internet, bukan tiruan.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import pg from 'pg';
import sharp from 'sharp';

const { chromium } = createRequire(import.meta.url)('playwright') as any;
const DB = process.env.DATABASE_URL_UJI ?? 'postgres://vehicol:vehicol@localhost:5432/vehicol_uji';
const PORT = 3111, ALAMAT = `http://localhost:${PORT}`, HASIL = new URL('./hasil/', import.meta.url).pathname;
await mkdir(HASIL, { recursive: true });

const k = new pg.Client({ connectionString: DB });
await k.connect();
await k.query('drop schema public cascade; create schema public');
await k.end();

const asal = process.env.FOTO_UJI ? await readFile(process.env.FOTO_UJI) : Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="810" height="1080"><rect width="810" height="1080" fill="#9db7c4"/><rect y="720" width="810" height="360" fill="#444"/>${Array.from({ length: 200 }, (_, i) => `<rect x="${(i * 97) % 810}" y="${(i * 53) % 700}" width="60" height="34" fill="hsl(${i * 37 % 360} 40% 55%)"/>`).join('')}<rect x="130" y="440" width="550" height="280" rx="40" fill="#d93a14"/><circle cx="240" cy="720" r="60"/><circle cx="560" cy="720" r="60"/></svg>`);
await writeFile(`${HASIL}kamera.mjpeg`, await sharp(asal).resize(810, 1080, { fit: 'cover' }).jpeg({ quality: 92 }).toBuffer());

const server = spawn(process.execPath, ['server/index.ts'], { stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, PORT: String(PORT), DATABASE_URL: DB, PENGENAL: 'demo', NODE_ENV: 'development' } });
let log = '';
server.stdout.on('data', (d) => { log += d; });
for (let i = 0; i < 60 && !(await fetch(`${ALAMAT}/sehat`).then((r) => r.ok).catch(() => false)); i++) await new Promise((r) => setTimeout(r, 250));

const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${HASIL}kamera.mjpeg`] });
const galat: string[] = [];
async function pemain(nama: string, opsi: object = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'id-ID', timezoneId: 'Asia/Jakarta', permissions: ['camera', 'geolocation'], geolocation: { latitude: -6.2003, longitude: 106.8171, accuracy: 12 }, serviceWorkers: 'block', ...opsi });
  // Peta diganti gaya kecil supaya tes tidak bergantung pada jaringan luar.
  if (!process.env.PETA_ASLI) await ctx.route(/openfreemap/, (r: any) => r.fulfill({ json: { version: 8, sources: {}, layers: [{ id: 'l', type: 'background', paint: { 'background-color': '#dde8dd' } }] } }));
  const h = await ctx.newPage();
  h.on('console', (m: any) => { if (m.type() === 'error') galat.push(`${nama}: ${m.text()} ${m.location().url}`); });
  h.on('pageerror', (e: Error) => galat.push(`${nama}: ${e.message}`));
  h.setDefaultTimeout(20_000);
  await h.goto(ALAMAT);
  await h.getByLabel('Nama pemain').fill(nama);
  await h.getByRole('checkbox').check();
  await h.screenshot({ path: `${HASIL}${nama}-masuk.png` });
  await h.getByRole('button', { name: 'Mulai main' }).click();
  await h.getByRole('navigation').waitFor();
  return { h, ctx, potret: async (n: string, penuh = false) => { await h.waitForFunction(() => !document.querySelector('.memuat')); await h.screenshot({ path: `${HASIL}${nama}-${n}.png`, fullPage: penuh }); } };
}
const kamera = async (h: any) => { await h.getByRole('link', { name: 'Scan' }).click(); await h.waitForFunction(() => (document.querySelector('video')?.videoWidth ?? 0) > 0 && !(document.querySelector('.rana') as HTMLButtonElement)?.disabled); await h.waitForTimeout(500); };

try {
  const a = await pemain('Surya');
  const { h } = a;
  await h.getByRole('button', { name: 'Nyalakan lokasi' }).click();
  await h.locator('.aku').waitFor();
  assert.ok(await h.evaluate(() => document.querySelector('.maplibregl-canvas')!.clientHeight > innerHeight * 0.8), 'peta harus memenuhi layar');
  if (process.env.PETA_ASLI) { await h.waitForLoadState('networkidle'); await h.waitForTimeout(2000); assert.equal(await h.locator('.peta-info').count(), 0, 'peta asli gagal dimuat'); }
  await a.potret('peta-awal');

  await kamera(h);
  await a.potret('kamera');
  await h.getByRole('button', { name: 'Ambil foto' }).click();
  await h.getByRole('button', { name: 'Benar, simpan' }).waitFor();
  await a.potret('tebakan');
  await h.getByRole('button', { name: 'Benar, simpan' }).click();
  await h.getByRole('heading', { name: 'Baru di katalogmu' }).waitFor();
  await h.waitForTimeout(900);
  await a.potret('dapat');
  const stiker = await h.locator('.besar .stiker').count();
  if (process.env.FOTO_UJI) assert.equal(stiker, 1, 'stiker harus terpotong dari foto sungguhan');
  await h.getByRole('button', { name: 'Lihat kartu' }).click();
  await h.getByRole('button', { name: 'Bagikan' }).waitFor();
  await a.potret('kartu', true);
  const unduh = h.waitForEvent('download');
  await h.getByRole('button', { name: 'Bagikan' }).click();
  await (await unduh).saveAs(`${HASIL}bagikan.png`);
  await h.getByRole('button', { name: 'Bingkai' }).click();
  await h.waitForTimeout(200);
  await a.potret('bingkai');
  await h.keyboard.press('Escape');

  // Foto yang sama persis tidak boleh dihitung dua kali.
  await h.getByRole('button', { name: 'Kembali' }).click();
  await kamera(h);
  await h.getByRole('button', { name: 'Catat sendiri' }).click();
  await h.getByRole('button', { name: 'Ambil foto' }).click();
  await h.locator('.kamera-galat, .pilih-isi').first().waitFor();
  assert.ok(await h.locator('.kamera-galat').count(), 'foto kembar harus ditolak');
  await a.potret('foto-kembar');
  await h.getByRole('button', { name: 'Tutup kamera' }).click();

  for (const n of ['Garasi', 'Katalog', 'Klasemen']) {
    await h.getByRole('link', { name: n }).click();
    await h.getByRole('heading', { name: n, level: 1 }).waitFor();
    await h.waitForLoadState('networkidle');
    await a.potret(n.toLowerCase());
    assert.ok(await h.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${n} melebar ke samping`);
  }
  await h.getByRole('link', { name: 'Katalog' }).click();
  await h.locator('.dex .belum').first().click();
  await h.getByRole('button', { name: /incaran/ }).click();
  await h.getByRole('button', { name: 'Lepas dari incaran' }).waitFor();
  await a.potret('incaran');
  await h.getByRole('button', { name: 'Tutup' }).click();
  await h.getByRole('button', { name: /^Pelat/ }).click();
  await a.potret('pelat');

  await h.getByRole('link', { name: 'Peta' }).click();
  await h.locator('.aku').waitFor();
  await h.waitForTimeout(500);
  await a.potret('peta');
  await h.getByRole('button', { name: 'Misi' }).click();
  await h.getByRole('heading', { name: 'Pekan ini' }).waitFor();
  await a.potret('misi', true);
  await h.getByRole('button', { name: 'Kembali' }).click();
  await h.getByRole('button', { name: /Profil/ }).click();
  await h.getByRole('button', { name: 'Buat kata sandi' }).click();
  await h.getByLabel(/Kata sandi baru/).fill('rahasia-panjang');
  await h.getByRole('button', { name: 'Simpan', exact: true }).click();
  await h.getByText('Simpan kode ini').waitFor();
  await a.potret('pemulihan');
  await h.getByRole('button', { name: 'Sudah kusimpan' }).click();
  await a.potret('profil', true);

  // Pemain kedua memakai mode gelap, berteman, lalu menukar kartu.
  await writeFile(`${HASIL}kamera.mjpeg`, await sharp(asal).resize(810, 1080, { fit: 'cover' }).flop().modulate({ brightness: 0.8 }).jpeg({ quality: 92 }).toBuffer());
  const b = await pemain('Budi', { colorScheme: 'dark' });
  await kamera(b.h);
  await b.h.getByRole('button', { name: 'Ambil foto' }).click();
  await b.h.getByRole('button', { name: 'Bukan ini, cari sendiri' }).click();
  await b.h.getByLabel('Cari di katalog').fill('avanza');
  await b.potret('cari');
  await b.h.getByRole('button', { name: /Avanza/ }).first().waitFor();
  await b.h.getByRole('button', { name: 'Kembali ke tebakan' }).click();
  await b.h.getByRole('button', { name: 'Benar, simpan' }).click();
  await b.h.getByRole('button', { name: 'Cari lagi' }).waitFor();
  await b.h.waitForTimeout(900);
  await b.potret('dapat');
  const temuanBudi = (await b.h.locator('.besar h2').textContent())!;
  await b.h.getByRole('button', { name: 'Lihat kartu' }).click();

  await h.getByRole('button', { name: /Teman dan tukar/ }).click();
  const kode = (await h.locator('.kode').first().textContent())!;
  await b.h.goto(`${ALAMAT}/teman`);
  await b.h.getByLabel('Kode teman').fill(kode);
  await b.h.getByRole('button', { name: 'Tambah' }).click();
  await b.h.getByText('Menunggu diterima').waitFor();
  await h.reload();
  await h.getByRole('button', { name: 'Terima' }).click();
  await h.getByRole('button', { name: /^Budi Level/ }).click();
  await h.getByRole('button', { name: 'Ajak tukar' }).click();
  await h.locator('.kecil').first().click();
  await a.potret('tukar-mau');
  await h.getByRole('button', { name: /Lanjut/ }).click();
  await h.locator('.kecil').first().click();
  await h.getByRole('button', { name: /Kirim tawaran/ }).click();
  await h.getByText('Tawaranmu ke Budi').waitFor();
  await b.h.reload();
  await b.h.getByText('Tawaran dari Surya').waitFor();
  await b.potret('tawaran', true);
  await b.h.getByRole('button', { name: 'Terima' }).click();
  await b.h.getByText('Kartu sudah bertukar.').waitFor();
  await h.getByRole('link', { name: 'Garasi' }).click();
  await h.reload();
  await h.locator('.kecil', { hasText: temuanBudi }).waitFor();
  for (const n of ['Garasi', 'Katalog', 'Klasemen']) { await b.h.getByRole('link', { name: n }).click(); await b.h.waitForLoadState('networkidle'); await b.potret(n.toLowerCase()); }

  // Bergerak cepat mengunci layar, dan membuka lagi setelah berhenti.
  for (let i = 1; i <= 6; i++) { await a.ctx.setGeolocation({ latitude: -6.2003 + i * 0.0009, longitude: 106.8171, accuracy: 8 }); await h.waitForTimeout(1700); if (i === 1) { await h.getByRole('link', { name: 'Peta' }).click(); await h.getByRole('button', { name: 'Nyalakan lokasi' }).click().catch(() => {}); } }
  await h.getByText('Lagi di jalan').waitFor();
  await a.potret('melaju');

  await h.setViewportSize({ width: 1280, height: 800 });
  await h.goto(`${ALAMAT}/katalog`);
  await h.locator('.dex').waitFor();
  await a.potret('desktop');
  await h.goto(`${ALAMAT}/privasi`);
  await a.potret('privasi', true);

  await b.h.goto(`${ALAMAT}/profil`);
  await b.h.getByRole('button', { name: 'Hapus akun' }).click();
  await b.h.getByLabel(/Ketik/).fill('Budi');
  await b.h.getByRole('button', { name: 'Hapus permanen' }).click();
  await b.h.getByRole('button', { name: 'Mulai main' }).waitFor();

  // Yang memang diharapkan: 401 sebelum masuk, foto kembar, dan catatan mulai MediaPipe.
  const janggal = galat.filter((g) => !/status of (401|409|422)|XNNPACK/.test(g));
  assert.deepEqual(janggal, []);
  console.log(`Alur lengkap berhasil. Stiker terpotong: ${stiker ? 'ya' : 'tidak'}. Tangkapan layar di ${HASIL}`);
} catch (e) {
  for (const [i, c] of browser.contexts().entries()) for (const g of c.pages()) await g.screenshot({ path: `${HASIL}gagal-${i}.png` }).catch(() => {});
  console.error('Galat halaman:', galat, '\nLog server:', log.slice(-1500));
  throw e;
} finally {
  await browser.close();
  server.kill();
}
