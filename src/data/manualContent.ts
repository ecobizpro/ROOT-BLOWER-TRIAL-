import type { ActiveTab } from './blowerPhysics';

export interface NarrativeBlock {
  id: string;
  code: string;
  title: string;
  lead: string;
  paragraphs: string[];
  highlights?: { title: string; detail: string }[];
  targetTab?: ActiveTab;
  targetLabel?: string;
}

export interface ModuleGuideItem {
  code: string;
  name: string;
  tab: ActiveTab;
  role: string;
  description: string;
}

export interface TechnicalParam {
  symbol: string;
  name: string;
  unit: string;
  meaning: string;
  purpose: string;
  typicalRange: string;
}

export interface TechnicalFormula {
  label: string;
  tex: string;
  note: string;
}

export interface TechnicalChapter {
  id: string;
  code: string;
  title: string;
  standardTag: string;
  targetTab: ActiveTab;
  targetLabel: string;
  processNarrative: string[];
  parameters: TechnicalParam[];
  formulas: TechnicalFormula[];
  rulesOfThumb: { rule: string; detail: string }[];
  standards: string[];
}

export interface MasterRuleItem {
  domain: string;
  metric: string;
  ruleValue: string;
  implication: string;
}

export interface TroubleshootingItem {
  symptom: string;
  cause: string;
  action: string;
}

export const NARRATIVE_BLOCKS: NarrativeBlock[] = [
  {
    id: 'nar-1',
    code: 'I',
    title: 'Apa Itu RootsBlower CAD & CAE?',
    lead: 'Platform rekayasa terintegrasi berbasis browser untuk merancang, menyimulasikan, menghitung, dan mendokumentasikan paket Roots Blower industri dari DN40 hingga DN300 dalam satu ruang kerja.',
    paragraphs: [
      'Dalam praktik rekayasa industri sehari-hari—baik di proyek IPAL/STP (pengolahan air limbah), aerasi akuakultur, pneumatic conveying semen/tepung, maupun sistem udara proses—merancang satu paket Roots Blower sering kali memakan waktu panjang karena alat kerja yang terpecah-pecah. Insinyur harus membuka katalog vendor PDF untuk memilih ukuran bore, berpindah ke spreadsheet Excel untuk menghitung debit dan daya, memakai perangkat lunak CAD desktop yang berat hanya untuk memeriksa susunan 3D dan dimensi skid, lalu membuka kalkulator terpisah untuk sizing pulley V-belt, motor listrik, kabel PUIL, dan tingkat kebisingan.',
      'RootsBlower CAD & CAE lahir untuk menyatukan seluruh rantai kerja tersebut ke dalam satu aplikasi web modern yang ringan namun berstandar industri. Di dalamnya, model 3D WebGL (Three.js), gambar teknik 2D bergaya ISO, mesin perhitungan multi-fisika (Termodinamika, Simulasi CFD, FEA & Modal, Multibody Dynamics, dan Akustik), kalkulator transmisi Pulley–V-Belt, kalkulator Electric Motor & kelistrikan PUIL 2020, hingga generator laporan PDF A–Z dan ekspor HTML offline hidup berdampingan dan saling tersinkronisasi secara real-time.',
      'Seluruh komputasi fisika dijalankan langsung di sisi klien (browser) tanpa bergantung pada server pemrosesan eksternal atau lisensi CAD yang mahal. Artinya, begitu pengguna mengubah diameter bore (DN40–DN300), jenis rotor (3-Lobe atau Bi-Lobe), putaran poros (RPM), atau tekanan kerja (ΔP), dampak teknisnya langsung menjalar ke kurva termodinamika, profil aliran dan pulsasi CFD, tegangan Von Mises dan defleksi FEA, beban gigi/bearing/isolator MBD, hingga rekomendasi sabuk V-belt dan ukuran motor IEC.',
    ],
    targetTab: 'viewport',
    targetLabel: 'Lihat CAD Assembly 3D',
  },
  {
    id: 'nar-2',
    code: 'II',
    title: 'Tujuan Strategis & Manfaat Nyata',
    lead: 'Menjembatani kecepatan bisnis (tender & penjualan) dengan ketelitian rekayasa (desain mekanik, kelistrikan, dan keselamatan kerja).',
    paragraphs: [
      'Tujuan utama aplikasi ini adalah mempercepat siklus pengambilan keputusan teknis sekaligus menurunkan risiko kesalahan hitung pada tahap preliminary sizing dan verifikasi desain. Apa yang sebelumnya membutuhkan berjam-jam lintas file dan tim dapat dievaluasi secara komprehensif dalam hitungan menit dengan jejak rumus dan standar ilmiah yang transparan.',
      'Selain untuk insinyur desain dan tim EPC, platform ini juga memberikan nilai tambah besar bagi tim teknis lapangan, sales engineer saat presentasi ke klien, serta dunia pendidikan teknik mesin sebagai laboratorium virtual interaktif yang memperlihatkan keterkaitan nyata antara geometri rotor, fluida, panas, struktur, dinamika mekanis, dan energi listrik.',
    ],
    highlights: [
      {
        title: 'Mempercepat Proses Sizing & Tender',
        detail:
          'Pemilihan kelas bore DN40–DN300, dimensi paket skid, daya motor IEC, sabuk V-belt, dan proteksi panel listrik selesai dalam satu alur kerja dan langsung dapat diekspor ke laporan PDF A4 siap lampir.',
      },
      {
        title: 'Meminimalkan Risiko Kesalahan Desain',
        detail:
          'Peringatan otomatis aktif secara real-time untuk suhu discharge kritis (≥120°C), tegangan Von Mises & Safety Factor rendah, kecepatan sabuk berlebih, tegangan T₁ melebihi batas ISO 5292, wrap angle <120°, arus start DOL tinggi, dan jatuh tegangan kabel >3%.',
      },
      {
        title: 'Transparansi Ilmiah & Auditabilitas',
        detail:
          'Setiap hasil hitung tidak muncul sebagai "kotak hitam". Pengguna dapat membaca persamaan simbolik, substitusi angka aktif melalui MathJax 3, serta melacak referensi resmi [1]–[12] (ISO, IEC, DIN, AGMA, PUIL 2020, Shigley, Çengel, White).',
      },
      {
        title: 'Efisiensi Energi & Biaya Operasi (OPEX)',
        detail:
          'Perbandingan langsung kelas motor IE1 vs IE2/IE3/IE4, metode starting (DOL, Star-Delta, Soft Starter, VFD), dan koreksi faktor daya (capacitor bank) membantu menekan tagihan listrik PLN tahunan.',
      },
      {
        title: 'Kepatuhan K3 & Keandalan Mesin',
        detail:
          'Analisis spektrum kebisingan pita oktaf (Permenaker No. 5/2018), evaluasi vibrasi RMS (ISO 20816-3), umur lelah bearing (ISO 281 L₁₀ₕ), dan isolator 4-mount skid mencegah kegagalan dini serta paparan bising berlebih.',
      },
      {
        title: 'Portabilitas Penuh & Offline-Ready',
        detail:
          'Dapat dibuka melalui browser desktop, tablet, maupun ponsel di lapangan tanpa instalasi. Fitur Export HTML menghasilkan satu berkas mandiri tanpa CDN yang tetap beroperasi 100% tanpa koneksi internet.',
      },
    ],
  },
  {
    id: 'nar-3',
    code: 'III',
    title: 'Kelebihan Utama Platform Dibanding Metode Konvensional',
    lead: 'Perpaduan unik antara kedalaman teknik mesin, interaktivitas 3D/2D real-time, dan kemudahan distribusi dokumen.',
    paragraphs: [
      'Berbeda dari spreadsheet statis yang hanya menampilkan deretan angka kaku, atau viewer CAD pasif yang tidak mengerti fisika di balik bentuknya, RootsBlower CAD & CAE menghubungkan geometri, fisika, dan dokumentasi menjadi satu kesatuan utuh.',
    ],
    highlights: [
      {
        title: '15+ Modul Rekayasa dalam Satu Tab Browser',
        detail:
          'Mulai dari CAD Assembly 3D, Katalog DN40–300, Exploded 1–22, Detail Parts #1–#31, Simulasi CFD, FEA, Multibody Dynamics, Pulley & V-Belt, Electric Motor, Akustik, Termodinamika, Kalkulator Ilmiah MathJax, Sheet 2D ISO, Manual A–Z, hingga Report PDF & Export Offline.',
      },
      {
        title: 'Visualisasi 3D PBR Realistis & Mode Inspeksi Lengkap',
        detail:
          'Mendukung Shaded With Edges, Shaded, Wireframe, Section View (potongan casing/silencer/belt guard), slider Explode 0–100%, perbandingan berdampingan 3-Lobe vs Bi-Lobe, kontur warna CAE (CFD/FEA/Modal/Akustik), Streamlines, dan overlay CFD Mesh independen.',
      },
      {
        title: 'Model Komponen Detail (#1–#31) 3D & 2D',
        detail:
          'Seluruh komponen internal bare-shaft maupun eksternal (pulley motor & blower, electric motor TEFC lengkap dengan nameplate, belt guard berlubang, silencer, flexible joint, relief/check valve, gauge, dan skid UNP) tersedia dalam tampilan ganda 3D & 2D.',
      },
      {
        title: 'Animasi Fisika Pulley & Limitasi Tegangan T₁',
        detail:
          'Skematik V-belt beranimasi sinkron mengikuti rasio diameter d₁/d₂ (termasuk creep ~1,5%), kecepatan sabuk linear, arah sisi kencang T₁ / sisi kendor T₂, dan bilah limitasi tegangan T₁ resmi ISO 5292 / DIN 7753 untuk setiap profil SPZ–SPC.',
      },
      {
        title: 'Kalkulator Aman & Persamaan LaTeX Hidup',
        detail:
          'Dilengkapi parser matematika aman (tanpa eval) dengan tombol sisip cepat variabel blower aktif serta 16 kartu rumus MathJax yang otomatis diperbarui setiap kali angka berubah.',
      },
      {
        title: 'Dokumen A–Z Siap Cetak & Unduh',
        detail:
          'Selain cetak langsung dari Manual WebApp, tab Report & Export merakit laporan rekayasa PDF A4 multi-halaman lengkap (sampul, data proyek, seluruh modul A–N, BOM 31 item, daftar pustaka, dan blok tanda tangan) ditambah berkas HTML offline.',
      },
    ],
  },
];

