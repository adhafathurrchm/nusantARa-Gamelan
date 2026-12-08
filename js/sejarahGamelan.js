/**
 * Galeri Sejarah Gamelan: karosel cincin + halaman detail.
 *
 * Mekanika mengikuti referencee.gif, diterjemahkan ke DOM yang stabil:
 * delapan kartu dibuat SEKALI lalu tidak pernah dibangun ulang. Indeks aktif
 * menggerakkan variabel CSS `--slot` tiap kartu, jadi transisi CSS yang
 * mengerjakan animasinya, `prefers-reduced-motion` cukup mematikan transisi,
 * dan fokus papan ketik tidak pernah hilang di tengah interaksi.
 *
 * Modul ini statis dan tidak menyentuh kamera maupun mesin AR.
 */

import {
    tampilkanInstrumen3D,
    picuBunyiInstrumen3D,
    jedaPanggung3D
} from './panggung3dSejarah.js';

// Seluruh judul kartu pada palet kaca tembaga memakai teks gading (#FFFDF8)
// agar kontras terjaga di atas permukaan gelap hangat (13.32:1 WCAG AAA).
const WARNA_KELUARGA = {
    pencon: 'text-gading',
    saron: 'text-gading',
    perkusi: 'text-gading',
};

// Bentuk bingkai mengikuti bentuk fisik instrumen: bundar untuk pencon dan
// kulit, persegi untuk bilah logam.
const BINGKAI_KELUARGA = {
    pencon: 'bingkai-pencon',
    saron: 'bingkai-bilah',
    perkusi: 'bingkai-pencon',
};

