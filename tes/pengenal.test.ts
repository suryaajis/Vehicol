/** Sambungan ke Claude diuji dengan server tiruan: isi permintaan, dan sikap terhadap setiap macam jawaban. */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, test } from 'node:test';

let status = 200, isi: unknown = {}, diminta: any = null, kepala: any = null, jumlah = 0;
const palsu = createServer((q, r) => {
  let d = '';
  q.on('data', (x) => { d += x; });
  q.on('end', () => { diminta = JSON.parse(d); kepala = q.headers; jumlah++; r.writeHead(status, { 'content-type': 'application/json' }); r.end(JSON.stringify(isi)); });
});
await new Promise<void>((ok) => palsu.listen(0, '127.0.0.1', ok));
process.env.PENGENAL = 'claude';
process.env.ANTHROPIC_API_KEY = 'kunci-tiruan';
process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${(palsu.address() as AddressInfo).port}`;
const { pengenalBawaan, GagalKenal } = await import('../server/pengenal.ts');
after(() => palsu.close());

const jawab = {
  jenis_gambar: 'kendaraan_nyata', aman: true, utama: { katalog_id: 'honda-beat', merek: 'Honda', model: 'BeAT' }, keyakinan: 92, alternatif: [], golongan: 'matik',
  generasi: null, tahun_dari: 2020, tahun_sampai: 2024, warna: 'hitam', kelangkaan_usulan: 1, kode_pelat: 'B 1234 XYZ', lencana: [], mutu_foto: 3,
  kotak_kendaraan: { x1: 10, y1: 10, x2: 600, y2: 400 }, kotak_sensor: [{ x1: 1, y1: 1, x2: 20, y2: 20 }],
  mesin_cc: 110, tenaga_hp: 9, negara_asal: 'Jepang', harga_juta_min: 10, harga_juta_maks: 18, catatan: 'Motor sejuta umat.',
};
const pesan = (teks: string, stop = 'end_turn') => ({
  id: 'msg_1', type: 'message', role: 'assistant', model: 'tiruan', stop_reason: stop, stop_sequence: null, content: [{ type: 'thinking', thinking: '', signature: 'x' }, { type: 'text', text: teks }],
  usage: { input_tokens: 1500, cache_read_input_tokens: 6000, cache_creation_input_tokens: 0, output_tokens: 500 },
});
const kenali = () => pengenalBawaan(Buffer.from('foto'), 640, 480);
const gagal = (sebab: string) => (e: unknown) => e instanceof GagalKenal && e.sebab === sebab;

test('permintaan berbentuk benar dan jawabannya terbaca', async () => {
  status = 200; isi = pesan(JSON.stringify(jawab));
  const { hasil, pakai } = await kenali();
  assert.equal(hasil.calon[0]!.katalogId, 'honda-beat');
  assert.equal(hasil.kodePelat, 'B');
  assert.deepEqual(pakai, { masuk: 7500, keluar: 500, cacheBaca: 6000, cacheTulis: 0 });
  assert.equal(kepala.authorization, 'Bearer kunci-tiruan');
  assert.match(kepala['anthropic-beta'], /server-side-fallback/);
  assert.equal(diminta.fallbacks, 'default');
  assert.equal(diminta.output_config.effort, 'low');
  assert.ok(diminta.system[0].cache_control, 'petunjuk panjang harus memakai cache');
  assert.equal(diminta.messages[0].content[0].source.media_type, 'image/jpeg');
  for (const k of ['temperature', 'top_p', 'top_k', 'tool_choice']) assert.ok(!(k in diminta), `${k} ditolak model baru`);
});

test('skema jawaban hanya memakai kata kunci yang didukung', () => {
  const boleh = new Set(['type', 'properties', 'required', 'additionalProperties', 'items', 'enum', 'anyOf', 'description', '$schema', 'const', '$defs', '$ref']);
  const telusur = (s: any): void => {
    for (const k of Object.keys(s)) assert.ok(boleh.has(k), `kata kunci skema "${k}"`);
    if (s.type === 'object') { assert.equal(s.additionalProperties, false); assert.deepEqual([...s.required].sort(), Object.keys(s.properties).sort()); }
    Object.values(s.properties ?? {}).forEach(telusur);
    if (s.items) telusur(s.items);
    (s.anyOf ?? []).forEach(telusur);
  };
  telusur(diminta.output_config.format.schema);
});

test('jawaban yang tidak bisa dipakai menjadi kegagalan yang jelas', async (t) => {
  t.mock.method(console, 'error', () => {}); t.mock.method(console, 'warn', () => {});
  status = 200;
  isi = pesan('', 'refusal'); await assert.rejects(kenali(), gagal('ditolak'));
  isi = pesan(JSON.stringify(jawab).slice(0, 80), 'max_tokens'); await assert.rejects(kenali(), gagal('rusak'));
  isi = pesan('{"rusak":', 'schema_enforcement_failed'); await assert.rejects(kenali(), gagal('rusak'));
  isi = { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } };
  status = 401; await assert.rejects(kenali(), gagal('sibuk'));
  status = 529; jumlah = 0; await assert.rejects(kenali(), gagal('sibuk'));
  assert.equal(jumlah, 2, 'layanan sibuk dicoba ulang sekali');
});