export const MODULE_ARCHITECTURE: ModuleGuideItem[] = [
  {
    code: '01',
    name: 'CAD Assembly 3D',
    tab: 'viewport',
    role: 'Visualisasi & CAE 3D',
    description:
      'Model rakitan penuh berbasis Three.js dengan orbit/zoom/pan, kamera preset, Section View, Explode, Display Style (Shaded/Edges/Wireframe), kontur CFD/FEA/Modal/Akustik, tombol Run CFD Solve, Feature Tree, dan Snapshot PNG ber-watermark MST.',
  },
  {
    code: '02',
    name: 'Katalog DN40–300',
    tab: 'catalog',
    role: 'Sizing & Dimensi',
    description:
      'Database 10 kelas bore standar (DN40–DN300) yang menghitung debit, daya poros, frame motor IEC, ukuran skid UNP, dan dimensi seluruh aksesori serta tombol penerapan langsung ke 3D.',
  },
  {
    code: '03',
    name: 'Exploded 1–22',
    tab: 'exploded',
    role: 'Urutan Perakitan',
    description:
      'Diagram pecah (exploded view) interaktif untuk mengidentifikasi komponen internal bare-shaft, urutan pembongkaran/perakitan, material, dan kuantitas.',
  },
  {
    code: '04',
    name: 'Detail Parts 3D/2D',
    tab: 'parts',
    role: 'Inspeksi Komponen',
    description:
      'Studio 31 part (#1–#22 internal bare-shaft, #23–#31 pulley, motor, belt guard, aksesoris & skid) dalam format 3D bertekstur dan gambar teknik 2D ISO terskala.',
  },
  {
    code: '05',
    name: 'Analisis CFD',
    tab: 'cfd',
    role: 'Fluida & Pulsasi',
    description:
      'Analisis Reynolds, Mach, Strouhal, kecepatan pipa & tip rotor, jet kebocoran celah 0,12 mm, rugi tekan silencer, dan grafik gelombang pulsasi 360° (3-Lobe vs Bi-Lobe).',
  },
  {
    code: '06',
    name: 'FEA & Modal',
    tab: 'fea',
    role: 'Struktur & Getaran',
    description:
      'Evaluasi torsi, gaya gas & V-belt, tegangan Von Mises puncak (Kt), Safety Factor, lendutan poros Euler–Bernoulli, serta analisis resonansi modal dan grade RMS ISO 20816-3.',
  },
  {
    code: '07',
    name: 'Multibody (MBD)',
    tab: 'mbd',
    role: 'Dinamika Terkopel',
    description:
      'Simulasi dinamika multi-benda analitik untuk gaya timing gear heliks, riak torsi & inersia rotor, belt whip, umur lelah bearing ISO 281 L₁₀ₕ, dan transmisibilitas isolator karet 4-mount.',
  },
  {
    code: '08',
    name: 'Pulley & V-Belt',
    tab: 'pulley',
    role: 'Transmisi Mekanis',
    description:
      'Kalkulator sabuk V sempit SPZ/SPA/SPB/SPC (ISO 4183/4184/5292) lengkap dengan animasi puli & sabuk, gauge defleksi, allowance rel, dan limitasi tegangan T₁.',
  },
  {
    code: '09',
    name: 'Electric Motor',
    tab: 'motor',
    role: 'Daya & PUIL 2020',
    description:
      'Pemilihan motor induksi IEC 60034 (IE1–IE4), perbandingan starter (DOL/Y–Δ/Soft Starter/VFD), MCB/TOR/kabel/ΔV PUIL 2020, capacitor bank, dan estimasi tarif PLN.',
  },
  {
    code: '10',
    name: 'Analisis Kebisingan',
    tab: 'noise',
    role: 'Akustik & K3',
    description:
      'Spektrum oktaf 63 Hz–8 kHz A-weighted, simulasi atenuasi intake/discharge silencer & enclosure, kurva jarak 1–30 m, serta batas jam kerja Permenaker No. 5/2018.',
  },
  {
    code: '11',
    name: 'Termodinamika',
    tab: 'thermo',
    role: 'Panas & Eksergi',
    description:
      'Diagram P–V & T–s interaktif, kompresi isokorik vs isentropik/isotermal, koreksi elevasi & kelembaban, neraca energi, destruksi eksergi Gouy–Stodola, dan ekspor CSV.',
  },
  {
    code: '12',
    name: 'Kalkulator MathJax',
    tab: 'calculator',
    role: '16 Rumus & Ilmiah',
    description:
      'Rumus 01–16 tersubstitusi live dengan sitasi ilmiah [1]–[10] yang dapat diklik, ringkasan multi-fisika real-time, serta kalkulator ilmiah aman.',
  },
  {
    code: '13',
    name: 'Gambar Teknik 2D',
    tab: 'drawing',
    role: 'Drafting ISO',
    description:
      'Lembar gambar kerja 2D lengkap dengan potongan profil rotor konjugat, anotasi aliran/tegangan aktif, dan etiket teknik.',
  },
  {
    code: '14',
    name: 'Report & Export',
    tab: 'report',
    role: 'PDF & HTML Offline',
    description:
      'Pembangkit laporan PDF A4 rekayasa A–Z (Bagian A–N, BOM #1–#31, referensi [1]–[12]) dan ekspor WebApp standalone `.html` 100% offline.',
  },
];

