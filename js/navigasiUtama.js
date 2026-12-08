/**
 * Modul untuk mengatur navigasi antar layar (SPA).
 */

import { mulaiAR, berhentiAR } from './app.js';
import { inisialisasiSejarah, bersihkanSejarah } from './sejarahGamelan.js';
import { inisialisasiJelajahBeranda, jedaJelajahBeranda, lanjutkanJelajahBeranda } from './jelajahBeranda.js';
import { inisialisasiAudio } from './mesinAudio.js';
import { simpanDanPindahFokusModal, kembalikanFokusModal } from './modalAkses.js';
import { inisialisasiEfekTombolSakuga } from './efekTombolSakuga.js';
import { inisialisasiCetakKartu, bukaModalCetakKartu } from './cetakKartu.js';

const layarMulai = document.getElementById('layar-mulai');
const layarSejarah = document.getElementById('layar-sejarah');
const wadahAR = document.getElementById('wadah-ar');
const layarLoading = document.getElementById('layar-loading');

const tombolMulai = document.getElementById('tombol-mulai');
const tombolSejarah = document.getElementById('tombol-sejarah');
const tombolKembaliSejarah = document.getElementById('tombol-kembali-sejarah');
const tombolKembaliAR = document.getElementById('tombol-kembali-ar');

const modalError = document.getElementById('modal-error');
const pesanErrorEl = document.getElementById('pesan-error');
const tombolTutupError = document.getElementById('tombol-tutup-error');

/**
 * Menu navigasi utama (tombol titik tiga kiri): membuka dropdown Sejarah,
 * Main AR, dan Cara Bermain dengan penutup klik luar & tombol Escape.
 */
let tutupMenuUtama = () => {};

function inisialisasiMenuUtama() {
    const tombol = document.getElementById('tombol-menu-utama');
    const panel = document.getElementById('panel-nav-utama');
    const ikonBuka = document.getElementById('ikon-menu-buka');
    const ikonTutup = document.getElementById('ikon-menu-tutup');
    if (!tombol || !panel) return;

    const setel = (terbuka) => {
        panel.classList.toggle('hidden', !terbuka);
        tombol.setAttribute('aria-expanded', terbuka ? 'true' : 'false');
        tombol.setAttribute('aria-label', terbuka ? 'Tutup menu navigasi' : 'Buka menu navigasi');
        if (ikonBuka) ikonBuka.classList.toggle('hidden', terbuka);
        if (ikonTutup) ikonTutup.classList.toggle('hidden', !terbuka);
    };

    tutupMenuUtama = () => {
        if (!panel.classList.contains('hidden')) setel(false);
    };

    tombol.addEventListener('click', (e) => {
        e.stopPropagation();
        setel(panel.classList.contains('hidden'));
    });

    document.addEventListener('click', (e) => {
        if (panel.classList.contains('hidden')) return;
        if (panel.contains(e.target) || tombol.contains(e.target)) return;
        setel(false);
    });

    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (panel.classList.contains('hidden')) return;
        setel(false);
        tombol.focus();
    });
}

function petakanPesanError(err) {
    const nama = err?.name || '';
    const pesan = err?.message || '';
    if (pesan === 'HTTPS_REQUIRED') {
        return 'Akses kamera membutuhkan koneksi aman (HTTPS) atau localhost.';
    }
    if (nama === 'NotAllowedError' || nama === 'PermissionDeniedError') {
        return 'Izin kamera ditolak. Silakan izinkan akses kamera di pengaturan browser kamu lalu coba lagi.';
    }
    if (nama === 'NotFoundError' || nama === 'DevicesNotFoundError') {
        return 'Kamera tidak ditemukan pada perangkat ini.';
    }
    if (nama === 'NotReadableError' || nama === 'TrackStartError') {
        return 'Kamera sedang digunakan oleh aplikasi lain. Tutup aplikasi tersebut lalu coba lagi.';
    }
    if (pesan === 'CAMERA_TIMEOUT') {
        return 'Kamera membutuhkan waktu terlalu lama untuk merespons. Coba muat ulang halaman.';
    }
    if (pesan === 'MINDAR_LOAD_FAILED' || pesan.toLowerCase().includes('mindar') || pesan.toLowerCase().includes('fetch')) {
        return 'Gagal memuat modul pelacak kartu AR. Periksa koneksi internetmu lalu coba lagi.';
    }
    if (pesan === 'INSTRUMEN_LOAD_FAILED') {
        return 'Gagal memuat data alat musik gamelan. Coba muat ulang halaman.';
    }
    return 'Gagal memulai mode AR. Pastikan izin kamera diberikan dan perangkat mendukung kamera web.';
}

