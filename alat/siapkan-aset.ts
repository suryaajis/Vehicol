/** Menyalin mesin MediaPipe ke web/public/vision dan membuat ikon PNG. Dijalankan sebelum build. */
import { copyFile, mkdir, readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const akar = fileURLToPath(new URL('..', import.meta.url));
const dari = `${akar}/node_modules/@mediapipe/tasks-vision/wasm`, ke = `${akar}/web/public/vision`;
await mkdir(ke, { recursive: true });
for (const n of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) await copyFile(`${dari}/${n}`, `${ke}/${n}`);
const ikon = await readFile(`${akar}/web/public/ikon.svg`);
for (const u of [192, 512]) if (!(await stat(`${akar}/web/public/ikon-${u}.png`).catch(() => null))) await sharp(ikon).resize(u, u).png().toFile(`${akar}/web/public/ikon-${u}.png`);
