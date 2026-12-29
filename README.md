# RootsBlower CAD & CAE (RootsCAD Studio)

Platform rekayasa terintegrasi berbasis browser untuk merancang, menyimulasikan, menghitung, dan mendokumentasikan paket **Roots Blower industri (DN40–DN300)** dengan perbandingan langsung antara rotor **3-Lobe (Tri-Rotor)** dan **Bi-Lobe (2-Rotor)**.

Seluruh pemodelan 3D, gambar teknik 2D, perhitungan multi-fisika, ekspor laporan PDF A–Z, serta ekspor HTML offline berjalan langsung di browser tanpa memerlukan software CAD desktop tambahan.

- **Penulis & Pemilik Hak Cipta**: Eko Sungkowo — [mediasarangtawon.com@gmail.com](mailto:mediasarangtawon.com@gmail.com) · [mediasarangtawon.com](https://mediasarangtawon.com)
- **Lisensi Proyek**: **MIT License** (Open Source) — lihat [`LICENSE`](./LICENSE)
- **Notice Lisensi Pihak Ketiga**: Lihat [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md)

---

## Fitur & Modul Utama

1. **CAD Assembly 3D** (`Three.js` WebGL)  
   Model rakitan skid lengkap (base frame UNP, isolator, bare-shaft blower, rotor konjugat, motor induksi, transmisi pulley & V-belt, belt guard, intake & discharge silencer). Mendukung mode **Shaded With Edges**, **Shaded**, **Wireframe**, **Section View**, **Explode 0–100%**, perbandingan 3-Lobe vs Bi-Lobe berdampingan, kontur warna **CFD / FEA / Modal / Akustik**, **Streamlines**, overlay **CFD Mesh**, tombol **Run CFD Solve**, Feature Tree, dan snapshot PNG.
2. **Katalog & Sizing DN40–DN300**  
   Database 10 kelas bore standar untuk menghitung debit efektif (`Qₛ`), daya poros (`P_shaft`), rekomendasi motor IEC, dimensi paket skid, dan penerapan langsung ke viewport 3D.
3. **Exploded View (1–22) & Detail Parts Studio (#1–#31)**  
   Diagram perakitan pecah interaktif serta tampilan ganda 3D & gambar teknik 2D terskala untuk seluruh komponen internal bare-shaft dan eksternal paket skid.
4. **Analisis CFD (Aliran & Pulsasi)**  
   Kecepatan pipa & ujung rotor (`u_tip`), bilangan Reynolds (`Re`), Mach (`Ma`), Strouhal (`St`), Blade Passing Frequency (`BPF`), rugi tekan silencer, jet kebocoran celah 0,12 mm, serta grafik gelombang pulsasi 360°.
5. **Analisis Struktur FEA & Vibrasi Modal**  
   Torsi, gaya radial gas & V-belt, tegangan Von Mises puncak (`K_t`), Safety Factor (`SF`), lendutan poros Euler–Bernoulli, 3 mode frekuensi natural, serta evaluasi vibrasi RMS sesuai **ISO 20816-3**.
6. **Multibody Dynamics (MBD)**  
   Analisis gaya 3 sumbu timing gear heliks (`F_t`, `F_r`, `F_a`), Gear Mesh Frequency (`GMF`), belt whip, umur lelah bantalan **ISO 281** (`L₁₀ₕ`), dan transmisibilitas isolator karet 4-mount.
7. **Kalkulator Pulley & Narrow V-Belt (`SPZ / SPA / SPB / SPC`)**  
   Perhitungan sesuai **ISO 4183 / 4184 / 5292 / DIN 7753**, **animasi 2D SVG puli & sabuk**, nilai default ideal otomatis dengan tombol **Reset Default**, panduan defleksi (`1,6 mm / 100 mm span`), dan **limitasi tegangan `T₁`** per profil sabuk.
8. **Kalkulator Electric Motor & Kelistrikan PUIL 2020**  
   Pemilihan motor induksi **IEC 60034 (IE1–IE4)**, perbandingan metode starting (**DOL / Star-Delta / Soft Starter / VFD**), breaker, TOR, ukuran kabel & jatuh tegangan `ΔV ≤ 3%`, koreksi faktor daya (`capacitor bank`), serta estimasi biaya listrik PLN. Dilengkapi rekomendasi ideal & tombol **Reset Default**.
9. **Analisis Kebisingan & K3**  
   Spektrum pita oktaf `63 Hz – 8 kHz` A-weighted, atenuasi intake/discharge silencer & acoustic enclosure, kurva peluruhan jarak `1–30 m`, dan batas waktu paparan sesuai **Permenaker No. 5 Tahun 2018**.
10. **Termodinamika, Psikrometrik & Eksergi**  
    Diagram `P–V` dan `T–s`, koreksi elevasi & kelembaban udara, suhu buang aktual (`T₂`), destruksi eksergi Gouy–Stodola, dan ekspor data CSV.
11. **Kalkulator Ilmiah & 16 Rumus MathJax**  
    Substitusi rumus otomatis secara real-time dengan rendering SVG MathJax 3 serta kalkulator ekspresi matematika aman.
12. **Gambar Teknik 2D (ISO)**  
    Lembar gambar teknik 2D interaktif lengkap dengan potongan profil rotor, anotasi teknik, dan etiket.
13. **Manual WebApp (A–Z)**  
    Buku panduan naratif dan teknis lengkap (T1–T8), kamus parameter, rumus resmi, tabel Master Rule of Thumb, SOP 8 langkah, troubleshooting, matriks standar, dan glosarium A–Z — lengkap dengan pencarian dan cetak PDF.
14. **Report & Export (PDF A–Z & HTML Offline)**  
    Ekspor laporan rekayasa **PDF A4 multi-halaman (Bagian A–N, BOM #1–#31, referensi [1]–[12])** dan berkas **WebApp `.html` standalone** yang dapat dijalankan 100% offline di browser.

### Navigasi Responsif (Desktop & Mobile)

Aplikasi memakai struktur navigasi dua tingkat agar mudah dijangkau di berbagai ukuran layar:
- **5 Tab Utama**: **Desain & 3D**, **Simulasi CAE**, **Penggerak**, **Kalkulator**, dan **Dokumen** (dengan **bilah sub-tab kontekstual** 2–5 modul per kategori).
- **Mobile Bottom Bar**: 5 kolom tetap di area ibu jari tanpa geser horizontal.
- **Pencarian Cepat Modul**: Tombol **Modul** membuka dialog/bottom sheet untuk melompat langsung ke seluruh 16 tampilan.

---

## Teknologi Utama

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4
- **3D & Grafis**: Three.js (WebGL + OrbitControls + RoomEnvironment), SVG interaktif
- **Matematika**: MathJax 3 (`tex-svg.js`)
- **Dokumen & Ekspor**: jsPDF + jsPDF-AutoTable, generator HTML standalone offline
- **Ikon**: Lucide React

---

## Menjalankan Proyek Secara Lokal

### Prasyarat
- **Node.js** versi 18+ (disarankan 20+ atau 22+)
- **npm** (atau bun)

### Instalasi & Menjalankan

```bash
# 1. Pasang dependensi
npm install

# 2. Jalankan server pengembangan (port 3000)
npm run dev

# 3. Pemeriksaan tipe TypeScript
npm run lint

# 4. Build produksi
npm run build

# 5. Pratinjau hasil build
npm run preview
```

Buka browser di `http://localhost:3000`.

---

## Deploy Otomatis ke GitHub Pages

Repositori ini dilengkapi workflow GitHub Actions di `.github/workflows/deploy.yml` yang otomatis membangun (`npm run build`) dan mem-deploy aplikasi ke **GitHub Pages** setiap ada push ke branch `main` atau `master` (serta dapat dijalankan manual melalui *workflow dispatch*).

1. Push repositori ke GitHub.
2. Buka **Settings → Pages** pada repositori Anda.
3. Ubah **Source** menjadi **GitHub Actions**.

---

## Struktur Proyek

```text
├── .github/workflows/deploy.yml  # Workflow build & deploy GitHub Pages
├── index.html                    # Entry HTML, metadata & konfigurasi MathJax / font
├── metadata.json                 # Nama & deskripsi aplikasi
├── package.json                  # Dependensi & skrip npm
├── vite.config.ts                # Konfigurasi Vite (mendukung VITE_BASE_PATH)
├── LICENSE                       # Lisensi Open Source (MIT — Eko Sungkowo)
├── THIRD_PARTY_NOTICES.md        # Notice lisensi komponen pihak ketiga
├── README.md                     # Dokumentasi proyek
├── public/                       # Aset statis (logo watermark, dll.)
└── src/
    ├── App.tsx                   # Shell aplikasi, navigasi 2 tingkat & orkestrasi state
    ├── index.css                 # Gaya global Tailwind CSS & kontrol slider
    ├── components/               # 26 komponen UI, viewport 3D, studio & kalkulator
    ├── data/                     # 11 modul fisika, katalog DN40–300, BOM, navigasi & manual
    ├── three/                    # 3 modul geometri prosedural 3D, profil rotor & assembly
    └── utils/                    # 2 modul pembangkit PDF A–Z & ekspor HTML offline
```

---

## Standar Rekayasa Acuan

Model perhitungan mengacu pada referensi teknik berikut (digunakan untuk estimasi dan verifikasi awal desain):

- **ISO 1217:2009**, **ISO 281:2007**, **ISO 2533**, **ISO 3744:2010**, **ISO 1999:2013**, **ISO 4183 / 4184 / 5292**, **ISO 5167**, **ISO 6336**, **ISO 20816-3:2022**
- **IEC 60034-1 / 60034-30-1**, **IEC 60364-5-52**, **IEC 60947-4-1**
- **DIN 7753**, **AGMA 2001-D04**, **IEEE Std 1036**
- **PUIL 2020 (SNI 0225)** & **Permenaker No. 5 Tahun 2018**

> **Catatan Keselamatan & Disclaimer**: Hasil perhitungan aplikasi ini ditujukan sebagai alat bantu rekayasa dan sizing awal. Pemilihan akhir peralatan, sertifikasi panel listrik, dan konstruksi instalasi wajib ditinjau ulang oleh insinyur berwenang sesuai datasheet pabrikan dan regulasi yang berlaku.

---

## Lisensi & Kontak

Proyek ini dirilis sebagai **perangkat lunak sumber terbuka (open source)** di bawah **[MIT License](./LICENSE)** — Copyright © 2026 **Eko Sungkowo**.  
Komponen pihak ketiga tetap tunduk pada lisensinya masing-masing sebagaimana tercantum di [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md). Aset logo/merek pada `public/assets/` tidak termasuk dalam lisensi MIT.  
Kontak: **[mediasarangtawon.com@gmail.com](mailto:mediasarangtawon.com@gmail.com)** · Website: **[mediasarangtawon.com](https://mediasarangtawon.com)**.