function tampilkanError(err) {
    const teks = typeof err === 'string' ? err : petakanPesanError(err);
    if (modalError && pesanErrorEl) {
        pesanErrorEl.textContent = teks;
        modalError.classList.remove('sembunyi');
        simpanDanPindahFokusModal(modalError);
    } else {
        alert(teks);
    }
}

function tutupModalError() {
    if (modalError && !modalError.classList.contains('sembunyi')) {
        modalError.classList.add('sembunyi');
        kembalikanFokusModal(modalError);
    }
}

export function inisialisasiNavigasi() {
    inisialisasiMenuUtama();
    inisialisasiEfekTombolSakuga();
    inisialisasiCetakKartu();

    const bukaSejarah = (filter = 'semua') => {
        tutupMenuUtama();
        jedaJelajahBeranda();
        layarMulai.classList.add('sembunyi');
        layarSejarah.classList.remove('sembunyi');
        layarSejarah.scrollTop = 0;
        inisialisasiSejarah(typeof filter === 'string' ? filter : 'semua');
    };

    tombolSejarah.addEventListener('click', () => bukaSejarah('semua'));

    const navSejarah = document.getElementById('nav-sejarah');
    if (navSejarah) {
        navSejarah.addEventListener('click', () => bukaSejarah('semua'));
    }

    const navMainAR = document.getElementById('nav-main-ar');
    if (navMainAR) {
        navMainAR.addEventListener('click', () => {
            tutupMenuUtama();
            tombolMulai.click();
        });
    }

    const navCaraBermain = document.getElementById('nav-cara-bermain');
    if (navCaraBermain) {
        navCaraBermain.addEventListener('click', () => {
            tutupMenuUtama();
            const babStudio = document.getElementById('bab-studio');
            if (babStudio) {
                babStudio.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    }

    const tombolCetakKartu = document.getElementById('tombol-cetak-kartu');
    if (tombolCetakKartu) {
        tombolCetakKartu.addEventListener('click', () => bukaModalCetakKartu());
    }

    tombolKembaliSejarah.addEventListener('click', () => {
        layarSejarah.classList.add('sembunyi');
        layarMulai.classList.remove('sembunyi');
        bersihkanSejarah();
        lanjutkanJelajahBeranda();
    });

    tombolMulai.addEventListener('click', async () => {
        // Buka kunci AudioContext secara sinkron di dalam user gesture (penting untuk iOS Safari)
        inisialisasiAudio().catch(() => {});

        tutupMenuUtama();
        jedaJelajahBeranda();
        layarMulai.classList.add('sembunyi');
        layarLoading.classList.remove('sembunyi');
        
        try {
            await mulaiAR();
            layarLoading.classList.add('sembunyi');
            wadahAR.classList.remove('sembunyi');
        } catch (e) {
            console.error("Gagal memulai AR:", e);
            layarLoading.classList.add('sembunyi');
            layarMulai.classList.remove('sembunyi');
            lanjutkanJelajahBeranda();
            tampilkanError(e);
        }
    });

    tombolKembaliAR.addEventListener('click', () => {
        wadahAR.classList.add('sembunyi');
        berhentiAR();
        layarMulai.classList.remove('sembunyi');
        lanjutkanJelajahBeranda();
    });

    inisialisasiJelajahBeranda({
        onBukaSejarahFilter: (filter) => bukaSejarah(filter),
        onMulaiAR: () => tombolMulai.click(),
    });

    if (tombolTutupError) {
        tombolTutupError.addEventListener('click', tutupModalError);
    }

    if (modalError) {
        modalError.addEventListener('click', (e) => {
            if (e.target === modalError) {
                tutupModalError();
            }
        });
    }

    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (modalError && !modalError.classList.contains('sembunyi')) {
            tutupModalError();
        }
    });
}
