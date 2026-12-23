create table pemain (
  id uuid primary key default gen_random_uuid(),
  nama text not null check (char_length(nama) between 3 and 16),
  sandi_hash text,
  pemulihan_hash text,
  kode_teman text not null unique,
  avatar text not null default 'angkot',
  xp integer not null default 0 check (xp >= 0),
  koin integer not null default 0 check (koin >= 0),
  bingkai text[] not null default '{polos}',
  beruntun integer not null default 0,
  beruntun_terbaik integer not null default 0,
  hari_terakhir date,
  libur_terakhir date,
  sembunyi_papan boolean not null default false,
  diblokir boolean not null default false,
  dibuat timestamptz not null default now(),
  terakhir timestamptz not null default now()
);
create unique index pemain_nama on pemain (lower(nama));

create table sesi (
  token_hash text primary key,
  pemain_id uuid not null references pemain on delete cascade,
  kedaluwarsa timestamptz not null
);
create index sesi_pemain on sesi (pemain_id);

create table model (
  id text primary key,
  merek text not null,
  model text not null,
  golongan text not null,
  kelangkaan smallint not null check (kelangkaan between 1 and 5),
  tahun integer,
  fakta text,
  sumber text not null default 'katalog' check (sumber in ('katalog', 'ai')),
  aktif boolean not null default true,
  urut integer not null default 0,
  dibuat timestamptz not null default now()
);

create table foto (
  id uuid primary key default gen_random_uuid(),
  pemain_id uuid references pemain on delete cascade,
  mime text not null,
  isi bytea not null,
  dibuat timestamptz not null default now()
);
alter table foto alter column isi set storage external;
create index foto_pemain on foto (pemain_id);

create table scan (
  id uuid primary key default gen_random_uuid(),
  pemain_id uuid not null references pemain on delete cascade,
  status text not null default 'dibuka'
    check (status in ('dibuka', 'diproses', 'menunggu', 'disimpan', 'gagal', 'batal')),
  mode text not null check (mode in ('otomatis', 'sendiri')),
  hari date not null,
  lat double precision,
  lng double precision,
  sel text,
  sidik bit(64),
  hasil jsonb,
  foto_id uuid references foto on delete set null,
  dibuat timestamptz not null default now()
);
create index scan_pemain on scan (pemain_id, dibuat desc);
create index scan_sel on scan (sel) where sidik is not null;

create table kartu (
  id uuid primary key default gen_random_uuid(),
  pemain_id uuid not null references pemain on delete cascade,
  penemu_id uuid references pemain on delete set null,
  scan_id uuid unique references scan on delete set null,
  model_id text not null references model,
  foto_id uuid references foto on delete set null,
  stiker_id uuid references foto on delete set null,
  kelangkaan smallint not null check (kelangkaan between 1 and 5),
  generasi text,
  tahun_dari integer,
  tahun_sampai integer,
  warna text,
  kode_pelat text,
  lencana text[] not null default '{}',
  mutu smallint not null default 1,
  spesifikasi jsonb not null default '{}',
  catatan text,
  -- Dibulatkan ke 3 desimal (sekitar 110 m) dan hanya dikirim ke pemiliknya.
  lat double precision,
  lng double precision,
  sel text,
  xp integer not null,
  poin_papan integer not null default 0,
  terverifikasi boolean not null,
  dikoreksi boolean not null default false,
  bingkai text not null default 'polos',
  favorit boolean not null default false,
  dibuat timestamptz not null default now(),
  dilepas timestamptz
);
create index kartu_pemain on kartu (pemain_id, dibuat desc) where dilepas is null;
create index kartu_penemu on kartu (penemu_id, dibuat);
create index kartu_papan on kartu (dibuat) where poin_papan > 0;
create index kartu_sel on kartu (sel, dibuat);

create table penemuan (
  pemain_id uuid not null references pemain on delete cascade,
  model_id text not null references model,
  jumlah integer not null default 1,
  lewat_tukar boolean not null default false,
  terverifikasi boolean not null default false,
  pertama timestamptz not null default now(),
  primary key (pemain_id, model_id)
);

create table pelat (
  pemain_id uuid not null references pemain on delete cascade,
  kode text not null,
  pertama timestamptz not null default now(),
  primary key (pemain_id, kode)
);

create table incaran (
  pemain_id uuid not null references pemain on delete cascade,
  model_id text not null references model,
  primary key (pemain_id, model_id)
);

create table jatah (
  pemain_id uuid not null references pemain on delete cascade,
  hari date not null,
  dipakai integer not null default 0 check (dipakai >= 0),
  bonus integer not null default 0,
  beli integer not null default 0,
  primary key (pemain_id, hari)
);

create table misi_klaim (
  pemain_id uuid not null references pemain on delete cascade,
  periode date not null,
  misi text not null,
  primary key (pemain_id, periode, misi)
);

create table pos_klaim (
  pemain_id uuid not null references pemain on delete cascade,
  hari date not null,
  sel text not null,
  primary key (pemain_id, hari, sel)
);

create table teman (
  id uuid primary key default gen_random_uuid(),
  dari uuid not null references pemain on delete cascade,
  ke uuid not null references pemain on delete cascade,
  diterima boolean not null default false,
  dibuat timestamptz not null default now(),
  check (dari <> ke)
);
create unique index teman_pasangan on teman (least(dari, ke), greatest(dari, ke));

create table tukar (
  id uuid primary key default gen_random_uuid(),
  dari uuid not null references pemain on delete cascade,
  ke uuid not null references pemain on delete cascade,
  kartu_dari uuid[] not null,
  kartu_ke uuid[] not null,
  status text not null default 'menunggu' check (status in ('menunggu', 'selesai', 'ditolak', 'batal')),
  dibuat timestamptz not null default now(),
  selesai timestamptz
);
create index tukar_dari on tukar (dari, dibuat desc);
create index tukar_ke on tukar (ke, dibuat desc);

create table laporan (
  id uuid primary key default gen_random_uuid(),
  pelapor uuid references pemain on delete set null,
  sasaran_pemain uuid references pemain on delete cascade,
  sasaran_kartu uuid references kartu on delete cascade,
  alasan text not null,
  status text not null default 'baru' check (status in ('baru', 'selesai')),
  dibuat timestamptz not null default now()
);

create table podium (
  bulan text not null,
  peringkat smallint not null,
  pemain_id uuid references pemain on delete set null,
  nama text not null,
  poin integer not null,
  primary key (bulan, peringkat)
);

create table pemakaian_ai (
  hari date primary key,
  jumlah integer not null default 0,
  gagal integer not null default 0,
  token_masuk bigint not null default 0,
  token_keluar bigint not null default 0
);
