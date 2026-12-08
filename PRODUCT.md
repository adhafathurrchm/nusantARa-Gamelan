# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Tiga audiens, dan viewport pertama harus melayani ketiganya (dikonfirmasi pengguna):

1. **Juri lomba.** Menilai karya dalam hitungan detik, sering tanpa sempat mencoba kameranya. Butuh jawaban cepat atas: ini apa, mekanismenya apa yang baru, buktinya mana.
2. **Siswa dan anak-anak Indonesia.** Audiens akhir. Datang untuk bermain, bukan membaca. Perlu langsung melihat sesuatu yang ingin disentuh.
3. **Guru dan pendamping.** Memutuskan apakah ini bisa dipakai di kelas. Perlu melihat kejelasan alur dan tidak adanya hambatan pemasangan.

Dipakai di dua kelas perangkat yang sama-sama kelas satu (dikonfirmasi pengguna): laptop/desktop dengan webcam untuk demo dan penjurian, dan ponsel untuk siswa. Keduanya mendapat komposisi penuh, bukan satu komposisi yang dikecilkan.

## Product Purpose

Mengenalkan instrumen gamelan Jawa dengan cara memainkannya, bukan membacanya. Pengguna mengarahkan kamera ke kartu fisik, instrumen muncul di layar, lalu nada dibunyikan dengan menunjuk memakai jari di udara. Berhasil jika pengguna yang belum pernah menyentuh gamelan dapat memainkan satu lagu Jawa sampai selesai, dan tahu nama serta peran instrumen yang baru dimainkannya.

## Positioning

Pelacakan kartu gambar dan pelacakan 21 sendi tangan berjalan **sepenuhnya di sisi klien di dalam browser**. Tidak ada pemasangan aplikasi, tidak ada backend, tidak ada akun, tidak ada frame yang dikirim ke server. Interaksinya tanpa sentuh: nada dibunyikan dengan menahan ujung telunjuk di atas bilah atau pencon selama 500 ms (*Quick Dwell*), sehingga satu kartu cetak dan satu webcam sudah cukup untuk satu kelas.

## Operating Context

- Pengguna duduk di depan webcam, atau memegang ponsel, dengan kartu marker cetak di tangan atau di meja.
- Satu tangan bisa terpakai memegang perangkat, jadi interaksi harus bisa diselesaikan dengan satu tangan.
- Kamera di-mirror horizontal supaya gerak tangan terasa natural; seluruh koordinat hitbox memakai pembalikan `(1 - xMax .. 1 - xMin)`.
- Pemindaian kartu otomatis dijeda begitu instrumen aktif, supaya anggaran CPU/GPU pindah ke pelacakan tangan dan audio.
- Ada Mode Manual untuk kondisi kartu fisik tidak tersedia.
- Butuh origin HTTP/HTTPS (`getUserMedia` dan Web Worker), tidak bisa dibuka lewat `file:///`.

## Capabilities and Constraints

**Sudah berjalan:**
- 8 instrumen: Gong, Bonang Barung, Bonang Penerus, Kendang, Kenong, Saron Penerus (Peking), Saron Barung, Saron Panembung (Demung).
- 2 laras: Pelog (7 nada) dan Slendro (5 nada). Instrumen bertipe `multi-laras` bisa berganti laras saat bermain; Kendang bertipe `single`.
- 7 lagu Jawa dalam notasi Kepatihan: Suwe Ora Jamu, Gundhul-Gundhul Pacul, Lir-Ilir, Gambang Suling, Cublak-Cublak Suweng, Padhang Bulan, Lancaran Ricik-Ricik. Semuanya dapat dimainkan di kedelapan instrumen lewat pemetaan adaptif.
- Mode Lagu (*Wait Mode*): menunggu nada yang benar, dengan penguncian anti-retrigger.
- Halaman Sejarah statis tanpa akses kamera.
- Alat pengembang `tools/mapper.html` untuk kalibrasi hitbox.

