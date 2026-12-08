# DESIGN.md - NusantARa: Besalen Tembaga & Lantai Galeri Pencon

**Design Read:** Aplikasi Web-AR edukasi gamelan untuk juri lomba, siswa Indonesia, dan guru pendamping, dibaca sebagai panggung Persuade bertenaga tinggi di Beranda, panggung Read yang tenang di Sejarah, dan panggung Operate yang tunduk pada video kamera di Mode AR. Bahasa visualnya diambil dari **besalen**, bengkel tempat perunggu gamelan dilebur: ladang tembaga panas, bara di belakang subjek, kuningan sebagai satu-satunya kilau, lalu mendingin jadi lantai galeri gading begitu pengguna masuk ke ruang belajar.

**Dial:** ENERGY 3 / RHYTHM 3 / MOTION 2

Berkas ini memegang keputusan visual yang bertahan. Strategi per layar ada di `.impeccable/surfaces/index-html.md`. Kebenaran produk ada di `PRODUCT.md`.

---

## 1. Mengapa besalen, bukan pendopo

Instrumen gamelan adalah *gangsa*, paduan perunggu yang ditempa panas. Panggung oranye yang diminta brief punya rumah budaya yang tepat dan harfiah di situ: bara tungku lebur. Ini membedakan dua hal yang sering ditukar. Pendopo adalah tempat gamelan **dipentaskan**, dan itulah panggung Sejarah, gading dan tenang. Besalen adalah tempat gamelan **dilahirkan**, dan itulah panggung Beranda, tembaga dan panas. Versi sebelumnya memakai emerald untuk keduanya, sehingga tidak ada yang berubah ketika pengguna berpindah dari "mau main" ke "mau belajar".

Hijau emerald tidak hilang. Ia turun pangkat dari warna inti jadi **penanda laras Slendro**, dan itu pekerjaan yang lebih jelas daripada jadi latar.

---

## 2. Sistem warna

Strategi: **Drenched** di Beranda (ladang tembaga memegang seluruh permukaan), **Restrained** di Sejarah (netral gading dengan satu aksen kuningan), **Restrained ekstrem** di Mode AR (kaca gading di atas video, nyaris tanpa warna).

Dua warna inti, satu aksen, netral, ditambah satu pasang warna semantik yang tugasnya menyandikan data.

### Inti 1: Tembaga Lebur

| Token | Hex | Tugas |
|---|---|---|
| `tembaga-100` | `#FFE4CC` | Teks sekunder di atas ladang gelap |
| `tembaga-200` | `#FFC79A` | Teks tersier di atas ladang gelap |
| `tembaga-300` | `#FFA463` | Bara terluar di belakang maskot |
| `tembaga-400` | `#F77F2B` | Bara tengah |
| `tembaga-500` | `#E2651F` | Bara inti. **Tidak pernah membawa teks kecil** |
| `tembaga-600` | `#C14E15` | Perhentian terang gradien ladang |
| `tembaga-700` | `#9B3C11` | Tautan dan kicker di atas gading |
| `tembaga-800` | `#7A2E12` | Perhentian gelap gradien ladang, judul di atas gading |
| `tembaga-900` | `#5A220F` | Bidang terdalam, batas |

### Inti 2: Tinta Sogan

| Token | Hex | Tugas |
|---|---|---|
| `sogan-800` | `#4A2C1D` | Teks isi di atas netral |
| `sogan-900` | `#3B2114` | Judul di atas netral |
| `tinta` | `#2C1A12` | Bidang padat tombol utama, teks di atas kuningan |

### Aksen tunggal: Kuningan

| Token | Hex | Tugas |
|---|---|---|
| `kuningan-200` | `#FFE9A8` | Kicker di atas ladang tembaga |
| `kuningan-300` | `#FBD87A` | Sorotan cakram pencon |
| `kuningan-400` | `#F2B437` | Tombol aksi kedua, cincin dwell, panah target |
| `kuningan-500` | `#D99A1C` | Batas dan tepi bawah taktil |

