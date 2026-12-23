import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { namaKelangkaan } from '../../shared/aturan.ts';
import type { GalatApi } from './api.ts';

const IKON = {
  peta: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14', garasi: 'M3 21V9l9-5 9 5v12M7 21v-9h10v9M7 16h10', kamera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  katalog: 'M4 5q4-2 8 0 4-2 8 0v14q-4-2-8 0-4-2-8 0zM12 5v14', piala: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4q0 5 4 5M17 6h3q0 5-4 5M12 14v4M8 20h8', misi: 'M5 21V4M5 5h13l-3 4 3 4H5',
  teman: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20q0-6 6-6t6 6M16 11a3 3 0 1 0-1-6M17 14q4 .5 4 6', tukar: 'M4 8h14l-4-4M20 16H6l4 4', kembali: 'M15 5l-7 7 7 7', tutup: 'M6 6l12 12M18 6 6 18',
  bintang: 'M12 4l2.5 5.2 5.5.8-4 4 1 5.6-5-2.7-5 2.7 1-5.6-4-4 5.5-.8z', bidik: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', bagi: 'M12 15V4M8 8l4-4 4 4M5 12v8h14v-8', bendera: 'M6 21V4h11l-2 4 2 4H6',
  sampah: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', cari: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5', pos: 'M12 21s7-6.5 7-11a7 7 0 0 0-14 0c0 4.5 7 11 7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', api: 'M12 21q-6 0-6-6 0-4 4-7 0 3 2 4 1-5-1-9 7 3 7 11 0 7-6 7z', cek: 'M5 12l5 5 9-11', panah: 'M9 5l7 7-7 7', koin: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 8v8M9.5 10h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4', bingkai: 'M4 4h16v16H4zM8 8h8v8H8z',
} as const;
export function Ikon({ n, isi }: { n: keyof typeof IKON; isi?: boolean }) {
  return <svg className="ikon" viewBox="0 0 24 24" aria-hidden="true" fill={isi ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"><path d={IKON[n]} /></svg>;
}

/** Kode wilayah, digambar seperti potongan pelat nomor. */
export const Pelat = ({ kode, redup }: { kode: string; redup?: boolean }) => <span className={`pelat ${redup ? 'redup' : ''}`}>{kode}</span>;

/** Kelangkaan selalu punya nama dan jumlah garis, tidak hanya warna. */
export function Garis({ t }: { t: number }) {
  return <span className={`garis k${t}`}><span aria-hidden="true">{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= t ? 'isi' : ''} />)}</span>{namaKelangkaan(t)}</span>;
}

export function Kepala({ judul, kembali, kanan, anak }: { judul: string; kembali?: boolean; kanan?: ReactNode; anak?: ReactNode }) {
  return <header className="kepala">
    <div className="kepala-atas">
      {kembali && <button className="bulat" onClick={mundur} aria-label="Kembali"><Ikon n="kembali" /></button>}
      <h1>{judul}</h1>{kanan}
    </div>{anak}
  </header>;
}

export function Bilah({ nilai, dari, label }: { nilai: number; dari: number; label: string }) {
  return <div className="bilah" role="progressbar" aria-label={label} aria-valuenow={nilai} aria-valuemin={0} aria-valuemax={dari}><i style={{ width: `${Math.min(100, (nilai / Math.max(1, dari)) * 100)}%` }} /></div>;
}

export function Muat({ galat, coba }: { galat: GalatApi | null; coba: () => void }) {
  if (galat) return <div className="kosong" role="alert"><p>{galat.message}</p><button className="tombol dua" onClick={coba}>Coba lagi</button></div>;
  return <div className="memuat" role="status" aria-label="Memuat"><i /><i /><i /></div>;
}

export function Lembar({ judul, tutup, children }: { judul: string; tutup: () => void; children: ReactNode }) {
  const r = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = r.current!; d.showModal(); return () => d.close(); }, []);
  return <dialog ref={r} className="lembar" aria-label={judul} onCancel={(e) => { e.preventDefault(); tutup(); }} onClick={(e) => { if (e.target === r.current) tutup(); }}>
    <div className="lembar-isi">
      <div className="lembar-kepala"><h2>{judul}</h2><button className="bulat" onClick={tutup} aria-label="Tutup"><Ikon n="tutup" /></button></div>
      {children}
    </div>
  </dialog>;
}

// ---------- Pesan singkat ----------
let pesan: { id: number; teks: string; galat: boolean } | null = null;
const dengar = new Set<() => void>();
let jam: ReturnType<typeof setTimeout>;
export function kabar(teks: string, galat = false) {
  pesan = { id: Date.now(), teks, galat };
  dengar.forEach((f) => f());
  clearTimeout(jam);
  jam = setTimeout(() => { pesan = null; dengar.forEach((f) => f()); }, 3500);
}
export function Kabar() {
  const p = useSyncExternalStore((f) => { dengar.add(f); return () => { dengar.delete(f); }; }, () => pesan);
  // Popover berada di lapisan teratas, jadi pesan tetap terbaca di atas lembar yang sedang terbuka.
  const r = useRef<HTMLDivElement>(null);
  useEffect(() => { const d = r.current!; if (d.matches(':popover-open')) d.hidePopover(); if (p) d.showPopover(); }, [p]);
  return <div ref={r} popover="manual" className="kabar-tempat" role="status" aria-live="polite">{p && <div key={p.id} className={`kabar ${p.galat ? 'galat' : ''}`}>{p.teks}</div>}</div>;
}

/** Menjalankan aksi sekali jalan, mengunci tombol, dan menampilkan galat sebagai pesan. */
export function useAksi() {
  const [sibuk, setSibuk] = useState(false);
  const jalan = async (f: () => Promise<void>) => {
    if (sibuk) return;
    setSibuk(true);
    try { await f(); } catch (e) { kabar(e instanceof Error ? e.message : 'Ada gangguan.', true); } finally { setSibuk(false); }
  };
  return [sibuk, jalan] as const;
}

// ---------- Navigasi ----------
const nav = new Set<() => void>();
const kabariNav = () => nav.forEach((f) => f());
addEventListener('popstate', kabariNav);
let dalam = 0;
export function pergi(ke: string, ganti = false) {
  if (ke === location.pathname) return;
  if (ganti) history.replaceState(null, '', ke); else { history.pushState(null, '', ke); dalam++; }
  scrollTo(0, 0);
  kabariNav();
}
export function mundur() { if (dalam > 0) { dalam--; history.back(); } else pergi('/', true); }
export const useJalur = () => useSyncExternalStore((f) => { nav.add(f); return () => { nav.delete(f); }; }, () => location.pathname);

export const angka = (n: number) => n.toLocaleString('id-ID');
export const tanggal = (s: string) => new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
export const juta = (n: number) => (n >= 1000 ? `Rp${(n / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} M` : `Rp${Math.round(n).toLocaleString('id-ID')} jt`);
