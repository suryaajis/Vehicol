import { readdir, readFile, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** Membuat .br dan .gz untuk berkas statis. Mesin stiker turun dari 14 MB menjadi sekitar 3 MB. */
const padatkan = (): Plugin => ({
  name: 'padatkan', apply: 'build',
  async closeBundle() {
    const berkas = (await readdir('dist', { recursive: true })).filter((n) => /\.(js|mjs|css|html|svg|wasm|webmanifest|tflite)$/.test(n));
    await Promise.all(berkas.map(async (n) => {
      const isi = await readFile(`dist/${n}`);
      const br = await promisify(brotliCompress)(isi, { params: { [constants.BROTLI_PARAM_QUALITY]: isi.length > 5e6 ? 9 : 11 } });
      await writeFile(`dist/${n}.br`, br);
      await writeFile(`dist/${n}.gz`, await promisify(gzip)(isi, { level: 9 }));
    }));
  },
});

const versiVision: string = JSON.parse(await readFile('node_modules/@mediapipe/tasks-vision/package.json', 'utf8')).version;

export default defineConfig({
  root: 'web',
  define: { __VERSI_VISION__: JSON.stringify(versiVision) },
  plugins: [react(), padatkan()],
  build: { outDir: '../dist', emptyOutDir: true, assetsDir: 'aset', chunkSizeWarningLimit: 1200 },
  server: { proxy: { '/api': 'http://localhost:3000' } },
});