### Netral: Gading dan Pasir Galeri

| Token | Hex | Tugas |
|---|---|---|
| `gading` | `#FFFDF8` | Teks di atas ladang gelap, permukaan kartu |
| `pasir-100` | `#F7F0E3` | Lantai galeri atas |
| `pasir-200` | `#EDE2CD` | Lantai galeri bawah |
| `pasir-300` | `#E0D2B6` | Batas di dalam galeri |

### Pasangan semantik: hijau dan merah

Bukan bagian palet dekoratif. Dua hue ini **hanya** menyandikan informasi, tidak pernah menghias. Keduanya memikul dua tugas, dan konteksnya yang membedakan:

| Token | Hex | Tugas 1: laras | Tugas 2: keadaan |
|---|---|---|---|
| `slendro` | `#0B6E4F` | Laras Slendro, 5 nada | Aktif, siap, terbaca |
| `pelog` | `#B3123C` | Laras Pelog, 7 nada | Gagal, bahaya |

**Aturan pembeda:** chip atau tombol yang bertuliskan "Pelog"/"Slendro" adalah laras. Titik status 10px, pita peringatan, dan permukaan galat adalah keadaan. Keduanya tidak pernah dipakai untuk apa pun di luar dua tugas itu.

**Yang dilarang keras:** memakai merah untuk aksi yang tidak berbahaya. "Kembali ke beranda", "tutup dialog", dan "keluar dari mode lagu" semuanya netral (`tinta` atau `pasir`), karena membatalkan sesuatu bukan merusak sesuatu. Versi pertama build ini salah di tiga tempat tersebut dan sudah diperbaiki.

### Kontras terverifikasi

Dihitung dengan rumus luminansi relatif WCAG 2.x, bukan dikira-kira.

| Pasangan | Rasio | Status |
|---|---|---|
| `gading` di `tembaga-800` | **9.28:1** | AA teks |
| `gading` di `tembaga-700` | **6.78:1** | AA teks |
| `gading` di `tembaga-600` | **4.73:1** | AA teks (batas aman gradien) |
| `gading` di `tembaga-500` | **3.38:1** | Hanya teks besar / UI |
| `kuningan-200` di `tembaga-800` | **7.85:1** | AA teks |
| `kuningan-200` di `tembaga-700` | **5.73:1** | AA teks |
| `tembaga-100` di `tembaga-800` | **7.73:1** | AA teks |
| `tembaga-200` di `tembaga-800` | **6.24:1** | AA teks |
| `tinta` di `kuningan-400` | **8.99:1** | AA teks |
| `tinta` di `tembaga-400` | **6.35:1** | AA teks |
| `tinta` di `pasir-100` | **14.66:1** | AA teks |
| `tinta` di `pasir-200` | **12.95:1** | AA teks |
| `sogan-800` di `pasir-100` | **11.10:1** | AA teks |
| `sogan-800` di `gading` | **12.38:1** | AA teks |
| `tembaga-700` di `pasir-100` | **6.08:1** | AA teks |
| `tembaga-800` di `gading` | **9.28:1** | AA teks |
| `gading` di `slendro` | **6.15:1** | AA teks |
| `gading` di `pelog` | **6.73:1** | AA teks |
| `gading` di `tinta` | **16.35:1** | AA teks |

**Aturan keras yang keluar dari tabel ini:** gradien ladang hero berhenti di `tembaga-600`, tidak pernah lebih terang. Begitu ladang menyentuh `tembaga-500` atau lebih terang, teks di atasnya wajib `tinta`, bukan `gading`. Inilah titik tempat referensi oranye-terang-dengan-teks-putih gagal, dan di situlah desain ini berbeda dengan sengaja.

### Scrim: bara terang tanpa mengorbankan teks

