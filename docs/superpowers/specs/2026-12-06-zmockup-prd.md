# Product Requirements Document (PRD): zmock-up

- **Versi:** 3.0 (V1 MVP, 3D-Angled / Isometric Studio Cutout Engine)
- **Tanggal:** 6 Desember 2026
- **Produk:** `zmock-up` (Web App Generator Mockup Otomatis Multi-Kategori)
- **Bahasa Antarmuka (UI):** Bahasa Inggris
- **Stack Target:** Next.js 16.5, React 19, Tailwind CSS 4, TypeScript, HTML5 Canvas 2D Perspective & Extruded Studio Engine (100% Client-Side, Zero WebGL/Three.js Dependency)
- **Referensi Visual:** [DESIGN.md](../../../DESIGN.md) (Swiss Editorial Gallery, Light-first + Dark Toggle) & gaya mockup 3D-angled isometrik (*Mockuuups*-style studio cutout)

---

## 1. Visi Produk & Latar Belakang

Desainer grafis, developer independen, pemilik brand kecil, dan tim pemasaran sering membutuhkan pratinjau desain mereka di berbagai media sekaligus (HP bersudut 3D isometrik, laptop, tablet, poster dinding, buku, kartu nama, hingga kaos, totebag, mug, dan kemasan boks) dalam hitungan detik, baik dengan latar studio maupun sebagai **cutout PNG transparan** siap tempel ke presentasi dan landing page.

Alat yang ada saat ini umumnya terpecah di salah satu ekstrem:
- **Terlalu sempit** (hanya fokus screenshot device datar, tidak mencakup print atau merch).
- **Terlalu berat atau lambat** (editor multi-layer manual ala Photoshop, atau 3D WebGL 360° yang berat di mobile dan butuh aset `.glb` besar).
- **Berbasis server/AI berbayar** (butuh antrean, login/kredit, dan model AI generatif sering mengubah teks atau logo asli).

**Visi `zmock-up`:** Memberikan pengalaman **"1 Upload, 12 Studio Mockups in Seconds"** langsung di browser tanpa login dan tanpa biaya render server. User menjatuhkan satu berkas desain (PNG, JPG, WebP, atau SVG), seluruh katalog lintas kategori (**Devices, Print, Merch**) langsung ter-render otomatis dalam **sudut 3D-angled / isometrik terkurasi** yang tajam (memiliki ketebalan bodi, bevel logam, tombol/port perangkat, bayangan lembut, dan dukungan cutout transparan) dengan presisi piksel 100%, dapat disesuaikan cepat di **Focused Quick Editor**, lalu diunduh satuan (PNG/WebP 1x/2x) atau massal dalam satu arsip **ZIP**.

---

## 2. Tujuan, Non-Tujuan, dan Anti-Tujuan

### Tujuan (Goals)
1. **Instan sejak detik pertama:** User dapat meng-upload desain (atau mencoba 3 sampel bawaan) dan melihat 12 mockup 3D-angled lintas kategori ter-render otomatis di bawah **1,2 detik** tanpa registrasi.
2. **Estetika 3D-angled tajam ala referensi studio:** Objek memiliki dimensi ketebalan fisik nyata (ekstrusi sisi logam pada HP/Laptop/Tablet dengan tombol samping, port USB-C, speaker grille, punch-hole camera, blok halaman buku, sisi boks isometrik, lengkung silinder mug) pada sudut pandang terbaik yang sudah terkurasi, bukan kotak datar 2D biasa.
3. **Presisi karya 100%:** Proyeksi desain menggunakan *4-point perspective warp* berpresisi tinggi (dengan *corner-radius mask* pada layar dan komposisi `decal` transparan pada merch/print) sehingga teks dan logo tetap tajam 100%.
4. **Kustomisasi cepat & ekspor siap tempel:** Ganti sudut terkurasi (misal `Isometric 3/4` vs `Front` pada perangkat), warna bodi/finish, latar studio termasuk **Transparent PNG cutout**, `Cover`/`Contain`, skala, posisi X/Y, dan intensitas bayangan, lalu unduh satuan (1x/2x) atau batch ZIP.
5. **Privasi lokal total & ringan:** 100% client-side HTML5 Canvas 2D tanpa WebGL context limit, tanpa file `.glb` puluhan MB, dan tanpa pengiriman file ke server.

