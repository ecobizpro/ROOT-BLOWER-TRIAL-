import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  Printer,
  Search,
  X,
} from 'lucide-react';
import type { ActiveTab } from '../data/blowerPhysics';

interface ManualGuidePanelProps {
  onNavigateTab: (tab: ActiveTab) => void;
}

interface ManualSection {
  id: string;
  code: string;
  title: string;
  category: 'Dasar' | 'Modul CAD & 3D' | 'Analisis CAE' | 'Kalkulator' | 'Referensi & SOP';
  summary: string;
  targetTab?: ActiveTab;
  targetLabel?: string;
  points: { heading: string; detail: string }[];
}

const MANUAL_SECTIONS: ManualSection[] = [
  {
    id: 'sec-a',
    code: 'A',
    title: 'Ikhtisar Sistem & Tujuan Aplikasi',
    category: 'Dasar',
    summary:
      'RootsBlower CAD & Fluent adalah aplikasi web rekayasa terpadu untuk pemodelan 3D/2D, klasifikasi performa, simulasi multi-fisika (CFD, FEA, MBD, Termodinamika, Akustik), serta kalkulator transmisi Pulley–V-Belt dan Electric Motor untuk paket Roots Blower industri (DN40–DN300).',
    points: [
      {
        heading: 'Target Pengguna',
        detail:
          'Dirancang untuk insinyur desain mekanik, tim EPC & tender, teknisi pemeliharaan pabrik (IPAL/STP, akuakultur, pneumatik, semen), dosen/mahasiswa teknik mesin, dan sales engineer.',
      },
      {
        heading: 'Arsitektur Sinkronisasi Real-Time',
        detail:
          'Seluruh perhitungan dijalankan langsung di browser (client-side) tanpa ketergantungan server eksternal. Perubahan bore diameter, jenis rotor (3-Lobe/Bi-Lobe), RPM, atau ΔP langsung menyinkronkan tab Termodinamika, CFD Fluent, FEA, Multibody, dan Kalkulator.',
      },
      {
        heading: 'Keunggulan Desain',
        detail:
          'Menggabungkan visualisasi 3D WebGL (Three.js), gambar teknik SVG ISO presisi, persamaan LaTeX interaktif (MathJax 3), dan tata letak responsif untuk layar desktop, tablet, maupun ponsel.',
      },
    ],
  },
  {
    id: 'sec-b',
    code: 'B',
    title: 'Navigasi Antarmuka & Alur Kerja (Desktop & Mobile)',
    category: 'Dasar',
    summary:
      'Aplikasi dibagi menjadi 3 zona utama: Bilah Navigasi Atas (Header), Area Kerja Tengah (Viewport / Panel Analisis), dan Bilah Navigasi Bawah khusus perangkat mobile.',
    points: [
      {
        heading: 'Desktop & Tablet Lanskap',
        detail:
          'Gunakan deretan tab di header atas untuk berpindah antar modul dengan cepat. Garis aksen amber menandai tab yang sedang aktif. Tombol "Run CFD Solve" di kanan atas langsung mengaktifkan simulasi aliran 3D.',
      },
      {
        heading: 'Mobile & Layar Sempit',
        detail:
          'Navigasi berpindah ke bilah tab bawah yang dapat digeser secara horizontal (thumb-zone). Di tab CAD Assembly 3D, tombol "Komponen" dan "Parameter" membuka panel geser (slide-over drawer) agar kanvas 3D tetap luas.',
      },
      {
        heading: 'Ekspor Gambar & Dokumen',
        detail:
          'Gunakan tombol "Snapshot" di tab CAD Assembly untuk mengunduh tangkapan layar PNG beresolusi tinggi dengan watermark MST otomatis (transparansi 45%).',
      },
    ],
  },
  {
    id: 'sec-c',
    code: 'C',
    title: 'Modul CAD Assembly 3D & Kontrol Viewport',
    category: 'Modul CAD & 3D',
    summary:
      'Visualisasi rakitan lengkap Roots Blower berbasis WebGL yang menampilkan unit bare-shaft, elektromotor TEFC, sistem V-belt + pelindung, intake & discharge silencer, flexible joint, relief/check valve, pressure gauge, dan rangka skid UNP.',
    targetTab: 'viewport',
    targetLabel: 'Buka CAD Assembly 3D',
    points: [
      {
        heading: 'Kontrol Kamera & Presets',
        detail:
          'Seret kiri untuk rotasi (orbit), scroll/pinch untuk zoom, dan seret kanan untuk geser (pan). Tersedia sudut cepat: Isometric, Front, Side, Top, dan Section Focus.',
      },
      {
        heading: 'Mode Tampilan & Potongan',
        detail:
          'Pilih Shaded With Edges, Shaded, atau Wireframe. Aktifkan "Section View" untuk membelah casing sehingga gerakan rotor 3-Lobe / Bi-Lobe terlihat jelas. Geser slider "Explode" (0%–100%) untuk mengurai rakitan di ruang 3D.',
      },
      {
        heading: 'Kontur CAE 3D & Perbandingan',
        detail:
          'Ganti mode kontur ke Fluent CFD [kPa], Mechanical FEA [MPa], Modal Vibration [mm], atau Akustik [dBA]. Aktifkan "Streamlines" dan "CFD Mesh" untuk inspeksi aliran, atau pilih "3-Lobe vs Bi-Lobe" untuk melihat dua unit berdampingan.',
      },
      {
        heading: 'Feature Tree & Inspektor Parameter',
        detail:
          'Panel kiri menampilkan daftar komponen (bisa disembunyikan/dipilih satu per satu). Panel kanan menampilkan parameter RPM, ΔP, skala deformasi FEA, mode getaran, dan tombol cepat menuju Kurva CFD, Kurva FEA, dan Oktaf Kebisingan.',
      },
    ],
  },
  {
    id: 'sec-d',
    code: 'D',
    title: 'Modul Katalog Performa Bore DN40–DN300',
    category: 'Modul CAD & 3D',
    summary:
      'Database klasifikasi performa dan dimensi mekanik Roots Blower dari bore diameter 40 mm (DN40) hingga 300 mm (DN300).',
    targetTab: 'catalog',
    targetLabel: 'Buka Katalog DN40–300',
    points: [
      {
        heading: 'Rentang Performa',
        detail:
          'Menampilkan nilai RPM operasional, kapasitas teoritis & efektif (Qₛ dalam m³/min dan CFM), kurva tekanan dari 0 kPa hingga tekanan maksimum kelasnya, daya poros (kW), dan rekomendasi daya elektromotor IEC.',
      },
      {
        heading: 'Penyesuaian Dimensi Otomatis',
        detail:
          'Ketika ukuran bore dipilih, dimensi bodi blower & impeller, ukuran frame motor IEC, profil & ukuran rangka skid UNP, serta dimensi seluruh aksesori (silencer, flexible joint, check valve, sabuk) ikut menyesuaikan secara proporsional.',
      },
      {
        heading: 'Terapkan ke 3D',
        detail:
          'Gunakan tombol penerapan ke 3D untuk langsung memuat bore, RPM, dan tekanan terpilih ke viewport utama.',
      },
    ],
  },
  {
    id: 'sec-e',
    code: 'E',
    title: 'Modul Exploded View (1–22) & Detail Parts 3D/2D (1–31)',
    category: 'Modul CAD & 3D',
    summary:
      'Studio inspeksi detail komponen individual untuk kebutuhan manufaktur, perakitan, pemeliharaan, dan identifikasi suku cadang.',
    targetTab: 'parts',
    targetLabel: 'Buka Detail Parts 3D/2D',
    points: [
      {
        heading: 'Parts #1–#22 (Bare-Shaft Internals)',
        detail:
          'Mencakup seluruh komponen internal bare-shaft blower: casing, side cover, gear cover, timing gear heliks, rotor 3-Lobe/Bi-Lobe, poros, bearing, oil seal, piston ring, spacer, baut, dan plug oli.',
      },
      {
        heading: 'Parts #23–#31 (Drive, Motor, Aksesoris & Skid)',
        detail:
          'Mencakup Pulley Motor (#23), Pulley Blower 6-spoke (#24), Electric Motor IEC TEFC (#25), Belt Guard berlubang (#26), Intake Silencer & Air Filter (#27), Discharge Silencer (#28), Flexible Joint EPDM (#29), Check/Relief Valve & Pressure Gauge (#30), dan UNP Base Frame/Skid (#31).',
      },
      {
        heading: 'Tampilan Ganda 3D PBR & 2D ISO',
        detail:
          'Setiap part memiliki model 3D bertekstur (termasuk nameplate motor, jaring belt guard, dan dial pressure gauge) sekaligus gambar teknik 2D tampak depan & potongan yang terskala mengikuti ukuran bore DN aktif.',
      },
    ],
  },
  {
    id: 'sec-f',
    code: 'F',
    title: 'Modul Analisis CFD Fluent (Aliran & Pulsasi)',
    category: 'Analisis CAE',
    summary:
      'Analisis aerodinamika fluida kompresibel-rendah dan pulsasi tekanan keluaran secara terpisah dari FEA, tersinkronisasi penuh dengan kalkulator.',
    targetTab: 'cfd',
    targetLabel: 'Buka Tab CFD Fluent',
    points: [
      {
        heading: 'Metrik Utama CFD',
        detail:
          'Menghitung debit efektif (Qₛ), efisiensi volumetrik (ηᵥ), kecepatan aliran pipa masuk/keluar (v₁, v₂), bilangan Reynolds & rezim aliran (Laminar/Transisi/Turbulen), tekanan dinamis (q₁), bilangan Mach, bilangan Strouhal, rugi tekan silencer, dan kecepatan jet kebocoran celah 0.12 mm.',
      },
      {
        heading: 'Visualisasi Kurva',
        detail:
          'Menampilkan gelombang pulsasi tekanan keluaran 360° (perbandingan 3-Lobe 6 pulsa/rev vs Bi-Lobe 4 pulsa/rev) serta kurva sensitivitas Qₛ dan kebocoran slip terhadap kenaikan ΔP.',
      },
      {
        heading: 'Matriks Perbandingan',
        detail:
          'Menyajikan tabel komparasi kuantitatif antara profil 3-Lobe dan Bi-Lobe lengkap dengan 3 kartu persamaan kunci MathJax.',
      },
    ],
  },
  {
    id: 'sec-g',
    code: 'G',
    title: 'Modul Analisis FEA & Vibrasi Modal',
    category: 'Analisis CAE',
    summary:
      'Evaluasi integritas struktur mekanik rotor, poros penggerak, rangka skid, serta respons resonansi getaran menurut standar ISO 20816-3.',
    targetTab: 'fea',
    targetLabel: 'Buka Tab FEA',
    points: [
      {
        heading: 'Tegangan & Faktor Keamanan',
        detail:
          'Menghitung torsi poros (T), gaya radial gas akibat ΔP, tarikan V-belt, tegangan lentur (σ_b), tegangan geser torsi (τ), tegangan puncak Von Mises dengan faktor konsentrasi tegangan fillet/keyway (Kₜ), dan Safety Factor terhadap Sᵧ = 310 MPa.',
      },
      {
        heading: 'Defleksi & Resonansi Modal',
        detail:
          'Memeriksa defleksi poros Euler–Bernoulli (δ) dibanding celah operasi nominal 0.12 mm, serta memplot spektrum vibrasi harmonik (1X & BPF) terhadap 3 frekuensi natural rangka skid (Mode 1, 2, 3).',
      },
      {
        heading: 'Kurva Batas Desain',
        detail:
          'Kurva tegangan puncak Von Mises terhadap ΔP menampilkan garis batas desain SF = 2.5× (124 MPa) agar insinyur langsung melihat margin keamanan struktur.',
      },
    ],
  },
  {
    id: 'sec-h',
    code: 'H',
    title: 'Modul Multibody Dynamics (MBD, ala RecurDyn)',
    category: 'Analisis CAE',
    summary:
      'Simulasi dinamika multi-benda terkopel yang memodelkan interaksi antara timing gear heliks, dua rotor kontra-rotasi, sabuk V-belt, bantalan rol (bearing), dan isolator getaran skid.',
    targetTab: 'mbd',
    targetLabel: 'Buka Tab Multibody',
    points: [
      {
        heading: 'Dinamika Timing Gear & Inersia Rotor',
        detail:
          'Menghitung gaya tangensial (Fₜ), radial (Fᵣ), dan aksial heliks (Fₐ), faktor dinamis Kᵥ, Gear Mesh Frequency (GMF), momen inersia gabungan dua rotor, riak torsi & fluktuasi kecepatan (Δω), serta margin celah dinamis.',
      },
      {
        heading: 'V-Belt Whip & Umur Bearing ISO 281',
        detail:
          'Memeriksa tegangan sisi kencang/kendor sabuk, frekuensi span sabuk terhadap risiko whip/resonansi, beban radial/aksial bearing DE & NDE, beban ekuivalen (Pₑq), serta umur lelah L₁₀ₕ dalam jam operasi.',
      },
      {
        heading: 'Isolasi Getaran 4-Mount Skid',
        detail:
          'Menghitung frekuensi natural bounce/pitch rangka di atas 4 isolator karet-baja, kurva transmisibilitas (Tᵣ) terhadap frekuensi 0–60 Hz, efisiensi isolasi (%), dan gaya dinamis yang diteruskan ke fondasi lantai.',
      },
    ],
  },
  {
    id: 'sec-i',
    code: 'I',
    title: 'Modul Analisis Kebisingan (Akustik)',
    category: 'Analisis CAE',
    summary:
      'Pemodelan spektrum akustik pita oktaf (63 Hz – 8 kHz, A-weighted) untuk mengevaluasi efektivitas intake/discharge silencer, enclosure, dan kepatuhan K3.',
    targetTab: 'noise',
    targetLabel: 'Buka Analisis Kebisingan',
    points: [
      {
        heading: 'Spektrum Pita Oktaf & Redaman',
        detail:
          'Aktifkan/nonaktifkan Intake Silencer, Discharge Silencer, dan Acoustic Enclosure untuk melihat redaman dBA secara instan pada masing-masing frekuensi termasuk puncak tonal BPF.',
      },
      {
        heading: 'Batas K3 & Peluruhan Jarak',
        detail:
          'Menghitung batas jam paparan kerja sesuai Permenaker No. 5/2018 & ISO 1999 (basis 85 dBA / 8 jam, exchange rate 3 dB) serta kurva peluruhan tekanan suara dari jarak 1 m hingga 30 m.',
      },
    ],
  },
  {
    id: 'sec-j',
    code: 'J',
    title: 'Modul Analisis Termodinamika',
    category: 'Analisis CAE',
    summary:
      'Evaluasi termodinamika mendalam kompresi isokorik Roots Blower (backflow loss) dibanding kompresi isentropik dan isotermal dengan koreksi elevasi & kelembaban.',
    targetTab: 'thermo',
    targetLabel: 'Buka Tab Termodinamika',
    points: [
      {
        heading: 'Diagram P–V & T–s Interaktif',
        detail:
          'Memvisualisasikan perbedaan luas kerja siklus isokorik (segi empat dengan lonjakan backflow) terhadap kurva isentropik dan isotermal, serta jalur kenaikan entropi pada diagram T–s.',
      },
      {
        heading: 'Neraca Energi, Eksergi & Ekspor CSV',
        detail:
          'Menampilkan diagram batang neraca energi, destruksi eksergi Gouy–Stodola (İ), efisiensi hukum ke-2 (ηᵢᵢ), status keamanan suhu (<95°C Aman, 95–119°C Waspada, ≥120°C Kritis), sensitivitas ΔP, tabel titik keadaan, dan tombol unduh CSV.',
      },
    ],
  },
  {
    id: 'sec-k',
    code: 'K',
    title: 'Modul Kalkulator Manual, MathJax (01–16) & Referensi Resmi',
    category: 'Kalkulator',
    summary:
      'Pusat perhitungan rekayasa terpadu dengan 16 kartu rumus MathJax 3 tersubstitusi otomatis, kalkulator ilmiah aman (tanpa eval), dan ringkasan real-time Termodinamika, CFD Fluent, FEA, serta Multibody Dynamics.',
    targetTab: 'calculator',
    targetLabel: 'Buka Tab Kalkulator',
    points: [
      {
        heading: 'Mode Rumus Blower',
        detail:
          'Memuat 4 KPI utama, kartu ringkasan real-time Termodinamika, CFD Fluent, FEA, dan MBD (lengkap dengan tombol pintas ke tab masing-masing), panel 14 parameter input manual, serta 16 kartu rumus MathJax dengan substitusi nilai langsung.',
      },
      {
        heading: 'Notasi Referensi Ilmiah [1]–[10]',
        detail:
          'Setiap kartu rumus mencantumkan kode standar/edisi buku teks resmi. Klik tombol [1]–[10] untuk langsung menggulir dan menyorot rujukan di tabel Daftar Pustaka di bagian bawah halaman.',
      },
      {
        heading: 'Mode Kalkulator Ilmiah',
        detail:
          'Mendukung fungsi sqrt, sin, cos, tan, log, ln, pi, e, pangkat (^), persen (%), pratinjau LaTeX live, riwayat perhitungan yang dapat diklik ulang, dan chip sisip cepat nilai aktif blower (Vd, N, ΔP, Qₛ, P_shaft, ṁ, ρ₁, T₂s, İ, v₁, Re, T, σ_vm, SF, Fₜ, L₁₀ₕ).',
      },
    ],
  },
  {
    id: 'sec-l',
    code: 'L',
    title: 'Modul Kalkulator Sistem Pulley & V-Belt',
    category: 'Kalkulator',
    summary:
      'Kalkulator desain transmisi sabuk V sempit (Narrow V-Belt) profil SPZ, SPA, SPB, dan SPC berdasarkan ISO 4183, ISO 4184, ISO 5292, dan DIN 7753.',
    targetTab: 'pulley',
    targetLabel: 'Buka Kalkulator V-Belt',
    points: [
      {
        heading: 'Pemilihan Puli & Kode Sabuk Standar',
        detail:
          'Menyediakan pilihan diameter puli standar Taper-Lock (63–800 mm), menghitung panjang pitch teoritis, memilih kode sabuk standar terdekat (mis. SPB 2000 Lw), dan menghitung ulang jarak sumbu aktual (Cₐ𝒸ₜ) secara eksak.',
      },
      {
        heading: 'Tegangan Euler–Eytelwein & Cek Lapangan',
        detail:
          'Menghitung jumlah jalur sabuk (z), sudut kontak puli kecil (θ₁), tegangan sisi kencang (T₁), sisi kendor (T₂), tegangan sentrifugal (T꜀), beban radial overhang poros, gaya tekan defleksi gauge (1.6 mm / 100 mm span), allowance rel geser motor (-install / +take-up), dan frekuensi natural span sabuk.',
      },
      {
        heading: 'Skematik SVG Proporsional',
        detail:
          'Gambar skematik dua puli dan sabuk berubah skala secara real-time mengikuti diameter d₁, d₂, dan jarak sumbu aktual, lengkap dengan label tegangan T₁/T₂ dan tombol "Hitung Otomatis" dari daya/RPM blower aktif.',
      },
    ],
  },
  {
    id: 'sec-m',
    code: 'M',
    title: 'Modul Kalkulator Electric Motor Induksi',
    category: 'Kalkulator',
    summary:
      'Kalkulator pemilihan dan analisis kelistrikan motor induksi 3-fasa/1-fasa sesuai IEC 60034-1, IEC 60034-30-1 (IE1–IE4), IEC 60947-4-1, dan PUIL 2020 (SNI 0225).',
    targetTab: 'motor',
    targetLabel: 'Buka Kalkulator Motor',
    points: [
      {
        heading: 'Performa Listrik & Kelas Efisiensi',
        detail:
          'Menghitung ukuran kW standar & frame IEC, arus beban penuh (Iₙ), arus operasi, putaran & slip, torsi, efisiensi & rugi panas pada beban aktual, serta grafik kurva efisiensi dan cos φ pada beban 25%–125%.',
      },
      {
        heading: 'Perbandingan Metode Starting',
        detail:
          'Membandingkan lonjakan arus start & torsi awal untuk Direct-On-Line (DOL), Star-Delta (Y–Δ), Soft Starter, dan VFD/Inverter dalam grafik batang horizontal.',
      },
      {
        heading: 'Proteksi PUIL 2020, Kapasitor & Biaya PLN',
        detail:
          'Memberikan rekomendasi ukuran MCB/MCCB, setelan TOR (line & fasa delta), kontaktor AC-3, penampang kabel tembaga (mm²) & cek jatuh tegangan (≤3%), kapasitas capacitor bank (kVAR), serta estimasi biaya listrik Rp/bulan, Rp/tahun, dan penghematan tahunan dibanding IE1.',
      },
    ],
  },
  {
    id: 'sec-n',
    code: 'N',
    title: 'Modul Gambar Teknik 2D (Sheet ID) & BOM / Metode',
    category: 'Modul CAD & 3D',
    summary:
      'Lembar gambar kerja 2D bergaya ISO lengkap dengan potongan A–A profil rotor konjugat, anotasi CFD/FEA, etiket teknik (title block), serta dokumentasi Bill of Materials & setup metode simulasi.',
    targetTab: 'drawing',
    targetLabel: 'Buka Gambar Teknik 2D',
    points: [
      {
        heading: 'Sheet 2D (ID)',
        detail:
          'Menyajikan pandangan ortogonal, potongan melintang ruang rotor 3-Lobe/Bi-Lobe, arah aliran, serta ringkasan nilai CFD/FEA aktif untuk referensi drafting.',
      },
      {
        heading: 'BOM & Metode',
        detail:
          'Dapat dibuka melalui tombol "BOM & Metode" pada ribbon 3D untuk meninjau daftar komponen, asumsi boundary condition ANSYS Fluent & Mechanical, serta ringkasan rumus MathJax.',
      },
    ],
  },
  {
    id: 'sec-o',
    code: 'O',
    title: 'Metodologi Ilmiah, Standar Resmi & Batasan Model',
    category: 'Referensi & SOP',
    summary:
      'Seluruh perhitungan analitik mengacu pada standar rekayasa internasional/nasional dan buku teks standar teknik mesin.',
    points: [
      {
        heading: 'Standar Utama yang Digunakan',
        detail:
          'ISO 1217:2009 (blower displacement & slip), IEC 60034-1/30-1 (motor & IE1–IE4), PUIL 2020 / SNI 0225 & IEC 60364-5-52 (kabel & jatuh tegangan), IEC 60947-4-1 (starter/proteksi), ISO 20816-3:2022 (vibrasi RMS), ISO 281:2007 (umur bearing L₁₀ₕ), AGMA 2001-D04 / ISO 6336 (gigi heliks), ISO 4183/4184/5292 & DIN 7753 (pulley & V-belt), ISO 3744:2010 & Permenaker 5/2018 (akustik & K3), serta IEEE 1036 (kapasitor bank).',
      },
      {
        heading: 'Buku Teks Rujukan',
        detail:
          'Çengel & Boles (2019) Thermodynamics, White (2016) Fluid Mechanics, Budynas & Nisbett (2020) Shigley’s Mechanical Engineering Design, Rao (2018) Mechanical Vibrations, dan Chapman (2012) Electric Machinery Fundamentals.',
      },
      {
        heading: 'Batasan & Disclaimer Rekayasa',
        detail:
          'Hasil simulasi dan kalkulator bersifat analitik-parametrik untuk tahap desain awal (preliminary sizing), studi perbandingan, dan edukasi. Untuk pengadaan/konstruksi final, tetap lakukan verifikasi akhir terhadap datasheet pabrikan, hasil uji FAT/ISO 1217, serta solver 3D FEM/CFD penuh.',
      },
    ],
  },
  {
    id: 'sec-p',
    code: 'P',
    title: 'SOP Alur Kerja Desain End-to-End (8 Langkah)',
    category: 'Referensi & SOP',
    summary:
      'Panduan urutan kerja yang disarankan untuk merancang paket Roots Blower dari spesifikasi kebutuhan proses hingga dokumentasi teknis.',
    points: [
      {
        heading: 'Langkah 1–2: Tentukan Kebutuhan & Pilih Bore',
        detail:
          'Tentukan debit udara (Qₛ) dan tekanan kerja (ΔP) proses. Buka tab "Katalog DN40–300" untuk memilih ukuran bore (DN40–DN300) dan tipe rotor (disarankan 3-Lobe untuk kebisingan & pulsasi rendah).',
      },
      {
        heading: 'Langkah 3–4: Validasi Termodinamika, CFD, FEA & MBD',
        detail:
          'Periksa suhu buang T₂ pada tab Termodinamika (<120°C), kecepatan pipa & pulsasi pada CFD Fluent, Safety Factor & vibrasi pada FEA (SF ≥ 2.5×, Zone A/B), serta umur bearing L₁₀ₕ & isolasi skid pada tab Multibody.',
      },
      {
        heading: 'Langkah 5–6: Sizing Pulley–V-Belt & Electric Motor',
        detail:
          'Buka tab "Pulley & V-Belt" dan klik "Hitung Otomatis" untuk mendapatkan kode sabuk, jumlah jalur, dan beban radial. Lanjutkan ke tab "Electric Motor" dan klik "Sinkron" untuk menentukan kW IE3/IE4, metode starter, kabel PUIL 2020, dan estimasi biaya listrik.',
      },
      {
        heading: 'Langkah 7–8: Verifikasi Kebisingan & Dokumentasi',
        detail:
          'Pastikan tingkat kebisingan di tab "Analisis Kebisingan" aman (<85 dBA atau tentukan kebutuhan enclosure). Tinjau detail komponen 3D/2D, ambil Snapshot PNG di CAD Assembly, unduh data CSV termodinamika, dan simpan PDF panduan/sheet 2D.',
      },
    ],
  },
  {
    id: 'sec-q',
    code: 'Q',
    title: 'Pemecahan Masalah (Troubleshooting) & Peringatan',
    category: 'Referensi & SOP',
    summary:
      'Panduan interpretasi cepat ketika muncul indikator waspada atau kritis di berbagai modul.',
    points: [
      {
        heading: 'Suhu Discharge Kritis (T₂ ≥ 120°C)',
        detail:
          'Turunkan ΔP kerja, periksa elevasi/suhu masuk T₁, beralih ke rotor 3-Lobe (efisiensi termal lebih baik), atau tambahkan pendingin udara buang (aftercooler) / gunakan blower dua tingkat.',
      },
      {
        heading: 'FEA Kritis (SF < 1.8×) atau Vibrasi Zone C',
        detail:
          'Perbesar kelas bore agar diameter poros meningkat, kurangi ΔP, geser RPM menjauhi frekuensi natural skid (Mode 1/2/3), atau kurangi tarikan berlebih pada V-belt.',
      },
      {
        heading: 'Belt Whip / Wrap Angle < 120° / Kecepatan > 30 m/s',
        detail:
          'Perbesar jarak sumbu C untuk menaikkan sudut kontak θ₁. Jika kecepatan sabuk > 30 m/s, lakukan balancing puli G2.5 atau perkecil diameter d₁ sambil menjaga rasio. Jika beresonansi, ubah panjang span atau tegangan sabuk.',
      },
      {
        heading: 'Jatuh Tegangan Kabel > 3% atau Arus Start DOL Tinggi',
        detail:
          'Naikkan satu tingkat ukuran penampang kabel tembaga (mm²). Untuk motor ≥ 11 kW, ganti starter dari DOL ke Star-Delta, Soft Starter, atau VFD agar arus kejut jaringan PLN turun signifikan.',
      },
      {
        heading: 'Amplifikasi Isolator Skid (Tᵣ > 1)',
        detail:
          'Artinya frekuensi putar poros (1X) masih terlalu dekat dengan frekuensi natural bounce isolator. Gunakan isolator karet yang lebih lunak (defleksi statis lebih besar) agar fₙ turun di bawah 1X/√2.',
      },
    ],
  },
  {
    id: 'sec-r',
    code: 'R',
    title: 'FAQ, Performa Perangkat & Pencetakan Manual',
    category: 'Referensi & SOP',
    summary:
      'Pertanyaan umum terkait penggunaan aplikasi, kompatibilitas perangkat, dan penyimpanan hasil kerja.',
    points: [
      {
        heading: 'Apakah aplikasi memerlukan koneksi internet?',
        detail:
          'Semua logika fisika dan 3D berjalan lokal di browser. Koneksi internet hanya diperlukan saat pertama kali memuat skrip perender rumus MathJax 3.',
      },
      {
        heading: 'Mengapa tampilan 3D terasa berat di ponsel lama?',
        detail:
          'Gunakan mode "Shaded" tanpa wireframe mesh CFD, matikan "Streamlines" sementara, dan hindari mode perbandingan ganda ("3-Lobe vs Bi-Lobe") saat membutuhkan frame rate lebih halus.',
      },
      {
        heading: 'Bagaimana cara menyimpan manual ini sebagai PDF?',
        detail:
          'Klik tombol "Cetak / PDF" di kanan atas halaman ini, lalu pilih tujuan "Save as PDF" pada dialog cetak browser Anda.',
      },
    ],
  },
];