Tabel di atas menghitung token terhadap token. Yang sampai ke mata adalah hasil **komposit** beberapa lapisan ber-alpha, dan di situ aturannya nyaris patah: bara di belakang maskot mendorong latar jauh melewati `tembaga-600`. Pengukuran piksel membuktikan teks jatuh ke 3,6:1 di lanskap dan 3,12:1 di portrait.

Perbaikannya bukan menurunkan teks, melainkan dua scrim:

- **Lanskap:** scrim horizontal menggelapkan kolom editorial di kiri, ditambah scrim bawah karena footer membentang penuh lebar dan melewati zona bara (tanpa itu footer kanan hanya 4,06:1).
- **Portrait:** scrim horizontal tidak menolong karena teks membentang selebar layar. Bara dikurung dalam satu pita di belakang maskot, sisa permukaan dijaga gelap.
- **Navbar:** tintnya **gelap** (`rgba(44,15,6,0.46)`), bukan putih transparan. Dengan tint terang, kontras teks navigasi bergantung pada apa pun di belakangnya, dan item paling kanan ("Main AR") jatuh ke 4,14:1. Tint gelap membuat komponen itu mandiri di posisi mana pun.

**Cara memverifikasi:** token tidak bisa dipercaya untuk latar berlapis. Ukur piksel yang dirender. axe-core tidak bisa menilai ini (ia menandai teks di atas gradien sebagai *incomplete*, bukan *pass*), dan detektor merata-ratakan perhentian gradien tanpa mengkomposisi alpha. Hasil terukur: 222 simpul teks terlihat di 4 viewport x 5 layar, semuanya lulus, rasio terendah **5,97:1**.

---

## 3. Tipografi

- **Display: Fredoka** pada 600 dan 700. Alasannya bentuk, bukan selera: terminal hurufnya bundar dan gemuk seperti **pencon**, tonjolan bundar di muka gong, kenong, dan bonang. Ia juga bekerja untuk pembaca anak tanpa jatuh ke huruf komik. Bobot 400-700 sudah diverifikasi tersedia di Google Fonts, jadi tidak ada *faux bold* yang disintesis browser.
- **Teks dan UI: Quicksand** pada 500, 600, 700. Geometris bundar yang serumpun dengan Fredoka, cukup netral untuk label padat dan notasi Kepatihan.
- Tidak ada keluarga huruf ketiga. Dua permintaan font sudah jadi anggaran.
- **Skala display** memakai `clamp()` supaya judul mengisi lebar di desktop tanpa pecah di ponsel. Tracking dirapatkan (`-0.02em`) hanya di atas 40px, karena Fredoka melebar di ukuran besar.
- **Angka tabular** (`font-variant-numeric: tabular-nums`) untuk progres lagu `0/0` dan penghitung instrumen, supaya angkanya tidak bergeser saat berubah.
- Label huruf besar dengan tracking lebar **tidak dipakai**. Kicker memakai huruf kapital normal berbobot 700 dengan ukuran kecil.

---

## 4. Motif identitas: cakram pencon

Satu bentuk, diulang di empat tempat, selalu dengan tugas:

1. **Beranda:** cakram kuningan bercahaya tempat maskot berpijak. Memberi maskot dasar supaya tidak melayang.
2. **Sejarah:** cakram raksasa rendah kontras di belakang panel galeri. Mengisi peran bidang lingkaran besar di `referencee.gif`, tapi dengan bentuk yang memang milik gamelan.
3. **Kartu instrumen:** bingkai thumbnail bundar dengan titik tengah, menandai keluarga *pencon* (Gong, Bonang, Kenong) berbeda dari keluarga bilah *saron*.
4. **Kanvas AR:** cincin progres dwell. Lingkaran yang terisi saat jari menahan sudah berbentuk muka pencon sejak awal.

Motif batik **Kawung** yang sudah ada tetap dipakai, tapi dibatasi: hanya di bidang netral terang sebagai tekstur kertas, tidak pernah di atas ladang tembaga. Alasannya kontras, bukan selera: di atas tembaga gelap ia jadi bising tanpa terbaca.

---