const dataInstrumen = [
    {
        id: "gong",
        nama: "Gong (Ageng)",
        keluarga: "pencon",
        peran: "Penanda Gongan",
        gambar: "./aset/gambar/instrumen/gong_pelog.svg",
        fallbackKartu: "./aset/gambar/kartu/card_gong.webp",
        jedaBunyiMs: 700,
        audioUrutan: [
            "./aset/audio/gong/gong 1.mp3",
            "./aset/audio/gong/gong 2.mp3",
            "./aset/audio/gong/gong 5.mp3",
            "./aset/audio/gong/gong 6.mp3"
        ],
        deskripsiSingkat: "Instrumen terbesar yang menandai akhir setiap putaran lagu.",
        asalUsul: "Gong terbuat dari perunggu atau kuningan berukuran besar. Sejak masa kerajaan kuno, gong diperlakukan sebagai instrumen yang dihormati, bahkan dalam tradisi Jawa kerap diberi nama kehormatan seperti sebutan 'Kyai' sebagai pelindung ansambel.",
        fungsi: "Bunyinya yang paling rendah dan bergema panjang menjadi penanda akhir dari satu putaran lagu (gongan), sehingga pemain alat lain tahu kapan siklus gendhing selesai.",
        caraMain: "Gong dipukul tepat di tonjolan tengahnya (pencon) memakai pemukul kayu bertutup kain atau karet tebal (tabuh) supaya gaungnya bulat dan tidak pecah."
    },
    {
        id: "bonang-barung",
        nama: "Bonang Barung",
        keluarga: "pencon",
        peran: "Pemimpin Melodi",
        gambar: "./aset/gambar/instrumen/bonang_barung_pelog.svg",
        fallbackKartu: "./aset/gambar/kartu/card_bonang_barung.webp",
        jedaBunyiMs: 340,
        audioUrutan: [
            "./aset/audio/bonang barung/bonang barung pelog .1.mp3",
            "./aset/audio/bonang barung/bonang barung pelog .2.mp3",
            "./aset/audio/bonang barung/bonang barung pelog .3.mp3",
            "./aset/audio/bonang barung/bonang barung pelog .4.mp3",
            "./aset/audio/bonang barung/bonang barung pelog .5.mp3",
            "./aset/audio/bonang barung/bonang barung pelog .6.mp3",
            "./aset/audio/bonang barung/bonang barung pelog .7.mp3"
        ],
        deskripsiSingkat: "Deretan gong kecil di atas rancakan, pembuka dan penuntun melodi.",
        asalUsul: "Bonang terdiri atas deretan gong kecil berbentuk pot yang ditata mendatar di atas bingkai tali bernama rancakan, dan sudah dimainkan sejak era Majapahit.",
        fungsi: "Bonang Barung membuka banyak lagu (buka) sekaligus memberi petunjuk arah melodi dalam gendhing agar instrumen lain dapat mengikuti alurnya.",
        caraMain: "Pemain bonang duduk bersila dan menabuh bagian pencon dengan dua pemukul kayu berlapis tali (bindi) di tangan kanan dan kiri pada tempo sedang."
    },
    {
        id: "bonang-penerus",
        nama: "Bonang Penerus",
        keluarga: "pencon",
        peran: "Hiasan Melodi",
        gambar: "./aset/gambar/instrumen/bonang_penerus_slendro.svg",
        fallbackKartu: "./aset/gambar/kartu/card_bonang_penerus.webp",
        jedaBunyiMs: 260,
        audioUrutan: [
            "./aset/audio/bonang penerus/bonang penerus pelog .1.mp3",
            "./aset/audio/bonang penerus/bonang penerus pelog .2.mp3",
            "./aset/audio/bonang penerus/bonang penerus pelog .3.mp3",
            "./aset/audio/bonang penerus/bonang penerus pelog .4.mp3",
            "./aset/audio/bonang penerus/bonang penerus pelog .5.mp3",
            "./aset/audio/bonang penerus/bonang penerus pelog .6.mp3",
            "./aset/audio/bonang penerus/bonang penerus pelog .7.mp3"
        ],
        deskripsiSingkat: "Versi lebih kecil dari bonang barung dengan nada lebih tinggi dan rapat.",
        asalUsul: "Bonang Penerus berbentuk sama seperti Bonang Barung dengan pencon berukuran lebih kecil. Susunan berpasangan ini dibuat agar nada tinggi dari generasi penerusnya melengkapi suara bonang utama.",
        fungsi: "Bonang Penerus mengisi melodi satu oktaf lebih tinggi dan dipukul dua kali lebih cepat daripada Bonang Barung, membentuk pola nada bersahutan (teknik imbal).",
        caraMain: "Alat ini ditabuh memakai sepasang bindi seperti Bonang Barung, tetapi menuntut gerak tangan yang lebih cepat karena pola pukulannya rapat."
    },
    {
        id: "kendang",
        nama: "Kendang (Gendang)",
        keluarga: "perkusi",
        peran: "Pengatur Tempo",
        gambar: "./aset/gambar/instrumen/kendang_ikon.svg",
        fallbackKartu: "./aset/gambar/kartu/card_kendang.webp",
        jedaBunyiMs: 340,
        audioUrutan: [
            "./aset/audio/kendang/kendang 1.mp3",
            "./aset/audio/kendang/kendang 2.mp3",
            "./aset/audio/kendang/kendang 3.mp3",
            "./aset/audio/kendang/kendang 4.mp3",
            "./aset/audio/kendang/kendang 5.mp3"
        ],
        deskripsiSingkat: "Instrumen perkusi berlapis kulit yang mengatur tempo permainan.",
        asalUsul: "Kendang terbuat dari badan kayu berongga dengan penutup kulit sapi atau kerbau. Jejak alat musik ini tampak pada relief Candi Borobudur dari abad ke-9 dan tersebar di banyak daerah Nusantara.",
        fungsi: "Pengendang bertindak sebagai pengatur ritme: memberi aba-aba mulai, mengubah cepat lambatnya irama, hingga memberi tanda lagu berakhir.",
        caraMain: "Berbeda dari gamelan logam yang memakai tabuh, kendang dipukul langsung dengan telapak dan jari tangan pada sisi kulit besar dan kecil untuk menghasilkan bunyi 'dang', 'tak', 'tung', dan 'ket'."
    },
    {
        id: "kenong",
        nama: "Kenong",
        keluarga: "pencon",
        peran: "Penopang Struktur",
        gambar: "./aset/gambar/instrumen/kenong_pelog.svg",
        fallbackKartu: "./aset/gambar/kartu/card_kenong.webp",
        jedaBunyiMs: 520,
        audioUrutan: [
            "./aset/audio/kenong/Kenong Pelog 1.mp3",
            "./aset/audio/kenong/Kenong Pelog 2.mp3",
            "./aset/audio/kenong/Kenong Pelog 3.mp3",
            "./aset/audio/kenong/Kenong Pelog 5.mp3",
            "./aset/audio/kenong/Kenong Pelog 6.mp3"
        ],
        deskripsiSingkat: "Gong mendatar bersuara nyaring pembagi bagian melodi.",
        asalUsul: "Kenong berbentuk seperti gong yang lebih gemuk dan diletakkan mendatar di atas penyangga. Alat musik ini menjadi bagian inti pengiring dalam tradisi keraton di Jawa dan Bali.",
        fungsi: "Jika Gong menandai akhir putaran besar, Kenong membagi lagu ke dalam penggalan yang lebih pendek (kenongan) dengan suara nyaring dan gema panjang agar alur melodi tetap jelas.",
        caraMain: "Kenong dipukul pada bagian pencon memakai tabuh kayu berlilit tali tebal, lalu nadanya dibiarkan bergema panjang tanpa langsung diredam."
    },
    {
        id: "saron-peking",
        nama: "Saron Penerus (Peking)",
        keluarga: "saron",
        peran: "Melodi Tinggi",
        gambar: "./aset/gambar/instrumen/saron_penerus_slendro.svg",
        fallbackKartu: "./aset/gambar/kartu/card_saron_penerus.webp",
        jedaBunyiMs: 260,
        audioUrutan: [
            "./aset/audio/saron penerus/Saron penerus pelog 1.mp3",
            "./aset/audio/saron penerus/Saron penerus pelog 2.mp3",
            "./aset/audio/saron penerus/Saron penerus pelog 3.mp3",
            "./aset/audio/saron penerus/Saron penerus pelog 4.mp3",
            "./aset/audio/saron penerus/Saron penerus pelog 5.mp3",
            "./aset/audio/saron penerus/Saron penerus pelog 6.mp3",
            "./aset/audio/saron penerus/Saron penerus pelog 7.mp3"
        ],
        deskripsiSingkat: "Saron terkecil bernada tinggi yang memukul setiap nada lebih cepat.",
        asalUsul: "Saron Penerus atau Peking adalah anggota keluarga saron dengan bilah perunggu atau besi paling kecil, sehingga menghasilkan nada tertinggi di antara kelompok bilah logam.",
        fungsi: "Peking memainkan nada yang sama dengan Saron Barung dengan pukulan dua kali lebih cepat, menghasilkan pola bunyi rapat di atas melodi pokok.",
        caraMain: "Alat ini ditabuh memakai pemukul dari tanduk kerbau supaya suaranya tajam. Tangan kanan memukul bilah sementara tangan kiri memegang bilah sebelumnya agar dengungnya berhenti (teknik pathet)."
    },
    {
        id: "saron-barung",
        nama: "Saron Barung",
        keluarga: "saron",
        peran: "Melodi Inti",
        gambar: "./aset/gambar/instrumen/saron_barong_pelog.svg",
        fallbackKartu: "./aset/gambar/kartu/card_saron_barung.webp",
        jedaBunyiMs: 360,
        audioUrutan: [
            "./aset/audio/saron barung/Saron barung pelog 1.mp3",
            "./aset/audio/saron barung/Saron barung pelog 2.mp3",
            "./aset/audio/saron barung/Saron barung pelog 3.mp3",
            "./aset/audio/saron barung/Saron barung pelog 4.mp3",
            "./aset/audio/saron barung/Saron barung pelog 5.mp3",
            "./aset/audio/saron barung/Saron barung pelog 6.mp3",
            "./aset/audio/saron barung/Saron barung pelog 7.mp3"
        ],
        deskripsiSingkat: "Bilah logam berukuran sedang pembawa kerangka melodi lagu.",
        asalUsul: "Saron Barung berbilah perunggu berukuran sedang yang sudah lama menjadi pembawa melodi pokok dalam ansambel gamelan Jawa dan Bali.",
        fungsi: "Saron Barung memainkan melodi inti lagu (balungan) yang menjadi pegangan bagi instrumen hias lainnya.",
        caraMain: "Dimainkan dengan pemukul kayu di tangan kanan, disertai teknik mematikan nada (dampening) memakai tangan kiri agar getaran bilah sebelumnya tidak bertumpuk."
    },
    {
        id: "saron-demung",
        nama: "Saron Panembung (Demung)",
        keluarga: "saron",
        peran: "Melodi Rendah",
        gambar: "./aset/gambar/instrumen/saron_panembung_slendro.svg",
        fallbackKartu: "./aset/gambar/kartu/card_saron_panembung.webp",
        jedaBunyiMs: 440,
        audioUrutan: [
            "./aset/audio/saron panembung/Saron panembung pelog 1.mp3",
            "./aset/audio/saron panembung/Saron panembung pelog 2.mp3",
            "./aset/audio/saron panembung/Saron panembung pelog 3.mp3",
            "./aset/audio/saron panembung/Saron panembung pelog 4.mp3",
            "./aset/audio/saron panembung/Saron panembung pelog 5.mp3",
            "./aset/audio/saron panembung/Saron panembung pelog 6.mp3",
            "./aset/audio/saron panembung/Saron panembung pelog 7.mp3"
        ],
        deskripsiSingkat: "Saron terbesar berbilah lebar dengan suara rendah dan berat.",
        asalUsul: "Saron Panembung atau Demung memiliki bilah paling besar dan tebal di keluarga saron. Kata 'Panembung' mengacu pada suaranya yang besar dan dalam.",
        fungsi: "Demung memainkan melodi dasar (balungan) persis seperti Saron Barung pada satu oktaf lebih rendah, memberi dasar suara yang berat di bawah instrumen lain.",
        caraMain: "Alat ini dipukul memakai tabuh kayu yang lebih besar dan berat dengan ayunan tangan lebih lambat, sambil tetap meredam bilah sebelumnya dengan tangan kiri (teknik pathet)."
    }
];