**Batasan teknis yang harus dijaga:**
- Mesin AR tidak boleh diubah (dikonfirmasi pengguna): MindAR, MediaPipe Hands di Web Worker, EMA adaptif kecepatan, `DWELL_MS = 500`, `REPEAT_DWELL_MS = 750`, `MAX_HOLD_MOVE_PX = 12`, dan Web Audio `AudioBuffer`. Redesign hanya menyentuh lapisan tampilan.
- `AudioContext` harus dibuka sinkron di dalam gestur klik pengguna, syarat Safari/iOS. Tombol mulai tidak boleh kehilangan sifat itu.
- `tailwind.css` adalah build statis dari `src/tailwind.css` lewat Tailwind CLI 3.4.17. Kelas utility baru tidak ada sampai build diulang.
- Tanpa bundler dan tanpa framework. ES modules langsung di browser.
- SPA satu berkas: `body` memakai `overflow: hidden`, tiap layar `position: absolute` seukuran viewport dengan scroll internal.
- `#canvasUI` memakai `pointer-events: none`. Instrumen tidak bisa diklik mouse, itu memang desainnya.

## Brand Commitments

- Nama produk: **NusantARa**. Huruf `AR` di tengah memang disengaja.
- Maskot: satu karakter dengan 6 pose `.webp` yang sudah ada. Tidak ada karakter baru yang digenerate.
- Sapaan berbahasa Jawa dipakai sebagai suara produk, misalnya "Sugeng rawuh".
- Tim: **Mau Have Fun**, Politeknik Negeri Semarang. Anggota: Arif Kurnia Rahman, Adha Dwi Fathurrochman, Gigih Panji Mulyanto.
- Bahasa antarmuka: Indonesia.

## Evidence on Hand

Semua angka yang boleh tampil di antarmuka harus terhitung dari berkas ini, bukan dikarang:

| Klaim | Sumber | Nilai terverifikasi |
|---|---|---|
| Jumlah instrumen | `data/instrumen.json` | 8 |
| Jumlah lagu | `data/lagu.json` | 7 |
| Jumlah laras | `data/instrumen.json` | 2 (pelog, slendro) |
| Sendi tangan terlacak | `js/pekerjaMediaPipe.js` | 21 per tangan, maksimum 2 tangan |
| Ambang pukulan | `js/logikaHitbox.js` | 500 ms |

Aset nyata: sampel audio MP3 per nada, 15 SVG instrumen (1350x1080), 8 PNG marker fisik + `targets.mind`, 8 thumbnail kartu `.webp`, 6 pose maskot `.webp`, dan teks ensiklopedia asal-usul/fungsi/cara memainkan untuk kedelapan instrumen di `js/sejarahGamelan.js`.

**Yang tidak ada dan tidak boleh dikarang:** jumlah pengguna, jumlah sekolah, rating, testimoni, nama mitra, klaim akurasi, dan klaim performa. Tidak ada testimoni atau statistik adopsi apa pun yang boleh ditampilkan.

## Product Principles

1. **Bermain lebih dulu, membaca menyusul.** Jalur tercepat dari membuka halaman ke membunyikan satu nada adalah tolok ukur utama.
2. **Satu kartu dan satu webcam sudah cukup.** Setiap keputusan yang menambah syarat pemasangan adalah kemunduran.
3. **Angka hanya yang bisa dihitung.** Antarmuka menampilkan 8, 7, 2, 21, dan 500 ms karena kelimanya bisa dilacak ke berkas data.
4. **Istilahnya diajarkan, bukan diterjemahkan.** Pelog, Slendro, pencon, balungan, Kepatihan, gongan tetap dipakai dan dijelaskan di tempatnya.
5. **Bisa dipakai satu tangan.** Perangkat sering dipegang sambil bermain.

## Accessibility & Inclusion

- Target tap minimum 44x44 px.
- Seluruh kontrol dapat dijangkau dan dioperasikan lewat papan ketik, dengan indikator fokus yang terlihat di atas ladang gelap maupun terang.
- Modal memakai focus trap dan mengembalikan fokus ke pemicunya; Escape menutup.
- Menghormati `prefers-reduced-motion`.
- Status kamera, kartu, dan pelacak tangan diumumkan sebagai teks, tidak hanya sebagai titik warna.
- Audiens mencakup anak-anak: bahasa dibuat sederhana dan ukuran teks murah hati.
