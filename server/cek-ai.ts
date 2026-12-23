/**
 * Memeriksa kunci API, model, dan bentuk jawaban dengan satu panggilan sungguhan (kira-kira US$0,05).
 * Docker: docker compose exec app node server/cek-ai.ts
 * Dengan foto sendiri: node server/cek-ai.ts foto.jpg
 */
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { normalkan } from './gambar.ts';
import { konfigurasi } from './konfigurasi.ts';
import { pengenalBawaan } from './pengenal.ts';

if (konfigurasi.pengenal !== 'claude') {
  console.error(`Mode pengenalan sekarang "${konfigurasi.pengenal}". Isi ANTHROPIC_API_KEY dulu, dan kosongkan PENGENAL.`);
  process.exit(1);
}
const GAMBAR = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="640"><rect width="960" height="640" fill="#bcd5df"/><rect y="430" width="960" height="210" fill="#555"/>
<path d="M130 470V250q0-60 60-60h400q50 0 85 55l70 105q85 15 85 80v40z" fill="#3f8f3a"/><path d="M190 235h170v100H190zM400 235h170q30 0 50 35l40 65H400z" fill="#d5ecf2"/>
<circle cx="280" cy="475" r="58"/><circle cx="680" cy="475" r="58"/></svg>`;
const g = await normalkan(process.argv[2] ? await readFile(process.argv[2]) : await sharp(Buffer.from(GAMBAR)).jpeg().toBuffer());
const mulai = performance.now();
try {
  const { hasil: h, pakai } = await pengenalBawaan(g.jpeg, g.lebar, g.tinggi);
  console.log(`Berhasil. Model ${konfigurasi.modelAi} menjawab dalam ${((performance.now() - mulai) / 1000).toFixed(1)} detik.`);
  console.log(`Jenis gambar: ${h.jenis}. Tebakan: ${h.calon.map((c) => `${c.merek} ${c.model}`).join(', ') || 'tidak ada'}. Token masuk ${pakai.masuk}, keluar ${pakai.keluar}.`);
  if (!process.argv[2]) console.log('Gambar ujinya hanya ilustrasi, jadi jawaban "mainan_atau_gambar" itu benar.');
} catch (e) {
  console.error(`Gagal: ${(e as Error).message}. Alasan lengkapnya ada di baris sebelum ini.`);
  process.exit(1);
}