let sudahDiinisialisasi = false;
let filterKeluargaAktif = 'semua';
let indeksAktif = 0;
let sedangDetail = false;
let pemicuDetailEl = null;

/** Kartu antrean, dibuat sekali. Index array = index dataInstrumen. */
const kartuEls = [];
/** Slot terakhir tiap kartu, dipakai mendeteksi pembungkusan cincin. */
const slotTerakhir = [];

function pasangFallbackGambar(imgEl, sumberCadangan) {
    imgEl.addEventListener('error', function penangan() {
        imgEl.removeEventListener('error', penangan);
        imgEl.src = sumberCadangan;
    });
}

function daftarTersaring() {
    const hasil = [];
    for (let i = 0; i < dataInstrumen.length; i++) {
        if (filterKeluargaAktif === 'semua' || dataInstrumen[i].keluarga === filterKeluargaAktif) {
            hasil.push(i);
        }
    }
    return hasil;
}

/* ===========================================================================
   PEMBUATAN KARTU ANTREAN (sekali saja)
   ========================================================================= */

let gerakSeretTerakhir = 0;

function bangunKartuAntrean() {
    const trek = document.getElementById('trek-antrean');
    if (!trek) return;
    trek.innerHTML = '';
    kartuEls.length = 0;
    slotTerakhir.length = 0;

    dataInstrumen.forEach((item, idx) => {
        const kartu = document.createElement('article');
        kartu.className = 'kartu-karosel kartu-galeri p-5 flex flex-col items-center text-center gap-3 cursor-pointer group';
        kartu.style.setProperty('--slot', '0');
        kartu.dataset.indeks = String(idx);
        kartu.setAttribute('role', 'listitem');
        kartu.setAttribute('tabindex', '-1');
        kartu.setAttribute('aria-label', item.nama);

        const bingkai = document.createElement('div');
        bingkai.className = `${BINGKAI_KELUARGA[item.keluarga]} w-full h-32 p-2 flex items-center justify-center overflow-hidden shrink-0`;

        const img = document.createElement('img');
        img.src = item.gambar;
        img.alt = item.nama;
        img.draggable = false;
        img.className = 'w-full h-full object-contain transition-transform duration-200 group-hover:scale-105';
        pasangFallbackGambar(img, item.fallbackKartu);
        bingkai.appendChild(img);

        const peran = document.createElement('span');
        peran.className = 'px-3 py-0.5 rounded-full text-xs font-bold bg-kuningan-400 text-tinta shrink-0';
        peran.textContent = item.peran;

        const nama = document.createElement('h2');
        nama.className = `font-display text-xl font-bold ${WARNA_KELUARGA[item.keluarga]} leading-tight`;
        nama.textContent = item.nama;

        const ringkas = document.createElement('p');
        ringkas.className = 'text-xs sm:text-sm font-semibold text-tembaga-100 leading-snug line-clamp-2';
        ringkas.textContent = item.deskripsiSingkat;

        const tombolBaca = document.createElement('button');
        tombolBaca.type = 'button';
        tombolBaca.className = 'tombol-baca-kartu fokus-bulat tombol-taktil w-full min-h-[44px] px-4 py-2 rounded-kontrol bg-kuningan-400 hover:bg-kuningan-300 border-b-kuningan-600 text-tinta text-sm font-bold inline-flex items-center justify-center gap-1.5 mt-auto transition-colors';
        tombolBaca.innerHTML = '<span>Baca selengkapnya</span><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 5l7 7-7 7"></path></svg>';

        tombolBaca.addEventListener('click', (e) => {
            e.stopPropagation();
            if (Date.now() - gerakSeretTerakhir < 200) return;
            pemicuDetailEl = tombolBaca;
            bukaDetailInstrumen(idx);
        });

        kartu.appendChild(bingkai);
        kartu.appendChild(peran);
        kartu.appendChild(nama);
        kartu.appendChild(ringkas);
        kartu.appendChild(tombolBaca);

        kartu.addEventListener('click', () => {
            if (Date.now() - gerakSeretTerakhir < 200) return;
            if (idx !== indeksAktif) {
                promosikan(idx);
            }
        });

        trek.appendChild(kartu);
        kartuEls.push(kartu);
        slotTerakhir.push(0);
    });
}

