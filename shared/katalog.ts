import type { Golongan } from './aturan.ts';

export interface EntriKatalog {
  id: string; merek: string; model: string; golongan: Golongan; kelangkaan: number; tahun: number | null; fakta: string | null;
}

/**
 * Katalog awal Indonesia: merek | model | kelangkaan 1-5 | tahun awal (kira-kira, di Indonesia) | fakta.
 * Tahun dikosongkan kalau belum pasti. Nama dipakai untuk mengenali kendaraan, tanpa logo pabrikan.
 */
const DATA: Partial<Record<Golongan, string>> = {
  hatchback: `
Toyota|Agya|1|2013|Kembaran Daihatsu Ayla dari program mobil murah ramah lingkungan.
Daihatsu|Ayla|1|2013|Namanya berarti cahaya dalam bahasa Sanskerta.
Honda|Brio|1|2012|Langganan daftar mobil terlaris di Indonesia.
Honda|Jazz|1|2004|Kursi belakangnya bisa dilipat ke atas.
Toyota|Yaris|1|2006|
Suzuki|Swift|2|2006|
Suzuki|Ignis|2|2017|
Suzuki|Karimun Wagon R|1|2013|
Suzuki|Karimun Kotak|2|1999|Bentuknya sekotak julukannya.
Kia|Picanto|2|2004|
Hyundai|Atoz|2|1999|
Datsun|Go|2|2014|
Nissan|March|2|2010|
Mazda|2|2|2010|
Toyota|Starlet|3|1985|
Daihatsu|Charade|3|1979|Terkenal dengan mesin tiga silindernya.
Honda|Civic Wonder|3|1984|Julukan untuk Civic generasi ketiga.
Mini|Cooper|3||
Mini|Klasik|4|1959|Mesinnya dipasang melintang supaya kabinnya lega.
Volkswagen|Golf|3||
Wuling|Air EV|1|2022|Mobil listrik mungil yang dirakit di Cikarang.
BYD|Dolphin|2|2024|
Wuling|Binguo EV|2|2023|`,
  sedan: `
Toyota|Vios|1|2003|Generasi awalnya banyak dipakai sebagai taksi.
Honda|City|1|1996|
Honda|Civic|2|1973|
Honda|Accord|2|1977|
Toyota|Corolla|2|1970|Salah satu nama mobil terlaris di dunia.
Toyota|Corolla DX|3|1979|Sedan kotak yang jadi langganan modifikasi.
Toyota|Camry|2|2002|
Toyota|Corona|3||
Toyota|Crown|4||
Toyota|Limo|1|2003|Versi armada dari Vios.
Suzuki|Baleno|2|1996|
Mitsubishi|Lancer|3||
Mazda|323|3||
Mercedes-Benz|C-Class|2|1993|
Mercedes-Benz|E-Class|2||
Mercedes-Benz|S-Class|3||
Mercedes-Benz|W123|4|1976|Dikenal awet sampai jutaan kilometer. Di sini akrab disebut Tiger.
BMW|3 Series|2||
BMW|3 Series E30|4|1982|
BMW|5 Series|3||
Bluebird|Taksi Sedan|1||Taksi biru yang gampang dikenali di kota besar.
BYD|Seal|3|2024|
Tesla|Model 3|4||
Volkswagen|Kodok|4||Nama resminya Volkswagen Type 1, atau Beetle.
Rolls-Royce|Phantom|5||
Bentley|Flying Spur|5||`,
  mpv: `
Toyota|Avanza|1|2003|Kembaran Xenia. Lama dijuluki mobil sejuta umat.
Daihatsu|Xenia|1|2003|Lahir bersamaan dengan Avanza.
Toyota|Veloz|1|2021|Dulu nama varian Avanza, lalu jadi model sendiri.
Toyota|Kijang Innova|1|2004|Penerus Kijang dengan mesin di depan dan penggerak belakang.
Toyota|Innova Zenix|2|2022|Innova pertama dengan pilihan hybrid.
Mitsubishi|Xpander|1|2017|Dirakit di Bekasi dan diekspor ke banyak negara.
Suzuki|Ertiga|1|2012|
Suzuki|APV|1|2004|
Honda|Mobilio|1|2014|
Honda|Freed|2|2009|Pintu gesernya jadi ciri khas.
Toyota|Calya|1|2016|
Daihatsu|Sigra|1|2016|
Nissan|Grand Livina|1|2007|
Nissan|Serena|2||
Wuling|Confero|1|2017|
Wuling|Cortez|2|2018|
Hyundai|Stargazer|1|2022|
Kia|Carens|2||
Isuzu|Panther|2|1991|Iklannya dikenal dengan slogan nyaris tak terdengar.
Toyota|Kijang Buaya|4|1977|Kap mesinnya membuka seperti mulut buaya. Ini Kijang generasi pertama.
Toyota|Kijang Doyok|3|1981|
Toyota|Kijang Super|2|1986|
Toyota|Kijang Kapsul|2|1997|Bentuknya membulat, beda dari Kijang kotak sebelumnya.
Mitsubishi|Kuda|2|1999|
Toyota|Alphard|2||Langganan antar jemput pejabat dan artis.
Toyota|Voxy|2|2017|
Denza|D9|3|2025|
Chevrolet|Spin|2|2013|`,
  suv: `
Toyota|Rush|1|2006|
Daihatsu|Terios|1|2006|
Toyota|Fortuner|1|2005|
Mitsubishi|Pajero Sport|1|2009|
Honda|CR-V|1|1999|
Honda|HR-V|1|2015|
Honda|BR-V|1|2016|
Honda|WR-V|2|2022|
Toyota|Raize|1|2021|
Daihatsu|Rocky|1|2021|
Toyota|Yaris Cross|2|2023|
Hyundai|Creta|1|2022|Dirakit di Cikarang.
Suzuki|XL7|1|2020|
Suzuki|Grand Vitara|2|2006|
Suzuki|Jimny|3||Generasi barunya sempat punya antrean inden yang panjang.
Suzuki|Jimny Katana|3||Penggerak dua roda, tapi tampangnya tetap petualang.
Daihatsu|Taft|3||Jip diesel yang akrab di medan berat.
Daihatsu|Feroza|3|1993|
Toyota|Hardtop|4||Land Cruiser seri 40. Wisatawan Bromo pasti kenal.
Toyota|Land Cruiser|3||
Toyota|Prado|3||
Jeep|Wrangler|3||
Willys|Jeep Willys|4|1941|Jip era Perang Dunia II yang kini jadi mobil wisata.
Nissan|X-Trail|2|2003|
Ford|Everest|2||
Land Rover|Defender|4||
Chery|Omoda 5|2|2023|
Chery|Tiggo|2||
Wuling|Almaz|2|2019|
Hyundai|Ioniq 5|2|2022|Mobil listrik pertama Hyundai yang dirakit di Indonesia.
BYD|Atto 3|2|2024|
Mazda|CX-5|2|2012|
Pindad|Maung|4||Kendaraan taktis ringan buatan Bandung.`,
  sport: `
Toyota|GR86|4||
Toyota|Supra|5||
Mazda|MX-5|4||Roadster ringan dengan dua kursi.
Honda|Civic Type R|4||
Nissan|GT-R|5||
Nissan|Skyline|5||
Ford|Mustang|4||
Porsche|911|4||Mesinnya selalu di belakang sejak generasi pertama.
Porsche|Boxster|4||
Ferrari|Semua model|5||
Lamborghini|Semua model|5||
McLaren|Semua model|5||`,
  pikap: `
Daihatsu|Gran Max Pikap|1|2007|Andalan pedagang keliling.
Suzuki|Carry Pikap|1||Dari sayur sampai pindahan kos, semua naik ini.
Mitsubishi|L300|1|1981|Bentuk kotaknya nyaris tidak berubah selama puluhan tahun.
Isuzu|Traga|2|2018|
Toyota|Hilux|2||
Mitsubishi|Triton|2||
Mitsubishi|Colt T120|3||
Mitsubishi|T120SS|2|1991|
Toyota|Kijang Pikap|2||
Ford|Ranger|2||
Chevrolet|LUV|3||
Esemka|Bima|4|2019|Pikap yang dirakit di Boyolali.`,
  van: `
Daihatsu|Gran Max Minibus|1|2007|
Daihatsu|Luxio|1|2009|
Suzuki|Carry Minibus|2||
Daihatsu|Zebra|2|1986|
Daihatsu|Hijet|3||
Toyota|HiAce|1||Langganan travel antarkota.
Isuzu|Elf Minibus|1||Banyak dipakai travel dan wisata.
Hyundai|H-1|2|2008|
Hyundai|Staria|2|2021|
Volkswagen|Kombi|4||Nama resminya Volkswagen Type 2.
Daihatsu|Espass|2|1995|
Umum|Ambulans|2||Kalau sirenenya menyala, beri jalan dulu, foto belakangan.
Umum|Mobil Jenazah|3||`,
  angkot: `
Angkot|Bogor|2||Warnanya hijau. Kota ini lama dijuluki kota seribu angkot.
Angkot|Bandung|2||Warna lisnya berbeda untuk tiap jurusan.
Angkot|Mikrolet Jakarta|2||Warna biru mudanya akrab di Jakarta.
Angkot|Mikrotrans JakLingko|1||Naiknya tinggal tempel kartu.
Angkot|Malang|2||Warnanya biru, jurusannya memakai singkatan nama terminal.
Angkot|Lyn Surabaya|2||Di Surabaya, angkot disebut lyn.
Angkot|Sudako Medan|2||Sebutan warga Medan untuk angkot.
Angkot|Pete-pete Makassar|2||Sebutan warga Makassar untuk angkot.
Angkot|Padang|3||Terkenal ceper, penuh stiker, dan suaranya kencang.
Angkot|Mikrolet Manado|3||Warnanya biru, penumpang duduk menghadap ke depan.
Angkot|Bemo Kupang|3||Musiknya kencang, dan tetap disebut bemo.
Angkot|Taksi Kuning Samarinda|3||
Angkot|Angkot Lain|1||Setiap kota punya warnanya sendiri.`,
  bus: `
Bus|Transjakarta|1|2004|Sistem bus cepat pertama di Asia Tenggara.
Bus|Transjakarta Gandeng|2||
Bus|Transjakarta Listrik|2|2022|
Bus|Bus Tingkat Wisata|3||
Bus|Trans Jogja|2|2008|
Bus|Trans Semarang|2||
Bus|Trans Metro|2||
Bus|Bus AKAP|1||AKAP artinya antarkota antarprovinsi.
Bus|Double Decker AKAP|2||
Bus|Bus Pariwisata|1||Banyak yang membawa klakson telolet.
Bus|Bus Medium|1||
Bus|Metromini|4||Bus oranye yang dulu merajai jalan Jakarta.
Bus|Kopaja|4||Koperasi angkutan Jakarta, hijau putih.
Bus|Bus Sekolah|2||
Bus|Damri|2||Didirikan pada 1946.
Bus|Bus Kayu|5||`,
  truk: `
Mitsubishi|Colt Diesel|1||Kepala kuningnya ada di mana-mana.
Mitsubishi|Fuso Fighter|1||
Hino|Dutro|1||
Hino|Ranger|1||
Isuzu|Elf Truk|1||
Isuzu|Giga|1||
Toyota|Dyna|1||
UD|Quester|2||
Scania|Truk|3||
Volvo|Truk|3||
Mercedes-Benz|Axor|2||
Truk|Bak Lukis|2||Lukisan dan kata-kata di baknya adalah seni jalanan Pantura.
Truk|Tangki|1||
Truk|Molen|2||Drumnya terus berputar supaya beton tidak mengeras.
Truk|Trailer Kontainer|1||
Truk|Pemadam Kebakaran|3||Kalau sedang bertugas, beri jalan dulu.
Truk|Sampah|1||
Truk|Derek|2||`,
  bebek: `
Honda|Supra X|1|1997|
Honda|Revo|1|2007|
Honda|Supra GTR|2|2016|
Honda|Astrea Grand|2|1991|
Honda|Astrea Prima|3||
Honda|Super Cub C70|3||Keluarga Super Cub adalah kendaraan bermotor terlaris di dunia.
Honda|Super Cub C125|3|2018|
Yamaha|Jupiter Z|1|2003|
Yamaha|Jupiter MX|1|2005|
Yamaha|MX King|1|2015|
Yamaha|Vega|1||
Yamaha|Alfa|3||
Suzuki|Satria F150|1|2004|
Suzuki|Smash|1|2003|
Suzuki|Shogun|2|1995|
Kawasaki|Kaze|2||`,
  matik: `
Honda|BeAT|1|2008|Motor yang paling sering kamu temui di jalan.
Honda|Vario|1|2006|
Honda|Scoopy|1|2010|
Honda|Genio|1|2019|
Honda|PCX|1|2010|
Honda|ADV|1|2019|
Honda|Stylo|2|2024|
Honda|Forza|3|2018|
Yamaha|Mio|1|2003|Skuter matik yang membuka jalan tren matik di Indonesia.
Yamaha|NMAX|1|2015|
Yamaha|Aerox|1|2016|
Yamaha|Fazzio|1|2022|
Yamaha|Filano|1|2022|
Yamaha|Lexi|2|2018|
Yamaha|XMAX|2|2017|
Yamaha|TMAX|4||
Suzuki|Nex|2|2012|
Suzuki|Burgman Street|2|2022|
Vespa|Matik|2||Vespa matik modern: Primavera, Sprint, LX, dan GTS.
Gesits|Gesits G1|3|2019|Motor listrik hasil riset kampus di Surabaya.
Umum|Motor Listrik Lain|2||
Umum|Motor Ojek Online|1||Jaket hijaunya kelihatan dari ujung jalan.`,
  motor_sport: `
Honda|CB150R|1|2012|
Honda|CBR150R|1||
Honda|CBR250RR|2|2016|Pertama kali diluncurkan di Indonesia.
Honda|CRF150L|1|2017|
Honda|GL Pro|3||
Honda|CB100|3||Motor lawas yang komunitasnya ada di banyak kota.
Honda|Tiger|2|1993|
Honda|Mega Pro|2|1999|
Yamaha|Vixion|1|2007|
Yamaha|R15|1|2014|
Yamaha|R25|2|2014|Diluncurkan perdana di Indonesia.
Yamaha|MT-15|2|2019|
Yamaha|XSR 155|2|2019|
Yamaha|RX-King|3||Suara dua taknya membuat orang menoleh.
Yamaha|WR 155 R|2|2019|
Yamaha|Scorpio|2|2001|
Kawasaki|Ninja 250|2|2008|
Kawasaki|Ninja 150|2||Ninja dua tak yang masih banyak penggemarnya.
Kawasaki|KLX 150|1|2009|
Kawasaki|W175|2|2017|
Kawasaki|Binter Merzy|4||
Suzuki|GSX-R150|2|2017|
Royal Enfield|Classic|3||
Harley-Davidson|Semua model|3||
Ducati|Semua model|4||
BMW|GS|3||
Triumph|Semua model|3||
BSA|Klasik|5||
Umum|Moge Lain|3||`,
  skuter_klasik: `
Vespa|Super|3||
Vespa|Sprint Klasik|3||
Vespa|PX|3||
Vespa|Excel|3||
Vespa|Congo|5||Sebutan untuk Vespa penghargaan bagi pasukan Garuda yang pulang dari Kongo.
Vespa|Gembel|4||Vespa rombakan ekstrem yang sering muncul di acara skuter.
Lambretta|Klasik|4||`,
  roda_tiga: `
Bajaj|Biru BBG|2||Berbahan bakar gas dan lebih senyap dari pendahulunya.
Bajaj|Oranye|5||Bajaj dua tak yang sudah pensiun dari jalan Jakarta.
Bajaj|Maxride|2||
Bemo|Bemo|5||Daihatsu Midget roda tiga yang datang pada awal 1960-an.
Umum|Motor Roda Tiga Bak|1||Tosa, Viar, dan kawan-kawannya.
Umum|Bentor|2||Becak motor, dengan bentuk berbeda di tiap daerah.
Umum|Betor Medan|3||Becak motornya di samping, bukan di depan.
Umum|Becak Siantar|5||Becak motor Pematangsiantar memakai motor BSA tua.
Piaggio|Ape|4||Ape berarti lebah dalam bahasa Italia.`,
  tradisional: `
Umum|Becak|2||Penumpang di depan, pengayuh di belakang.
Umum|Becak Hias|3||
Umum|Delman|3||
Umum|Andong Yogyakarta|3||Rodanya empat. Delman biasanya dua.
Umum|Cidomo Lombok|3||Gabungan nama cikar, dokar, dan mobil.
Umum|Gerobak Sapi|4||
Umum|Sepeda Onthel|2||
Umum|Odong-odong|2||
Umum|Kereta Kelinci|2||`,
  kereta: `
KAI|KRL Commuter Line|1||
MRT|Ratangga|2|2019|Nama rangkaian MRT Jakarta, diambil dari kata kereta perang.
LRT|Jabodebek|2|2023|Berjalan tanpa masinis di kabin.
LRT|Palembang|3|2018|LRT pertama yang beroperasi di Indonesia.
KCIC|Whoosh|3|2023|Kereta cepat pertama di Asia Tenggara.
KAI|Lokomotif CC206|2|2013|
KAI|Lokomotif CC201|2|1977|
KAI|Kereta Ukur|4||
Museum|Lokomotif Uap|5||Beberapa masih dijalankan di Ambarawa.`,
};

const siput = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** Kunci tetap untuk merek + model, juga untuk model baru dari hasil pengenalan. */
export const idModel = (merek: string, model: string) => siput(`${merek} ${model}`);

export const KATALOG: EntriKatalog[] = Object.entries(DATA).flatMap(([gol, teks]) =>
  teks.trim().split('\n').map((baris) => {
    const [merek, model, k, tahun, fakta] = baris.split('|') as [string, string, string, string?, string?];
    return {
      id: idModel(merek, model), merek, model, golongan: gol as Golongan,
      kelangkaan: Number(k), tahun: tahun ? Number(tahun) : null, fakta: fakta || null,
    };
  }));

/** Nama untuk layar. Merek penampung seperti "Umum" tidak ditampilkan. */
export function namaModel(m: { merek: string; model: string }): string {
  if (['Umum', 'Museum', 'Truk', 'Bus', 'Bemo'].includes(m.merek)) return m.merek === 'Truk' ? `Truk ${m.model}` : m.model;
  if (m.model === 'Semua model') return m.merek;
  return `${m.merek} ${m.model}`;
}
