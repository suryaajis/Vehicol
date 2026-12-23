import { kolam, migrasi } from './db.ts';
await migrasi();
await kolam.end();
console.log('Migrasi selesai.');
