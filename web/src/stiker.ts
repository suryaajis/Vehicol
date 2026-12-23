import type { ImageSegmenter } from '@mediapipe/tasks-vision';

/** Kelas DeepLab yang bukan bagian kendaraan: latar, hewan, orang, dan perabot. */
const BUKAN = new Set([0, 3, 5, 8, 9, 10, 11, 12, 13, 15, 16, 17, 18, 20]);
/** Nomor versi di alamat membuat simpanan browser ikut berganti saat pustakanya diperbarui. */
const alamat = (n: string) => `/vision/${n}?v=${__VERSI_VISION__}`;
let mesin: Promise<ImageSegmenter> | null = null;

export function siapkanStiker() {
  mesin ??= (async () => {
    const { ImageSegmenter } = await import('@mediapipe/tasks-vision');
    return ImageSegmenter.createFromOptions(
      { wasmLoaderPath: alamat('vision_wasm_internal.js'), wasmBinaryPath: alamat('vision_wasm_internal.wasm') },
      { baseOptions: { modelAssetPath: alamat('deeplab_v3.tflite'), delegate: 'CPU' }, runningMode: 'IMAGE', outputCategoryMask: true, outputConfidenceMasks: false });
  })();
  mesin.catch(() => { mesin = null; });
  return mesin;
}

/** Topeng PNG (base64) bentuk kendaraan, atau null kalau bentuknya tidak meyakinkan. Semua dihitung di ponsel. */
export async function buatTopeng(gambar: HTMLImageElement): Promise<string | null> {
  const m = await siapkanStiker();
  const W = 256, H = Math.max(32, Math.round((W * gambar.naturalHeight) / gambar.naturalWidth));
  const kecil = document.createElement('canvas');
  kecil.width = W * 2; kecil.height = H * 2;
  kecil.getContext('2d')!.drawImage(gambar, 0, 0, W * 2, H * 2);
  const hasil = m.segment(kecil);
  const k = hasil.categoryMask;
  if (!k) return null;
  const isi = k.getAsUint8Array(), w = k.width, h = k.height;
  const bit = new Uint8Array(w * h);
  for (let i = 0; i < bit.length; i++) bit[i] = BUKAN.has(isi[i]!) ? 0 : 1;
  hasil.close();
  const luas = pulauTerbesar(bit, w, h) / bit.length;
  if (luas < 0.15 || luas > 0.95) return null;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d')!, d = x.createImageData(w, h);
  for (let i = 0; i < bit.length; i++) { d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = bit[i]! * 255; d.data[i * 4 + 3] = 255; }
  x.putImageData(d, 0, 0);
  return c.toDataURL('image/png').split(',')[1]!;
}

/** Menyisakan satu potongan terbesar dan menutup lubang di dalamnya. Mengembalikan luasnya. */
export function pulauTerbesar(bit: Uint8Array, w: number, h: number): number {
  const n = w * h, label = new Int32Array(n), antre = new Int32Array(n);
  const isi = (awal: number, nilai: number, tanda: number) => {
    let a = 0, b = 0;
    antre[b++] = awal; label[awal] = tanda;
    while (a < b) {
      const i = antre[a++]!, x = i % w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w])
        if (j >= 0 && j < n && !label[j] && bit[j] === nilai) { label[j] = tanda; antre[b++] = j; }
    }
    return b;
  };
  let tanda = 0, terbaik = 0, besar = 0;
  for (let i = 0; i < n; i++) if (bit[i] && !label[i]) { const l = isi(i, 1, ++tanda); if (l > besar) { besar = l; terbaik = tanda; } }
  for (let i = 0; i < n; i++) bit[i] = label[i] === terbaik && terbaik ? 1 : 0;
  // Latar yang tidak tersambung ke tepi adalah lubang, misalnya jendela atau pelek.
  label.fill(0);
  for (let x = 0; x < w; x++) for (const i of [x, (h - 1) * w + x]) if (!bit[i] && !label[i]) isi(i, 0, 1);
  for (let y = 0; y < h; y++) for (const i of [y * w, y * w + w - 1]) if (!bit[i] && !label[i]) isi(i, 0, 1);
  let luas = 0;
  for (let i = 0; i < n; i++) { if (!bit[i] && !label[i]) bit[i] = 1; luas += bit[i]!; }
  return luas;
}
