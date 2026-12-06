# DESIGN.md: zmock-up

Dokumen ini menjadi satu sumber kebenaran visual untuk **zmock-up** (generator mockup otomatis multi-kategori berbasis browser). Semua keputusan warna, tipografi, grid, jarak, dan gerak mengacu pada arah **Swiss Editorial Gallery**.

---

## 1. Identitas & Karakter Visual

- **Nama Produk:** `zmock-up` (wordmark tipografi huruf kecil rapat, tanpa ikon generik).
- **Konsep Dunia Visual:** Swiss Editorial Gallery. Terinspirasi dari katalog pameran desain grafis dan arsitektur Swiss: permukaan bersih yang tenang, grid struktural dengan garis hairline `1px`, label spesifikasi teknis yang presisi, dan ruang bernapas agar karya desain yang di-upload user selalu menjadi pusat perhatian.
- **Mode Antarmuka:** `Operate` dengan nuansa `Experience` di area galeri. Kecepatan kerja, keterbacaan instan, dan akurasi warna lebih utama daripada ornamen.
- **Antislop Dials:**
  - **ENERGY:** `2` (Balanced, percaya diri lewat skala tipografi, ketebalan objek 3D-angled yang tajam, dan kontras monokrom, bukan dekorasi).
  - **RHYTHM:** `2` (Konsisten di grid katalog agar mudah dipindai, dengan jeda ritme jelas antara strip upload asimetris, bar kontrol tipis, dan panel editor fokus).
  - **MOTION:** `1` (Tenang dan fungsional: transisi warna/border `150ms ease-out`, hover lift halus `2px` pada kartu mockup, pembukaan drawer editor `220ms cubic-bezier(0.16, 1, 0.3, 1)`, nol animasi loop, patuh penuh pada `prefers-reduced-motion`).

---

## 2. Sistem Warna (Light-First + Dark Studio Toggle)

Palet dibatasi pada **1 keluarga netral monokrom** ditambah **1 warna aksen tunggal (Cobalt Blue)** dan 1 warna semantik error. Tidak ada ungu/lavender, tidak ada gradient latar dekoratif, dan tidak ada glow.

### Light Mode (Default)

| Token | Hex | Kegunaan | Rasio Kontras Terukur |
|---|---|---|---|
| `--bg` | `#FAF9F6` | Latar halaman utama (warm archival paper) | Dasar |
| `--surface` | `#FFFFFF` | Panel kontrol, drawer editor, header, input | Dasar terang |
| `--surface-subtle` | `#F2F0EB` | Panggung studio di balik setiap mockup | Kontras lembut terhadap `--surface` |
| `--ink` | `#111214` | Teks utama, judul, border tombol sekunder | 18.0:1 di atas `--bg` |
| `--ink-muted` | `#52555C` | Teks sekunder, dimensi, label bantuan | 7.1:1 di atas `--bg` |
| `--hairline` | `#E2DFD7` | Garis pemisah grid struktural `1px` | Struktural |
| `--hairline-strong` | `#C7C3B8` | Border hover dan kontrol aktif | Struktural |
| `--accent` | `#1D4ED8` | Tombol aksi utama (Upload, Export), focus ring, pilihan aktif | 6.7:1 dengan teks `#FFFFFF` |
| `--accent-hover` | `#1E40AF` | State hover tombol aksi utama | 8.7:1 dengan teks `#FFFFFF` |
| `--accent-tint` | `#EFF4FF` | Sorotan lembut kartu terpilih untuk batch ZIP | Subtil |
| `--danger` | `#B91C1C` | Pesan error validasi & tombol hapus desain | 6.1:1 di atas `--bg` |

### Dark Studio Mode (Toggle Penuh)

| Token | Hex | Kegunaan | Rasio Kontras Terukur |
|---|---|---|---|
| `--bg` | `#0E1012` | Latar halaman gelap netral (tidak memengaruhi persepsi warna karya) | Dasar |
| `--surface` | `#16191D` | Header, panel editor, kontrol | Dasar gelap |
| `--surface-subtle` | `#1E2228` | Panggung studio di balik mockup | Pemisah halus |
| `--ink` | `#F4F3EF` | Teks utama dan heading | 17.5:1 di atas `--bg` |
| `--ink-muted` | `#A0A6B0` | Teks sekunder dan angka spesifikasi | 7.2:1 di atas `--surface` |
| `--hairline` | `#272B33` | Garis grid struktural `1px` | Struktural |
| `--hairline-strong` | `#3B414D` | Border hover dan kontrol aktif | Struktural |
| `--accent-fill` | `#2563EB` | Latar tombol aksi utama | 5.1:1 dengan teks `#FFFFFF` |
| `--accent-text` | `#60A5FA` | Teks/ikon aksen aktif di permukaan gelap | 7.6:1 di atas `--surface` |
| `--accent-tint` | `#172554` | Sorotan halus kartu terpilih | Subtil |
| `--danger` | `#F87171` | Teks error di permukaan gelap | 7.1:1 di atas `--surface` |

---

## 3. Tipografi

- **Display & UI Sans:** `Instrument Sans` (weight `400`, `500`, `600`, `700`). Dipilih karena proporsi neo-grotesk Swiss yang tegas dan bersih, bukan font default generik (menghindari pola Inter/Space Grotesk tanpa alasan).
- **Technical Mono:** `IBM Plex Mono` (weight `400`, `500`) dengan `font-variant-numeric: tabular-nums`. Digunakan **khusus** untuk data terukur nyata: dimensi piksel (`1600x1200`), rasio (`4:5`), persentase zoom (`115%`), ukuran berkas (`1.8 MB`), dan kode hex warna (`#FAF9F6`). Dilarang dipakai sebagai judul dekoratif.

### Skala Tipografi

