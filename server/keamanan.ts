import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';

const turunkan = (sandi: string, garam: Buffer) =>
  new Promise<Buffer>((ok, gagal) =>
    scrypt(sandi.normalize('NFKC'), garam, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? gagal(e) : ok(k))));

export async function acakSandi(sandi: string) {
  const garam = randomBytes(16);
  return `${garam.toString('base64url')}.${(await turunkan(sandi, garam)).toString('base64url')}`;
}

const PALSU = `${Buffer.alloc(16).toString('base64url')}.${Buffer.alloc(32).toString('base64url')}`;
/** Tetap menghitung walau akun tidak ada, supaya lama jawabannya tidak membocorkan nama terdaftar. */
export async function cocokSandi(sandi: string, simpanan: string | null | undefined) {
  const [g, k] = (simpanan ?? PALSU).split('.') as [string, string];
  const cocok = timingSafeEqual(await turunkan(sandi, Buffer.from(g, 'base64url')), Buffer.from(k, 'base64url'));
  return cocok && !!simpanan;
}

export const tokenBaru = () => randomBytes(32).toString('base64url');
export const sidikToken = (t: string) => createHash('sha256').update(t).digest('base64url');
export const samaRahasia = (a: string, b: string) =>
  timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

const HURUF = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const kodeAcak = (n: number) => Array.from({ length: n }, () => HURUF[randomInt(HURUF.length)]).join('');

const TERLARANG = ['admin', 'vehicol', 'moderator', 'kontol', 'memek', 'ngentot', 'anjing', 'bangsat', 'pepek', 'jancok',
  'bajingan', 'lonte', 'pelacur', 'perek', 'nazi', 'fuck', 'bitch', 'nigger', 'cunt', 'porn', 'bokep'];
export function namaBoleh(nama: string) {
  const polos = nama.toLowerCase().replace(/[013457_]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' } as Record<string, string>)[c] ?? '');
  return !TERLARANG.some((k) => polos.includes(k));
}