### Non-Tujuan V1 (Non-Goals)
- Tidak ada rotasi bebas 3D 360° berbasis WebGL/Three.js atau impor file `.glb` di V1 (sudut pandang memakai pose 3D-angled/isometrik terkurasi agar hasil konsisten tajam dan super cepat).
- Tidak ada autentikasi, akun user, database, atau penyimpanan cloud proyek di V1.
- Tidak ada editor multi-objek/layer bebas (menaruh banyak perangkat & teks dalam satu kanvas).
- Tidak ada impor file `.psd` (Photoshop), render AI generatif berbayar, paywall, atau watermark di V1.

### Anti-Tujuan (Hal yang Membuat Produk Gagal Meski Secara Teknis Jalan)
- Mockup terlihat datar seperti stiker 2D tanpa ketebalan sisi, detail perangkat, atau pencahayaan sudut.
- Muncul garis sambungan segitiga (*anti-alias seam*) pada layar/permukaan yang diproyeksikan miring.
- Layar pertama penuh janji marketing panjang yang memaksa user scroll atau login sebelum bisa upload.
- Area transparan pada logo PNG/SVG menghasilkan kotak putih/abu kaku di atas kaos, mug, atau totebag.

---

## 3. Target Pengguna Utama

1. **Product Designer & Indie Developer:** Membutuhkan mockup HP, laptop, tablet, dan browser bersudut 3D isometrik (termasuk cutout PNG transparan) untuk landing page, App Store/Play Store, dan pitch deck.
2. **Desainer Grafis & Brand Identity:** Membutuhkan presentasi cepat 1 desain di berbagai media cetak & merch (poster berbingkai, flyer miring, buku monograf, kartu nama, boks kemasan, kaos, totebag, mug).
3. **Pemilik UMKM & Kreator Merch:** Ingin melihat pratinjau instan produk sebelum naik cetak tanpa proses foto studio.

---

## 4. Pendekatan Arsitektur yang Dipertimbangkan

| Pendekatan | Deskripsi Singkat | Kelebihan | Trade-off |
|---|---|---|---|
| **A. Unified Canvas 2D: 3D-Angled / Isometric Extruded Studio Engine (Dipilih)** | 12 template studio didefinisikan dalam registry JSON dengan geometri 3D-angled/isometrik prosedural (ketebalan sisi terekstrusi, gradien logam/bayangan, micro-detail hardware, 4 titik perspektif `quad` + mask radius sudut) dan dirender oleh 1 engine Canvas 2D. | Instan (< 1,2 detik untuk 12 kartu), zero WebGL crash, zero aset `.glb` berat, bebas ganti warna bodi apa saja, mendukung PNG cutout transparan persis referensi, dan kode paling ramping (selaras Ponytail). | Sudut kamera terbatas pada pose 3D terkurasi (`Isometric 3/4`, `Front`, dll.), tidak bisa diputar bebas 360° ke bagian belakang. |
| **B. Full 3D 360° WebGL (Three.js + `.glb`)** | Memakai Three.js + OrbitControls + aset `.glb` eksternal untuk rotasi bebas 360°. | Bisa melihat sisi belakang dan sudut tak terbatas. | **Ditolak untuk V1:** butuh pengadaan file `.glb` UV-mapped berat, manajemen WebGL context rumit, dan kompleksitas UI kamera tidak dibutuhkan saat user hanya perlu sudut presentasi 3D terbaik. |
| **C. Photographic Multi-Layer PNG Engine** | Paket 3 sampai 4 gambar foto resolusi tinggi per template (base, mask, shadow, highlight). | Tekstur foto nyata (model manusia/meja kayu). | Terhambat lisensi & ukuran paket foto puluhan MB; warna bodi dan detail sudut kurang fleksibel. |