const GLOSSARY_TERMS: { term: string; meaning: string }[] = [
  { term: 'BPF (Blade Passing Frequency)', meaning: 'Frekuensi pulsa udara utama blower: 2 × jumlah lobe × (RPM/60) Hz.' },
  { term: 'CFM', meaning: 'Cubic Feet per Minute; satuan laju alir udara (1 m³/min ≈ 35.315 CFM).' },
  { term: 'DN (Diameter Nominal)', meaning: 'Ukuran nominal flensa/pipa hisap & buang blower dalam mm (DN40–DN300).' },
  { term: 'Eksergi / Destruksi (İ)', meaning: 'Kerja berguna maksimum yang hilang akibat ireversibilitas termodinamika (İ = T₁·ṁ·Δs).' },
  { term: 'FLC (Iₙ)', meaning: 'Full-Load Current; arus nominal motor pada daya & tegangan terukur.' },
  { term: 'GMF (Gear Mesh Frequency)', meaning: 'Frekuensi kontak gigi timing gear: jumlah gigi (z) × (RPM/60) Hz.' },
  { term: 'IE1 – IE4', meaning: 'Kelas efisiensi energi motor induksi menurut standar IEC 60034-30-1.' },
  { term: 'ISO 20816-3', meaning: 'Standar evaluasi getaran mekanis mesin industri (Zone A/B/C/D; menggantikan ISO 10816-3).' },
  { term: 'Kₜ (Faktor Konsentrasi Tegangan)', meaning: 'Pengali tegangan puncak pada area fillet akar rotor atau alur pasak (keyway).' },
  { term: 'L₁₀ₕ', meaning: 'Umur lelah bearing (jam) saat 90% populasi bantalan beroperasi tanpa kegagalan fatik (ISO 281).' },
  { term: 'Mach Number (Ma)', meaning: 'Rasio kecepatan aliran udara terhadap kecepatan suara lokal; <0.3 dianggap inkompresibel.' },
  { term: 'MBD (Multibody Dynamics)', meaning: 'Analisis dinamika sistem multi-benda terkopel (gigi, rotor, sabuk, bearing, dan isolator).' },
  { term: 'PRV (Pressure Relief Valve)', meaning: 'Katup pengaman pegas yang membuang tekanan berlebih agar casing/motor tidak rusak.' },
  { term: 'PUIL 2020 (SNI 0225)', meaning: 'Persyaratan Umum Instalasi Listrik di Indonesia untuk pemilihan kabel, proteksi, dan batas ΔV.' },
  { term: 'Qₛ', meaning: 'Kapasitas udara efektif aktual blower setelah dikurangi kebocoran internal (slip).' },
  { term: 'Reynolds Number (Re)', meaning: 'Bilangan tak berdimensi penentu rezim aliran Laminar (<2300), Transisi, atau Turbulen (>4000).' },
  { term: 'rₚ (Rasio Tekanan)', meaning: 'Perbandingan tekanan absolut keluar terhadap tekanan absolut masuk: (P₁+ΔP)/P₁.' },
  { term: 'Safety Factor (SF)', meaning: 'Perbandingan kekuatan luluh material (Sᵧ) terhadap tegangan kerja maksimum (σ_vm).' },
  { term: 'Slip (Blower / Motor)', meaning: 'Pada blower: aliran balik internal lewat celah rotor. Pada motor: selisih kecepatan sinkron dan rotor.' },
  { term: 'Strouhal Number (St)', meaning: 'Bilangan tak berdimensi frekuensi pelepasan pusaran/pulsa: (BPF × D)/v.' },
  { term: 'TOR (Thermal Overload Relay)', meaning: 'Relai proteksi arus lebih termal untuk melindungi lilitan motor dari panas berlebih.' },
  { term: 'Transmissibility (Tᵣ)', meaning: 'Rasio gaya getaran yang diteruskan ke fondasi terhadap gaya eksitasi mesin.' },
  { term: 'V_d (Displacement)', meaning: 'Volume udara teoritis yang dipindahkan per satu putaran poros penuh (L/rev).' },
  { term: 'Von Mises Stress (σ_vm)', meaning: 'Tegangan ekivalen skalar untuk memprediksi kegagalan luluh material ulet akibat beban gabungan.' },
  { term: 'Wrap Angle (θ₁)', meaning: 'Sudut busur kontak sabuk V-belt pada puli kecil; minimum aman umumnya ≥120°.' },
];