/* ===========================================================================
   KARTU HERO (tidak terpisah lagi; semua di dalam karosel terpusat)
   ========================================================================= */

function gambarKartuHero() {
    // Disimpan sebagai no-op agar pemanggil internal tetap bersih.
}

/* ===========================================================================
   MESIN SLOT
   ========================================================================= */

/**
 * Menempatkan tiap kartu ke slotnya.
 * Kartu aktif mendapat slot -1 dan meluruh, jadi secara visual ia meluncur
 * masuk ke kartu hero. Kartu di belakangnya merapat ke kiri, dan kartu
 * berikutnya masuk terpotong dari tepi kanan.
 *
 * @param {number} langkah Jumlah posisi perpindahan indeks aktif, bertanda.
 *                         Dipakai memisahkan kartu yang meluncur dari kartu
 *                         yang membungkus cincin, supaya lompatan pembungkus
 *                         tidak dianimasikan melintasi seluruh trek.
 */
function terapkanSlot(langkah) {
    const tersaring = daftarTersaring();
    const n = tersaring.length;
    const posAktif = tersaring.indexOf(indeksAktif);
    const deltaDiharapkan = -langkah;

    kartuEls.forEach((el, idx) => {
        const posisi = tersaring.indexOf(idx);

        if (posisi === -1) {
            el.dataset.keadaan = 'tersaring';
            delete el.dataset.aktif;
            delete el.dataset.jarak;
            el.setAttribute('tabindex', '-1');
            el.setAttribute('aria-hidden', 'true');
            return;
        }

        // Offset melingkar bertanda di [-floor(n/2) .. +ceil(n/2)-1] agar aktif selalu di tengah (0)
        let slotBaru = (posisi - posAktif + n) % n;
        if (slotBaru > Math.floor(n / 2)) slotBaru -= n;

        const jarakAbs = Math.abs(slotBaru);
        el.removeAttribute('aria-hidden');
        delete el.dataset.keadaan;

        if (slotBaru === 0) {
            el.dataset.aktif = 'true';
            el.dataset.jarak = '0';
            el.setAttribute('tabindex', '0');
        } else {
            delete el.dataset.aktif;
            el.dataset.jarak = jarakAbs <= 2 ? String(jarakAbs) : 'jauh';
            el.setAttribute('tabindex', '-1');
        }

        const btnBaca = el.querySelector('.tombol-baca-kartu');
        if (btnBaca) {
            btnBaca.tabIndex = slotBaru === 0 ? 0 : -1;
        }

        const deltaNyata = slotBaru - slotTerakhir[idx];

        if (langkah !== null && Math.abs(deltaNyata - deltaDiharapkan) > 1) {
            el.classList.add('lompat');
            el.style.setProperty('--slot', String(slotBaru));
            void el.offsetWidth;
            requestAnimationFrame(() => el.classList.remove('lompat'));
        } else {
            el.style.setProperty('--slot', String(slotBaru));
        }

        slotTerakhir[idx] = slotBaru;
    });
}

