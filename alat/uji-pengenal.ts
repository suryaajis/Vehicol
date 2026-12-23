/**
 * Mengukur pengenalan dengan foto sungguhan, lewat kode yang sama dengan server.
 *
 *   PENGENAL=claude node alat/uji-pengenal.ts folder-foto
 *
 * Nama berkas berisi jawabannya, boleh lebih dari satu: honda-beat__01.jpg, toyota-avanza,daihatsu-xenia__malam.jpg.
 * Awalan "tolak" untuk foto yang seharusnya ditolak, "lihat" untuk foto yang hanya ingin diperiksa mata.
 * Foto yang sudah disensor disimpan di folder-foto/hasil. Periksa sendiri apakah semua wajah dan pelat tertutup.
 * Setiap foto adalah panggilan API berbayar.
 */
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { idModel } from '../shared/katalog.ts';
import { normalkan, sensorDanPotong } from '../server/gambar.ts';
import { konfigurasi } from '../server/konfigurasi.ts';
import { pengenalBawaan } from '../server/pengenal.ts';

/** US$ per sejuta token: masukan, keluaran, baca cache, tulis cache. */
const HARGA: Record<string, [number, number, number, number]> = { 'claude-opus-5-6': [4, 20, 0.2, 5], 'claude-sonnet-5-6': [2, 10, 0.1, 2.5] };

const folder = process.argv[2];
if (!folder) throw new Error('Sebutkan folder fotonya.');
if (konfigurasi.pengenal === 'mati') throw new Error('Isi ANTHROPIC_API_KEY, atau PENGENAL=claude.');
const berkas = (await readdir(folder)).filter((n) => /\.(jpe?g|png|webp)$/i.test(n)).sort();
await mkdir(join(folder, 'hasil'), { recursive: true });

interface Baris { berkas: string; nilai: string; tebakan: string; yakin: number; detik: number; dolar: number | null; sensor: number; rinci: unknown }
const baris: Baris[] = [];
async function uji(n: string) {
  const harap = n.split('__')[0]!.toLowerCase().split(',');
  const g = await normalkan(await readFile(join(folder!, n)));
  const mulai = performance.now();
  try {
    const { hasil: h, pakai: p } = await pengenalBawaan(g.jpeg, g.lebar, g.tinggi);
    const detik = (performance.now() - mulai) / 1000;
    const c = HARGA[konfigurasi.modelAi], baca = p.cacheBaca ?? 0, tulis = p.cacheTulis ?? 0;
    const dolar = c ? ((p.masuk - baca - tulis) * c[0] + p.keluar * c[1] + baca * c[2] + tulis * c[3]) / 1e6 : null;
    const ids = h.calon.map((x) => x.katalogId ?? idModel(x.merek, x.model));
    const ditolak = !h.aman || h.jenis !== 'kendaraan_nyata' || !ids.length;
    const nilai = harap[0] === 'lihat' ? 'LIHAT' : harap[0] === 'tolak' ? (ditolak ? 'BENAR' : 'SALAH')
      : ditolak ? 'DITOLAK' : harap.includes(ids[0]!) ? 'BENAR' : ids.some((i) => harap.includes(i)) ? 'PILIHAN LAIN' : 'SALAH';
    await writeFile(join(folder!, 'hasil', `${n}.webp`), await sensorDanPotong(g.jpeg, g.lebar, g.tinggi, h.kotakKendaraan, h.kotakSensor));
    baris.push({ berkas: n, nilai, tebakan: ditolak ? `${h.jenis}${h.aman ? '' : ', tidak aman'}` : ids.join(' / '), yakin: h.keyakinan, detik, dolar, sensor: h.kotakSensor.length, rinci: { ...h, pakai: p } });
  } catch (e) {
    baris.push({ berkas: n, nilai: 'GALAT', tebakan: (e as Error).message, yakin: 0, detik: (performance.now() - mulai) / 1000, dolar: 0, sensor: 0, rinci: null });
  }
}
// Foto pertama sendirian supaya cache petunjuk sudah terisi untuk yang lain.
if (berkas[0]) await uji(berkas[0]);
const antre = berkas.slice(1);
await Promise.all(Array.from({ length: 4 }, async () => { for (let n; (n = antre.shift()); ) await uji(n); }));

baris.sort((a, b) => a.berkas.localeCompare(b.berkas));
for (const b of baris) console.log(`${b.nilai.padEnd(12)} ${b.berkas}\n             ${b.tebakan} (yakin ${b.yakin}, sensor ${b.sensor}, ${b.detik.toFixed(1)} dtk${b.dolar === null ? '' : `, US$${b.dolar.toFixed(4)}`})`);
const dinilai = baris.filter((b) => b.nilai !== 'LIHAT');
const benar = dinilai.filter((b) => b.nilai === 'BENAR').length, lain = dinilai.filter((b) => b.nilai === 'PILIHAN LAIN').length;
const waktu = baris.map((b) => b.detik).sort((a, b) => a - b), total = baris.reduce((a, b) => a + (b.dolar ?? 0), 0);
console.log(`\n${konfigurasi.modelAi}: benar ${benar} dari ${dinilai.length}, ada di pilihan lain ${lain}. Waktu tengah ${waktu[waktu.length >> 1]?.toFixed(1)} dtk, terlama ${waktu.at(-1)?.toFixed(1)} dtk. Total US$${total.toFixed(3)}.`);
await writeFile(join(folder, 'hasil', 'laporan.json'), JSON.stringify(baris, null, 1));