**Keputusan Akhir:** **Pendekatan A** dipilih untuk V1 agar menghasilkan mockup bergaya **isometrik 3D studio cutout** yang tajam, instan, ringan di semua perangkat, dan langsung siap pakai tanpa dependensi eksternal.

---

## 5. Arsitektur Informasi & Alur Pengguna (User Flows)

Aplikasi V1 terdiri dari **satu halaman kerja terpadu** (`/`), tanpa halaman marketing terpisah dan tanpa tautan mati.

### Struktur Layar Utama
1. **Top Utility Bar (`56px`, sticky):**
   - Kiri: Wordmark `zmock-up`.
   - Kanan: Indikator berkas aktif (nama file + dimensi asli + tombol `Clear`), tombol `Light / Dark` theme toggle.
2. **Studio Input Strip (Above the Fold):**
   - Kiri: Judul utama `h1` (*"Drop one design. Preview twelve studio mockups."*) dan deskripsi singkat (*"Curated 3D-angled and studio mockups rendered locally in your browser. Export crisp PNG cutouts, WebP, or a single ZIP archive."*), diikuti 3 tombol **Sample Designs** (`Swiss Poster`, `Product UI`, `Brand Emblem`).
   - Kanan: **Interactive Dropzone** dengan tombol utama `Upload design`, drag-and-drop, paste clipboard (`Ctrl+V` / `Cmd+V`), batas format (`PNG, JPG, WebP, SVG / max 20 MB`), serta banner validasi error tepat di bawahnya bila gagal.
3. **Catalog Filter & Batch Bar:**
   - Tab kategori: `All (12)`, `Devices (4)`, `Print (4)`, `Merch (4)`.
   - Kontrol `Studio backdrop` global (**5 preset** termasuk `Transparent PNG` agar user bisa langsung mengekspor 12 cutout transparan ala referensi dalam 1 klik) dan tombol `Select all`.
   - **Cakupan `Select all`:** Memilih/membatalkan semua template yang **sedang terlihat pada tab kategori aktif**, sambil mempertahankan pilihan dari tab lain (total aktif tampil di floating bar `N selected`).
   - **Aturan prioritas backdrop:** Pada muat awal, semua 12 template mewarisi global backdrop (`backdropColor: null` -> fallback `#F2F0EB`). Mengubah `Studio backdrop` global berlaku sebagai *cascade* hanya bagi template yang belum di-override manual; tombol `Reset template` mengembalikan semua parameter ke default dan `backdropColor: null`.
   - **Independensi tema:** Mengganti tema antarmuka `Light / Dark` **tidak** mengubah `backdropColor` hasil render maupun file ekspor agar file klien tidak berubah warna diam-diam.
4. **Swiss Editorial Mockup Grid:**
   - Grid 3 kolom (desktop), 2 kolom (tablet), 1 kolom (mobile) dengan garis hairline `1px` tanpa kotak bertumpuk (*zero nested cards*).
   - **Pembingkaian rasio campuran di grid vs WYSIWYG Editor:** Seluruh sel grid menggunakan rasio seragam `4:3` agar ritme baris Swiss rata dan bebas CLS. Engine mengisi seluruh sel `4:3` dengan latar studio (atau pola checkerboard halus saat `Transparent PNG` aktif) sambil memusatkan objek secara proporsional; sementara **Focused Editor** dan **file ekspor (`1x`/`2x`)** terkunci persis pada rasio asli `template.baseSize` (`4:5`, `16:10`, `4:3`, `1:1`) agar 100% WYSIWYG.
   - Setiap sel menampilkan:
     - Kanvas pratinjau live (`640×480`).
     - Checkbox batch select (`44×44px` hit area) di pojok kiri atas.
     - Aksi cepat saat hover/fokus: `Customize` (buka Focused Quick Editor) dan `PNG` (unduh cepat 1 klik pada skala **`1x`** sesuai dimensi di kartu).
     - Metadata di bawah kanvas: Nama template, kategori, dan dimensi ekspor dalam `IBM Plex Mono` (`1080×1350`).
