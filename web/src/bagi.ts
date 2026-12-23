import { namaKelangkaan } from '../../shared/aturan.ts';
import { namaModel } from '../../shared/katalog.ts';
import type { Kartu } from './api.ts';
import { kabar } from './ui.tsx';

const WARNA = ['', '#5e6f6b', '#0b7f86', '#2f5fb3', '#d93a14', '#9a6b00'];

/** Membuat gambar 1080x1350 di ponsel, lalu membuka menu bagikan. Lokasi tidak pernah ikut. */
export async function bagikan(k: Kartu) {
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1350;
  const x = c.getContext('2d')!;
  await document.fonts.ready;
  x.fillStyle = WARNA[k.kelangkaan]!; x.fillRect(0, 0, 1080, 1350);
  x.fillStyle = '#13211f'; x.fillRect(0, 760, 1080, 240);
  x.fillStyle = '#f6f7f2';
  for (let i = 0; i < 6; i++) x.fillRect(20 + i * 190, 900, 110, 14);
  const id = k.stikerId ?? k.fotoId;
  if (id) {
    const g = new Image();
    g.src = `/api/foto/${id}`;
    await g.decode();
    const s = Math.min(960 / g.naturalWidth, 760 / g.naturalHeight), w = g.naturalWidth * s, h = g.naturalHeight * s;
    x.drawImage(g, (1080 - w) / 2, 880 - h, w, h);
  }
  x.fillStyle = '#f6f7f2'; x.fillRect(0, 1000, 1080, 350);
  x.fillStyle = '#13211f';
  const nama = namaModel(k);
  let u = 108;
  do { x.font = `700 ${u}px "Barlow Condensed", sans-serif`; u -= 4; } while (x.measureText(nama).width > 960 && u > 40);
  x.fillText(nama, 60, 1130);
  x.font = '600 46px Barlow, sans-serif';
  x.fillText(`${namaKelangkaan(k.kelangkaan)}${k.kodePelat ? ` · pelat ${k.kodePelat}` : ''}`, 60, 1200);
  x.fillStyle = '#0b7f86'; x.font = '700 56px "Barlow Condensed", sans-serif';
  x.fillText('Vehicol', 60, 1295);
  const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png'));
  if (!b) throw new Error('Gambar gagal dibuat.');
  const f = new File([b], `vehicol-${k.modelId}.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f], title: nama }); } catch (e) { if ((e as Error).name !== 'AbortError') throw e; }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = f.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  kabar('Gambar disimpan ke unduhan.');
}
