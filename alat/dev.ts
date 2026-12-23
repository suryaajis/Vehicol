/** Menjalankan server (dengan muat ulang) dan Vite sekaligus. */
import { spawn } from 'node:child_process';
await import('./siapkan-aset.ts');
const anak = [
  spawn(process.execPath, ['--watch', 'server/index.ts'], { stdio: 'inherit', env: { PENGENAL: process.env.ANTHROPIC_API_KEY ? 'claude' : 'demo', ...process.env } }),
  spawn(process.execPath, ['node_modules/vite/bin/vite.js'], { stdio: 'inherit' }),
];
const henti = () => { anak.forEach((a) => a.kill()); process.exit(); };
process.on('SIGINT', henti);
process.on('SIGTERM', henti);
anak.forEach((a) => a.on('exit', henti));