5. **Focused Quick Editor (Slide-Over Drawer di Desktop / Full Sheet di Mobile):**
   - Dibuka saat user mengklik kartu atau tombol `Customize`.
   - **Preview Panel (kiri/utama):** Kanvas resolusi tinggi terkunci pada rasio `template.baseSize`, menampilkan pola checkerboard transparan ketika `Transparent PNG` dipilih, mendukung drag-to-pan artwork secara langsung.
   - **Panel Kontrol Studio (`340px`, kanan):**
     - **Pose / Angle (untuk template yang mendukung multi-sudut seperti Smartphone, Tablet, Poster):** Pilihan sudut terkurasi misal `Isometric 3/4` | `Front Studio` (langsung mengubah perspektif & ekstrusi bodi secara instan tanpa orbit 360° rumit).
     - **Object Finish / Color:** 6 swatch warna terkurasi (Titanium Slate, Matte Obsidian, Chalk White, Silver, Warm Sand, Cobalt) + custom hex picker.
     - **Studio Backdrop:** 5 preset (`Warm Paper`, `Pure White`, `Concrete`, `Obsidian`, `Transparent PNG`) + custom color. Pada mode `Transparent PNG`, bayangan lembut ikut masuk ke kanal alpha (user cukup menggeser `Shadow intensity` ke `0%` untuk cutout murni tanpa bayangan sama sekali, persis seperti referensi).
     - **Artwork Placement:**
       - Mode fit: `Cover` / `Contain` (default per template: `cover` untuk layar/poster/buku/kartu, `contain` untuk zona cetak merch & bungkus mug agar logo tidak terpotong di render awal).
       - Komposisi transparansi artwork: template **Merch & Print** memakai `'decal'` (area transparan PNG/SVG dan margin `Contain` menampakkan warna & tekstur objek di bawahnya); template **Devices & `poster-frame`** memakai `'screen'` (area transparan diisi latar layar/kertas netral).
       - `Scale` (`50%` sampai `200%`): slider + tombol `-` / `+` (WCAG 2.5.7).
       - `Position offset X / Y` (`-50%` sampai `+50%`): drag di preview **dan** tombol arah (`Left / Up / Down / Right / Center`).
     - **Shadow intensity:** Slider `0%` sampai `100%` (mengatur intensitas bayangan jatuh & refleksi permukaan secara terpisah).
     - **Export & Reset:** Pilihan format (`PNG` / `WebP`), skala (`1x` / `2x`), tombol utama `Export PNG 2x`, dan `Reset template`.
   - Penutupan via `Close (Esc)`, klik backdrop, atau `Escape` (fokus kembali ke kartu pemicu dan langsung memperbarui kartu grid).
6. **Floating Batch Export Bar:**
   - Muncul saat `selectedIds.length > 0`.
   - Menampilkan jumlah terpilih, pilihan format (`PNG 1x`, `PNG 2x`, `WebP 2x`), `Clear`, dan `Download ZIP` dengan progres nyata (`Rendering 3 of 6...`).

### State Antarmuka Wajib (Antislop R-27)
1. **Empty State (First-Run):** Seluruh 12 template tetap ter-render dalam bentuk objek studio dengan area target bergaris putus bersih bertuliskan `DROP DESIGN` agar katalog langsung terlihat sebelum upload.
2. **Loading / Rendering State:** Status spesifik saat decode file besar atau saat batch ZIP merender 2x (`Rendering 4 of 12 mockups...`) tanpa membekukan UI.
3. **Error State:** Validasi eksplisit dekat dropzone untuk format tidak didukung, ukuran `> 20 MB`, atau berkas rusak, dengan tombol `Dismiss` dan pesan solusi jelas.
4. **Persistence (`localStorage`):** Menyimpan tema UI dan preset kustomisasi per `templateId`. Berkas upload user tidak disimpan di `localStorage`.