export const TECHNICAL_CHAPTERS: TechnicalChapter[] = [
  {
    id: 'tech-1',
    code: 'T1',
    title: 'Performa & Kapasitas Roots Blower (Positive Displacement)',
    standardTag: 'ISO 1217:2009',
    targetTab: 'catalog',
    targetLabel: 'Buka Katalog DN40–300',
    processNarrative: [
      'Roots Blower adalah mesin perpindahan positif (positive displacement) non-kompresi internal: dua rotor berprofil epikikloid–hipokikloid konjugat (2-lobe atau 3-lobe) berputar berlawanan arah secara tersinkronisasi oleh sepasang timing gear heliks sehingga tidak pernah saling bersentuhan. Celah operasi presisi (sekitar 0,10–0,18 mm tergantung ukuran bore) mencegah gesekan logam namun menimbulkan aliran balik kecil (slip/backflow).',
      'Saat rotor berputar, kantong udara pada sisi hisap (intake) terperangkap di antara lekuk rotor dan dinding casing bagian dalam, lalu diangkut tanpa perubahan volume menuju sisi tekan (discharge). Begitu kantong udara membuka ke ruang discharge yang bertekanan lebih tinggi, udara bertekanan mengalir balik sejenak hingga tekanan seimbang, lalu seluruh volume didorong keluar. Karena itu, debit udara blower hampir konstan terhadap kenaikan tekanan, sedangkan daya poros naik hampir linier terhadap ΔP.',
      'Pemilihan antara 3-Lobe dan Bi-Lobe adalah trade-off klasik antara kehalusan aliran dan kapasitas per putaran: 3-Lobe menghasilkan 6 pulsa per putaran (lebih halus, kebisingan lebih rendah, kekakuan lentur rotor lebih tinggi), sementara Bi-Lobe menghasilkan 4 pulsa per putaran dengan volume perpindahan sedikit lebih besar pada bore yang sama namun puncak pulsasi dan suara jauh lebih tajam.',
    ],
    parameters: [
      {
        symbol: 'V_d',
        name: 'Specific Displacement',
        unit: 'L/rev',
        meaning: 'Volume ruang udara teoritis yang dipindahkan dalam satu putaran poros penuh.',
        purpose: 'Menentukan kapasitas dasar mesin dari ukuran geometri rotor dan casing.',
        typicalRange: '0,6 – 62 L/rev (DN40–DN300)',
      },
      {
        symbol: 'N',
        name: 'Putaran Poros Blower',
        unit: 'RPM',
        meaning: 'Kecepatan putar aktual poros penggerak rotor.',
        purpose: 'Mengontrol laju alir udara (Qₛ proporsional terhadap N) sekaligus menjaga batas tip speed dan kebisingan.',
        typicalRange: '600 – 2900 RPM (tergantung bore)',
      },
      {
        symbol: 'ΔP',
        name: 'Tekanan Diferensial',
        unit: 'kPa',
        meaning: 'Selisih tekanan antara sisi buang (P₂) dan sisi hisap (P₁).',
        purpose: 'Mewakili hambatan total sistem proses (kedalaman air aerasi, panjang pipa, silencer, filter).',
        typicalRange: '10 – 80 kPa (single stage)',
      },
      {
        symbol: 'C_s',
        name: 'Koefisien Slip Internal',
        unit: 'm³/min·kPa^0.5',
        meaning: 'Ukuran karakteristik kebocoran udara balik melalui celah rotor–casing.',
        purpose: 'Mengoreksi debit teoritis menjadi debit efektif aktual (Qₛ) seiring kenaikan ΔP.',
        typicalRange: '0,03 – 0,30 (3-Lobe lebih kecil)',
      },
      {
        symbol: 'η_v',
        name: 'Efisiensi Volumetrik',
        unit: '%',
        meaning: 'Rasio debit efektif aktual (Qₛ) terhadap debit teoritis (Q_th).',
        purpose: 'Menilai seberapa efektif celah rotor menahan kebocoran pada tekanan operasi.',
        typicalRange: '72% – 92%',
      },
      {
        symbol: 'η_m & P_f',
        name: 'Efisiensi Mekanis & Rugi Gesek',
        unit: '- / kW',
        meaning: 'Rugi energi akibat gesekan bearing, timing gear heliks, oil seal, dan pengadukan oli.',
        purpose: 'Mengonversi daya kompresi teoritis menjadi daya poros aktual (P_shaft).',
        typicalRange: 'η_m = 0,78–0,88',
      },
      {
        symbol: 'SF',
        name: 'Service Factor Daya',
        unit: '-',
        meaning: 'Faktor cadangan daya penggerak terhadap fluktuasi proses, filter kotor, dan suhu lingkungan.',
        purpose: 'Mencegah elektromotor bekerja overload saat tekanan sistem naik sesaat.',
        typicalRange: '1,12 – 1,25',
      },
    ],
    formulas: [
      {
        label: 'Debit Teoritis & Slip',
        tex: 'Q_{th} = \\frac{V_d \\cdot N}{1000}, \\qquad Q_{\\text{slip}} = C_s \\cdot \\sqrt{\\Delta P} \\cdot \\left(\\frac{T_1 + 273.15}{293.15}\\right)^{0.5}',
        note: 'Q dalam m³/min, V_d dalam L/rev, ΔP dalam kPa.',
      },
      {
        label: 'Debit Efektif & Efisiensi Volumetrik',
        tex: 'Q_s = \\max(0,\\; Q_{th} - Q_{\\text{slip}}), \\qquad \\eta_v = \\frac{Q_s}{Q_{th}} \\times 100\\%, \\qquad Q_{\\text{CFM}} = 35.315\\, Q_s',
        note: 'Nilai Q_s ini yang digunakan untuk menjamin suplai oksigen IPAL/proses.',
      },
      {
        label: 'Daya Kompresi, Poros & Rekomendasi Motor',
        tex: 'P_{\\text{roots}} = \\frac{Q_{th}\\cdot \\Delta P}{60}, \\qquad P_{\\text{shaft}} = \\frac{P_{\\text{roots}}}{\\eta_m} + P_f, \\qquad P_{\\text{motor}} \\ge P_{\\text{shaft}} \\cdot SF',
        note: 'P dalam kW; pilih daya motor standar IEC terdekat di atas nilai minimum.',
      },
    ],
    rulesOfThumb: [
      {
        rule: 'Batas ΔP Single-Stage',
        detail: 'Gunakan single-stage hingga 60–80 kPa (ideal kontinu ≤ 50–60 kPa). Di atas 80 kPa gunakan two-stage blower atau water-cooled housing.',
      },
      {
        rule: 'Pilih 3-Lobe untuk Area Sensitif',
        detail: 'Rotor 3-Lobe menurunkan pulsasi tekanan sekitar 50–60% dan kebisingan sekitar 3–5 dBA dibanding Bi-Lobe pada kapasitas sama.',
      },
      {
        rule: 'Estimasi Cepat Daya',
        detail: 'Aturan cepat lapangan: setiap 1 m³/min udara pada ΔP = 10 kPa membutuhkan sekitar 0,22 – 0,28 kW daya poros (sudah termasuk rugi mekanis).',
      },
      {
        rule: 'Margin Kapasitas 10–15%',
        detail: 'Tambahkan margin debit 10–15% pada tahap desain untuk mengantisipasi pelebaran celah rotor akibat keausan bertahun-tahun dan variasi suhu udara tropis.',
      },
      {
        rule: 'Aerasi IPAL (Kedalaman Air)',
        detail: 'Setiap 1 m kedalaman air ≈ 9,81 kPa. Tambahkan 5–12 kPa untuk rugi tekan pipa, diffuser membran, dan silencer/filter kotor.',
      },
    ],
    standards: ['ISO 1217:2009 (Annex C/E)', 'ASME PTC 9', 'CAGIS / API 676 (ref. PD Blower)'],
  },
  {
    id: 'tech-2',
    code: 'T2',
    title: 'Termodinamika Kompresi Isokorik, Psikrometrik & Eksergi',
    standardTag: 'Çengel & Boles (2019)',
    targetTab: 'thermo',
    targetLabel: 'Buka Tab Termodinamika',
    processNarrative: [
      'Berbeda dengan kompresor torak atau sentrifugal yang mengompresi gas secara kontinu di dalam ruang (proses mendekati politropik/isentropik), Roots Blower memindahkan volume tetap lalu menerima lonjakan tekanan seketika saat kantong udara bertemu sisi discharge (proses isokorik / volume konstan). Akibatnya, kerja kompresi aktual Roots Blower selalu lebih besar daripada kerja isentropik ideal — selisih inilah yang disebut rugi backflow.',
      'Energi rugi backflow dan rugi mekanis berubah menjadi panas sensibel yang menaikkan suhu udara keluaran (T₂). Di negara beriklim tropis (T₁ ≈ 28–35°C) atau dataran tinggi (P₁ lebih rendah sehingga rasio tekanan r_p meningkat), suhu buang dapat melonjak drastis. Pemantauan psikrometrik udara lembab (koreksi elevasi z dan kelembaban relatif RH) memastikan perhitungan densitas ρ₁ dan laju massa ṁ akurat.',
      'Analisis Hukum Termodinamika II (entropi dan destruksi eksergi Gouy–Stodola) mengukur seberapa besar potensi kerja berguna yang hilang menjadi panas tak terbalikkan, sehingga insinyur dapat membandingkan efisiensi energi sejati antar konfigurasi rotor dan tekanan.',
    ],
    parameters: [
      {
        symbol: 'P₁(z)',
        name: 'Tekanan Atmosfer Lokasi',
        unit: 'kPa abs',
        meaning: 'Tekanan udara lingkungan setelah dikoreksi ketinggian tempat dari permukaan laut (z).',
        purpose: 'Elevasi tinggi menurunkan P₁ dan ρ₁ sehingga rasio tekanan r_p dan suhu T₂ meningkat untuk ΔP yang sama.',
        typicalRange: '101,3 kPa (0 m) – 84 kPa (1500 m)',
      },
      {
        symbol: 'r_p',
        name: 'Rasio Tekanan Absolut',
        unit: '-',
        meaning: 'Perbandingan tekanan buang absolut terhadap tekanan hisap absolut (P₂ / P₁).',
        purpose: 'Penentu utama kenaikan suhu isentropik/politropik dan batas kerja termal.',
        typicalRange: '1,10 – 1,80',
      },
      {
        symbol: 'T₂s & T₂_act',
        name: 'Suhu Buang Isentropik & Aktual',
        unit: '°C',
        meaning: 'Suhu ideal tanpa gesekan (T₂s) dan suhu nyata keluar blower setelah ditambah panas backflow & rugi (T₂_act).',
        purpose: 'Mencegah kerusakan seal karet/epdm, penurunan viskositas oli, dan pemuaian rotor yang dapat membuat macet (seizure).',
        typicalRange: 'Aman < 95°C · Waspada 95–119°C',
      },
      {
        symbol: 'ṁ',
        name: 'Laju Aliran Massa Udara',
        unit: 'kg/s',
        meaning: 'Massa udara lembab yang benar-benar dipindahkan setiap detik (ρ₁ · Qₛ / 60).',
        purpose: 'Basis perhitungan energi entalpi, pembakaran/aerasi stoikiometrik, dan destruksi eksergi.',
        typicalRange: '0,02 – 2,5 kg/s',
      },
      {
        symbol: 'İ & η_II',
        name: 'Destruksi Eksergi & Ef. Hukum II',
        unit: 'kW / %',
        meaning: 'Kerja berguna yang terbuang akibat ireversibilitas (Gouy–Stodola) dan rasio kerja minimum terhadap kerja poros.',
        purpose: 'Mengukur kualitas pemanfaatan energi secara objektif di luar efisiensi mekanis biasa.',
        typicalRange: 'η_II ≈ 45% – 72%',
      },
    ],
    formulas: [
      {
        label: 'Tekanan Barometrik Elevasi & Densitas Udara Lembab',
        tex: 'P_1(z) = 101.325\\left(1 - 2.25577\\times 10^{-5}\\,z\\right)^{5.25588}, \\qquad \\rho_1 = \\frac{P_d}{R_d T_1} + \\frac{P_v}{R_v T_1}',
        note: 'z dalam meter, T₁ dalam Kelvin, R_d = 287,05 J/(kg·K), R_v = 461,5 J/(kg·K).',
      },
      {
        label: 'Suhu Buang Isentropik vs Aktual',
        tex: 'T_{2s} = T_1\\, r_p^{(\\gamma-1)/\\gamma}, \\qquad T_{2,\\text{act}} = T_1 + \\frac{T_{2s} - T_1}{\\eta_{th}}',
        note: 'γ ≈ 1,40 untuk udara; η_th 3-Lobe umumnya lebih tinggi dibanding Bi-Lobe.',
      },
      {
        label: 'Kerja Isentropik, Isotermal & Destruksi Eksergi',
        tex: 'P_{\\text{isen}} = \\dot{m} c_p (T_{2s}-T_1), \\quad P_{\\text{isoth}} = P_1 Q_s \\ln(r_p), \\quad \\dot{I} = T_1\\,\\dot{m}\\,\\Delta s',
        note: 'Δs = c_p ln(T₂/T₁) − R ln(r_p); semakin kecil Δs, semakin hemat energi.',
      },
    ],
    rulesOfThumb: [
      {
        rule: 'Kenaikan Suhu ≈ +1°C per kPa',
        detail: 'Aturan praktis cepat untuk udara atmosfer: ΔT buang kira-kira +0,9 hingga +1,2°C per 1 kPa kenaikan ΔP (mis. ΔP 50 kPa dari 30°C → ±80–90°C).',
      },
      {
        rule: 'Batas Suhu Aman Operasi',
        detail: 'Jaga T₂_act < 95°C untuk operasi kontinu normal; 95–119°C wajib pemantauan termometer; ≥ 120°C kritis (risiko ekspansi rotor/pelumasan).',
      },
      {
        rule: 'Dampak Dataran Tinggi',
        detail: 'Setiap kenaikan elevasi +1000 m menurunkan densitas udara sekitar 10–11%, sehingga kebutuhan debit volumetrik (m³/min) harus diperbesar untuk massa O₂ yang sama.',
      },
      {
        rule: 'Isolasi Pipa & Aftercooler',
        detail: 'Untuk pipa buang dengan T₂ > 75°C, wajib pasang pelindung panas (insulation/guard) demi keselamatan operator; gunakan aftercooler bila proses tidak tahan udara panas.',
      },
    ],
    standards: ['Çengel & Boles (2019), Thermodynamics 9th Ed.', 'ISO 2533 (Standard Atmosphere)', 'ASHRAE Handbook Fundamentals'],
  },
  {
    id: 'tech-3',
    code: 'T3',
    title: 'Aerodinamika & Simulasi CFD (Aliran & Pulsasi)',
    standardTag: 'White (2016) · ISO 5167',
    targetTab: 'cfd',
    targetLabel: 'Buka Tab Analisis CFD',
    processNarrative: [
      'Modul Simulasi CFD memodelkan perilaku fluida udara yang bergerak melewati flensa hisap, celah rotor 0,12 mm, ruang ekspansi discharge silencer, hingga jaringan pipa keluaran. Fokus utamanya adalah mendeteksi rezim aliran, rugi tekanan dinamis, risiko suara aerodinamis, dan besarnya gelombang pulsasi tekanan akibat pembukaan kantong udara secara periodik.',
      'Pada setiap putaran poros, blower 3-Lobe melepaskan 6 pulsa tekanan sedangkan Bi-Lobe melepaskan 4 pulsa tekanan. Frekuensi pulsa ini disebut Blade Passing Frequency (BPF). Jika gelombang pulsa terlalu kuat atau kecepatannya terlalu tinggi di pipa/nozzle, akan timbul getaran pipa, kelelahan sambungan fleksibel (flexible joint), dan kebisingan tonal tinggi.',
      'Bilangan tak berdimensi (Reynolds, Mach, Strouhal) menjadi bahasa universal CFD untuk menilai apakah fluida masih berperilaku inkompresibel, turbulen penuh, atau rawan resonansi akustik.',
    ],
    parameters: [
      {
        symbol: 'v₁, v₂',
        name: 'Kecepatan Aliran Pipa',
        unit: 'm/s',
        meaning: 'Kecepatan rata-rata udara di dalam penampang pipa masuk (v₁) dan pipa buang (v₂).',
        purpose: 'Menekan pressure drop gesekan pipa dan menghindari bising turbulensi aliran.',
        typicalRange: '10 – 25 m/s (ideal)',
      },
      {
        symbol: 'u_tip',
        name: 'Tip Speed Ujung Rotor',
        unit: 'm/s',
        meaning: 'Kecepatan tangensial titik terjauh daun lobe rotor (π · D_imp · N / 60).',
        purpose: 'Membatasi beban sentrifugal rotor dan suara aerodinamika di dalam casing.',
        typicalRange: '12 – 35 m/s',
      },
      {
        symbol: 'Re',
        name: 'Bilangan Reynolds',
        unit: '-',
        meaning: 'Rasio gaya inersia terhadap gaya viskositas udara (dengan viskositas dinamis Sutherland μ(T)).',
        purpose: 'Mengklasifikasikan rezim aliran (Laminar <2300, Transisi, Turbulen Penuh >4000).',
        typicalRange: '10⁴ – 5×10⁵ (Turbulen Penuh)',
      },
      {
        symbol: 'Ma',
        name: 'Bilangan Mach',
        unit: '-',
        meaning: 'Rasio kecepatan aliran pipa terhadap kecepatan suara lokal (c = √(γRT)).',
        purpose: 'Memastikan aliran masih inkompresibel (Ma < 0,3) dan tidak mendekati choked flow.',
        typicalRange: '0,03 – 0,15 (aman << 0,3)',
      },
      {
        symbol: 'BPF',
        name: 'Blade Passing Frequency',
        unit: 'Hz',
        meaning: 'Frekuensi utama pelepasan pulsa tekanan: (2 × Z × N) / 60.',
        purpose: 'Acuan penyetelan ruang reaktif discharge silencer dan pengecekan resonansi pipa/skid.',
        typicalRange: '60 – 290 Hz',
      },
      {
        symbol: 'St',
        name: 'Bilangan Strouhal',
        unit: '-',
        meaning: 'Rasio frekuensi pulsa tak berdimensi (BPF · D / v).',
        purpose: 'Mendeteksi potensi eksitasi pusaran dan gelombang berdiri di manifold keluaran.',
        typicalRange: '0,2 – 2,5',
      },
    ],
    formulas: [
      {
        label: 'Kecepatan Pipa & Tip Speed Rotor',
        tex: 'v = \\frac{Q_s / 60}{\\pi D^2 / 4}, \\qquad u_{\\text{tip}} = \\frac{\\pi \\cdot D_{\\text{imp}} \\cdot N}{60000}',
        note: 'D dan D_imp dalam mm (untuk u_tip) / m (untuk v).',
      },
      {
        label: 'Reynolds, Mach & Tekanan Dinamis',
        tex: 'Re = \\frac{\\rho v D}{\\mu(T)}, \\qquad Ma = \\frac{v}{\\sqrt{\\gamma R T}}, \\qquad q = \\frac{1}{2}\\rho v^2',
        note: 'μ(T) dihitung dengan hukum viskositas Sutherland untuk udara.',
      },
      {
        label: 'Blade Passing Frequency & Pulsasi',
        tex: 'BPF = 2 Z \\cdot \\frac{N}{60}, \\qquad \\Delta P_{\\text{ripple}} = k_{\\text{pulse}}(Z) \\cdot \\Delta P',
        note: 'Z = 3 (6 pulsa/rev, ripple lebih kecil) atau Z = 2 (4 pulsa/rev, ripple tajam).',
      },
    ],
    rulesOfThumb: [
      {
        rule: 'Kecepatan Pipa Ideal 12–22 m/s',
        detail: 'Di atas 25 m/s, rugi tekan dan suara desis (flow noise) meningkat tajam (∝ v²). Di bawah 8 m/s, ukuran pipa terlalu boros biaya investasi.',
      },
      {
        rule: 'Batas Inkompresibel Ma < 0,3',
        detail: 'Pada pipa normal Ma biasanya 0,04–0,12. Namun di celah mikro 0,12 mm kecepatan jet kebocoran bisa jauh lebih tinggi dan memicu nada tinggi.',
      },
      {
        rule: 'Kurangi Elbow Tajam Dekat Discharge',
        detail: 'Beri jarak lurus minimum 3–5×D pipa sebelum tikungan atau check valve agar gelombang pulsa discharge sempat mereda di silencer.',
      },
      {
        rule: 'Rugi Tekan Silencer',
        detail: 'Rugi tekan gabungan intake + discharge silencer yang sehat adalah ≤ 2,0–3,5 kPa total. Kenaikan di atas nilai ini menandakan elemen filter mulai mampet.',
      },
    ],
    standards: ['White (2016), Fluid Mechanics 8th Ed.', 'Model Turbulensi k-ω SST (Referensi CFD)', 'ISO 5167 (ref. aliran pipa)'],
  },
  {
    id: 'tech-4',
    code: 'T4',
    title: 'FEA Struktur, Kelelahan (Fatigue) & Vibrasi Modal',
    standardTag: 'ISO 20816-3:2022 · Shigley (2020)',
    targetTab: 'fea',
    targetLabel: 'Buka Tab FEA',
    processNarrative: [
      'Saat blower menghasilkan ΔP tinggi, perbedaan tekanan mendorong permukaan rotor ke arah sisi hisap sehingga menciptakan gaya radial gas (F_gas) yang besar. Pada poros penggerak (drive shaft), gaya gas ini bergabung dengan gaya tarik sabuk V-belt (F_belt) dan torsi transmisi (T) untuk menghasilkan kombinasi tegangan lentur (bending) dan tegangan geser puntir (torsional shear).',
      'Analisis FEA mengevaluasi tegangan ekivalen Von Mises di titik paling kritis—yakni pangkal fillet lobe dan alur pasak (keyway)—yang dikalikan faktor konsentrasi tegangan (K_t). Selanjutnya lendutan lentur poros (δ) dibandingkan langsung dengan celah operasi 0,12 mm agar rotor dipastikan tidak menggesek dinding casing pada beban puncak.',
      'Di sisi dinamika struktur, analisis modal membandingkan frekuensi eksitasi harmonik (1X putaran poros dan BPF) terhadap 3 frekuensi natural rangka skid dan rakitan blower (Mode 1, 2, 3) sekaligus mengevaluasi kecepatan getaran RMS menurut standar ISO 20816-3.',
    ],
    parameters: [
      {
        symbol: 'T',
        name: 'Torsi Poros Penggerak',
        unit: 'N·m',
        meaning: 'Momen puntir yang bekerja pada poros input blower (9550 · P_shaft / N).',
        purpose: 'Basis perhitungan tegangan geser puntir, ukuran pasak (key), dan hub pulley.',
        typicalRange: '10 – 650 N·m',
      },
      {
        symbol: 'σ_vm',
        name: 'Tegangan Puncak Von Mises',
        unit: 'MPa',
        meaning: 'Tegangan skalar ekivalen gabungan lentur + puntir setelah dikalikan K_t.',
        purpose: 'Memprediksi awal kegagalan luluh (yielding) pada material poros baja/besi nodular.',
        typicalRange: '≤ 124 MPa (untuk S_y 310 MPa)',
      },
      {
        symbol: 'SF',
        name: 'Safety Factor (Faktor Aman)',
        unit: '×',
        meaning: 'Rasio kekuatan luluh material (S_y) terhadap tegangan kerja puncak (σ_vm).',
        purpose: 'Menjamin margin keamanan terhadap beban kejut, fatik putar, dan ketidakteraturan perakitan.',
        typicalRange: '≥ 2,5× (Aman)',
      },
      {
        symbol: 'δ',
        name: 'Defleksi Poros (Lendutan)',
        unit: 'mm',
        meaning: 'Pergeseran lateral tengah poros akibat gaya gas dan V-belt (Euler–Bernoulli).',
        purpose: 'Mencegah rotor menempel/menggesek casing (celah nominal ≈ 0,12 mm).',
        typicalRange: '< 0,04 mm (≤ 33% celah)',
      },
      {
        symbol: 'v_RMS',
        name: 'Kecepatan Vibrasi RMS',
        unit: 'mm/s',
        meaning: 'Nilai efektif getaran mekanis broadband mesin pada titik bearing housing.',
        purpose: 'Indikator kesehatan operasi dan batas penerimaan commissioning (ISO 20816-3).',
        typicalRange: 'Zone A ≤ 2,3 · Zone B ≤ 4,5 mm/s',
      },
    ],
    formulas: [
      {
        label: 'Torsi, Tegangan Lentur & Geser Torsi Poros Pejal',
        tex: 'T = \\frac{9550\\, P_{\\text{shaft}}}{N}, \\qquad \\sigma_b = \\frac{32 M_b}{\\pi d^3}, \\qquad \\tau = \\frac{16 T}{\\pi d^3}',
        note: 'M_b adalah momen lentur maksimum akibat F_gas dan F_belt.',
      },
      {
        label: 'Kriteria Kegagalan Von Mises & Safety Factor',
        tex: '\\sigma_{vm} = K_t \\sqrt{\\sigma_b^2 + 3\\tau^2}, \\qquad SF = \\frac{S_y}{\\sigma_{vm}}',
        note: 'K_t ≈ 1,6–2,1 pada alur pasak (keyway) atau radius fillet.',
      },
      {
        label: 'Defleksi Poros Euler–Bernoulli',
        tex: '\\delta = \\frac{F_{\\text{rad}}\\, L^3}{48\\, E\\, I}, \\qquad I = \\frac{\\pi d^4}{64}',
        note: 'L = jarak antar bearing (bearing span), E baja ≈ 205 GPa.',
      },
    ],
    rulesOfThumb: [
      {
        rule: 'Target Safety Factor ≥ 2,5×',
        detail: 'SF ≥ 2,5× dianggap aman untuk operasi kontinu 24/7; 1,8–2,5× kategori waspada (cek ulang alignment & V-belt); < 1,8× kritis dan wajib naik kelas bore/diameter poros.',
      },
      {
        rule: 'Batas Defleksi ≤ 1/3 Celah Rotor',
        detail: 'Defleksi poros maksimum sebaiknya di bawah 0,03–0,04 mm agar tetap menyisakan ruang ekspansi termal dan toleransi manufaktur terhadap celah 0,12 mm.',
      },
      {
        rule: 'Jauhi Frekuensi Natural ±20%',
        detail: 'Kecepatan putar kerja (1X) dan frekuensi BPF tidak boleh berada dalam rentang ±20% dari frekuensi natural Mode 1, 2, atau 3 rangka skid.',
      },
      {
        rule: 'Standar Vibrasi ISO 20816-3 (Mesin >15 kW)',
        detail: 'Zone A (<2,3 mm/s RMS): mesin baru/prima. Zone B (2,3–4,5): operasi kontinu diizinkan. Zone C (4,5–7,1): hanya terbatas, jadwalkan perbaikan. Zone D (>7,1): bahaya kerusakan.',
      },
    ],
    standards: ['ISO 20816-3:2022', 'Budynas & Nisbett (2020), Shigley Ch. 5–7', 'Metode Elemen Hingga Struktural (FEA)'],
  },
  {
    id: 'tech-5',
    code: 'T5',
    title: 'Multibody Dynamics (MBD, Timing Gear, Bearing & Isolator)',
    standardTag: 'ISO 281:2007 · AGMA 2001 · Rao (2018)',
    targetTab: 'mbd',
    targetLabel: 'Buka Tab Multibody',
    processNarrative: [
      'Di dunia nyata, komponen Roots Blower tidak berdiri sendiri melainkan membentuk satu sistem mekanik terkopel (multibody): motor memutar pulley, sabuk V-belt meneruskan gaya sambil berosilasi secara transversal, dua rotor berinersia besar berputar kontra-rotasi menghadapi riak torsi gas, sepasang timing gear heliks menjaga fasa sudut agar kedua rotor tidak bertabrakan, bantalan rol (bearing) menanggung beban gabungan, dan seluruh rangka skid duduk di atas 4 isolator karet-baja.',
      'Modul Multibody Dynamics (pendekatan analitik dinamika multi-benda) menghitung gaya kontak tiga sumbu pada timing gear (tangensial F_t, radial F_r, dan aksial F_a), fluktuasi kecepatan sudut (Δω), risiko resonansi cambuk sabuk (belt whip), umur lelah bantalan L₁₀ₕ berdasarkan beban ekuivalen dinamis, serta efektivitas isolator dalam meredam transmisi gaya getaran ke fondasi lantai.',
    ],
    parameters: [
      {
        symbol: 'F_t, F_r, F_a',
        name: 'Gaya Gigi Timing Gear Heliks',
        unit: 'N',
        meaning: 'Komponen gaya tangensial (transmisi torsi), radial (memisah poros), dan aksial (dorong heliks).',
        purpose: 'Menjamin umur gigi, pelumasan oli gear case, dan sizing bearing penahan aksial.',
        typicalRange: 'Bergantung torsi (β ≈ 15–20°)',
      },
      {
        symbol: 'GMF',
        name: 'Gear Mesh Frequency',
        unit: 'Hz',
        meaning: 'Frekuensi persinggungan pasangan gigi (z_gigi × RPM / 60).',
        purpose: 'Acuan diagnosa vibrasi FFT jika terjadi keausan atau salah backlash timing gear.',
        typicalRange: '400 – 1400 Hz',
      },
      {
        symbol: 'L₁₀ₕ',
        name: 'Umur Lelah Bearing ISO 281',
        unit: 'jam',
        meaning: 'Perkiraan jam operasi sebelum 10% populasi bantalan mengalami kelelahan awal (spalling).',
        purpose: 'Menentukan jadwal preventive maintenance / overhaul bearing sebelum gagal mendadak.',
        typicalRange: '≥ 25.000 – 40.000 jam',
      },
      {
        symbol: 'T_r',
        name: 'Transmisibilitas Isolator',
        unit: '-',
        meaning: 'Rasio gaya getaran yang lolos ke lantai beton dibanding gaya getaran asli mesin.',
        purpose: 'Mencegah getaran blower merambat ke struktur bangunan atau panel instrumen terdekat.',
        typicalRange: '< 0,30 (isolasi > 70%)',
      },
    ],
    formulas: [
      {
        label: 'Gaya Gigi Heliks (Sudut Tekan α_n, Heliks β)',
        tex: 'F_t = \\frac{2T_r}{d_p}, \\qquad F_r = F_t \\frac{\\tan\\alpha_n}{\\cos\\beta}, \\qquad F_a = F_t \\tan\\beta',
        note: 'Sudut heliks β membuat suara gigi lebih halus dibanding spur gear, namun menambah gaya aksial F_a.',
      },
      {
        label: 'Umur Lelah Bearing ISO 281',
        tex: 'L_{10h} = \\frac{10^6}{60\\, N} \\left(\\frac{C}{P_{eq}}\\right)^p',
        note: 'p = 3 (ball bearing) atau p = 10/3 (roller bearing); C = dynamic load rating.',
      },
      {
        label: 'Transmisibilitas Isolator Getaran (SDOF Teredam)',
        tex: 'T_r = \\sqrt{\\frac{1 + (2\\zeta r)^2}{(1 - r^2)^2 + (2\\zeta r)^2}}, \\qquad r = \\frac{f_{\\text{1X}}}{f_n}',
        note: 'Isolasi nyata (T_r < 1) baru terjadi bila rasio frekuensi r > √2 ≈ 1,414.',
      },
    ],
    rulesOfThumb: [
      {
        rule: 'Target Umur Bearing ≥ 25.000 Jam',
        detail: 'Untuk operasi kontinu 24/7 (~8.760 jam/tahun), target minimal L₁₀ₕ = 25.000–40.000 jam (~3–4,5 tahun tanpa kegagalan fatik).',
      },
      {
        rule: 'Hindari Tarikan V-Belt Berlebih',
        detail: 'Karena L₁₀ₕ berbanding terbalik pangkat 3–3,33 terhadap beban, menaikkan tegangan sabuk 25% saja dapat memangkas umur bearing hingga ~50%.',
      },
      {
        rule: 'Syarat Isolator Efektif: r > 1,414 (Idealnya 2,5–4)',
        detail: 'Jika isolator terlalu keras sehingga r ≈ 1, getaran justru diamplifikasi (resonansi). Pilih karet elastomer dengan defleksi statis cukup agar f_n ≤ 0,4 × f_1X.',
      },
      {
        rule: 'Ganti Oli Timing Gear Berkala',
        detail: 'Gunakan oli ISO VG 150–220 berkualitas tinggi, ganti pertama kali setelah 500 jam (break-in), lalu setiap 2.000–4.000 jam operasi.',
      },
    ],
    standards: ['ISO 281:2007 (Bearing Life)', 'AGMA 2001-D04 / ISO 6336 (Gears)', 'Rao (2018), Mechanical Vibrations 6th Ed.'],
  },
  {
    id: 'tech-6',
    code: 'T6',
    title: 'Transmisi Pulley & Narrow V-Belt (SPZ / SPA / SPB / SPC)',
    standardTag: 'ISO 4183 · 4184 · 5292 · DIN 7753',
    targetTab: 'pulley',
    targetLabel: 'Buka Kalkulator V-Belt',
    processNarrative: [
      'Transmisi sabuk V sempit (Narrow V-Belt) menghubungkan motor listrik standar (1450 atau 2900 RPM) ke poros blower agar kecepatan putar rotor tepat sesuai debit proses yang dibutuhkan—sekaligus meredam kejut torsi dan melindungi motor saat terjadi penyumbatan mendadak.',
      'Prinsip kerjanya mengandalkan efek baji (wedge effect) alur puli 40° yang memperbesar koefisien gesek efektif menjadi μ\' = μ / sin(20°) ≈ 2,92 × μ. Ketika motor menarik sisi atas (tight side T₁), sisi bawah menjadi relatif kendor (slack side T₂). Selisih (T₁ − T₂) inilah gaya tangensial efektif pemindah daya.',
      'Kalkulator menghitung panjang pitch teoritis, memilih kode sabuk standar terdekat (mis. SPB 2000 Lw), mencari jarak sumbu aktual secara eksak, menentukan jumlah jalur sabuk (z), mengecek batas tegangan T₁ per sabuk agar kord sabuk dan bearing poros aman, serta memberikan panduan penyetelan lapangan berupa defleksi 1,6 mm per 100 mm span dan allowance rel geser motor.',
    ],
    parameters: [
      {
        symbol: 'd₁, d₂',
        name: 'Diameter Datum Puli Motor / Blower',
        unit: 'mm',
        meaning: 'Diameter kerja efektif tempat sumbu netral sabuk V duduk di dalam alur puli.',
        purpose: 'Menentukan rasio putaran (i = d₂/d₁) dan kecepatan sabuk linear (v).',
        typicalRange: 'Ø63 – Ø800 mm (di atas batas min profil)',
      },
      {
        symbol: 'v',
        name: 'Kecepatan Linear Sabuk',
        unit: 'm/s',
        meaning: 'Kecepatan keliling sabuk V (π · d₁ · N₁ / 60000).',
        purpose: 'Jika terlalu rendah, gaya tarik jadi besar; jika >30 m/s, rugi sentrifugal & wajib balancing G2.5.',
        typicalRange: '6 – 28 m/s (maks. 40 m/s)',
      },
      {
        symbol: 'θ₁',
        name: 'Sudut Kontak Puli Kecil (Wrap Angle)',
        unit: '°',
        meaning: 'Busur lingkaran puli terkecil yang disentuh sabuk V.',
        purpose: 'Mencegah slip transmisi daya; sudut kecil menurunkan faktor koreksi K_θ.',
        typicalRange: '≥ 120° (ideal 150°–180°)',
      },
      {
        symbol: 'T₁, T₂, T_c',
        name: 'Tegangan Sisi Kencang, Kendor & Sentrifugal',
        unit: 'N/bh',
        meaning: 'Gaya tarik per satu jalur sabuk di sisi tarik (T₁), sisi kembali (T₂), dan gaya lempar sentrifugal (m·v²).',
        purpose: 'Memastikan kord sabuk tidak melampaui kekuatan izin serta menjaga beban radial bearing poros.',
        typicalRange: 'SPZ 90–260 · SPA 160–450 · SPB 280–750 · SPC 520–1400 N/bh',
      },
      {
        symbol: 'z',
        name: 'Jumlah Jalur Sabuk',
        unit: 'jalur',
        meaning: 'Pembulatan ke atas dari rasio daya desain terhadap kapasitas satu sabuk terkoreksi.',
        purpose: 'Membagi beban daya secara merata sehingga tegangan T₁ per sabuk tetap di zona normal.',
        typicalRange: '2 – 6 jalur (maks. ideal 8 jalur)',
      },
    ],
    formulas: [
      {
        label: 'Kecepatan Sabuk & Panjang Pitch Teoritis',
        tex: 'v = \\frac{\\pi d_1 N_1}{60000}, \\qquad L_{\\text{th}} = 2C + \\frac{\\pi}{2}(d_2 + d_1) + \\frac{(d_2 - d_1)^2}{4C}',
        note: 'Pilih L_w standar terdekat di ISO 4184 lalu hitung ulang C_act eksak.',
      },
      {
        label: 'Tegangan Euler–Eytelwein Alur V (α = 40°)',
        tex: "\\mu' = \\frac{\\mu}{\\sin(\\alpha/2)}, \\qquad \\frac{T_1 - T_c}{T_2 - T_c} = e^{\\mu' \\theta_1}, \\qquad T_c = m v^2",
        note: 'Daya efektif per sabuk ditentukan oleh selisih gaya F_t = T₁ − T₂.',
      },
      {
        label: 'Jumlah Jalur Sabuk & Cek Defleksi',
        tex: 'z = \\left\\lceil \\frac{P \\cdot K_s}{P_{\\text{belt}} \\cdot K_\\theta \\cdot K_L} \\right\\rceil, \\qquad \\delta_{\\text{cek}} = 0.016 \\times t_{\\text{span}}',
        note: 'Standar pemeriksaan tegangan sabuk di lapangan: 1,6 mm defleksi tiap 100 mm span.',
      },
    ],
    rulesOfThumb: [
      {
        rule: 'Batas Tegangan T₁ Standar per Sabuk',
        detail: 'SPZ: 90–260 N/bh (maks. 320 N) · SPA: 160–450 N/bh (maks. 560 N) · SPB: 280–750 N/bh (maks. 950 N) · SPC: 520–1400 N/bh (maks. 1750 N).',
      },
      {
        rule: 'Diameter Minimum Puli & Rasio',
        detail: 'Patuhi d_min: SPZ ≥ 63 mm, SPA ≥ 90 mm, SPB ≥ 140 mm, SPC ≥ 224 mm. Jaga rasio kecepatan ≤ 1:5 (ideal 1:1 sampai 1:3) agar θ₁ ≥ 120°.',
      },
      {
        rule: 'Selalu Ganti Satu Set Lengkap',
        detail: 'Jika satu sabuk aus atau putus pada sistem multi-jalur (mis. 4× SPB), ganti seluruh 4 jalur sekaligus dari batch panjang seragam agar beban tidak timpang.',
      },
      {
        rule: 'Re-Tensioning Setelah 24–48 Jam',
        detail: 'Sabuk baru mengalami peregangan awal (seating-in) dalam 24–48 jam operasi pertama; periksa ulang defleksi 1,6 mm / 100 mm dan kelurusan laser puli (< 0,5°).',
      },
    ],
    standards: ['ISO 4183:1995', 'ISO 4184:1992', 'ISO 5292:1995', 'DIN 7753', 'Panduan Teknis V-Belt Industri'],
  },
  {
    id: 'tech-7',
    code: 'T7',
    title: 'Electric Motor Induksi, Starting, Proteksi & PUIL 2020',
    standardTag: 'IEC 60034 · IEC 60947 · PUIL 2020',
    targetTab: 'motor',
    targetLabel: 'Buka Kalkulator Motor',
    processNarrative: [
      'Elektromotor induksi sangkar tupai (TEFC 3-fasa) merupakan penggerak utama paket Roots Blower. Agar sistem andal dan hemat energi, ukuran kW motor tidak cukup hanya "lebih besar dari daya poros"—beban aktual harus jatuh di kisaran efisiensi puncak (sekitar 65–95% beban terukur), arus start tidak boleh menjatuhkan tegangan jaringan trafo pabrik, dan seluruh sistem proteksi listrik (MCB/MCCB, TOR, kontaktor, kabel) harus memenuhi PUIL 2020 (SNI 0225).',
      'Kenaikan kelas efisiensi dari IE1 ke IE3 atau IE4 sering kali memberikan pengembalian investasi (payback) kurang dari 1–2 tahun pada blower yang beroperasi kontinu 16–24 jam per hari. Selain itu, penggunaan capacitor bank menaikkan cos φ ke ≥ 0,95 untuk menghindari denda kVARh dari PLN.',
    ],
    parameters: [
      {
        symbol: 'I_n (FLA)',
        name: 'Arus Beban Penuh',
        unit: 'A',
        meaning: 'Arus listrik nominal motor pada daya terukur, tegangan kerja, efisiensi, dan cos φ penuh.',
        purpose: 'Basis utama penentuan ukuran breaker, setting TOR, kontaktor AC-3, dan penampang kabel.',
        typicalRange: 'Tergantung kW & tegangan (380 V 3P)',
      },
      {
        symbol: 'N_s & s',
        name: 'Kecepatan Sinkron & Slip',
        unit: 'RPM / %',
        meaning: 'Putaran medan magnet stator (120·f/p) dan selisih kecepatan aktual rotor terhadap medan.',
        purpose: 'Menghasilkan putaran aktual motor (mis. 4-pole 50 Hz ≈ 1450–1470 RPM) untuk perhitungan rasio puli.',
        typicalRange: 's ≈ 1,5% – 5%',
      },
      {
        symbol: 'LF',
        name: 'Load Factor Motor',
        unit: '%',
        meaning: 'Persentase daya mekanis aktual yang dipakai dibanding kapasitas nameplate motor.',
        purpose: 'Menghindari motor overload (>105%) maupun terlalu besar/underload (<55%) yang menurunkan cos φ.',
        typicalRange: '65% – 95% (optimal)',
      },
      {
        symbol: 'ΔV',
        name: 'Jatuh Tegangan Kabel',
        unit: 'V / %',
        meaning: 'Penurunan tegangan sepanjang kabel tembaga akibat resistansi (R) dan reaktansi (X).',
        purpose: 'Mencegah motor gagal start, torsi anjlok, dan panas lilitan berlebih sesuai PUIL 2020.',
        typicalRange: '≤ 3,0% (batas anjuran)',
      },
      {
        symbol: 'Q_c',
        name: 'Kapasitas Capacitor Bank',
        unit: 'kVAR',
        meaning: 'Daya reaktif kapasitif untuk memperbaiki faktor daya (cos φ₁ → cos φ₂).',
        purpose: 'Menurunkan arus total jaringan dan menghindari biaya penalti kVARh PLN.',
        typicalRange: 'Target cos φ₂ ≥ 0,95',
      },
    ],
    formulas: [
      {
        label: 'Arus Beban Penuh 3-Fasa & Kecepatan Sinkron',
        tex: 'I_n = \\frac{P_{\\text{rated}} \\cdot 1000}{\\sqrt{3}\\, V\\, \\eta\\, \\cos\\varphi}, \\qquad N_s = \\frac{120\\, f}{p}',
        note: 'Untuk 1-fasa, hapus faktor √3. Frekuensi PLN Indonesia f = 50 Hz.',
      },
      {
        label: 'Jatuh Tegangan Kabel Tembaga (3-Fasa)',
        tex: '\\Delta V = \\sqrt{3}\\, I_n\\, L\\, (R\\cos\\varphi + X\\sin\\varphi), \\qquad \\%\\Delta V = \\frac{\\Delta V}{V}\\times 100\\%',
        note: 'L dalam km; nilai R dan X mengikuti tabel kabel Cu PVC/XLPE IEC 60364-5-52.',
      },
      {
        label: 'Koreksi Faktor Daya (Capacitor Bank)',
        tex: 'Q_c = P_{\\text{in}} (\\tan\\varphi_1 - \\tan\\varphi_2)',
        note: 'P_in dalam kW, Q_c dalam kVAR.',
      },
    ],
    rulesOfThumb: [
      {
        rule: 'Arus 3-Fasa 380 V ≈ 1,8 – 2,0 A per kW',
        detail: 'Estimasi cepat di lapangan untuk motor 380 V 3-fasa standar: kalikan kW motor dengan ~1,9 untuk mendapatkan perkiraan FLA (mis. 15 kW ≈ 28–30 A).',
      },
      {
        rule: 'Pemilihan Metode Starter',
        detail: '≤ 7,5 kW: DOL umumnya aman. ≥ 11 kW: wajib pertimbangkan Star-Delta (arus turun ke 1/3), Soft Starter (akselerasi halus), atau VFD (bila butuh pengaturan debit hemat listrik).',
      },
      {
        rule: 'Setelan TOR Pada Star-Delta',
        detail: 'Jika TOR dipasang di sisi jalur utama (line), setel = 1,0 × I_n. Jika dipasang di dalam rangkaian delta (di bawah kontaktor utama), setel = I_n / √3 ≈ 0,58 × I_n.',
      },
      {
        rule: 'Batas Jatuh Tegangan & KHA Kabel',
        detail: 'Pilih kabel dengan KHA ≥ 1,25 × I_n dan jaga jatuh tegangan ≤ 3% pada beban penuh. Untuk VFD, gunakan kabel shielded atau output choke pada jarak > 30 m.',
      },
    ],
    standards: ['IEC 60034-1 & 60034-30-1 (IE1–IE4)', 'IEC 60947-4-1 (AC-3)', 'PUIL 2020 (SNI 0225) / IEC 60364-5-52', 'IEEE Std 1036'],
  },
  {
    id: 'tech-8',
    code: 'T8',
    title: 'Akustik, Kebisingan Pita Oktaf & Keselamatan Kerja K3',
    standardTag: 'ISO 3744 · Permenaker 5/2018',
    targetTab: 'noise',
    targetLabel: 'Buka Analisis Kebisingan',
    processNarrative: [
      'Roots Blower tanpa peredam (bare-shaft) menghasilkan tingkat tekanan suara yang sangat tinggi (sering kali 95–108 dBA pada jarak 1 m) akibat pelepasan pulsa udara BPF di sisi discharge dan turbulensi hisap di sisi intake. Analisis spektrum pita oktaf dari 63 Hz hingga 8 kHz (pembobotan A-weighted yang meniru kepekaan telinga manusia) mengidentifikasi pita frekuensi dominan agar pemilihan peredam tepat sasaran.',
      'Tiga lapis mitigasi suara dimodelkan secara independen: Intake Filter-Silencer meredam suara hisap dan frekuensi menengah-tinggi, Discharge Silencer tipe reaktif 2-bilik meredam lonjakan pulsa frekuensi rendah-menengah (BPF), dan Acoustic Enclosure membungkus radiasi mekanis casing, motor, dan V-belt.',
    ],
    parameters: [
      {
        symbol: 'SPL',
        name: 'Sound Pressure Level',
        unit: 'dBA',
        meaning: 'Tingkat tekanan suara efektif berbobot-A pada jarak ukur tertentu dari unit.',
        purpose: 'Menilai kenyamanan akustik ruang mesin dan kepatuhan regulasi K3/lingkungan.',
        typicalRange: 'Aman ≤ 85 dBA (8 jam kerja)',
      },
      {
        symbol: 'IL',
        name: 'Insertion Loss Peredam',
        unit: 'dB',
        meaning: 'Penurunan tingkat kebisingan yang diberikan oleh silencer atau acoustic enclosure.',
        purpose: 'Memilih paket aksesori peredam paling efisien secara biaya.',
        typicalRange: 'Silencer 12–24 dB · Enclosure 14–20 dB',
      },
      {
        symbol: 'T_izin',
        name: 'Batas Jam Paparan K3',
        unit: 'jam/hari',
        meaning: 'Durasi maksimum pekerja boleh berada di area tanpa APD berdasarkan laju tukar 3 dB.',
        purpose: 'Menentukan kewajiban earmuff/earplug serta jadwal rotasi operator.',
        typicalRange: '8 jam @ 85 dBA · 4 jam @ 88 dBA',
      },
    ],
    formulas: [
      {
        label: 'Penjumlahan Logaritmik Pita Oktaf & Peluruhan Jarak',
        tex: 'L_{\\text{tot}} = 10\\log_{10}\\!\\left(\\sum_i 10^{L_i/10}\\right), \\qquad L(r) = L(r_0) - 20\\log_{10}\\!\\left(\\frac{r}{r_0}\\right)',
        note: 'Pada medan bebas (free field), jarak menjadi 2× lipat menurunkan bising sekitar −6 dB.',
      },
      {
        label: 'Batas Waktu Paparan (Permenaker No. 5/2018)',
        tex: 'T_{\\text{izin}} = 8 \\times 2^{(85 - L_{\\text{dBA}})/3}',
        note: 'Setiap kenaikan +3 dBA memotong batas jam kerja aman menjadi setengahnya.',
      },
    ],
    rulesOfThumb: [
      {
        rule: 'Penjumlahan Dua Sumber Identik = +3 dB',
        detail: 'Dua unit blower identik berbunyi 82 dBA yang berjalan bersamaan menghasilkan 85 dBA (bukan 164 dBA).',
      },
      {
        rule: 'Target Desain 85 dBA @ 1 m',
        detail: 'Standar umum pengadaan industri menuntut ≤ 85 dBA pada jarak 1 m (dengan silencer standar). Jika lokasi dekat permukiman atau rumah sakit, wajib Acoustic Enclosure (≤ 72–78 dBA).',
      },
      {
        rule: 'Pastikan Ventilasi Enclosure',
        detail: 'Jika memakai Acoustic Enclosure, pasang kipas exhaust paksa dan baffle udara masuk agar suhu di dalam kotak tidak naik > 10°C di atas suhu lingkungan (menjaga motor & oli).',
      },
    ],
    standards: ['ISO 3744:2010', 'ISO 1999:2013', 'Permenaker No. 5 Tahun 2018 (NAB 85 dBA / 8 jam)'],
  },
];