function perbaruiKontrolAntrean() {
    const tersaring = daftarTersaring();
    const banyak = tersaring.length > 1;
    const posAktif = Math.max(0, tersaring.indexOf(indeksAktif));

    const prev = document.getElementById('tombol-sejarah-prev');
    const next = document.getElementById('tombol-sejarah-next');
    const indikator = document.getElementById('indikator-posisi-sejarah');
    const kosong = document.getElementById('pesan-antrean-kosong');
    const viewport = document.getElementById('viewport-karosel-tengah');

    if (prev) prev.disabled = !banyak;
    if (next) next.disabled = !banyak;
    if (indikator) indikator.textContent = `${posAktif + 1} / ${tersaring.length}`;
    if (kosong) kosong.classList.toggle('hidden', tersaring.length !== 1);
    if (viewport) viewport.classList.toggle('hidden', tersaring.length === 0);
}

function pasangGeserKarosel() {
    const viewport = document.getElementById('viewport-karosel-tengah');
    const trek = document.getElementById('trek-antrean');
    if (!viewport || !trek) return;

    let sedangMenyeret = false;
    let xAwal = 0;
    let dxTerakhir = 0;

    viewport.addEventListener('pointerdown', (e) => {
        if (e.target && e.target.closest('button')) return;
        sedangMenyeret = true;
        xAwal = e.clientX;
        dxTerakhir = 0;
        viewport.classList.add('sedang-geser');
        try {
            viewport.setPointerCapture(e.pointerId);
        } catch {
            // Abaikan bila pointer capture tidak didukung
        }
    });

    viewport.addEventListener('pointermove', (e) => {
        if (!sedangMenyeret) return;
        dxTerakhir = e.clientX - xAwal;
        trek.style.setProperty('--seret-x', `${dxTerakhir}px`);
    });

    const selesaiGeser = () => {
        if (!sedangMenyeret) return;
        sedangMenyeret = false;
        viewport.classList.remove('sedang-geser');
        trek.style.setProperty('--seret-x', '0px');

        if (Math.abs(dxTerakhir) > 8) {
            gerakSeretTerakhir = Date.now();
        }
        if (dxTerakhir < -42) {
            geser(1);
        } else if (dxTerakhir > 42) {
            geser(-1);
        }
    };

    viewport.addEventListener('pointerup', selesaiGeser);
    viewport.addEventListener('pointercancel', selesaiGeser);
}