## 5. Bahasa komponen

### Radius bertingkat sebagai hierarki

Bukan semua serba pil. Radius menandai tingkatan:

| Nilai | Dipakai untuk |
|---|---|
| `28px` | Panel panggung, panel galeri, modal |
| `20px` | Kartu instrumen, kartu kaca, bidang narasi |
| `12px` | Tombol persegi, chip, kotak ikon, input |
| Penuh (`9999px`) | Hanya navbar pil, kicker, chip laras, dan dua tombol aksi utama Beranda |

### Kaca, bayangan, dan cahaya, dengan dosis

- **Kaca (`backdrop-filter`)** dipakai di paling banyak dua elemen yang tampak bersamaan per layar: navbar pil dan satu kartu mengambang di Beranda; header lekat dan kartu hero di Sejarah. Tidak pernah di navbar, kartu, modal, dan sidebar sekaligus.
- **Bayangan** hanya penanda ketinggian, dan hanya tiga tingkat: `0 2px 6px` untuk duduk di permukaan, `0 12px 26px -10px` untuk mengambang, `0 24px 48px -14px` untuk modal. Tidak semua komponen dapat bayangan.
- **Cahaya (glow)** hanya di satu tempat per layar: cakram pencon di belakang maskot. Tidak di kartu, tidak di tombol, tidak di batas.
- **Tepi bawah taktil** (`border-bottom` lebih tebal yang mengempis saat `:active`) dipakai pada tombol aksi utama saja, memberi rasa menekan tanpa animasi.

### Kartu bervariasi menurut hierarki

Kartu hero Sejarah bukan versi besar dari kartu antrean. Ia punya ilustrasi yang menembus tepi atas, badan teks, dan tautan; kartu antrean hanya punya bingkai cakram, nama, dan peran. Variasinya memang dirancang, karena satu kartu adalah subjek dan tujuh lainnya adalah pilihan.

### Fokus yang terbaca di ladang mana pun

Cincin fokus dua lapis, bukan satu warna: `box-shadow: 0 0 0 3px #FFFDF8, 0 0 0 6px #2C1A12`. Lapisan gading menjamin kontras di atas tembaga gelap, lapisan tinta menjamin kontras di atas gading. Satu solusi menggantikan cincin biru `#0369a1` lama, yang juga menghapus satu warna asing dari palet.

---

## 6. Tata bahasa gerak (MOTION 2)

Setiap gerakan punya tugas yang bisa ditulis satu baris. Tidak ada fade-up pada setiap bagian, tidak ada elemen melayang abadi.

| Gerakan | Durasi / easing | Tugasnya |
|---|---|---|
| Geser antrean Sejarah | 280ms `cubic-bezier(.22,1,.36,1)` | Menunjukkan dari mana kartu yang dipromosikan datang |
| Instrumen naik ke hero | 240ms, keluar | Menetapkan subjek baru sebagai pusat perhatian |
| Isi kartu hero berganti | 220ms, translateY + fade | Memberi tahu bahwa teksnya ikut berubah, bukan hanya gambarnya |
| Masuk halaman detail | 220ms, translateY + fade | Memberi arah: ini lapisan di dalam, bukan halaman lain |
| Pop pose maskot | 280ms | Membalas ketukan pengguna |
| Angkat kartu saat hover | 160ms | Menandakan dapat diklik |
| Titik pemuatan meredup-mengembang | 1,15s berulang, ease-out | Satu-satunya animasi berulang, karena ia status pemuatan nyata |
| Getar mikro instrumen AR | 85ms | Umpan balik pukulan, terikat ke audio |

Titik pemuatan **tidak** memakai `bounce`. Benda nyata melambat halus, dan easing memantul adalah tanda khas UI generatif; animasinya diganti peredupan-mengembang ber-ease-out.

Aturan: hover diberi gerbang `@media (hover: hover) and (pointer: fine)`; sentuh dapat umpan balik `:active`. Hanya `transform` dan `opacity` yang dianimasikan. Tidak ada `transition: all`. Keluar lebih cepat daripada masuk.