export const MASTER_RULES_OF_THUMB: MasterRuleItem[] = [
  { domain: 'Blower', metric: 'Daya poros kasar', ruleValue: '0,22–0,28 kW per (m³/min · 10 kPa)', implication: 'Estimasi cepat tender sebelum sizing detail.' },
  { domain: 'Blower', metric: 'Tekanan single-stage', ruleValue: '≤ 60 kPa kontinu (maks. 80 kPa)', implication: 'Di atas 80 kPa gunakan konfigurasi 2-stage.' },
  { domain: 'Termo', metric: 'Kenaikan suhu buang ΔT', ruleValue: '≈ +0,9 – 1,2°C per kPa ΔP', implication: 'Waspada ≥ 95°C; kritis ≥ 120°C.' },
  { domain: 'CFD', metric: 'Kecepatan pipa udara', ruleValue: '12 – 22 m/s (maks. 25 m/s)', implication: 'Jaga pressure drop & bising aliran rendah.' },
  { domain: 'CFD', metric: 'Bilangan Mach pipa', ruleValue: 'Ma < 0,30', implication: 'Aliran dapat dianggap inkompresibel.' },
  { domain: 'FEA', metric: 'Safety Factor poros', ruleValue: 'SF ≥ 2,5× (min. waspada 1,8×)', implication: 'Menjamin margin fatik & beban kejut.' },
  { domain: 'FEA', metric: 'Defleksi poros δ', ruleValue: '< 0,04 mm (≤ 1/3 celah 0,12 mm)', implication: 'Mencegah rotor bergesekan dengan casing.' },
  { domain: 'FEA', metric: 'Vibrasi RMS (ISO 20816-3)', ruleValue: 'Zone A ≤ 2,3 · Zone B ≤ 4,5 mm/s', implication: 'Standar penerimaan commissioning mesin.' },
  { domain: 'MBD', metric: 'Umur bearing L₁₀ₕ', ruleValue: '≥ 25.000 – 40.000 jam', implication: 'Target 3–4,5 tahun operasi kontinu.' },
  { domain: 'MBD', metric: 'Isolator karet 4-mount', ruleValue: 'f_1X / f_n > 1,414 (ideal 2,5–4)', implication: 'Hindari amplifikasi resonansi ke lantai.' },
  { domain: 'V-Belt', metric: 'Wrap angle θ₁ puli kecil', ruleValue: '≥ 120° (ideal 150°–180°)', implication: 'Mencegah slip transmisi daya.' },
  { domain: 'V-Belt', metric: 'Kecepatan sabuk v', ruleValue: '6 – 28 m/s (maks. 40 m/s)', implication: '> 30 m/s wajib balancing dinamis G2.5.' },
  { domain: 'V-Belt', metric: 'Tegangan T₁ izin/sabuk', ruleValue: 'SPZ ≤320 · SPA ≤560 · SPB ≤950 · SPC ≤1750 N', implication: 'Jaga kord sabuk & bearing tetap awet.' },
  { domain: 'V-Belt', metric: 'Cek defleksi gauge', ruleValue: '1,6 mm per 100 mm span', implication: 'Cek ulang setelah 24–48 jam running awal.' },
  { domain: 'Motor', metric: 'Arus FLA 380V 3-fasa', ruleValue: '≈ 1,8 – 2,0 A per kW', implication: 'Perkiraan cepat MCB, TOR, dan kabel.' },
  { domain: 'Motor', metric: 'Metode starter', ruleValue: '≤7,5 kW DOL · ≥11 kW Y–Δ / Soft / VFD', implication: 'Tekan arus start kejut ke trafo PLN.' },
  { domain: 'Motor', metric: 'Jatuh tegangan PUIL 2020', ruleValue: 'ΔV ≤ 3,0% (KHA kabel ≥ 1,25 × I_n)', implication: 'Cegah panas kabel & torsi motor turun.' },
  { domain: 'Akustik', metric: 'Batas K3 Permenaker 5/2018', ruleValue: '≤ 85 dBA / 8 jam (tukar 3 dB)', implication: 'Di atas 85 dBA wajib APD / Enclosure.' },
];