function promosikan(idxTarget, beriAnimasi = true) {
    const tersaring = daftarTersaring();
    if (tersaring.length === 0) return;
    if (!tersaring.includes(idxTarget)) return;

    const n = tersaring.length;
    const posLama = tersaring.indexOf(indeksAktif);
    const posBaru = tersaring.indexOf(idxTarget);

    // Pilih arah rotasi terpendek, supaya kartu tidak meluncur memutar jauh.
    let langkah = ((posBaru - posLama) % n + n) % n;
    if (langkah > n / 2) langkah -= n;

    indeksAktif = idxTarget;
    gambarKartuHero(indeksAktif, beriAnimasi);
    terapkanSlot(posLama === -1 ? null : langkah);
    perbaruiKontrolAntrean();
}

function geser(arah) {
    const tersaring = daftarTersaring();
    if (tersaring.length <= 1) return;
    const pos = tersaring.indexOf(indeksAktif);
    const posBaru = (pos + arah + tersaring.length) % tersaring.length;
    promosikan(tersaring[posBaru]);
}

/* ===========================================================================
   FILTER KELUARGA
   ========================================================================= */

function terapkanFilter(filter) {
    filterKeluargaAktif = filter;

    document.querySelectorAll('.filter-sejarah-btn').forEach((btn) => {
        const f = btn.getAttribute('data-filter-keluarga');
        const aktif = f === filterKeluargaAktif;
        btn.setAttribute('aria-pressed', aktif ? 'true' : 'false');
        btn.className = aktif
            ? 'filter-sejarah-btn fokus-bulat min-h-[44px] px-3.5 sm:px-4 py-2 rounded-full text-sm font-bold transition-colors bg-tinta text-gading shadow-duduk'
            : 'filter-sejarah-btn fokus-bulat min-h-[44px] px-3.5 sm:px-4 py-2 rounded-full text-sm font-bold transition-colors bg-gading text-sogan-800 border border-pasir-300 hover:border-kuningan-500';
    });

    const tersaring = daftarTersaring();
    if (tersaring.length === 0) {
        perbaruiKontrolAntrean();
        return;
    }

    // Filter mengubah keanggotaan cincin, jadi tidak ada luncuran yang masuk akal.
    indeksAktif = tersaring[0];
    gambarKartuHero(indeksAktif, true);
    terapkanSlot(null);
    perbaruiKontrolAntrean();
}

