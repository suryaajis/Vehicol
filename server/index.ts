import { buatAplikasi } from './app.ts';
import { kolam, migrasi } from './db.ts';
import { konfigurasi } from './konfigurasi.ts';
import { bersihkan } from './permainan.ts';

await migrasi();
const app = await buatAplikasi({ log: true });
const sapu = () => bersihkan().catch((e) => console.error('Pembersihan gagal:', e.message));
const jadwal = setInterval(sapu, 3600_000);
void sapu();

for (const s of ['SIGTERM', 'SIGINT'] as const)
  process.once(s, async () => {
    clearInterval(jadwal);
    await app.close();
    await kolam.end();
    process.exit(0);
  });

await app.listen({ port: konfigurasi.port, host: '0.0.0.0' });
if (konfigurasi.pengenal !== 'claude') console.warn(`Pengenalan otomatis: ${konfigurasi.pengenal}. Isi ANTHROPIC_API_KEY untuk menyalakannya.`);
if (konfigurasi.produksi && konfigurasi.adminToken.length < 24) console.warn('ADMIN_TOKEN kosong atau kurang dari 24 karakter, jadi API admin mati.');
