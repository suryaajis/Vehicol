// Simulasi spawn deterministik + laju koleksi Vehicol.
// Jalankan: npm install && npm start
// Semua angka penyetelan ada di CONFIG; ubah lalu jalankan ulang.
import { createHmac } from "node:crypto";
import * as h3 from "h3-js";

const CONFIG = {
  h3Res: 9,
  slotsPerCell: 5, // jumlah spawn per sel per jendela waktu
  bucketMin: 30, // umur satu spawn (menit)
  viewM: 200, // radius terlihat di peta
  reachM: 80, // radius bisa dihampiri
  encounterSec: 45, // waktu satu perjumpaan, termasuk jeda
  // [nama, bobot spawn, peluang berhasil rata-rata, jumlah jenis di katalog alpha]
  rarity: [
    ["Harian", 60, 0.9, 14],
    ["Jarang", 25, 0.75, 12],
    ["Langka", 11.5, 0.6, 8],
    ["Klasik", 3, 0.45, 4],
    ["Legenda", 0.5, 0.3, 2],
  ],
  // penangkal nasib buruk; dibandingkan nyala vs mati di keluaran
  arrivalBonus: 3, // perjumpaan pasti per hari dari bonus "Baru Sampai", minimal Jarang
  pity: 100, // setelah sekian tangkapan tanpa Klasik/Legenda, tangkapan berikutnya pasti salah satunya
};

const SECRET = "rahasia-server-simulasi";
const M_PER_DEG = 111_320;

function rng(key) {
  // HMAC sebagai benih, lalu xoshiro128**: hasil sama untuk semua pemain, tak bisa ditebak tanpa SECRET
  const d = createHmac("sha256", SECRET).update(key).digest();
  let [a, b, c, e] = [0, 4, 8, 12].map((i) => d.readUInt32LE(i));
  return () => {
    let t = b << 9, r = a * 5;
    r = ((r << 7) | (r >>> 25)) * 9;
    c ^= a; e ^= b; b ^= c; a ^= e; c ^= t;
    e = (e << 11) | (e >>> 21);
    return (r >>> 0) / 2 ** 32;
  };
}

const totalW = CONFIG.rarity.reduce((s, r) => s + r[1], 0);
function pickRarity(u) {
  let x = u * totalW;
  for (let i = 0; i < CONFIG.rarity.length; i++) if ((x -= CONFIG.rarity[i][1]) < 0) return i;
  return 0;
}

const cache = new Map();
export function spawnsInCell(cell, tMin) {
  const offset = parseInt(cell.slice(4, 10), 16) % CONFIG.bucketMin; // sel tidak berganti serentak
  const bucket = Math.floor((tMin + offset) / CONFIG.bucketMin);
  const key = `${cell}:${bucket}`;
  if (cache.has(key)) return cache.get(key);
  if (cache.size > 50_000) cache.clear();
  const r = rng(key);
  const [clat, clng] = h3.cellToLatLng(cell);
  const out = [];
  for (let s = 0; s < CONFIG.slotsPerCell; s++) {
    const ang = r() * 2 * Math.PI, rad = Math.sqrt(r()) * 170;
    const rarity = pickRarity(r());
    out.push({
      id: `${cell}:${bucket}:${s}`,
      lat: clat + (rad * Math.sin(ang)) / M_PER_DEG,
      lng: clng + (rad * Math.cos(ang)) / (M_PER_DEG * Math.cos((clat * Math.PI) / 180)),
      rarity,
      species: Math.floor(r() * CONFIG.rarity[rarity][3]),
    });
  }
  cache.set(key, out);
  return out;
}

const dist = (aLat, aLng, b) =>
  Math.hypot((aLat - b.lat) * M_PER_DEG, (aLng - b.lng) * M_PER_DEG * Math.cos((aLat * Math.PI) / 180));

export function nearby(lat, lng, tMin, radius) {
  return h3
    .gridDisk(h3.latLngToCell(lat, lng, CONFIG.h3Res), 2)
    .flatMap((c) => spawnsInCell(c, tMin))
    .filter((s) => dist(lat, lng, s) <= radius);
}