---

## 6. Spesifikasi Katalog 12 Template V1 (3D-Angled & Studio)

| ID | Nama Template | Kategori | Rasio Output | Resolusi 1x / 2x | Gaya Pose 3D & Detail Permukaan | Default Fit / Comp |
|---|---|---|---|---|---|---|
| `phone-16` | Smartphone Isometric 3/4 | Devices | `4:5` | `1080×1350` / `2160×2700` | **Persis gaya referensi:** perspektif 3/4 isometrik miring, ekstrusi rangka titanium tebal dengan tombol power/volume samping, port USB-C & speaker grille di sisi bawah, bezel tipis + punch-hole camera, sudut layar membulat, kilau kaca halus. Mendukung varian `Isometric 3/4` & `Front`. | `cover` / `screen` |
| `laptop-pro` | Laptop Studio Desk | Devices | `16:10` | `1440×900` / `2880×1800` | Bodi aluminium beveled dengan tutup layar 3D halus, webcam notch, deck base bergradasi logam & thumb notch, bayangan meja lembut. | `cover` / `screen` |
| `tablet-slate` | Tablet Isometric Floating | Devices | `4:3` | `1200×900` / `2400×1800` | Perspektif 3/4 miring dengan ketebalan bingkai aluminium terekstrusi, tombol sisi, sudut layar membulat, kilau kaca diagonal. | `cover` / `screen` |
| `browser-frame` | Desktop Browser Frame | Devices | `16:10` | `1440×900` / `2880×1800` | Window chrome arsitektural tipis, toolbar tint mengikuti warna objek, elevasi bayangan halus. | `cover` / `screen` |
| `poster-frame` | Gallery Framed Poster | Print | `4:5` | `1080×1350` / `2160×2700` | Bingkai tebal dengan bevel kedalaman 3D, museum passe-partout mat, bayangan dinding galeri. | `cover` / `screen` |
| `flyer-a4` | A4 Editorial Sheet | Print | `4:5` | `1080×1350` / `2160×2700` | Lembaran kertas perspektif 3D miring dengan pencahayaan kertas terarah & bayangan jatuh. | `cover` / `decal` |
| `book-hardcover` | Hardcover Monograph | Print | `1:1` | `1200×1200` / `2400×2400` | Sudut 3/4 isometrik dengan punggung buku berwarna, blok halaman tebal di sisi kanan, dan lekuk lipatan sampul (*spine crease*). | `cover` / `decal` |
| `card-stack` | Business Card Pair | Print | `4:3` | `1200×900` / `2400×1800` | Pasangan kartu tebal miring 3/4: kartu depan memproyeksikan artwork (`quad` tunggal), kartu belakang berwarna solid `objectColor` untuk kedalaman. | `cover` / `decal` |
| `tee-heavy` | Heavyweight Cotton Tee | Merch | `4:5` | `1080×1350` / `2160×2700` | Siluet kaos studio dengan kerah rib & lipatan kain `multiply`, zona cetak dada berpadu alami dengan warna kaos. | `contain` / `decal` |
| `tote-canvas` | Natural Canvas Tote | Merch | `4:5` | `1080×1350` / `2160×2700` | Siluet totebag kanvas dengan dual strap, jahitan tepi atas, dan shading tekstur kanvas. | `contain` / `decal` |
| `mug-ceramic` | Matte Ceramic Mug | Merch | `1:1` | `1200×1200` / `2400×2400` | Silinder keramik 3/4 dengan D-handle, proyeksi *cylindrical horizontal strip warp*, dan sorot kilau vertikal. | `contain` / `decal` |
| `box-minimal` | Tuck Packaging Box | Merch | `1:1` | `1200×1200` / `2400×2400` | Boks kemasan isometrik 3 sisi (tutup atas, panel samping terbayang, muka depan proyeksi perspektif artwork). | `contain` / `decal` |

