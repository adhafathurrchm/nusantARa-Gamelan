# Arsitektur Sistem: NusantARa (Web-AR Edukasi Gamelan)

Dokumen ini menjelaskan struktur arsitektur teknis **NusantARa**, aplikasi web edukasi interaktif untuk mengenalkan instrumen gamelan Jawa lewat pelacakan kartu AR dan pelacakan tangan di browser.

---

## 1. Tinjauan Sistem

Aplikasi memadukan dua mesin AI yang berjalan sepenuhnya di sisi klien:

1. **MindAR Image Tracking (`js/mesinMindAR.js`):** Mengenal pola kartu fisik (*marker*) dari `aset/marker/targets.mind` menggunakan modul inti MindAR (tanpa A-Frame/Three.js). Pemindaian otomatis dijeda saat instrumen sudah aktif atau pengguna masuk ke Mode Manual.
2. **MediaPipe Hands (`js/pelacakTangan.js` & `js/pekerjaMediaPipe.js`):** Melacak 21 sendi per tangan (hingga 2 tangan) secara *off-thread* di dalam Web Worker, lalu menghaluskan koordinat dengan *velocity-adaptive EMA* (`EMA_MIN = 0.45`, `EMA_MAX = 0.92`).

Lapisan visual instrumen menggunakan elemen `<img id="overlay-instrumen">` berformat SVG yang dikomposisikan oleh GPU, sedangkan kanvas `#canvasUI` (dengan `pointer-events: none`) bertugas menggambar kerangka tangan, lingkaran progres Quick Dwell, sorotan target lagu, efek riak, dan partikel notasi.

---

## 2. Struktur Direktori Proyek

```text
nusantARa-Gamelan/
├── index.html               # Titik masuk SPA (Beranda, Sejarah, Mode AR, dan Modal)
├── style.css                # Token tema, ladang & scrim, mesin karosel, fokus, animasi
├── tailwind.config.js       # Konfigurasi Tailwind CSS
├── tailwind.css             # Build CSS statis hasil kompilasi Tailwind CLI
├── PRODUCT.md               # Kebenaran produk: pengguna, mekanisme, batasan, bukti
├── DESIGN.md                # Pedoman sistem desain, kontras WCAG AA terukur, dan dial
├── src/
│   └── tailwind.css         # Input CSS Tailwind (@tailwind base/components/utilities)
├── js/
│   ├── app.js               # Orkestrator AR, render loop, modal manual, & interaksi lagu
│   ├── modeLagu.js          # Wait Mode lagu gamelan, pemetaan 8 instrumen, anti-retrigger
│   ├── logikaHitbox.js      # Deteksi Quick Dwell (500 ms) dan tabrakan hitbox
│   ├── mesinMindAR.js       # Kamera getUserMedia & controller MindAR (proxy <=480px)
│   ├── pelacakTangan.js     # Komunikasi Worker MediaPipe & velocity-adaptive EMA
│   ├── pekerjaMediaPipe.js  # Web Worker MediaPipe HandLandmarker (GPU fallback CPU)
│   ├── mesinAudio.js        # Web Audio API preloader & cache AudioBuffer
│   ├── sejarahGamelan.js    # Galeri karosel cincin + halaman detail (tanpa kamera)
│   ├── navigasiUtama.js     # Perpindahan layar SPA & penanganan modal error/credit
│   ├── modalAkses.js        # Focus trap dan pengembalian fokus modal
│   └── mapper.js            # Utilitas Hitbox Mapper
├── data/
│   ├── instrumen.json       # Metadata instrumen, laras, dan koordinat hitbox terkalibrasi
│   └── lagu.json            # 7 lagu Jawa (Pelog & Slendro) dalam notasi Kepatihan
├── aset/
│   ├── audio/               # Nada instrumen berformat MP3
│   ├── gambar/
│   │   ├── instrumen/       # 15 SVG instrumen (1350x1080)
│   │   └── kartu/           # 8 thumbnail WebP kartu untuk UI manual & sejarah
│   ├── marker/              # targets.mind dan 8 PNG marker fisik asli
│   ├── mediapipe/           # Bundle, WASM, dan model hand_landmarker.task lokal
│   └── mindar/              # Bundle lokal MindAR 1.2.5
└── tools/                   # Alat pengembang (mapper.html, compile-marker.html, dll.)
```