function play({ sessions, minutes, walkM, days, help }, home) {
  const owned = new Set(), seen = new Set();
  const caught = [0, 0, 0, 0, 0], first = Array(5).fill(null), full = Array(5).fill(null);
  let empty = 0, total = 0, dry = 0;
  const attempt = (r, species, d) => {
    const [, , p] = CONFIG.rarity[r];
    if (Math.random() >= p) return;
    if (help && r < 3 && dry >= CONFIG.pity) {
      r = Math.random() < 0.15 ? 4 : 3;
      species = Math.floor(Math.random() * CONFIG.rarity[r][3]);
    }
    dry = r >= 3 ? 0 : dry + 1;
    caught[r]++;
    first[r] ??= d + 1;
    owned.add(`${r}:${species}`);
    if (full[r] === null && [...owned].filter((k) => k[0] == r).length === CONFIG.rarity[r][3]) full[r] = d + 1;
  };
  for (let d = 0; d < days; d++) {
    if (help)
      for (let i = 0; i < CONFIG.arrivalBonus; i++) {
        let r;
        do r = pickRarity(Math.random()); while (r === 0);
        attempt(r, Math.floor(Math.random() * CONFIG.rarity[r][3]), d);
      }
    for (let s = 0; s < sessions; s++) {
      total++;
      let t = d * 1440 + 420 + Math.floor((s * 840) / sessions) + Math.random() * 60;
      const end = t + minutes, heading = Math.random() * 2 * Math.PI;
      // sesi bergantian antara 3 tempat rutin (rumah, kerja/kampus, nongkrong)
      let [lat, lng] = [home[0] + (s % 3) * 0.02, home[1] + (s % 3) * 0.015];
      const stepDeg = walkM / minutes / M_PER_DEG;
      let got = 0;
      while (t < end) {
        const target = nearby(lat, lng, t, CONFIG.reachM)
          .filter((x) => !seen.has(x.id))
          .sort((a, b) => b.rarity - a.rarity)[0];
        const dt = target ? CONFIG.encounterSec / 60 : 0.5;
        if (target) {
          seen.add(target.id);
          got++;
          attempt(target.rarity, target.species, d);
        }
        t += dt;
        lat += Math.sin(heading) * stepDeg * dt;
        lng += Math.cos(heading) * stepDeg * dt;
      }
      if (!got) empty++;
    }
  }
  return { caught, first, full, owned: owned.size, empty: empty / total };
}

const med = (a) => { const s = a.map((x) => x ?? Infinity).sort((x, y) => x - y); return s[s.length >> 1]; };
const JKT = [-6.2, 106.82];

// 1. kepadatan & kinerja
const t0 = performance.now(), N = 3000;
let vis = 0, reach = 0;
for (let i = 0; i < N; i++) {
  const la = JKT[0] + Math.random() * 0.1, ln = JKT[1] + Math.random() * 0.1, t = Math.random() * 1e5;
  const v = nearby(la, ln, t, CONFIG.viewM);
  vis += v.length;
  reach += v.filter((s) => dist(la, ln, s) <= CONFIG.reachM).length;
}
console.log(`Rata-rata terlihat: ${(vis / N).toFixed(1)} | dalam jangkauan: ${(reach / N).toFixed(2)} | ${((performance.now() - t0) / N).toFixed(3)} ms per permintaan nearby (1 inti)`);
console.log("Luas sel res 9 di Jakarta (m2):", Math.round(h3.cellArea(h3.latLngToCell(...JKT, 9), "m2")));
const same = JSON.stringify(nearby(...JKT, 1234, 200)) === JSON.stringify(nearby(...JKT, 1234, 200));
console.log("Deterministik:", same);

// 2. laju koleksi
const profiles = {
  "Santai (2x8 mnt, 200 m/sesi)": { sessions: 2, minutes: 8, walkM: 200 },
  "Rutin (3x10 mnt, 500 m/sesi)": { sessions: 3, minutes: 10, walkM: 500 },
  "Rajin (4x20 mnt, 1200 m/sesi)": { sessions: 4, minutes: 20, walkM: 1200 },
};
const DAYS = 180, RUNS = 24;
const show = (x) => (x === Infinity ? `>${DAYS}` : String(x));
for (const [name, p] of Object.entries(profiles))
  for (const help of [false, true]) {
    const r = Array.from({ length: RUNS }, () =>
      play({ ...p, days: DAYS, help }, [JKT[0] + Math.random() * 0.2, JKT[1] + Math.random() * 0.2]));
    const perDay = r.reduce((s, x) => s + x.caught.reduce((a, b) => a + b), 0) / RUNS / DAYS;
    console.log(`\n${name} | bonus+jaminan: ${help ? "YA" : "tidak"} | ${perDay.toFixed(1)} tangkapan/hari, sesi kosong ${(100 * r.reduce((s, x) => s + x.empty, 0) / RUNS).toFixed(1)}%`);
    CONFIG.rarity.forEach(([n], i) =>
      console.log(`  ${n.padEnd(8)} pertama: hari ${show(med(r.map((x) => x.first[i])))} | lengkap: hari ${show(med(r.map((x) => x.full[i])))}`));
  }