### Kontrak Skema Data Template (TypeScript)

```ts
export type MockupCategory = 'devices' | 'print' | 'merch';
export type FitMode = 'cover' | 'contain';
export type ProjectionType = 'planar' | 'perspective' | 'cylindrical';
export type AngleVariant = 'isometric' | 'front';

export interface NormalizedPoint {
  x: number; // 0..1 relatif terhadap lebar kanvas
  y: number; // 0..1 relatif terhadap tinggi kanvas
}

export interface MockupTemplate {
  id: string;
  name: string;
  category: MockupCategory;
  aspectRatio: '4:5' | '16:10' | '4:3' | '1:1';
  baseSize: { width: number; height: number };
  projection: ProjectionType;
  supportedAngles: AngleVariant[]; // misal ['isometric', 'front'] untuk phone-16
  defaultAngle: AngleVariant;
  quad: [NormalizedPoint, NormalizedPoint, NormalizedPoint, NormalizedPoint];
  cornerRadiusRatio?: number;
  artworkComposition: 'decal' | 'screen';
  defaultFit: FitMode;
  surfaceType: 'gloss' | 'paper' | 'fabric' | 'ceramic' | 'matte';
  defaultObjectColor: string;
}

export interface TemplateCustomization {
  angle: AngleVariant;
  objectColor: string;
  backdropColor: string | null; // null = ikuti globalBackdrop, hex, atau 'transparent'
  fit: FitMode;
  scale: number; // 0.5..2.0
  offsetX: number; // -0.5..0.5
  offsetY: number; // -0.5..0.5
  shadowIntensity: number; // 0..1
}
```

---

## 7. Spesifikasi Mesin Render Client-Side (Unified Canvas 2D Isometric Studio Engine)

Seluruh 12 template diproses melalui satu pipeline deterministik:
`renderMockup(ctx, template, sourceImage, customization, targetSize)`

### Pipeline 5 Tahap
1. **Backdrop Pass:** Jika `backdropColor === 'transparent'`, biarkan kanal alpha jernih (hanya tampilkan checkerboard di UI preview, bukan pada file hasil ekspor). Jika warna solid, isi latar + vignette studio radial halus (`<= 6%`).
2. **Ground Shadow Pass:** Gambar bayangan jatuh lembut dikalibrasi oleh `shadowIntensity` (saat `0%`, dilewati total untuk menghasilkan cutout murni).
3. **Extruded 3D-Angled Body Pass:**
   - Gambar ketebalan sisi 3D (ekstrusi dinding samping & bawah dengan gradien logam terarah, chamfer tepi terang, tombol power/volume, port USB-C & speaker grille pada `phone-16`; blok halaman pada `book-hardcover`; sisi boks pada `box-minimal`; handle & rim pada `mug-ceramic`) menggunakan warna `objectColor` yang diturunkan otomatis ke highlight & shadow tone.
4. **Artwork Projection Pass:**
   - Siapkan *Smart Artwork Canvas* sesuai `fit`, `scale`, `offsetX/Y`, dan `artworkComposition` (`'decal'` mempertahankan alpha transparan; `'screen'` memberi backing netral).
   - `perspective`: subdivisi mesh `12×12` segmen bilinear/homografi ke 4 titik `quad`, dengan **ekspansi klip segitiga `0.75px`** dari centroid untuk menghilangkan total *subpixel anti-alias seams*, dan **rounded-corner polygon clip** untuk layar perangkat isometrik (mengikuti kurva bezel persis referensi).
   - `cylindrical` (`mug-ceramic`): 24 strip vertikal dengan kompresi kosinus dan lengkung vertikal.