export function ManualGuidePanel({ onNavigateTab }: ManualGuidePanelProps) {
  const [query, setQuery] = useState('');

  const normQuery = query.trim().toLowerCase();

  const filteredSections = useMemo(() => {
    if (!normQuery) return MANUAL_SECTIONS;
    return MANUAL_SECTIONS.filter(
      (s) =>
        s.code.toLowerCase().includes(normQuery) ||
        s.title.toLowerCase().includes(normQuery) ||
        s.summary.toLowerCase().includes(normQuery) ||
        s.category.toLowerCase().includes(normQuery) ||
        s.points.some(
          (p) =>
            p.heading.toLowerCase().includes(normQuery) ||
            p.detail.toLowerCase().includes(normQuery)
        )
    );
  }, [normQuery]);

  const filteredGlossary = useMemo(() => {
    if (!normQuery) return GLOSSARY_TERMS;
    return GLOSSARY_TERMS.filter(
      (g) =>
        g.term.toLowerCase().includes(normQuery) ||
        g.meaning.toLowerCase().includes(normQuery)
    );
  }, [normQuery]);

  const jumpToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="w-full h-full overflow-y-auto bg-[#F8FAFC] text-slate-900 p-3.5 sm:p-5 lg:p-7">
      <div className="max-w-[1440px] mx-auto space-y-5">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold text-amber-700 tracking-wide mb-1">
              Dokumentasi Resmi Aplikasi · Panduan Pengguna, Metodologi, SOP & Glosarium
            </p>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              <BookMarked className="w-6 h-6 text-amber-600 shrink-0" />
              Manual WebApp RootsBlower CAD & Fluent (A–Z)
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {/* Search Input */}
            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari bab, rumus, istilah..."
                className="w-full sm:w-64 pl-8 pr-7 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-amber-500"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0F172A] hover:bg-slate-800 text-white rounded-md transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Cetak / PDF
            </button>
          </div>
        </div>

        {/* Mobile Quick Jump */}
        <div className="lg:hidden print:hidden bg-white border border-slate-200 rounded-lg p-2.5">
          <select
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) jumpToSection(e.target.value);
            }}
            aria-label="Lompat ke bagian manual"
            className="w-full text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5"
          >
            <option value="">Daftar Isi Cepat (Lompat ke Bagian A–Z)...</option>
            {MANUAL_SECTIONS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code}. {s.title}
              </option>
            ))}
            <option value="sec-glossary">S. Glosarium Istilah & Simbol Teknik (A–Z)</option>
          </select>
        </div>

        {/* Main 2-Column Layout: Sticky TOC + Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Desktop Sticky Table of Contents */}
          <aside className="hidden lg:block lg:col-span-3 sticky top-4 bg-white border border-slate-200 rounded-lg p-3.5 space-y-2 max-h-[calc(100dvh-130px)] overflow-y-auto print:hidden">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider pb-1.5 border-b border-slate-100">
              Daftar Isi ({MANUAL_SECTIONS.length + 1} Bagian)
            </div>
            <nav className="space-y-0.5">
              {MANUAL_SECTIONS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => jumpToSection(s.id)}
                  className="w-full text-left px-2 py-1.5 rounded text-xs hover:bg-amber-50 text-slate-700 hover:text-slate-900 flex items-start gap-2 transition-colors cursor-pointer"
                >
                  <span className="font-mono font-bold text-amber-700 shrink-0 w-4">
                    {s.code}.
                  </span>
                  <span className="leading-snug truncate">{s.title}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => jumpToSection('sec-glossary')}
                className="w-full text-left px-2 py-1.5 rounded text-xs hover:bg-amber-50 text-slate-700 hover:text-slate-900 flex items-start gap-2 transition-colors cursor-pointer"
              >
                <span className="font-mono font-bold text-amber-700 shrink-0 w-4">
                  S.
                </span>
                <span className="leading-snug truncate">Glosarium Istilah (A–Z)</span>
              </button>
            </nav>
          </aside>

          {/* Manual Content */}
          <div className="lg:col-span-9 space-y-4">
            {/* Key Overview Strip */}
            {!normQuery && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white border border-slate-200 rounded-lg p-3">
                  <div className="text-[10px] text-slate-500 font-medium">Rentang Ukuran</div>
                  <div className="text-base font-bold font-mono text-slate-900 mt-0.5">
                    DN40 – DN300
                  </div>
                  <div className="text-[10px] text-slate-500">3-Lobe & Bi-Lobe</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-lg p-3">
                  <div className="text-[10px] text-slate-500 font-medium">Detail Parts</div>
                  <div className="text-base font-bold font-mono text-slate-900 mt-0.5">
                    31 Parts
                  </div>
                  <div className="text-[10px] text-slate-500">3D PBR + 2D ISO</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-lg p-3">
                  <div className="text-[10px] text-slate-500 font-medium">Domain Simulasi</div>
                  <div className="text-base font-bold font-mono text-slate-900 mt-0.5">
                    5 Modul CAE
                  </div>
                  <div className="text-[10px] text-slate-500">CFD · FEA · MBD · Noise · Termo</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-lg p-3">
                  <div className="text-[10px] text-slate-500 font-medium">Kalkulator Resmi</div>
                  <div className="text-base font-bold font-mono text-slate-900 mt-0.5">
                    3 Kalkulator
                  </div>
                  <div className="text-[10px] text-slate-500">Blower · V-Belt · Motor</div>
                </div>
              </div>
            )}

            {/* Filtered Sections */}
            {filteredSections.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-xs text-slate-500">
                Tidak ada bagian manual yang cocok dengan kata kunci &ldquo;{query}&rdquo;.
              </div>
            ) : (
              filteredSections.map((sec) => (
                <section
                  key={sec.id}
                  id={sec.id}
                  className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 space-y-3 scroll-mt-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
                    <div>
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                          BAGIAN {sec.code}
                        </span>
                        <span className="text-[10px] font-medium text-slate-500">
                          {sec.category}
                        </span>
                      </div>
                      <h2 className="text-base sm:text-[17px] font-bold text-slate-900">
                        {sec.title}
                      </h2>
                    </div>

                    {sec.targetTab && sec.targetLabel && (
                      <button
                        type="button"
                        onClick={() => onNavigateTab(sec.targetTab!)}
                        className="print:hidden inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold bg-slate-50 hover:bg-amber-50 border border-slate-300 hover:border-amber-400 text-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {sec.targetLabel}
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                    {sec.summary}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    {sec.points.map((pt) => (
                      <div
                        key={pt.heading}
                        className="bg-slate-50 border border-slate-100 rounded-md p-3 space-y-1"
                      >
                        <h3 className="text-xs font-bold text-slate-900">{pt.heading}</h3>
                        <p className="text-[11.5px] text-slate-600 leading-relaxed">
                          {pt.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              ))
            )}

            {/* Glossary S: A–Z */}
            <section
              id="sec-glossary"
              className="bg-white border border-slate-200 rounded-lg overflow-hidden scroll-mt-4"
            >
              <div className="px-4 sm:px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 mr-2">
                    BAGIAN S
                  </span>
                  <span className="text-sm sm:text-base font-bold text-slate-900">
                    Glosarium Istilah & Simbol Teknik (A–Z)
                  </span>
                </div>
                <span className="text-[11px] font-mono text-slate-500">
                  {filteredGlossary.length} istilah
                </span>
              </div>

              {filteredGlossary.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Tidak ada istilah glosarium yang cocok.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[480px] text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-[#F8FAFC] text-xs text-slate-600">
                        <th className="py-2.5 px-4 font-semibold w-56">Istilah / Simbol</th>
                        <th className="py-2.5 px-4 font-semibold">Definisi Singkat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-xs">
                      {filteredGlossary.map((g) => (
                        <tr key={g.term} className="hover:bg-slate-50">
                          <td className="py-2 px-4 font-mono font-semibold text-slate-900">
                            {g.term}
                          </td>
                          <td className="py-2 px-4 text-slate-600">{g.meaning}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