export const SOP_STEPS: { step: string; title: string; detail: string; tab: ActiveTab }[] = [
  { step: '01', title: 'Tentukan Kebutuhan Proses', detail: 'Tetapkan debit udara efektif (Qₛ m³/min atau CFM) dan tekanan kerja total (ΔP kPa) termasuk kedalaman air, rugi pipa, dan filter kotor.', tab: 'catalog' },
  { step: '02', title: 'Pilih Ukuran Bore & Tipe Rotor', detail: 'Di tab Katalog DN40–300 pilih bore ideal (margin +10–15% debit) dan tipe rotor (disarankan 3-Lobe untuk bising & pulsasi rendah).', tab: 'catalog' },
  { step: '03', title: 'Validasi Panas & Termodinamika', detail: 'Buka tab Termodinamika; pastikan suhu discharge aktual T₂ < 95°C (aman) atau siapkan aftercooler jika mendekati 120°C.', tab: 'thermo' },
  { step: '04', title: 'Cek Aliran CFD & Kekuatan FEA', detail: 'Verifikasi kecepatan pipa (12–22 m/s), Ma < 0,3 di tab CFD; pastikan SF ≥ 2,5×, defleksi < 0,04 mm, dan vibrasi Zone A/B di FEA.', tab: 'fea' },
  { step: '05', title: 'Evaluasi Multibody Dynamics', detail: 'Di tab Multibody periksa gaya timing gear, risiko belt whip, umur bearing ISO 281 (≥ 25.000 jam), dan isolasi getaran skid (T_r < 0,3).', tab: 'mbd' },
  { step: '06', title: 'Hitung Pulley & V-Belt', detail: 'Di tab Pulley & V-Belt klik Hitung Otomatis, pastikan jumlah sabuk 2–6 jalur, θ₁ ≥ 120°, dan tegangan T₁ di zona Normal/Aman.', tab: 'pulley' },
  { step: '07', title: 'Sizing Electric Motor & PUIL', detail: 'Di tab Electric Motor klik Sinkron, pilih kelas IE3/IE4, metode starter tepat, cek jatuh tegangan ΔV ≤ 3%, dan estimasi biaya PLN.', tab: 'motor' },
  { step: '08', title: 'Cek Kebisingan & Terbitkan Laporan', detail: 'Pastikan tingkat bising K3 aman, inspeksi CAD 3D/2D & Snapshot PNG, lalu unduh Report PDF A–Z atau berkas HTML Offline di tab Report & Export.', tab: 'report' },
];