/* ===========================================================================
   HALAMAN DETAIL
   ========================================================================= */

function bukaDetailInstrumen(idx) {
    const data = dataInstrumen[idx];
    if (!data) return;

    const galeri = document.getElementById('tampilan-galeri-sejarah');
    const detail = document.getElementById('tampilan-detail-sejarah');
    const layar = document.getElementById('layar-sejarah');
    if (!galeri || !detail) return;

    sedangDetail = true;

    const img = document.getElementById('gambar-detail-sejarah');
    if (img) {
        img.src = data.gambar;
        img.alt = data.nama;
        pasangFallbackGambar(img, data.fallbackKartu);
    }

    const tulis = (id, teks) => {
        const el = document.getElementById(id);
        if (el) el.textContent = teks;
    };
    tulis('peran-detail-sejarah', data.peran);
    tulis('ringkasan-detail-sejarah', data.deskripsiSingkat);
    tulis('judul-detail-sejarah', data.nama);
    tulis('teks-asal-usul', data.asalUsul);
    tulis('teks-fungsi', data.fungsi);
    tulis('teks-cara-memainkan', data.caraMain);

    const judul = document.getElementById('judul-detail-sejarah');
    if (judul) {
        judul.className = 'font-display text-display-md font-bold text-gading';
    }

    const strip = document.getElementById('daftar-instrumen-lainnya');
    if (strip) {
        strip.innerHTML = '';
        dataInstrumen.forEach((lain, i) => {
            if (i === idx) return;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.setAttribute('role', 'listitem');
            btn.className = 'w-28 sm:w-32 shrink-0 kartu-instrumen-lain rounded-kartu p-2.5 flex flex-col items-center gap-1.5 text-center cursor-pointer group';
            btn.setAttribute('aria-label', `Buka detail ${lain.nama}`);

            const bingkai = document.createElement('div');
            bingkai.className = `${BINGKAI_KELUARGA[lain.keluarga]} w-full h-16 p-1 flex items-center justify-center overflow-hidden`;
            const gbr = document.createElement('img');
            gbr.src = lain.gambar;
            gbr.alt = '';
            gbr.setAttribute('aria-hidden', 'true');
            gbr.className = 'w-full h-full object-contain group-hover:scale-105 transition-transform';
            pasangFallbackGambar(gbr, lain.fallbackKartu);
            bingkai.appendChild(gbr);

            const nama = document.createElement('span');
            nama.className = `font-display text-xs font-semibold ${WARNA_KELUARGA[lain.keluarga]} truncate w-full`;
            nama.textContent = lain.nama;

            btn.appendChild(bingkai);
            btn.appendChild(nama);
            btn.addEventListener('click', () => bukaDetailInstrumen(i));
            strip.appendChild(btn);
        });
    }

    galeri.classList.add('hidden');
    detail.classList.remove('hidden');
    detail.classList.add('flex');
    detail.classList.remove('anim-detail-masuk');
    void detail.offsetWidth;
    detail.classList.add('anim-detail-masuk');

    if (layar) layar.scrollTop = 0;

    tampilkanInstrumen3D(data.id, data.audioUrutan, data.jedaBunyiMs);

    const kembali = document.getElementById('tombol-kembali-galeri');
    if (kembali) requestAnimationFrame(() => kembali.focus());
}

