# NusantARa - Web-AR Edukasi Gamelan

Aplikasi web edukasi interaktif untuk mengenalkan alat musik tradisional Gamelan Jawa. Seluruh pemrosesan kamera, pelacakan kartu, pelacakan tangan, dan pemutaran suara berjalan langsung di browser tanpa server backend khusus.

## Fitur Utama

- **Kamera Interaktif (AR & Hand Tracking):** Memindai kartu fisik (marker) alat musik gamelan lewat webcam, lalu menampilkan instrumen 2D (SVG) sesuai laras yang dipilih.
- **Quick Dwell (Tunjuk & Tahan 500 ms):** Melacak hingga 2 tangan secara paralel berbasis kamera murni (`#canvasUI` menonaktifkan input mouse/sentuh pada instrumen). Pengguna cukup mengarahkan ujung jari telunjuk ke atas bilah atau pencon selama ~500 ms untuk membunyikan nada, dengan jeda lanjutan ~750 ms bila ditahan.
- **Mode Lagu Gamelan (Wait Mode):** Panduan memainkan 7 lagu Jawa (Pelog & Slendro) lengkap dengan pita notasi Kepatihan, indikator panah target pada kanvas, dan aturan penguncian nada agar nada yang baru dipukul tidak memicu ulang secara tidak sengaja kecuali memang nada berikutnya pada lagu. Tersedia untuk seluruh 8 instrumen.
- **Audio Latensi Rendah (Web Audio API):** Semua file audio MP3 di-*preload* dan di-*decode* ke memori (`AudioBuffer`) saat instrumen aktif.
- **Dua Laras (Slendro & Pelog) + Mode Manual:** Mendukung perpindahan laras cepat serta pemilihan manual 8 alat musik (Gong, Bonang Barung, Bonang Penerus, Kendang, Kenong, Saron Peking, Saron Barung, Saron Demung) saat pengguna ingin bermain langsung tanpa memindai kartu.
- **Sejarah Gamelan:** Galeri karosel tanpa kamera. Kartu hero di kiri menampilkan instrumen yang ilustrasinya menembus tepi atas kartu, dan antrean kartu di kanan meluncur saat salah satunya diangkat ke sorotan utama. Tiap instrumen punya halaman detail berisi asal-usul, fungsi dalam ansambel, dan cara memainkan. Dapat dioperasikan penuh dengan papan ketik (panah, Home/End, Enter, Escape).
- **Visual Hitbox Mapper:** Tersedia di `tools/mapper.html` untuk menyunting koordinat hitbox nada secara visual.

## Persyaratan Sistem

- **Browser:** Google Chrome, Microsoft Edge, atau Safari versi modern dengan dukungan WebGL dan Web Worker.
- **Kamera:** Webcam terintegrasi atau eksternal yang berfungsi.
- **Koneksi:** Aset inti MediaPipe dan MindAR sudah dibundel secara lokal di folder `aset/` (dengan fallback CDN bila diperlukan). Font `Quicksand` dimuat dari Google Fonts.

## Cara Menjalankan Secara Lokal

Karena browser mewajibkan origin HTTP/HTTPS untuk `getUserMedia` dan Web Worker, jalankan proyek melalui local HTTP server (jangan membuka `index.html` langsung dengan `file:///`):

1. Buka folder proyek di terminal.
2. Jalankan salah satu perintah berikut:
   - Python: `python -m http.server 5500`
   - Node.js: `npx http-server . -p 5500`
3. Buka `http://localhost:5500` di browser.

## Build Tailwind CSS (Saat Mengubah UI)

Proyek ini memakai file statis `tailwind.css` yang dihasilkan dari `src/tailwind.css` dan `tailwind.config.js`:

```bash
npx tailwindcss@3.4.17 -i ./src/tailwind.css -o ./tailwind.css --minify
```

## Arsitektur Teknis

- **MindAR Image Tracking Core (`aset/mindar/`):** Berjalan via ES module (`js/mesinMindAR.js`) memakai canvas proxy terkompresi (`<=480px`) dan otomatis dijeda saat instrumen aktif, modal terbuka, atau pengguna berada di Mode Manual.
- **MediaPipe Hands (`js/pekerjaMediaPipe.js`):** Berjalan di Web Worker terpisah (`<=320px` frame input) dengan *velocity-adaptive EMA smoothing* di `js/pelacakTangan.js`.
- **Styling & Desain:** Mengacu pada `DESIGN.md`, `src/tailwind.css`, dan `style.css`. Kebenaran produk (pengguna, mekanisme, batasan, dan angka yang boleh ditampilkan) ada di `PRODUCT.md`. Penjelasan komponen kode lengkap tersedia di [ARSITEKTUR.md](ARSITEKTUR.md).

## Aksesibilitas

Diverifikasi dengan axe-core pada 11 kombinasi layar dan viewport: **nol pelanggaran WCAG 2.1 AA**. Kontras teks di atas ladang bergradien diukur dari piksel yang benar-benar dirender (222 simpul teks, rasio terendah 5,97:1), karena axe menandai teks di atas gradien sebagai *incomplete* dan tidak dapat menilainya. Seluruh alur dapat dioperasikan tanpa tetikus, dan `prefers-reduced-motion` mematikan luncuran tetapi mempertahankan cross-fade 120ms agar perubahan keadaan tetap terbaca.
