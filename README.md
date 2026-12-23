# Vehicol

Game koleksi kendaraan Indonesia. Foto kendaraan yang kamu temui di jalan, game mengenali mereknya, memotongnya jadi stiker, dan menyimpannya sebagai kartu. Katalog awal berisi 295 kendaraan, dari Avanza dan BeAT sampai angkot, bajaj, bemo, dan bus telolet.

Aplikasi web yang bisa dipasang di layar utama ponsel (PWA). Satu server Node dan satu Postgres.

## Coba di komputer

Butuh Node 22.18 ke atas dan Docker, atau Postgres 14 ke atas milikmu sendiri lewat `DATABASE_URL`.

```sh
docker run -d --name vehicol-db -p 5432:5432 -e POSTGRES_USER=vehicol -e POSTGRES_PASSWORD=vehicol postgres:16-alpine
npm install
npm run dev    # buka http://localhost:5173
```

Tanpa kunci API, `npm run dev` memakai **mode demo**: tebakannya acak dan selalu ditandai di layar. Untuk pengenalan sungguhan:

```sh
ANTHROPIC_API_KEY=... npm run dev
```

atau masuk lewat `ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart` lalu jalankan `PENGENAL=claude npm run dev`.

Kamera di ponsel hanya jalan lewat HTTPS, jadi uji di ponsel paling mudah setelah deploy.

## Deploy

```sh
cp .env.example .env    # isi domain, sandi database, dan kunci API
docker compose up -d --build
```

Panduan lengkap, termasuk hosting tanpa server sendiri, cadangan, dan moderasi: [docs/06-deploy.md](docs/06-deploy.md).

## Perintah

| Perintah | Guna |
|---|---|
| `npm run cek` | Periksa tipe |
| `npm test` | Tes aturan dan API. Buat dulu databasenya: `docker exec vehicol-db createdb -U vehicol vehicol_uji`. Isinya dihapus setiap kali |
| `npm run build` lalu `npm run e2e` | Main penuh di Chromium: scan, stiker, teman, tukar. Butuh `playwright` dan database `vehicol_uji` |
| `npm run cek-ai` | Satu panggilan sungguhan untuk memeriksa kunci API dan model |
| `node alat/uji-pengenal.ts folder` | Mengukur akurasi, waktu, dan biaya dengan fotomu sendiri |
| `npm start` | Server produksi, setelah `npm run build` |

## Isi repo

| Folder | Isi |
|---|---|
| `shared/` | Aturan main dan katalog, dipakai server dan web |
| `server/` | API, pengenalan, gambar, migrasi database |
| `web/` | Klien React |
| `tes/` | Tes aturan, API, dan alur penuh |
| `docs/` | [Konsep](docs/01-konsep-game.md), [arsitektur](docs/02-arsitektur.md), [UI dan UX](docs/03-ui-ux.md), [tahapan](docs/04-tahapan.md), [riset](docs/05-riset.md), [deploy](docs/06-deploy.md) |

## Kredit

Model pemotong stiker: DeepLab v3 dan MediaPipe, Google, Apache 2.0. Peta: OpenFreeMap, data © kontributor OpenStreetMap. Huruf: Barlow, SIL OFL 1.1. Nama merek hanya dipakai untuk menyebut kendaraan, tanpa afiliasi dengan pabrikan mana pun.