export const TROUBLESHOOTING_LIST: TroubleshootingItem[] = [
  { symptom: 'Suhu discharge kritis (T₂ ≥ 120°C)', cause: 'ΔP terlalu tinggi, suhu masuk/elevasi tinggi, atau efisiensi Bi-Lobe rendah.', action: 'Turunkan ΔP proses, beralih ke 3-Lobe, tambahkan aftercooler, atau gunakan blower 2-stage.' },
  { symptom: 'FEA kritis (SF < 1,8×) / Vibrasi Zone C', cause: 'Diameter poros terlalu kecil untuk ΔP, tarikan V-belt berlebih, atau resonansi skid.', action: 'Naikkan kelas bore, perbaiki tegangan sabuk, atau geser RPM menjauhi frekuensi natural.' },
  { symptom: 'Tegangan T₁ over limit / Wrap < 120°', cause: 'Jalur sabuk kurang banyak, jarak sumbu C terlalu pendek, atau puli d₁ terlalu kecil.', action: 'Klik Reset ke Default Ideal, tambah jalur sabuk, perbesar C, atau naikkan profil (mis. SPA→SPB).' },
  { symptom: 'Kecepatan sabuk > 30 m/s', cause: 'Diameter puli penggerak d₁ terlalu besar pada motor 2900 RPM.', action: 'Perkecil d₁ dan d₂ sebanding atau gunakan motor 1450 RPM (4-pole); jika >30 m/s wajib balancing G2.5.' },
  { symptom: 'Arus start DOL tinggi / ΔV > 3%', cause: 'Motor ≥ 11 kW memakai DOL atau kabel tembaga terlalu kecil untuk jarak panjang.', action: 'Ganti ke Star-Delta / Soft Starter / VFD dan naikkan penampang kabel tembaga 1–2 tingkat.' },
  { symptom: 'Amplifikasi isolator (T_r > 1)', cause: 'Frekuensi putar 1X terlalu dekat dengan frekuensi natural karet isolator.', action: 'Ganti isolator lebih lunak (defleksi statis lebih besar) agar f_n ≤ 0,4 × f_1X.' },
  { symptom: 'Kebisingan > 85 dBA @ 1 m', cause: 'Tidak ada silencer/enclosure atau rotor Bi-Lobe bekerja pada RPM/ΔP tinggi.', action: 'Pasang intake + discharge silencer; tambahkan Acoustic Enclosure dengan kipas ventilasi paksa.' },
];

