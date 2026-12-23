import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MISI_HARIAN, awalPekan, bulanWib, hariWib, hitungPoin, jarakM, kelangkaanKartu, lanjutBeruntun, levelDari, misiHariIni, pusatSel, selDari, xpUntukLevel } from '../shared/aturan.ts';
import { KATALOG } from '../shared/katalog.ts';

const dasar = { kelangkaan: 1, modelBaru: false, pelatBaru: false, incaran: false, mutu: 2, kembarHariIni: 0, terverifikasi: true };

test('poin: bonus, penyusutan kembar, dan separuh untuk catatan sendiri', () => {
  assert.equal(hitungPoin(dasar), 10);
  assert.equal(hitungPoin({ ...dasar, modelBaru: true, pelatBaru: true }), 90);
  assert.equal(hitungPoin({ ...dasar, kembarHariIni: 1 }), 5);
  assert.equal(hitungPoin({ ...dasar, kembarHariIni: 3 }), 1);
  assert.equal(hitungPoin({ ...dasar, kelangkaan: 5, mutu: 3, incaran: true }), 550);
  assert.equal(hitungPoin({ ...dasar, terverifikasi: false }), 5);
});

test('level cocok dengan ambang XP', () => {
  for (let n = 1; n < 60; n++) {
    assert.equal(levelDari(xpUntukLevel(n)), n);
    if (n > 1) assert.equal(levelDari(xpUntukLevel(n) - 1), n - 1);
  }
});

test('kendaraan tua naik satu tingkat, tidak lebih dari Legenda', () => {
  assert.equal(kelangkaanKartu(2, 1990, 2026), 3);
  assert.equal(kelangkaanKartu(5, 1960, 2026), 5);
  assert.equal(kelangkaanKartu(2, 2015, 2026), 2);
  assert.equal(kelangkaanKartu(2, null, 2026), 2);
});

test('hari dan bulan memakai WIB', () => {
  assert.equal(hariWib(new Date('2026-12-31T16:59:59Z')), '2026-12-31');
  assert.equal(hariWib(new Date('2026-12-31T17:00:00Z')), '2027-01-01');
  assert.equal(bulanWib(new Date('2026-12-31T17:00:00Z')), '2027-01');
  assert.equal(awalPekan('2026-12-23'), '2026-12-21');
  assert.equal(awalPekan('2026-12-27'), '2026-12-21');
});

test('beruntun: lanjut, dimaafkan sekali sepekan, lalu putus', () => {
  let s = lanjutBeruntun({ beruntun: 4, hariTerakhir: '2026-12-01', liburTerakhir: null }, '2026-12-02');
  assert.equal(s.beruntun, 5);
  assert.equal(lanjutBeruntun(s, '2026-12-02').beruntun, 5);
  s = lanjutBeruntun(s, '2026-12-04');
  assert.deepEqual(s, { beruntun: 6, hariTerakhir: '2026-12-04', liburTerakhir: '2026-12-03' });
  assert.equal(lanjutBeruntun(s, '2026-12-06').beruntun, 1);
  assert.equal(lanjutBeruntun({ ...s, hariTerakhir: '2026-12-09' }, '2026-12-11').beruntun, 7);
});

test('sel peta: pusatnya kembali ke sel yang sama, juga di lintang selatan', () => {
  for (const [a, b] of [[-6.2, 106.8], [3.59, 98.67], [-8.65, 115.21], [0.001, 109.3]] as const) {
    const s = selDari(a, b), p = pusatSel(s);
    assert.equal(selDari(p.lat, p.lng), s);
    assert.ok(jarakM(p, { lat: a, lng: b }) < 400);
  }
});

test('misi harian tetap dalam sehari dan tidak kembar jenis', () => {
  const a = misiHariIni('x', '2026-12-23');
  assert.deepEqual(a, misiHariIni('x', '2026-12-23'));
  assert.equal(new Set(a.map((m) => m.stat)).size, 3);
  const semua = new Set<string>();
  for (let i = 0; i < 300; i++) misiHariIni('p' + i, '2026-12-23').forEach((m) => semua.add(m.id));
  assert.equal(semua.size, MISI_HARIAN.length);
});

test('katalog: id unik dan isian masuk akal', () => {
  assert.equal(new Set(KATALOG.map((k) => k.id)).size, KATALOG.length);
  for (const k of KATALOG) {
    assert.ok(k.kelangkaan >= 1 && k.kelangkaan <= 5, k.id);
    assert.ok(k.tahun === null || (k.tahun > 1900 && k.tahun <= 2026), k.id);
    assert.match(k.id, /^[a-z0-9-]+$/);
  }
});