**Reduced motion** dibuat lebih lembut, bukan kosong: geser dan angkat dimatikan, tetapi *cross-fade* opasitas 120ms tetap jalan supaya perubahan keadaan masih terbaca. Versi sebelumnya memangkas semuanya ke `0.01ms`, yang membuat promosi kartu terjadi tanpa jejak sama sekali.

---

## 7. Perilaku responsif

Dua kelas perangkat, dua komposisi, satu DOM. Ponsel bukan desktop yang dikecilkan.

| Bagian | Desktop (>=1024px) | Ponsel (<1024px) |
|---|---|---|
| Beranda | Grid dua kolom 6/6 lewat `grid-template-areas`; maskot digeser 2,25rem ke kiri agar kartu gading menggigit margin transparannya, bukan badannya | Satu kolom dengan urutan: judul, maskot, paragraf, tombol, paragraf teknis, angka, kartu |
| Navbar | Pil tengah berisi tiga tujuan + tombol Tim di kanan | Logo + tombol menu; tujuan dibuka sebagai lembar, bukan diperas jadi baris sempit |
| Galeri Sejarah | Kartu hero kiri + antrean cincin kanan | Kartu hero penuh di atas, antrean cincin yang sama di bawah dengan kartu 148px |
| Detail Sejarah | Ilustrasi kiri 5 kolom, narasi kanan 7 kolom | Ilustrasi di atas, narasi menumpuk di bawah |
| HUD AR | Kontrol menempel di sudut, dock mendatar | Kontrol merapat, label petunjuk panjang disembunyikan, label status tetap |

Antrean memakai **mesin transform yang sama di semua ukuran**, hanya lebar kartunya berubah (148px / 164px / 172px). Satu mekanisme, bukan dua, sehingga tidak ada DOM ganda dan tidak ada jalur interaksi kedua yang harus diuji terpisah.

### Urutan portrait ditentukan oleh aksi, bukan oleh dokumen

Di portrait, paragraf teknis (yang ditujukan untuk juri) pindah ke **bawah** tombol. Dengan urutan baca desktop, paragraf itu mendorong "Mulai Bermain" ke bawah lipatan. Diukur: tombol utama utuh di atas lipatan pada 320x568, 390x844, 740x420, 834x1112, 1280x720, dan 1440x900.

### Dua adaptasi layar pendek

Tinggi viewport adalah kendala nyata, bukan kasus tepi:

- **`max-height: 560px` dan lebar >=700px** (ponsel diputar ke landscape): komposisi dua kolom dipakai lebih awal, dan kartu pratinjau dilepas. Isinya tidak unik: pemilih pose sama dengan mengetuk maskot, dan "Buka galeri instrumen" sama dengan tombol "Pelajari Sejarahnya" yang tetap ada.
- **`max-height: 580px` dan lebar <1024px** (layar sangat pendek, misal 320x568): maskot mengecil ke 6,5rem dan balon ucapan disembunyikan. Faktanya tidak hilang; maskot tetap bisa diketuk dan balonnya muncul kembali saat digulir atau diputar.

Aturan teknis: `100dvh` bukan `100vh` supaya bilah alamat ponsel tidak memotong; `env(safe-area-inset-*)` pada kontrol tertempel; `font-size: 16px` pada input agar iOS tidak melakukan zoom paksa; `-webkit-tap-highlight-color: transparent` dengan `:active` pengganti; tidak ada overflow horizontal di lebar mana pun.

---

## 8. Aksesibilitas