export const STANDARDS_MATRIX: { code: string; scope: string }[] = [
  { code: 'ISO 1217:2009', scope: 'Uji & kalkulasi performa displacement compressor / Roots Blower (debit, slip, daya).' },
  { code: 'ISO 4183 / 4184 / 5292', scope: 'Dimensi puli alur V, kode panjang pitch standar, dan rating daya narrow V-belt SPZ–SPC.' },
  { code: 'DIN 7753', scope: 'Standar Jerman sabuk V sempit profil tinggi & panduan tegangan izin T₁.' },
  { code: 'IEC 60034-1 / 60034-30-1', scope: 'Rating termal, performa & kelas efisiensi energi motor induksi IE1, IE2, IE3, IE4.' },
  { code: 'IEC 60947-4-1', scope: 'Pemilihan kontaktor AC-3, Thermal Overload Relay (TOR), dan starter motor.' },
  { code: 'PUIL 2020 (SNI 0225) / IEC 60364', scope: 'Standar instalasi listrik Indonesia, KHA kabel tembaga, proteksi, dan batas ΔV ≤ 3%.' },
  { code: 'ISO 20816-3:2022', scope: 'Evaluasi keparahan getaran mekanis RMS (Zone A/B/C/D) mesin industri.' },
  { code: 'ISO 281:2007', scope: 'Perhitungan rating beban dinamis dan umur lelah bantalan (L₁₀ₕ).' },
  { code: 'AGMA 2001-D04 / ISO 6336', scope: 'Perhitungan gaya & kapasitas kekuatan gigi heliks sinkronisasi (timing gear).' },
  { code: 'ISO 3744 / ISO 1999', scope: 'Pengukuran tingkat daya/tekanan suara dan evaluasi risiko gangguan pendengaran.' },
  { code: 'Permenaker No. 5 / 2018', scope: 'Regulasi K3 Indonesia: Nilai Ambang Batas kebisingan 85 dBA untuk 8 jam kerja.' },
  { code: 'IEEE Std 1036', scope: 'Panduan koreksi faktor daya (cos φ) menggunakan capacitor bank.' },
];