function tutupDetailInstrumen() {
    jedaPanggung3D();
    if (!sedangDetail) return;
    sedangDetail = false;

    const galeri = document.getElementById('tampilan-galeri-sejarah');
    const detail = document.getElementById('tampilan-detail-sejarah');
    if (detail) {
        detail.classList.add('hidden');
        detail.classList.remove('flex');
    }
    if (galeri) galeri.classList.remove('hidden');

    if (pemicuDetailEl && document.contains(pemicuDetailEl)) {
        pemicuDetailEl.focus();
    }
}

/* ===========================================================================
   PAPAN KETIK
   Antrean memakai roving tabindex: satu titik masuk Tab, lalu panah untuk
   menelusuri. Delapan kartu tidak mencuri delapan perhentian Tab.
   ========================================================================= */

function kartuTerlihatBerurutan() {
    return kartuEls
        .filter((el) => !el.dataset.keadaan)
        .sort((a, b) =>
            Number(a.style.getPropertyValue('--slot')) - Number(b.style.getPropertyValue('--slot')));
}

function pasangNavigasiPapanKetikTrek() {
    const trek = document.getElementById('trek-antrean');
    if (!trek) return;

    trek.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') {
            e.preventDefault();
            e.stopPropagation();
            geser(1);
            kartuEls[indeksAktif]?.focus();
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            e.stopPropagation();
            geser(-1);
            kartuEls[indeksAktif]?.focus();
        }
    });
}

/* ===========================================================================
   INISIALISASI
   ========================================================================= */

export function setelFilterSejarah(filter = 'semua') {
    terapkanFilter(filter);
}

export function inisialisasiSejarah(filterAwal = 'semua') {
    if (sudahDiinisialisasi) {
        tutupDetailInstrumen();
        terapkanFilter(filterAwal);
        return;
    }

    bangunKartuAntrean();
    pasangNavigasiPapanKetikTrek();
    pasangGeserKarosel();

    // Umumkan subjek sorotan saat berubah.
    const isiHero = document.getElementById('isi-hero-sejarah');
    if (isiHero) {
        isiHero.setAttribute('aria-live', 'polite');
        isiHero.setAttribute('aria-atomic', 'true');
    }

    indeksAktif = 0;
    gambarKartuHero(indeksAktif, false);
    terapkanSlot(null);
    perbaruiKontrolAntrean();
    terapkanFilter(filterAwal);

    document.querySelectorAll('.filter-sejarah-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            terapkanFilter(btn.getAttribute('data-filter-keluarga') || 'semua');
        });
    });

    const prev = document.getElementById('tombol-sejarah-prev');
    const next = document.getElementById('tombol-sejarah-next');
    if (prev) prev.addEventListener('click', () => geser(-1));
    if (next) next.addEventListener('click', () => geser(1));

    const baca = document.getElementById('tombol-baca-selengkapnya');
    if (baca) {
        baca.addEventListener('click', () => {
            pemicuDetailEl = baca;
            bukaDetailInstrumen(indeksAktif);
        });
    }

    const kembaliGaleri = document.getElementById('tombol-kembali-galeri');
    if (kembaliGaleri) kembaliGaleri.addEventListener('click', tutupDetailInstrumen);

    const bunyi3dBtn = document.getElementById('tombol-bunyi-detail-3d');
    if (bunyi3dBtn) bunyi3dBtn.addEventListener('click', () => picuBunyiInstrumen3D());

    document.addEventListener('keydown', (e) => {
        const layar = document.getElementById('layar-sejarah');
        if (!layar || layar.classList.contains('sembunyi')) return;

        if (e.key === 'Escape' && sedangDetail) {
            tutupDetailInstrumen();
            return;
        }
        if (sedangDetail) return;

        // Panah hanya menggeser karosel ketika fokus di luar trek, supaya
        // tidak bertabrakan dengan roving tabindex di dalam trek.
        const trek = document.getElementById('trek-antrean');
        if (trek && trek.contains(document.activeElement)) return;

        if (e.key === 'ArrowRight') {
            e.preventDefault();
            geser(1);
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            geser(-1);
        }
    });

    sudahDiinisialisasi = true;
}

export function bersihkanSejarah() {
    tutupDetailInstrumen();
}
