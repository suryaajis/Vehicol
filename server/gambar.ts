import sharp, { type Sharp } from 'sharp';

sharp.cache(false);
const BATAS_PIKSEL = 40_000_000;
interface Kotak { x1: number; y1: number; x2: number; y2: number }

/** Menormalkan foto: arah benar, sisi terpanjang 1280, tanpa EXIF (termasuk GPS). */
export async function normalkan(masuk: Buffer) {
  const { data, info } = await sharp(masuk, { limitInputPixels: BATAS_PIKSEL })
    .rotate().resize(1280, 1280, { fit: 'inside', withoutEnlargement: true })
    .flatten({ background: '#fff' }).jpeg({ quality: 85 }).toBuffer({ resolveWithObject: true });
  return { jpeg: data, lebar: info.width, tinggi: info.height };
}

/** Sidik 64 bit (dHash). Foto yang sama atau hampir sama menghasilkan bit yang hampir sama. */
export async function sidikGambar(jpeg: Buffer): Promise<string> {
  const p = await sharp(jpeg).greyscale().resize(9, 8, { fit: 'fill' }).raw().toBuffer();
  let bit = '';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bit += p[y * 9 + x]! > p[y * 9 + x + 1]! ? '1' : '0';
  return bit;
}

/** Foto yang nyaris polos (lensa tertutup, gelap total) tidak perlu dikirim ke pengenal. */
export async function terlaluPolos(jpeg: Buffer) {
  const s = await sharp(jpeg).greyscale().stats();
  return s.channels[0]!.stdev < 6;
}

const perluas = (k: Kotak, r: number, w: number, h: number) => {
  const dx = Math.ceil((k.x2 - k.x1) * r) + 2, dy = Math.ceil((k.y2 - k.y1) * r) + 2;
  const left = Math.max(0, k.x1 - dx), top = Math.max(0, k.y1 - dy);
  return { left, top, width: Math.min(w, k.x2 + dx) - left, height: Math.min(h, k.y2 + dy) - top };
};

/** Menutup pelat dan wajah dengan kotak buram, lalu memotong foto di sekitar kendaraan. */
export async function sensorDanPotong(jpeg: Buffer, w: number, h: number, kendaraan: Kotak, sensor: Kotak[]) {
  const tutup = [];
  for (const k of sensor) {
    const d = perluas(k, 0.12, w, h);
    if (d.width < 2 || d.height < 2) continue;
    // Kotak sebesar hampir seluruh foto berarti koordinatnya keliru.
    if (d.width * d.height > w * h * 0.6) continue;
    const kecil = await sharp(jpeg).extract(d).resize(4, 2, { fit: 'fill' }).toBuffer();
    tutup.push({ input: await sharp(kecil).resize(d.width, d.height, { fit: 'fill', kernel: 'cubic' }).png().toBuffer(), left: d.left, top: d.top });
  }
  const aman = tutup.length ? await sharp(jpeg).composite(tutup).jpeg({ quality: 88 }).toBuffer() : jpeg;
  let potong = perluas(kendaraan, 0.06, w, h);
  if (potong.width < w * 0.08 || potong.height < h * 0.08) potong = { left: 0, top: 0, width: w, height: h };
  return sharp(aman).extract(potong).resize(960, 960, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
}

/**
 * Membuat stiker dari foto yang SUDAH disensor memakai topeng dari ponsel.
 * Topeng hanya memilih bagian foto yang tampil, jadi tidak bisa dipakai menyelundupkan gambar lain.
 */
export async function buatStiker(foto: Buffer, topeng: Buffer): Promise<Buffer | null> {
  const { data: rgb, info: { width: w, height: h } } = await sharp(foto).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  const isi = await saluran(sharp(topeng, { limitInputPixels: 4_000_000 }).flatten({ background: '#000' }).greyscale().resize(w, h, { fit: 'fill' }).blur(2));
  let n = 0;
  for (let i = 0; i < isi.length; i++) n += (isi[i] = isi[i]! >= 128 ? 255 : 0) ? 1 : 0;
  const bagian = n / isi.length;
  if (bagian < 0.12 || bagian > 0.97) return null;

  const tepi = 10, W = w + tepi * 2, H = h + tepi * 2;
  const lebar = Buffer.alloc(W * H);
  for (let y = 0; y < h; y++) isi.copy(lebar, (y + tepi) * W + tepi, y * w, (y + 1) * w);
  const kanal = (width: number, height: number) => ({ raw: { width, height, channels: 1 as const } });
  const halus = await saluran(sharp(lebar, kanal(W, H)).blur(0.8));
  const garis = await saluran(sharp(lebar, kanal(W, H)).blur(4.5));

  // Garis tepi putih di belakang, potongan foto di depan.
  const jadi = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, a = halus[i]! / 255;
    const dalam = x >= tepi && y >= tepi && x < W - tepi && y < H - tepi;
    const j = dalam ? ((y - tepi) * w + (x - tepi)) * 3 : -1;
    for (let c = 0; c < 3; c++) jadi[i * 4 + c] = dalam ? Math.round(rgb[j + c]! * a + 255 * (1 - a)) : 255;
    jadi[i * 4 + 3] = Math.min(255, Math.max(0, (garis[i]! - 10) * 20));
  }
  return sharp(jadi, { raw: { width: W, height: H, channels: 4 } })
    .trim({ background: { r: 255, g: 255, b: 255, alpha: 0 }, threshold: 1 }).webp({ quality: 82, alphaQuality: 90 }).toBuffer();
}

/** Satu nilai abu-abu per piksel, berapa pun saluran yang dikeluarkan sharp. */
async function saluran(s: Sharp): Promise<Buffer> {
  const { data, info } = await s.raw().toBuffer({ resolveWithObject: true });
  if (info.channels === 1) return data;
  const r = Buffer.alloc(info.width * info.height);
  for (let i = 0; i < r.length; i++) r[i] = data[i * info.channels]!;
  return r;
}