export const GLOSSARY_TERMS: { term: string; meaning: string }[] = [
  { term: 'BPF (Blade Passing Frequency)', meaning: 'Frekuensi pulsa udara utama blower: 2 × jumlah lobe × (RPM/60) Hz.' },
  { term: 'CFM', meaning: 'Cubic Feet per Minute; satuan laju alir udara (1 m³/min ≈ 35,315 CFM).' },
  { term: 'DN (Diameter Nominal)', meaning: 'Ukuran nominal flensa/pipa hisap & buang blower dalam mm (DN40–DN300).' },
  { term: 'Eksergi / Destruksi (İ)', meaning: 'Kerja berguna maksimum yang hilang akibat ireversibilitas termodinamika (İ = T₁·ṁ·Δs).' },
  { term: 'FLC (Iₙ)', meaning: 'Full-Load Current; arus nominal motor pada daya & tegangan terukur.' },
  { term: 'GMF (Gear Mesh Frequency)', meaning: 'Frekuensi kontak gigi timing gear: jumlah gigi (z) × (RPM/60) Hz.' },
  { term: 'IE1 – IE4', meaning: 'Kelas efisiensi energi motor induksi menurut standar IEC 60034-30-1.' },
  { term: 'ISO 20816-3', meaning: 'Standar evaluasi getaran mekanis mesin industri (Zone A/B/C/D; menggantikan ISO 10816-3).' },
  { term: 'Kₜ (Faktor Konsentrasi Tegangan)', meaning: 'Pengali tegangan puncak pada area fillet akar rotor atau alur pasak (keyway).' },
  { term: 'L₁₀ₕ', meaning: 'Umur lelah bearing (jam) saat 90% populasi bantalan beroperasi tanpa kegagalan fatik (ISO 281).' },
  { term: 'Mach Number (Ma)', meaning: 'Rasio kecepatan aliran udara terhadap kecepatan suara lokal; < 0,3 dianggap inkompresibel.' },
  { term: 'MBD (Multibody Dynamics)', meaning: 'Analisis dinamika sistem multi-benda terkopel (gigi, rotor, sabuk, bearing, dan isolator).' },
  { term: 'PRV (Pressure Relief Valve)', meaning: 'Katup pengaman pegas yang membuang tekanan berlebih agar casing/motor tidak rusak.' },
  { term: 'PUIL 2020 (SNI 0225)', meaning: 'Persyaratan Umum Instalasi Listrik di Indonesia untuk pemilihan kabel, proteksi, dan batas ΔV.' },
  { term: 'Qₛ', meaning: 'Kapasitas udara efektif aktual blower setelah dikurangi kebocoran internal (slip).' },
  { term: 'Reynolds Number (Re)', meaning: 'Bilangan tak berdimensi penentu rezim aliran Laminar (<2300), Transisi, atau Turbulen (>4000).' },
  { term: 'rₚ (Rasio Tekanan)', meaning: 'Perbandingan tekanan absolut keluar terhadap tekanan absolut masuk: (P₁ + ΔP) / P₁.' },
  { term: 'Safety Factor (SF)', meaning: 'Perbandingan kekuatan luluh material (Sᵧ) terhadap tegangan kerja maksimum (σ_vm).' },
  { term: 'Slip (Blower / Motor)', meaning: 'Pada blower: aliran balik internal lewat celah rotor. Pada motor: selisih kecepatan sinkron dan rotor.' },
  { term: 'Strouhal Number (St)', meaning: 'Bilangan tak berdimensi frekuensi pelepasan pusaran/pulsa: (BPF × D) / v.' },
  { term: 'T₁ / T₂ (V-Belt)', meaning: 'Tegangan sisi kencang (T₁) dan sisi kendor (T₂) per jalur sabuk menurut persamaan Euler–Eytelwein.' },
  { term: 'TOR (Thermal Overload Relay)', meaning: 'Relai proteksi arus lebih termal untuk melindungi lilitan motor dari panas berlebih.' },
  { term: 'Transmissibility (Tᵣ)', meaning: 'Rasio gaya getaran yang diteruskan ke fondasi terhadap gaya eksitasi mesin.' },
  { term: 'V_d (Displacement)', meaning: 'Volume udara teoritis yang dipindahkan per satu putaran poros penuh (L/rev).' },
  { term: 'Von Mises Stress (σ_vm)', meaning: 'Tegangan ekivalen skalar untuk memprediksi kegagalan luluh material ulet akibat beban gabungan.' },
  { term: 'Wrap Angle (θ₁)', meaning: 'Sudut busur kontak sabuk V-belt pada puli kecil; minimum aman umumnya ≥ 120°.' },
];