---

## 3. Aliran Data dan Komponen Utama

### A. Pengambilan Video & MindAR (`mesinMindAR.js`)
- Mengakses kamera depan (`ideal: 640x480`, `frameRate: { ideal: 60 }`) dan menampilkan stream ke `<video id="videoKamera">` (mirror horizontal).
- Mengirimkan canvas proxy (`<=480px`, ~15 FPS) ke `MINDAR.IMAGE.Controller`. Saat kartu dikenali, sistem membuka pilihan laras (untuk instrumen multi-laras) dan memanggil `jedaMindAR()` agar sumber daya fokus ke pelacakan tangan.

### B. Pelacakan Tangan (`pelacakTangan.js` & `pekerjaMediaPipe.js`)
- Frame video dikecilkan (`<=320px` lebar) menjadi `ImageBitmap` (dengan fallback `ImageData` untuk Safari lama) dan dikirim ke Worker tanpa menyalin memori berlebih.
- Koordinat ujung jari telunjuk (landmark `8`) dihaluskan dengan EMA adaptif kecepatan agar stabil saat membidik nada tetapi tetap responsif saat berpindah.

### C. Deteksi Pukulan Quick Dwell (`logikaHitbox.js`)
- Setiap tangan diuji terhadap kotak batas (*hitbox*) terkalibrasi pada instrumen aktif menggunakan koordinat cermin horizontal `(1 - xMax .. 1 - xMin)`.
- Ketika ujung telunjuk diam di dalam toleransi gerak `MAX_HOLD_MOVE_PX = 12` selama `DWELL_MS = 500` ms, nada dibunyikan (`REPEAT_DWELL_MS = 750` ms jika ditahan terus).

### D. Mode Lagu & Penguncian Anti-Retrigger (`modeLagu.js`)
- Memetakan notasi Kepatihan dari `data/lagu.json` ke seluruh 8 instrumen secara adaptif (`cariNadaCocok`).
- Dalam mode lagu, nada yang baru saja dibunyikan (`idNadaTerkunci`) tidak dapat diketuk ulang sampai pengguna pindah ke nada lain atau jika nada target berikutnya pada lagu memang nada yang sama (`getIdNadaTerkunci`).

### E. Galeri Sejarah (`sejarahGamelan.js`)
- Delapan kartu antrean dibuat **sekali** di `#trek-antrean` lalu tidak pernah dibangun ulang. Posisi tiap kartu digerakkan variabel CSS `--slot`, sehingga transisi dikerjakan CSS, `prefers-reduced-motion` cukup mematikan transisi, dan fokus papan ketik tidak hilang di tengah interaksi.
- Kartu aktif mendapat slot `-1` dan meluruh, jadi secara visual ia meluncur masuk ke kartu hero. Kartu yang **membungkus cincin** dideteksi dengan membandingkan perpindahan slot nyata terhadap `-langkah`; yang menyimpang diberi kelas `.lompat` agar lompatannya tidak dianimasikan melintasi trek.
- Rotasi selalu mengambil arah terpendek (`langkah > n/2` dibalik menjadi negatif).
- Antrean memakai **roving tabindex**: hanya kartu di slot 0 yang berada di urutan Tab, panah menelusuri di dalam trek, Enter/Spasi mempromosikan. Panah di luar trek menggeser karosel, sehingga dua perilaku panah tidak bertabrakan.

### F. Audio (`mesinAudio.js`)
- `inisialisasiAudio()` dijalankan sinkron di dalam event klik `Mulai Bermain` untuk membuka kunci `AudioContext` di Safari/iOS.
- Seluruh nada instrumen aktif di-preload ke `bufferCache` dan dimainkan lewat `AudioContext.createBufferSource()`.