5. **Surface Realism & Hardware Overlay Pass:**
   - Tambah detail di atas permukaan layar/objek: *punch-hole camera* atau *Dynamic Island* pada perangkat, kilau kaca diagonal (`screen`), lipatan kain/punggung buku (`multiply`), dan garis bevel tepi tipis.

### Performa, Memori, & Keamanan
- **Downsampled Source Cache:** Simpan `originalBitmap` untuk ekspor `1x`/`2x` dan `previewBitmap` (sisi terpanjang `<= 1400px`) untuk grid & interaksi slider 60fps.
- **Staggered Grid Rendering:** Render 12 kartu grid bertahap 4 kartu per `requestAnimationFrame` agar UI selalu responsif.
- **Keamanan Upload:** Terima hanya `image/png`, `image/jpeg`, `image/webp`, `image/svg+xml` maksimal `20 MB`. SVG dimuat melalui `Blob URL -> HTMLImageElement` (bukan `innerHTML`). Panggil `URL.revokeObjectURL()` saat file diganti/dihapus.

---

## 8. Persyaratan Non-Fungsional & Kriteria Penerimaan (Acceptance Criteria)

- Render awal 12 kartu grid selesai **< 1,2 detik** di desktop modern; export `PNG 2x` **< 500 ms**; batch 12 ZIP `1x` **< 4 detik**; **0 console errors**.
- WCAG 2.2 AA: kontras teks >= `4.5:1` di Light & Dark mode, 100% dapat dioperasikan lewat keyboard + `Escape` menutup editor, tombol klik/nudge tersedia untuk semua aksi drag (WCAG 2.5.7), target sentuh >= `44×44px` di mobile, bebas horizontal overflow di `375px` hingga `1440px`, menghormati `prefers-reduced-motion`.
- **Checklist Verifikasi V1:**
  - [ ] Upload PNG, JPG, WebP, SVG (klik, drag-drop, `Ctrl+V`) dan 3 sampel bawaan bekerja instan.
  - [ ] Seluruh 12 mockup (termasuk `Smartphone Isometric 3/4` bergaya referensi dengan ketebalan sisi, tombol, port, punch-hole camera, dan pilihan sudut `Isometric 3/4` / `Front`) ter-render rapi tanpa garis sambungan segitiga.
  - [ ] Mode `Transparent PNG` (global maupun per template) menghasilkan cutout alpha bersih, dengan `Shadow intensity = 0%` menghasilkan cutout bebas bayangan.
  - [ ] Komposisi `'decal'` pada Merch/Print menjaga transparansi logo PNG/SVG di atas warna kain/keramik.
  - [ ] Filter kategori, Focused Quick Editor, 1-click `PNG 1x`, `Export PNG/WebP 2x`, dan Batch `Download ZIP` berfungsi penuh.
  - [ ] Validasi error file & toggle Light/Dark bekerja penuh tanpa mengubah warna backdrop ekspor.

---

## 9. Roadmap Fase 2 (Di Luar Ruang Lingkup V1)

1. **Koleksi Pose Sudut Tambahan & Multi-Device Scene:** Menambah variasi sudut miring kanan/kiri dan komposisi 2 perangkat berdampingan (HP + Laptop).
2. **Custom Multi-Layer Photo Template Importer:** Menambahkan template foto studio nyata (base + mask + shadow PNG) ke engine Canvas 2D yang sama.
3. **Akun & Cloud Brand Kit:** Simpan warna brand, logo, dan preset favorit lintas perangkat.
4. **Batch Multi-Design:** Upload banyak desain sekaligus ke 1 template yang sama untuk katalog e-commerce.

---

## 10. Keputusan yang Diserahkan ke Builder

- Pemilihan library ZIP client-side ringan (rekomendasi: `fflate`).
- Struktur internal modul engine (`lib/mockup/types.ts`, `lib/mockup/templates.ts`, `lib/mockup/warp.ts`, `lib/mockup/render.ts`).
- Detail koordinat micro-detail hardware & kurva siluet 12 objek selama proporsi setara kualitas studio referensi di skala `2x`.
