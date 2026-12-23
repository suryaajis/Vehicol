import type { Golongan } from '../../shared/aturan.ts';

const K = '#cfeaea', H = '#13211f', P = '#f6f7f2';
const roda = (x: number, r = 14, y = 99) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${H}"/><circle cx="${x}" cy="${y}" r="${r * 0.42}" fill="#c9d3cd"/>`;
const lampu = (x: number, y: number) => `<path d="M${x} ${y}h9v9h-9z" fill="#ffd95a"/>`;
const bodi = (d: string) => `<path d="${d}" fill="currentColor"/>`;
const bayang = (d: string) => `<path d="${d}" fill="${H}" opacity=".2"/>`;
const kaca = (d: string) => `<path d="${d}" fill="${K}"/>`;

const GAMBAR: Record<Golongan, string> = {
  hatchback: bodi('M26 98V70q0-8 8-12l18-22q6-8 16-8h44q12 0 20 10l18 20q26 2 26 22v18z') + bayang('M26 82h150v16H26z') + kaca('M56 58l12-16q3-4 8-4h20v20zM102 38h12q7 0 12 6l12 14h-36z') + lampu(166, 70) + roda(60) + roda(146),
  sedan: bodi('M10 98V74q0-10 12-12l30-4 20-20q6-6 16-6h32q12 0 20 8l20 18q34 2 34 22v18z') + bayang('M10 82h184v16H10z') + kaca('M66 58l14-14q4-4 10-4h12v18zM108 40h14q8 0 13 5l14 13h-41z') + lampu(184, 70) + roda(48) + roda(154),
  mpv: bodi('M14 98V48q0-20 22-20h84q14 0 24 12l16 20q28 2 28 22v16z') + bayang('M14 82h174v16H14z') + kaca('M26 56V46q0-8 10-8h22v18zM64 38h30v18H64zM100 38h18q8 0 14 7l9 11h-41z') + lampu(178, 70) + roda(50) + roda(150),
  suv: bodi('M12 94V46q0-18 18-18h86q14 0 22 12l12 18h26q14 0 14 14v22z') + `<path d="M30 22h80v5H30z" fill="${H}"/>` + bayang('M12 78h178v16H12z') + kaca('M24 54v-8q0-8 8-8h22v16zM60 38h32v16H60zM98 38h16q8 0 13 7l6 9H98z') + `<path d="M2 50h10v24H2z" fill="${H}"/>` + lampu(181, 64) + roda(46, 17, 97) + roda(154, 17, 97),
  sport: bodi('M6 96V80q0-10 14-12l34-6 24-18q8-6 20-6h20q14 0 24 8l20 16q34 2 34 20v14z') + bayang('M6 84h190v12H6z') + kaca('M74 62l14-11q5-4 12-4h18q9 0 15 5l12 10z') + `<path d="M4 58h26v6H4zM12 64h6v8h-6z" fill="${H}"/>` + lampu(184, 74) + roda(48, 15) + roda(156, 15),
  pikap: `<path d="M8 58h100v36H8z" fill="#8fa09a"/><path d="M14 66h88v5H14zM14 78h88v5H14z" fill="${H}" opacity=".25"/>` + bodi('M106 98V42q0-10 10-10h22q10 0 15 12l9 18q24 3 24 20v16H8v-8h98z') + kaca('M116 41h20q6 0 9 8l6 13h-35z') + lampu(176, 70) + roda(42) + roda(150),
  van: bodi('M12 98V38q0-14 14-14h118q16 0 24 16l12 24q8 2 8 14v20z') + bayang('M12 82h176v16H12z') + kaca('M24 36h34v22H24zM64 36h38v22H64zM110 36h30q10 0 14 8l8 14h-52z') + lampu(178, 70) + roda(46) + roda(150),
  angkot: bodi('M16 98V44q0-15 16-15h98q12 0 20 13l16 24q20 3 20 18v14z') + bayang('M16 78h170v20H16z') + `<path d="M16 72h168v6H16z" fill="${P}"/>` + kaca('M28 39h42v25H28zM112 39h17q7 0 12 9l10 16h-39z') + `<path d="M77 39h27v55H77z" fill="#1b2523"/><path d="M34 23h70v6H34z" fill="${H}"/>` + lampu(175, 78) + roda(50) + roda(146),
  bus: bodi('M6 98V32q0-12 12-12h158q14 0 16 16v62z') + bayang('M6 78h186v20H6z') + kaca('M16 30h30v24H16zM51 30h30v24H51zM86 30h30v24H86zM121 30h28v24h-28zM156 30h20q8 0 9 10v18h-29z') + `<path d="M6 62h186v7H6z" fill="${P}"/>` + lampu(182, 72) + roda(46) + roda(148),
  truk: `<path d="M6 26h112v66H6z" fill="#e3a51f"/><path d="M14 34h96v50H14z" fill="#0b7f86"/><path d="M14 84V66l24-18 18 14 20-20 34 26v16z" fill="${P}"/><circle cx="92" cy="46" r="6" fill="#d93a14"/>` + bodi('M122 98V40q0-10 10-10h34q12 0 16 14l6 22v32z') + kaca('M134 40h30q6 0 8 8l4 18h-42z') + `<path d="M6 92h118v6H6z" fill="#1b2523"/>` + lampu(177, 76) + roda(34) + roda(72) + roda(152),
  bebek: bodi('M58 70q-4-12 10-14h28q10 0 14 12l6 12h16l-6-32h12l16 48-10 4-10-22-10 16H72q-12-4-14-24z') + `<path d="M50 50h52q8 0 8 8H56q-6 0-6-8zM112 40h28M120 40l12 26" fill="${H}" stroke="${H}" stroke-width="6" stroke-linecap="round"/><path d="M36 84l34-10M158 98l-20-46" stroke="${H}" stroke-width="5"/>` + lampu(134, 44) + roda(46, 18, 96) + roda(158, 18, 96),
  matik: bodi('M54 62h48q8 0 10 12l4 10h16l-8-52h14l18 56-12 4-10-26-8 28H62q-16 0-16-16 0-12 8-16z') + `<path d="M50 52h50q8 0 8 10H54q-6 0-4-10z" fill="${H}"/><path d="M118 32h32" stroke="${H}" stroke-width="6" stroke-linecap="round"/>` + lampu(140, 42) + roda(64, 16, 98) + roda(160, 16, 98),
  motor_sport: bodi('M44 50l34 4 16-12h26l22 12 6 20-24 4-14 14H88L74 66 44 58z') + `<path d="M44 48l34 4v8L46 58z" fill="${H}"/><path d="M116 40h20M142 54l18 42M80 82L44 96" stroke="${H}" stroke-width="6" stroke-linecap="round"/><path d="M84 78h36v14H88z" fill="#8fa09a"/>` + lampu(140, 56) + roda(44, 20, 94) + roda(160, 20, 94),
  skuter_klasik: bodi('M34 92q-4-34 30-36h34q10 0 12 14l2 12h16l-8-50h14l14 48q8 2 8 12l-14-2-8-6-2 12H50z') + `<circle cx="66" cy="78" r="15" fill="${H}" opacity=".2"/><path d="M48 48h46q8 0 8 8H52q-6 0-4-8zM112 30h34" fill="${H}" stroke="${H}" stroke-width="6" stroke-linecap="round"/><circle cx="136" cy="38" r="8" fill="#ffd95a"/>` + roda(60, 14) + roda(150, 14),
  roda_tiga: bodi('M34 98V52q2-26 34-26h52q18 0 26 22l10 26q12 4 12 24z') + bayang('M34 80h132v18H34z') + kaca('M52 38h34v30H52zM112 38h10q12 0 18 16l5 14h-33z') + `<path d="M91 38h16v52H91z" fill="#1b2523"/><path d="M44 26q30-14 82 0z" fill="${H}"/>` + lampu(157, 76) + roda(58, 13, 100) + roda(150, 12, 102),
  tradisional: `<path d="M104 88 62 58 48 98M62 58l-4-14m-12 0h22M104 88H48" stroke="${H}" stroke-width="5" fill="none"/>` + bodi('M96 88V52q6-28 48-28 10 0 12 8l-34 12v24h46q10 0 10 10v10z') + `<path d="M122 44v24h46" stroke="#f6d23c" stroke-width="5" fill="none"/><path d="M96 78h82v10H96zM40 54h24v6H40z" fill="${H}"/>` + roda(46, 16, 98) + roda(142, 16, 98),
  kereta: bodi('M4 92V36q0-12 12-12h118q30 0 48 30l12 26q2 12-10 12z') + bayang('M4 76h188l2 10q-2 6-10 6H4z') + kaca('M16 36h26v22H16zM50 36h26v22H50zM84 36h26v22H84zM120 36h14q18 0 30 22h-44z') + `<path d="M4 66h182v6H4z" fill="${P}"/><path d="M0 108h200v4H0z" fill="${H}"/>` + lampu(182, 78) + roda(34, 9) + roda(60, 9) + roda(124, 9) + roda(150, 9),
};

const WARNA: Record<Golongan, string> = {
  hatchback: '#e3a51f', sedan: '#2f5fb3', mpv: '#8fa3a0', suv: '#54705a', sport: '#d93a14', pikap: '#e9ece4', van: '#c98a5a', angkot: '#4f9a3c', bus: '#d93a14',
  truk: '#d9a514', bebek: '#d93a14', matik: '#c42f5b', motor_sport: '#2f5fb3', skuter_klasik: '#5aa39a', roda_tiga: '#2b86c5', tradisional: '#1f7fc4', kereta: '#cf4a2a',
};

/** Gambar golongan. Siluet dipakai untuk model yang belum ditemukan. */
export function Ilustrasi({ golongan, siluet, kelas }: { golongan: Golongan; siluet?: boolean; kelas?: string }) {
  return <svg viewBox="0 0 200 120" className={`ilustrasi ${siluet ? 'siluet' : ''} ${kelas ?? ''}`} style={{ color: WARNA[golongan] }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: GAMBAR[golongan] }} />;
}