- Target tap minimum 44x44 px, termasuk tombol ikon.
- Cincin fokus dua lapis pada `:focus-visible` di semua kontrol. `outline: none` tanpa pengganti dilarang.
- Antrean Sejarah memakai **roving tabindex**: satu titik masuk Tab, lalu panah untuk menelusuri. Delapan kartu tidak mencuri delapan perhentian Tab.
- `aria-pressed` pada semua tombol filter dan toggle; `aria-live="polite"` pada status pemuatan dan progres lagu.
- Modal: focus trap, Escape menutup, fokus kembali ke pemicu.
- Status kamera/kartu/tangan punya label teks, tidak hanya titik warna, karena warna sendiri bukan informasi.
- Setiap SVG dekoratif memakai `aria-hidden="true"`; setiap tombol khusus ikon punya nama aksesibel di kontrolnya.
- Ikon seluruhnya SVG inline. Tidak ada emoji, tidak ada font ikon, tidak ada ikon raster.

---

## 9. Catatan alasan

Setiap keputusan besar dalam satu baris. Keputusan yang alasannya tidak bisa ditulis satu baris berarti belum selesai dipikirkan.

| Keputusan | Alasan |
|---|---|
| Ladang tembaga di Beranda | Perunggu gamelan lahir di bengkel lebur; oranye yang diminta brief punya rumah harfiah di situ |
| Gradien berhenti di `tembaga-600` | Lebih terang dari itu, teks gading jatuh ke 3.38:1 dan gagal AA |
| Lantai gading di Sejarah | Ruang belajar harus terasa berbeda dari ruang bermain, dan pendopo memang terang |
| Emerald turun jadi penanda Slendro | Warna yang menyandikan laras lebih berguna daripada warna yang cuma jadi latar |
| Cakram pencon sebagai motif | Satu bentuk yang benar-benar milik gamelan, bisa diulang di empat tempat dengan tugas berbeda |
| Fredoka dipertahankan | Terminal bundarnya seperti pencon, dan bobot 700-nya nyata, bukan sintetis |
| Kawung dibatasi ke bidang terang | Di atas tembaga gelap ia bising tanpa terbaca |
| Radius bertingkat | Radius jadi alat hierarki; semua serba pil menghapus tingkatan |
| Cincin fokus dua lapis | Satu solusi terbaca di ladang gelap dan terang, sekaligus membuang warna biru asing dari palet |
| Kartu hero beda bentuk dari kartu antrean | Satu kartu adalah subjek, tujuh lainnya adalah pilihan |
| Antrean pakai transform, bukan render ulang | Transisi CSS yang bekerja, reduced-motion cukup mematikan transisi, fokus papan ketik tidak hilang |
| Celup ilustrasi hero dibatasi variabel `--celup` | Kalau celupnya melewati padding atas kartu, gambar menimpa badge dan nama; itu terjadi di render pertama |
| Cakram pencon raksasa di latar halaman, bukan di dalam panel | Di dalam panel ia jadi lengkung liar yang memotong kartu antrean; di luar ia jadi bidang besar seperti di `referencee.gif` |
| Tidak ada tekstur guratan di ladang | Implementasi `repeating-linear-gradient` nyaris tak terlihat dan garis gradien berulang adalah tanda khas UI generatif |
| Tiga bagian narasi dibedakan ikon, bukan stripe kiri | Stripe warna di tepi kiri kartu adalah tanda paling dikenal dari UI generatif dan tidak menyampaikan apa pun |
| Bayangan luar dibuat hampir netral | Halo berwarna di atas latar gelap adalah tampilan bawaan UI generatif |
| Satu tombol per tujuan | "Tim" dihapus dari pil navigasi karena tombol "Tentang Tim" sudah menuju tempat yang sama |
| Tidak ada kolom pencarian | Tidak ada yang bisa dicari; kontrol mati lebih buruk daripada kontrol yang tidak ada |
| Hanya angka 8 / 7 / 2 / 21 / 500ms | Kelimanya terhitung dari berkas data; sisanya akan jadi karangan |
| Maskot lama dipakai, tidak digenerate baru | Enam pose itu identitas yang sudah ada; karakter 3D referensi milik gaya orang lain |
| HUD AR tetap kaca gading | Video kamera tidak bisa diprediksi; keterbacaan menang atas ekspresi |