| Peran | Ukuran | Line-Height | Tracking | Weight |
|---|---|---|---|---|
| Hero Display (`h1`) | `clamp(2rem, 3.6vw, 3.25rem)` | `1.06` | `-0.03em` | `600` |
| Drawer / Section Heading (`h2`) | `1.25rem` | `1.25` | `-0.02em` | `600` |
| Card Title (`h3`) | `0.9375rem` | `1.3` | `-0.01em` | `600` |
| Body & Control Label | `0.875rem` - `0.9375rem` | `1.5` | `0` | `400` / `500` |
| Technical Spec (Mono) | `0.75rem` | `1.4` | `0.01em` | `400` / `500` |

---

## 4. Layout, Grid, Radius & Elevasi

- **Container Maksimum:** `1440px` berpusat dengan padding tepi simetris (`clamp(1rem, 3vw, 2.5rem)`).
- **Grid Katalog Swiss:** Garis hairline `1px` mengelilingi sel katalog (`border-collapse` visual menggunakan `gap: 1px` di atas latar `--hairline`), sehingga setiap kartu mockup berdiri rapi seperti lembar katalog pameran tanpa kotak bertumpuk (*zero nested cards*).
  - Desktop (`>= 1200px`): 3 kolom utama (untuk visibilitas detail mockup besar) atau toggle kerapatan 4 kolom.
  - Tablet (`768px - 1199px`): 2 kolom.
  - Mobile (`< 768px`): 1 kolom penuh dengan target sentuh minimal `44x44px`.
- **Skala Radius (Disiplin & Terbatas):**
  - `0px` pada grid katalog dan garis pembatas struktural (identitas arsitektur Swiss).
  - `4px` pada tombol, input, swatch warna, dan kontrol segmen.
  - `8px` hanya pada drawer/dialog Focused Quick Editor agar terasa sebagai permukaan kerja terpisah.
  - Dilarang memakai bentuk kapsul/pill di semua elemen sekaligus.
- **Elevasi & Bayangan:**
  - Permukaan dasar dan kartu katalog duduk **rata** (tanpa drop shadow).
  - Bayangan hanya dipakai pada 2 tempat yang memang melayang secara fungsional: (1) Drawer Focused Quick Editor (`-12px 0 40px rgba(17,18,20,0.12)`), dan (2) Floating Batch Action Bar saat minimal 1 kartu dipilih (`0 8px 28px rgba(17,18,20,0.14)`).
- **Browser Surfaces:** `::selection` memakai latar Cobalt tint + teks `--ink`, `caret-color: var(--accent)`, scrollbar tipis netral, dan `:focus-visible` memakai outline `2px solid var(--accent)` dengan `outline-offset: 2px`.

---

## 5. Aturan Visual Mockup 3D-Angled (Isometric Studio Cutout)

Mengacu pada gaya referensi studio *Mockuuups* dan estetika **Swiss Editorial Gallery**:
- **Sudut 3D Terkurasi (Bukan Orbit 360° Bebas):** Setiap objek ditampilkan pada sudut 3D/isometrik pilihan yang memamerkan ketebalan fisik nyata (sisi bingkai logam dengan tombol & port USB-C, ketebalan blok halaman buku, bevel frame poster, lengkung keramik mug, sisi boks isometrik), dengan opsi ganti sudut terkurasi (`Isometric 3/4` / `Front`) di Focused Editor bila relevan.
- **Siap Cutout PNG Transparan:** Latar studio mendukung 4 warna netral studio plus mode `Transparent PNG` (preview menggunakan pola checkerboard netral pada Focused Editor, dan ekspor menghasilkan alpha PNG bersih).
- **Tanpa Ornamen 3D Berlebihan:** Tidak ada lantai grid neon, tidak ada animasi putar otomatis, dan tidak ada teks atau badge kapsul dekoratif di atas area pratinjau.

---

## 6. Ikonografi & Copywriting

- **Ikon:** Inline SVG geometris kustom dengan ketebalan stroke seragam `1.5px` dan sudut tegas (`stroke-linecap="square"` / `stroke-linejoin="miter"`) agar menyatu dengan estetika arsitektur Swiss. Nol emoji di seluruh UI.
- **Copywriting UI (Bahasa Inggris):** Lugas, konkret, bebas kata klise AI (*AI-powered, Revolutionary, Seamless, Effortless*). Tombol selalu menyebut aksi + objek nyata (`Upload design`, `Export PNG 2x`, `Download 4 as ZIP`, `Replace file`). Tidak ada eyebrow pill di atas `h1`.

---

## 7. Rasional Keputusan Utama (Antislop R-31)

- **Mengapa latar hangat `#FAF9F6` + monokrom?** Warna desain user bisa sangat beragam; antarmuka monokrom netral menjaga akurasi persepsi warna karya tanpa benturan palet.
- **Mengapa 1 aksen Cobalt Blue `#1D4ED8`?** Memberikan titik fokus tunggal pada aksi utama (Upload & Export) serta indikator pilihan aktif dengan rasio kontras tinggi di atas kertas putih maupun obsidian gelap.
- **Mengapa grid hairline `1px` tanpa radius di kartu?** Menggantikan pola kartu bayangan seragam yang generik dengan struktur katalog editorial Swiss yang langsung membedakan `zmock-up` dari template SaaS biasa.
- **Mengapa `Instrument Sans` + `IBM Plex Mono`?** Memberi identitas tipografi neo-grotesk yang spesifik dan menempatkan monospace hanya pada pengukuran teknis (piksel, rasio, zoom) agar fungsional.
- **Mengapa tidak ada hero marketing panjang sebelum workspace?** User datang untuk menguji desainnya secepat mungkin; header operasional + strip dropzone di layar pertama langsung memenuhi tujuan tersebut tanpa jeda.
