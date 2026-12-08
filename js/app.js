/**
 * Main application entry point.
 */

import { simpanDanPindahFokusModal, kembalikanFokusModal } from './modalAkses.js';
import { inisialisasiAudio, muatAudio, mainkanAudio } from './mesinAudio.js';
import { inisialisasiPelacak, hentikanPelacak, kirimFrameVideoKePekerja, isPelacakSibuk } from './pelacakTangan.js?v=ios2';
import { inisialisasiNavigasi } from './navigasiUtama.js';
import { deteksiDwell, resetEMA } from './logikaHitbox.js';
import { mulaiKamera, hentikanKamera, inisialisasiMindAR, bersihkanMindAR, jedaMindAR, lanjutkanMindAR } from './mesinMindAR.js';
import {
    muatDataLagu,
    getDaftarLagu,
    mulaiLagu,
    ulangLagu,
    perbaruiTampilanLagu,
    keluarLagu,
    getTargetNadaAktif,
    getIdNadaTerkunci,
    evaluasiPukulanLagu,
    isLaguAktif,
    getLaguAktif,
    ekstrakSimbolNada,
    formatLabelKepatihan
} from './modeLagu.js';

let daftarRiak = []; // Array untuk menampung efek riak air (visual feedback)
let daftarKilau = []; // Array efek sorot kilau pada bilah/pencon yang dipukul
let daftarPartikelNada = []; // Array notasi melayang saat nada berbunyi
let timerPukul = null;

const teksStatus = document.getElementById('teks-status');
const videoKamera = document.getElementById('videoKamera');
const canvasUI = document.getElementById('canvasUI');
const konteksUI = canvasUI.getContext('2d');
const overlayInstrumen = document.getElementById('overlay-instrumen');

// Elemen Modal Laras
const modalPilihLaras = document.getElementById('modal-pilih-laras');
const tombolPilihLaras = document.querySelectorAll('.tombol-pilih-laras');

let arBerjalan = false;
let daftarTangan = [];
let pelacakGagal = false;
let pesanErrorPelacak = '';
let idRenderLoop = null;
let waktuVideoTerakhir = -1;
let canvasSudahBersih = true;

// State Instrumen
let dataSemuaInstrumen = [];
let dataInstrumenAktif = null;
let konfigurasiLarasAktif = null;
let larasAktifKode = null;
let markerAktifIndex = -1;

// State Rendering
const gambarInstrumen = new Image();
let gambarSiap = false;

let posisiInstrumen2D = { x: 0, y: 0, w: 0, h: 0 };

// Elemen HUD & Indikator Status
const indikatorKartu = document.getElementById('indikator-kartu');
const indikatorTangan = document.getElementById('indikator-tangan');
const labelStatusKartu = document.getElementById('label-status-kartu');
const labelStatusTangan = document.getElementById('label-status-tangan');
const peringatanPelacak = document.getElementById('peringatan-pelacak');
let statusKartuTerakhir = null;
let statusTanganTerakhir = null;

const TITIK_STATUS = 'w-2.5 h-2.5 rounded-full shrink-0';

/**
 * Status kamera, kartu, dan tangan selalu punya label teks di samping titik
 * warnanya. Warna sendiri bukan informasi (DESIGN.md bagian 8).
 */
function perbaruiIndikatorHUD() {
    const statusKartu = dataInstrumenAktif ? 'aktif' : 'mencari';
    if (indikatorKartu && statusKartu !== statusKartuTerakhir) {
        statusKartuTerakhir = statusKartu;
        const aktif = statusKartu === 'aktif';
        indikatorKartu.className = `${TITIK_STATUS} ${aktif ? 'bg-slendro-700' : 'bg-kuningan-500'}`;
        if (labelStatusKartu) {
            labelStatusKartu.textContent = aktif ? 'Kartu aktif' : 'Mencari kartu';
        }
    }

    const statusTangan = pelacakGagal ? 'gagal' : (daftarTangan && daftarTangan.length > 0 ? 'terdeteksi' : 'kosong');
    if (indikatorTangan && statusTangan !== statusTanganTerakhir) {
        statusTanganTerakhir = statusTangan;
        if (statusTangan === 'gagal') {
            indikatorTangan.className = `${TITIK_STATUS} bg-pelog-700`;
            if (labelStatusTangan) labelStatusTangan.textContent = 'Pelacak gagal';
        } else if (statusTangan === 'terdeteksi') {
            indikatorTangan.className = `${TITIK_STATUS} bg-slendro-700`;
            if (labelStatusTangan) labelStatusTangan.textContent = 'Tangan terbaca';
        } else {
            indikatorTangan.className = `${TITIK_STATUS} bg-pasir-400`;
            if (labelStatusTangan) labelStatusTangan.textContent = 'Tangan dicari';
        }
    }

    if (peringatanPelacak) {
        if (pelacakGagal) {
            peringatanPelacak.textContent = `Pelacak tangan gagal dimuat${pesanErrorPelacak ? ` (${pesanErrorPelacak})` : ''}. Periksa koneksi lalu muat ulang halaman.`;
        }
        peringatanPelacak.classList.toggle('hidden', !pelacakGagal);
    }
}

function hitungPosisiInstrumen() {
    if (!gambarSiap) return;
    const lebarAsli = gambarInstrumen.naturalWidth || gambarInstrumen.width || 1350;
    const tinggiAsli = gambarInstrumen.naturalHeight || gambarInstrumen.height || 1080;
    if (!lebarAsli || !tinggiAsli) return;

    // Sesuaikan ukuran: 95% untuk mobile (layar sempit/portrait), 75% untuk desktop (layar lebar),
    // sekaligus dibatasi agar nyaman dimainkan di area meja (tabletop) tanpa menutupi wajah
    const isMobile = window.innerWidth < 768 || window.innerHeight > window.innerWidth;
    const persentaseLebar = isMobile ? 0.95 : 0.76;
    const skalaLebar = (window.innerWidth * persentaseLebar) / lebarAsli;
    const skalaTinggi = (window.innerHeight * 0.74) / tinggiAsli;
    const skala = Math.min(skalaLebar, skalaTinggi, 1.15);

    posisiInstrumen2D.w = lebarAsli * skala;
    posisiInstrumen2D.h = tinggiAsli * skala;
    posisiInstrumen2D.x = (window.innerWidth - posisiInstrumen2D.w) / 2;

    // Hitung titik tengah vertikal area nada agar duduk rapi di area bawah-tengah (tabletop)
    let minYNorm = 0.28;
    let maxYNorm = 0.74;
    if (konfigurasiLarasAktif && Array.isArray(konfigurasiLarasAktif.notes) && konfigurasiLarasAktif.notes.length > 0) {
        minYNorm = Math.min(...konfigurasiLarasAktif.notes.map(n => n.hitbox.yMin));
        maxYNorm = Math.max(...konfigurasiLarasAktif.notes.map(n => n.hitbox.yMax));
    }
    const centerYNorm = (minYNorm + maxYNorm) / 2;
    const targetCenterY = window.innerHeight * (isMobile ? 0.59 : 0.61);
    let y = targetCenterY - (centerYNorm * posisiInstrumen2D.h);

    const maxAllowedY = (window.innerHeight - 94) - (maxYNorm * posisiInstrumen2D.h);
    const minAllowedY = 92 - (minYNorm * posisiInstrumen2D.h);
    if (maxAllowedY >= minAllowedY) {
        y = Math.max(minAllowedY, Math.min(y, maxAllowedY));
    } else {
        y = (window.innerHeight - posisiInstrumen2D.h) / 2;
    }
    posisiInstrumen2D.y = y;

    if (overlayInstrumen) {
        overlayInstrumen.style.left = `${posisiInstrumen2D.x}px`;
        overlayInstrumen.style.top = `${posisiInstrumen2D.y}px`;
        overlayInstrumen.style.width = `${posisiInstrumen2D.w}px`;
        overlayInstrumen.style.height = `${posisiInstrumen2D.h}px`;
    }
}

function sesuaikanCanvas() {
    canvasUI.width = window.innerWidth;
    canvasUI.height = window.innerHeight;
    hitungPosisiInstrumen();
}
window.addEventListener('resize', sesuaikanCanvas);
window.addEventListener('orientationchange', sesuaikanCanvas);
sesuaikanCanvas();

// Elemen Modal Manual Instrumen & Switcher
const kotakPemandu = document.getElementById('kotak-pemandu');
const modalPilihInstrumen = document.getElementById('modal-pilih-instrumen');
const tombolTutupPilihInstrumen = document.getElementById('tombol-tutup-pilih-instrumen');
const tombolTutupModalLaras = document.getElementById('tombol-tutup-modal-laras');
const daftarTombolInstrumenManual = document.getElementById('daftar-tombol-instrumen-manual');
const tombolModeAuto = document.getElementById('tombol-mode-auto');
const tombolModeManual = document.getElementById('tombol-mode-manual');

// Elemen Dock Bawah & Mode Lagu
const panduanArPill = document.getElementById('panduan-ar-pill');
const dockInstrumenAktif = document.getElementById('dock-instrumen-aktif');
const namaInstrumenDock = document.getElementById('nama-instrumen-dock');
const tombolGantiLarasCepat = document.getElementById('tombol-ganti-laras-cepat');
const tombolBukaLagu = document.getElementById('tombol-buka-lagu');

const modalPilihLagu = document.getElementById('modal-pilih-lagu');
const tombolTutupPilihLagu = document.getElementById('tombol-tutup-pilih-lagu');
const daftarLaguModal = document.getElementById('daftar-lagu-modal');
const tombolMainBebas = document.getElementById('tombol-main-bebas');
const tombolFilterLagu = document.querySelectorAll('.filter-lagu-btn');
const tombolUlangLagu = document.getElementById('tombol-ulang-lagu');
const tombolKeluarLagu = document.getElementById('tombol-keluar-lagu');
const tombolMainLagi = document.getElementById('tombol-main-lagi');
const tombolLaguLain = document.getElementById('tombol-lagu-lain');
const infoInstrumenLaguEl = document.getElementById('info-instrumen-lagu');
const tombolGantiAlatDariLagu = document.getElementById('tombol-ganti-alat-dari-lagu');

let filterLaguAktif = 'semua';

function perbaruiDockInstrumen() {
    if (!panduanArPill || !dockInstrumenAktif) return;

    if (!dataInstrumenAktif || !konfigurasiLarasAktif) {
        panduanArPill.classList.remove('hidden');
        dockInstrumenAktif.classList.add('hidden');
        return;
    }

    panduanArPill.classList.add('hidden');
    dockInstrumenAktif.classList.remove('hidden');
    if (namaInstrumenDock) namaInstrumenDock.textContent = dataInstrumenAktif.nama;

    if (tombolGantiLarasCepat) {
        if (dataInstrumenAktif.tipe === 'multi-laras') {
            tombolGantiLarasCepat.classList.remove('hidden');
            const isPelog = larasAktifKode === 'pelog';
            const label = isPelog ? 'Pelog' : 'Slendro';
            tombolGantiLarasCepat.innerHTML = `
                <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4"></path>
                </svg>
                <span>Laras: ${label}</span>
            `;
            tombolGantiLarasCepat.className = isPelog
                ? 'min-h-[44px] px-3.5 py-2 rounded-kontrol text-xs md:text-sm font-bold transition-colors bg-pelog-100 hover:bg-pelog-50 text-pelog-800 flex items-center gap-1.5'
                : 'min-h-[44px] px-3.5 py-2 rounded-kontrol text-xs md:text-sm font-bold transition-colors bg-slendro-100 hover:bg-slendro-50 text-slendro-800 flex items-center gap-1.5';
        } else {
            tombolGantiLarasCepat.classList.add('hidden');
        }
    }
}

function renderDaftarLaguModal(filter = filterLaguAktif) {
    filterLaguAktif = filter;
    if (!daftarLaguModal) return;

    if (infoInstrumenLaguEl) {
        infoInstrumenLaguEl.textContent = dataInstrumenAktif ? dataInstrumenAktif.nama : 'Saron Barung';
    }

    tombolFilterLagu.forEach(btn => {
        const f = btn.getAttribute('data-filter-laras');
        const aktif = f === filter;
        btn.setAttribute('aria-pressed', aktif ? 'true' : 'false');
        const dasar = 'filter-lagu-btn min-h-[44px] px-3.5 py-2 rounded-kontrol text-sm font-bold transition-colors';
        if (f === 'semua') {
            btn.className = aktif
                ? `${dasar} bg-tinta text-gading`
                : `${dasar} bg-pasir-100 text-sogan-800 hover:bg-pasir-200`;
        } else if (f === 'pelog') {
            btn.className = aktif
                ? `${dasar} bg-pelog-700 text-gading shadow-duduk`
                : `${dasar} bg-pelog-100 text-pelog-800 hover:bg-pelog-50`;
        } else {
            btn.className = aktif
                ? `${dasar} bg-slendro-700 text-gading shadow-duduk`
                : `${dasar} bg-slendro-100 text-slendro-800 hover:bg-slendro-50`;
        }
    });

    const semuaLagu = getDaftarLagu();
    const laguTersaring = filter === 'semua' ? semuaLagu : semuaLagu.filter(l => l.laras === filter);
    const laguSekarang = getLaguAktif();

    daftarLaguModal.innerHTML = '';

    if (semuaLagu.length === 0) {
        const kotakError = document.createElement('div');
        kotakError.className = 'bg-pelog-50 border border-pelog-100 rounded-kartu p-5 text-center space-y-3';
        kotakError.innerHTML = `
            <p class="text-sm font-bold text-pelog-800">Daftar lagu gagal dimuat.</p>
            <button type="button" id="tombol-muat-ulang-lagu" class="min-h-[44px] px-4 py-2 rounded-kontrol bg-tembaga-700 hover:bg-tembaga-800 text-gading text-sm font-bold transition-colors">
                Muat ulang lagu
            </button>
        `;
        kotakError.querySelector('#tombol-muat-ulang-lagu').onclick = async () => {
            await muatDataLagu();
            renderDaftarLaguModal(filterLaguAktif);
        };
        daftarLaguModal.appendChild(kotakError);
        return;
    }

    if (laguTersaring.length === 0) {
        const kotakKosong = document.createElement('div');
        kotakKosong.className = 'bg-pasir-100 border border-pasir-300 rounded-kartu p-5 text-center space-y-3';
        kotakKosong.innerHTML = `
            <p class="text-sm font-bold text-sogan-800">Belum ada lagu untuk kategori ini.</p>
            <button type="button" id="tombol-tampilkan-semua-lagu" class="min-h-[44px] px-4 py-2 rounded-kontrol bg-tembaga-700 hover:bg-tembaga-800 text-gading text-sm font-bold transition-colors">
                Tampilkan semua
            </button>
        `;
        kotakKosong.querySelector('#tombol-tampilkan-semua-lagu').onclick = () => {
            renderDaftarLaguModal('semua');
        };
        daftarLaguModal.appendChild(kotakKosong);
        return;
    }

    laguTersaring.forEach(lagu => {
        const totalNada = lagu.frasa.reduce((s, f) => s + f.notasi.length, 0);
        const isPelog = lagu.laras === 'pelog';
        const sedangDipilih = laguSekarang && laguSekarang.id === lagu.id;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `w-full min-h-[64px] text-left p-4 rounded-kartu border-2 transition-colors flex items-center justify-between gap-3 shadow-duduk ${
            sedangDipilih
                ? 'bg-kuningan-100 border-kuningan-400'
                : 'bg-gading border-pasir-300 hover:border-kuningan-500'
        }`;

        btn.innerHTML = `
            <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-2 mb-1">
                    <span class="font-bold text-tinta text-sm md:text-base">${lagu.judul}</span>
                    <span class="px-2 py-0.5 rounded-full text-xs font-bold ${isPelog ? 'bg-pelog-100 text-pelog-800' : 'bg-slendro-100 text-slendro-800'}">${isPelog ? 'Pelog' : 'Slendro'}</span>
                    <span class="px-2 py-0.5 rounded-full text-xs font-bold bg-pasir-200 text-sogan-800">${lagu.tingkat}</span>
                </div>
                <p class="text-xs font-semibold text-sogan-700 truncate angka-tabular">${lagu.subjudul} - ${totalNada} nada</p>
            </div>
            <span class="shrink-0 w-10 h-10 rounded-kontrol bg-kuningan-400 text-tinta flex items-center justify-center" aria-hidden="true">
                <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z"></path>
                </svg>
            </span>
        `;

        btn.onclick = () => {
            tutupModalLagu();
            pilihDanMulaiLagu(lagu);
        };
        daftarLaguModal.appendChild(btn);
    });
}

function pilihDanMulaiLagu(lagu) {
    if (!lagu) return;

    // Pertahankan alat musik yang sedang dipakai user (bisa dimainkan di SEMUA 8 alat musik)
    if (!dataInstrumenAktif) {
        const defaultInst = dataSemuaInstrumen.find(i => i.id === 'saron-barung') || dataSemuaInstrumen[0];
        if (defaultInst) {
            const larasTarget = defaultInst.tipe === 'multi-laras' ? lagu.laras : 'default';
            aktifkanInstrumen(defaultInst, larasTarget);
        }
    } else if (dataInstrumenAktif.tipe === 'multi-laras' && larasAktifKode !== lagu.laras && dataInstrumenAktif.laras[lagu.laras]) {
        aktifkanInstrumen(dataInstrumenAktif, lagu.laras);
    }

    mulaiLagu(lagu, konfigurasiLarasAktif);
}

async function bukaModalLagu() {
    await muatDataLagu();
    jedaMindAR();
    renderDaftarLaguModal(filterLaguAktif);
    if (modalPilihLagu) {
        modalPilihLagu.classList.remove('sembunyi');
        simpanDanPindahFokusModal(modalPilihLagu);
    }
}

function tutupModalLagu() {
    if (modalPilihLagu && !modalPilihLagu.classList.contains('sembunyi')) {
        modalPilihLagu.classList.add('sembunyi');
        kembalikanFokusModal(modalPilihLagu);
    }
}

if (tombolBukaLagu) tombolBukaLagu.onclick = bukaModalLagu;
if (tombolLaguLain) tombolLaguLain.onclick = bukaModalLagu;
if (tombolTutupPilihLagu) tombolTutupPilihLagu.onclick = tutupModalLagu;
if (tombolGantiAlatDariLagu) {
    tombolGantiAlatDariLagu.onclick = () => {
        tutupModalLagu();
        aturModeAR('manual');
    };
}
if (modalPilihLagu) {
    modalPilihLagu.addEventListener('click', (e) => {
        if (e.target === modalPilihLagu) tutupModalLagu();
    });
}
if (tombolMainBebas) {
    tombolMainBebas.onclick = () => {
        keluarLagu();
        tutupModalLagu();
    };
}
tombolFilterLagu.forEach(btn => {
    btn.onclick = () => renderDaftarLaguModal(btn.getAttribute('data-filter-laras'));
});
if (tombolUlangLagu) tombolUlangLagu.onclick = () => ulangLagu(konfigurasiLarasAktif);
if (tombolMainLagi) tombolMainLagi.onclick = () => ulangLagu(konfigurasiLarasAktif);
if (tombolKeluarLagu) tombolKeluarLagu.onclick = keluarLagu;

if (tombolGantiLarasCepat) {
    tombolGantiLarasCepat.onclick = () => {
        if (!dataInstrumenAktif || dataInstrumenAktif.tipe !== 'multi-laras') return;
        const larasBaru = larasAktifKode === 'pelog' ? 'slendro' : 'pelog';
        aktifkanInstrumen(dataInstrumenAktif, larasBaru);
    };
}

let modeAktif = 'auto'; // 'auto' | 'manual'

const KELAS_MODE_AKTIF = 'min-h-[44px] px-3.5 py-2 rounded-[8px] text-xs md:text-sm font-bold transition-colors bg-tembaga-800 text-gading';
const KELAS_MODE_PASIF = 'min-h-[44px] px-3.5 py-2 rounded-[8px] text-xs md:text-sm font-bold transition-colors text-tinta hover:bg-tembaga-100';

function tutupModalLarasDanLanjutkan() {
    if (modalPilihLaras && !modalPilihLaras.classList.contains('sembunyi')) {
        modalPilihLaras.classList.add('sembunyi');
        kembalikanFokusModal(modalPilihLaras);
    }
    if (modeAktif === 'auto' && !dataInstrumenAktif && arBerjalan) {
        markerAktifIndex = -1;
        lanjutkanMindAR();
    }
}

function tutupModalInstrumen() {
    if (modalPilihInstrumen && !modalPilihInstrumen.classList.contains('sembunyi')) {
        modalPilihInstrumen.classList.add('sembunyi');
        kembalikanFokusModal(modalPilihInstrumen);
    }
}

if (tombolTutupModalLaras) {
    tombolTutupModalLaras.onclick = tutupModalLarasDanLanjutkan;
}

if (modalPilihLaras) {
    modalPilihLaras.addEventListener('click', (e) => {
        if (e.target === modalPilihLaras) {
            tutupModalLarasDanLanjutkan();
        }
    });
}

if (modalPilihInstrumen) {
    modalPilihInstrumen.addEventListener('click', (e) => {
        if (e.target === modalPilihInstrumen) {
            tutupModalInstrumen();
        }
    });
}

document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (modalPilihLagu && !modalPilihLagu.classList.contains('sembunyi')) {
        tutupModalLagu();
    }
    if (modalPilihLaras && !modalPilihLaras.classList.contains('sembunyi')) {
        tutupModalLarasDanLanjutkan();
    }
    if (modalPilihInstrumen && !modalPilihInstrumen.classList.contains('sembunyi')) {
        tutupModalInstrumen();
    }
});

function bukaModalManual() {
    if (!daftarTombolInstrumenManual || !modalPilihInstrumen) return;
    daftarTombolInstrumenManual.innerHTML = '';

    if (!dataSemuaInstrumen || dataSemuaInstrumen.length === 0) {
        const kotakError = document.createElement('div');
        kotakError.className = 'col-span-full bg-pelog-50 border border-pelog-100 rounded-kartu p-6 text-center space-y-3';
        kotakError.innerHTML = `
            <p class="text-sm font-bold text-pelog-800">Daftar alat musik gagal dimuat.</p>
            <button type="button" id="tombol-muat-ulang-instrumen" class="min-h-[44px] px-4 py-2 rounded-kontrol bg-tembaga-700 hover:bg-tembaga-800 text-gading text-sm font-bold transition-colors">
                Coba muat ulang
            </button>
        `;
        kotakError.querySelector('#tombol-muat-ulang-instrumen').onclick = async () => {
            try {
                await muatDataInstrumen();
                bukaModalManual();
            } catch (e) {
                console.error(e);
            }
        };
        daftarTombolInstrumenManual.appendChild(kotakError);
        modalPilihInstrumen.classList.remove('sembunyi');
        simpanDanPindahFokusModal(modalPilihInstrumen);
        return;
    }

    dataSemuaInstrumen.forEach(instrumen => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = "bg-gading rounded-kartu overflow-hidden shadow-duduk border-2 border-pasir-300 hover:border-kuningan-500 transition-colors group flex flex-col cursor-pointer text-left p-0 w-full";
        
        const namaFileGambar = instrumen.id.replace(/-/g, '_');
        const svgPreview = instrumen.laras?.pelog?.imageSrc || instrumen.laras?.slendro?.imageSrc || instrumen.laras?.default?.imageSrc;
        const thumbWebp = `./aset/gambar/kartu/card_${namaFileGambar}.webp`;
        const srcUtama = svgPreview || thumbWebp;
        
        btn.innerHTML = `
            <div class="w-full aspect-[5/4] bg-pasir-100 motif-kawung-tipis overflow-hidden relative flex items-center justify-center p-3 border-b border-pasir-300">
                <img src="${srcUtama}" onerror="this.onerror=null; this.src='${thumbWebp}';" class="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200" alt="" aria-hidden="true">
            </div>
            <div class="p-3 bg-gading flex justify-center items-center flex-1 w-full">
                <span class="font-display font-semibold text-tinta text-xs md:text-sm text-center group-hover:text-tembaga-700 transition-colors leading-tight">${instrumen.nama}</span>
            </div>
        `;
        btn.onclick = () => {
            tutupModalInstrumen();
            const panduanEl = document.getElementById('panduan-ar');
            if (panduanEl) panduanEl.textContent = `Aktif: ${instrumen.nama}`;
            tampilkanModalLaras(instrumen);
        };
        daftarTombolInstrumenManual.appendChild(btn);
    });
    
    modalPilihInstrumen.classList.remove('sembunyi');
    simpanDanPindahFokusModal(modalPilihInstrumen);
}

function aturModeAR(mode) {
    modeAktif = mode;
    if (mode === 'auto') {
        if (tombolModeAuto) {
            tombolModeAuto.className = KELAS_MODE_AKTIF;
            tombolModeAuto.setAttribute('aria-pressed', 'true');
        }
        if (tombolModeManual) {
            tombolModeManual.className = KELAS_MODE_PASIF;
            tombolModeManual.setAttribute('aria-pressed', 'false');
        }
        
        dataInstrumenAktif = null;
        konfigurasiLarasAktif = null;
        larasAktifKode = null;
        markerAktifIndex = -1;
        gambarSiap = false;
        keluarLagu();
        if (overlayInstrumen) overlayInstrumen.classList.add('sembunyi');
        
        if (kotakPemandu) {
            kotakPemandu.classList.remove('sembunyi');
        }
        const panduanEl = document.getElementById('panduan-ar');
        if (panduanEl) {
            panduanEl.textContent = "Mencari kartu target...";
        }
        perbaruiDockInstrumen();
        perbaruiIndikatorHUD();
        if (arBerjalan) {
            lanjutkanMindAR();
        }
    } else {
        if (tombolModeManual) {
            tombolModeManual.className = KELAS_MODE_AKTIF;
            tombolModeManual.setAttribute('aria-pressed', 'true');
        }
        if (tombolModeAuto) {
            tombolModeAuto.className = KELAS_MODE_PASIF;
            tombolModeAuto.setAttribute('aria-pressed', 'false');
        }
        
        if (kotakPemandu) kotakPemandu.classList.add('sembunyi');
        jedaMindAR();
        perbaruiIndikatorHUD();
        bukaModalManual();
    }
}

if (tombolModeAuto) tombolModeAuto.onclick = () => aturModeAR('auto');
if (tombolModeManual) tombolModeManual.onclick = () => aturModeAR('manual');
if (tombolTutupPilihInstrumen) {
    tombolTutupPilihInstrumen.onclick = tutupModalInstrumen;
}

function resetStateAR() {
    dataInstrumenAktif = null;
    konfigurasiLarasAktif = null;
    larasAktifKode = null;
    markerAktifIndex = -1;
    gambarSiap = false;
    keluarLagu();
    
    if (overlayInstrumen) {
        overlayInstrumen.src = '';
        overlayInstrumen.classList.add('sembunyi');
    }
    if (kotakPemandu) {
        kotakPemandu.classList.remove('sembunyi');
    }
    if (modalPilihLaras) modalPilihLaras.classList.add('sembunyi');
    if (modalPilihInstrumen) modalPilihInstrumen.classList.add('sembunyi');
    if (modalPilihLagu) modalPilihLagu.classList.add('sembunyi');
    
    aturModeAR('auto');
}

async function muatDataInstrumen() {
    try {
        const res = await fetch('./data/instrumen.json');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        dataSemuaInstrumen = await res.json();
    } catch (e) {
        console.error("Gagal memuat data instrumen:", e);
        throw new Error('INSTRUMEN_LOAD_FAILED');
    }
}

function tampilkanModalLaras(instrumen) {
    if (instrumen.tipe === "single") {
        aktifkanInstrumen(instrumen, "default");
        return;
    }

    jedaMindAR();
    modalPilihLaras.classList.remove('sembunyi');
    simpanDanPindahFokusModal(modalPilihLaras);
    
    tombolPilihLaras.forEach(btn => {
        btn.onclick = () => {
            const pilihan = btn.getAttribute('data-laras');
            modalPilihLaras.classList.add('sembunyi');
            kembalikanFokusModal(modalPilihLaras);
            aktifkanInstrumen(instrumen, pilihan);
        };
    });
}

function aktifkanInstrumen(instrumen, laras) {
    dataInstrumenAktif = instrumen;
    larasAktifKode = laras;
    konfigurasiLarasAktif = instrumen.laras[laras];
    
    // Jika sedang memainkan lagu, sesuaikan tampilan notasi lagu dengan alat musik baru
    if (isLaguAktif()) {
        perbaruiTampilanLagu(konfigurasiLarasAktif);
    }

    // Jeda MindAR saat instrumen sudah aktif agar 100% CPU/GPU fokus ke pelacakan tangan & audio
    jedaMindAR();

    // Sembunyikan bingkai pemandu ketika instrumen sudah terpilih/aktif
    if (kotakPemandu) kotakPemandu.classList.add('sembunyi');
    perbaruiDockInstrumen();
    perbaruiIndikatorHUD();
    
    // Preload Audio di Latar Belakang
    if (konfigurasiLarasAktif && konfigurasiLarasAktif.notes) {
        konfigurasiLarasAktif.notes.forEach(nada => {
            const audioUrl = konfigurasiLarasAktif.audioPath + nada.file;
            // muatAudio menyimpan otomatis ke bufferCache
            muatAudio(audioUrl).catch(e => console.warn("Gagal preload audio:", e));
        });
    }
    
    // Muat gambar instrumen sesuai laras dan tampilkan via GPU-composited <img> overlay
    gambarSiap = false;
    if (overlayInstrumen) {
        overlayInstrumen.classList.add('sembunyi');
        overlayInstrumen.classList.remove('anim-instrumen-pop');
    }
    gambarInstrumen.src = konfigurasiLarasAktif.imageSrc;
    gambarInstrumen.onload = () => {
        gambarSiap = true;
        if (overlayInstrumen) {
            overlayInstrumen.src = gambarInstrumen.src;
            hitungPosisiInstrumen();
            overlayInstrumen.classList.remove('sembunyi');
            void overlayInstrumen.offsetWidth;
            overlayInstrumen.classList.add('anim-instrumen-pop');
        } else {
            hitungPosisiInstrumen();
        }
    };
    
    console.log(`Instrumen aktif: ${instrumen.nama} (Laras: ${laras})`);
}

// Callback dari MindAR
function saatMarkerDitemukan(index) {
    if (modeAktif === 'manual') return; // Abaikan deteksi jika sedang mode manual
    if (markerAktifIndex === index) return;
    
    markerAktifIndex = index;
    const instrumen = dataSemuaInstrumen.find(i => i.markerIndex === index);
    
    if (instrumen) {
        document.getElementById('panduan-ar').textContent = `Ditemukan: ${instrumen.nama}`;
        tampilkanModalLaras(instrumen);
    }
}

function saatMarkerHilang(index) {
    if (modeAktif === 'manual') return;
    if (markerAktifIndex === index) {
        markerAktifIndex = -1;
        document.getElementById('panduan-ar').textContent = "Mencari kartu target...";
        perbaruiIndikatorHUD();
    }
}

function saatMatrixUpdate(index, matrix) {
    // Disimpan sebagai hook MindAR; proyeksi 2D ditempatkan di area meja untuk kenyamanan bermain
}



// Referensi sambungan tulang tangan
const KONEKSI_TULANG = [
    [0, 1], [1, 2], [2, 3], [3, 4], // Jempol
    [0, 5], [5, 6], [6, 7], [7, 8], // Telunjuk
    [5, 9], [9, 10], [10, 11], [11, 12], // Tengah
    [9, 13], [13, 14], [14, 15], [15, 16], // Manis
    [13, 17], [0, 17], [17, 18], [18, 19], [19, 20] // Kelingking & Dasar
];

function hitboxKeCanvas(hitbox) {
    const xMin = posisiInstrumen2D.x + ((1 - hitbox.xMax) * posisiInstrumen2D.w);
    const xMax = posisiInstrumen2D.x + ((1 - hitbox.xMin) * posisiInstrumen2D.w);
    const yMin = posisiInstrumen2D.y + (hitbox.yMin * posisiInstrumen2D.h);
    const yMax = posisiInstrumen2D.y + (hitbox.yMax * posisiInstrumen2D.h);
    return {
        xMin,
        xMax,
        yMin,
        yMax,
        cx: (xMin + xMax) / 2,
        cy: (yMin + yMax) / 2,
        w: xMax - xMin,
        h: yMax - yMin
    };
}

function renderUIAR(now = performance.now()) {
    const larasModalTertutup = modalPilihLaras.classList.contains('sembunyi');
    const laguModalTertutup = !modalPilihLagu || modalPilihLagu.classList.contains('sembunyi');
    const interaksiAktif = Boolean(gambarSiap && dataInstrumenAktif && konfigurasiLarasAktif && larasModalTertutup && laguModalTertutup);

    // 0. Sorotan Target Lagu (Wait Mode Beacon + Panah Pemandu)
    if (interaksiAktif) {
        const targetLagu = getTargetNadaAktif(konfigurasiLarasAktif);
        if (targetLagu && targetLagu.noteObj) {
            const box = hitboxKeCanvas(targetLagu.noteObj.hitbox);
            const pulse = 0.5 + 0.5 * Math.sin(now / 170);
            const pad = 6 + pulse * 6;
            const rx = Math.max(24, box.w / 2 + pad);
            const ry = Math.max(24, box.h / 2 + pad);

            konteksUI.save();
            konteksUI.beginPath();
            if (box.h > box.w * 1.6) {
                konteksUI.roundRect(box.xMin - pad * 0.6, box.yMin - pad * 0.4, box.w + pad * 1.2, box.h + pad * 0.8, 14);
            } else {
                konteksUI.ellipse(box.cx, box.cy, rx, ry, 0, 0, Math.PI * 2);
            }
            konteksUI.fillStyle = `rgba(242, 180, 55, ${0.18 + pulse * 0.16})`;
            konteksUI.fill();
            konteksUI.lineWidth = 4;
            konteksUI.strokeStyle = `rgba(255, 233, 168, ${0.75 + pulse * 0.25})`;
            konteksUI.stroke();

            // Panah pemandu memantul tepat di atas nada target
            const bounceY = Math.sin(now / 160) * 6;
            const arrowTop = box.yMin - 34 + bounceY;
            konteksUI.beginPath();
            konteksUI.moveTo(box.cx, arrowTop + 20);
            konteksUI.lineTo(box.cx - 12, arrowTop);
            konteksUI.lineTo(box.cx + 12, arrowTop);
            konteksUI.closePath();
            konteksUI.fillStyle = '#F2B437';
            konteksUI.fill();
            konteksUI.lineWidth = 2.5;
            konteksUI.strokeStyle = '#FFFDF8';
            konteksUI.stroke();
            konteksUI.restore();
        }
    }

    // 1. Update & Gambar efek riak air (Ripples)
    for (let i = daftarRiak.length - 1; i >= 0; i--) {
        const riak = daftarRiak[i];
        riak.radius += riak.kecepatan;
        riak.opacity -= 0.035;

        if (riak.opacity <= 0) {
            daftarRiak.splice(i, 1);
            continue;
        }

        konteksUI.beginPath();
        konteksUI.arc(riak.x, riak.y, riak.radius, 0, 2 * Math.PI);
        konteksUI.fillStyle = `rgba(242, 180, 55, ${riak.opacity * 0.25})`;
        konteksUI.fill();
        konteksUI.lineWidth = 3.5;
        konteksUI.strokeStyle = `rgba(255, 253, 248, ${riak.opacity})`;
        konteksUI.stroke();
    }

    // 1b. Update & Gambar efek kilau pukulan pada pencon/bilah
    for (let i = daftarKilau.length - 1; i >= 0; i--) {
        const k = daftarKilau[i];
        k.opacity -= 0.055;
        k.scale += 0.03;
        if (k.opacity <= 0) {
            daftarKilau.splice(i, 1);
            continue;
        }
        konteksUI.beginPath();
        konteksUI.ellipse(k.cx, k.cy, k.rx * k.scale, k.ry * k.scale, 0, 0, Math.PI * 2);
        konteksUI.fillStyle = k.warna;
        konteksUI.globalAlpha = k.opacity * 0.45;
        konteksUI.fill();
        konteksUI.lineWidth = 3;
        konteksUI.strokeStyle = '#FFFDF8';
        konteksUI.globalAlpha = k.opacity;
        konteksUI.stroke();
        konteksUI.globalAlpha = 1;
    }

    // 1c. Update & Gambar partikel notasi melayang (un-mirrored agar angka terbaca normal)
    for (let i = daftarPartikelNada.length - 1; i >= 0; i--) {
        const p = daftarPartikelNada[i];
        p.y -= p.vy;
        p.opacity -= 0.025;
        if (p.opacity <= 0) {
            daftarPartikelNada.splice(i, 1);
            continue;
        }
        konteksUI.save();
        konteksUI.translate(p.x, p.y);
        konteksUI.scale(-1, 1);
        konteksUI.globalAlpha = p.opacity;
        konteksUI.font = '800 22px Quicksand, sans-serif';
        konteksUI.textAlign = 'center';
        konteksUI.lineWidth = 4;
        konteksUI.strokeStyle = 'rgba(44, 26, 18, 0.88)';
        konteksUI.strokeText(p.teks, 0, 0);
        konteksUI.fillStyle = p.warna;
        konteksUI.fillText(p.teks, 0, 0);
        konteksUI.restore();
    }

    // 2. Gambar Tangan & Hitbox Deteksi
    if (!daftarTangan || daftarTangan.length === 0) {
        resetEMA();
        return;
    }

    const isMobile = window.innerWidth < 768;
    const radiusSendi = isMobile ? 1.5 : 2;
    const radiusUtama = isMobile ? 7 : 9;

    for (let i = 0; i < daftarTangan.length; i++) {
        const titikTangan = daftarTangan[i];

        // Batch seluruh garis tulang ke satu stroke() per tangan
        konteksUI.beginPath();
        for (const [awal, akhir] of KONEKSI_TULANG) {
            konteksUI.moveTo(titikTangan[awal].x * canvasUI.width, titikTangan[awal].y * canvasUI.height);
            konteksUI.lineTo(titikTangan[akhir].x * canvasUI.width, titikTangan[akhir].y * canvasUI.height);
        }
        konteksUI.strokeStyle = "rgba(255, 255, 255, 0.45)";
        konteksUI.lineWidth = 2;
        konteksUI.stroke();

        // Batch seluruh sendi kecuali ujung telunjuk (8)
        konteksUI.beginPath();
        for (let j = 0; j < titikTangan.length; j++) {
            if (j === 8) continue;
            const x = titikTangan[j].x * canvasUI.width;
            const y = titikTangan[j].y * canvasUI.height;
            konteksUI.moveTo(x + radiusSendi, y);
            konteksUI.arc(x, y, radiusSendi, 0, 2 * Math.PI);
        }
        konteksUI.fillStyle = "rgba(255, 255, 255, 0.55)";
        konteksUI.fill();

        const ujungTelunjuk = titikTangan[8];

        if (ujungTelunjuk) {
            const x8 = ujungTelunjuk.x * canvasUI.width;
            const y8 = ujungTelunjuk.y * canvasUI.height;

            // Deteksi Quick Dwell (Tunjuk & Tahan ~0.5 detik) murni berbasis kamera
            const idNadaTerkunci = interaksiAktif ? getIdNadaTerkunci(konfigurasiLarasAktif) : null;
            const hasilDwell = deteksiDwell(
                i,
                { x: x8, y: y8 },
                interaksiAktif ? konfigurasiLarasAktif.notes : null,
                posisiInstrumen2D,
                async (idNada, koorTap) => {
                    const evalLagu = evaluasiPukulanLagu(idNada, konfigurasiLarasAktif);
                    const salahLagu = evalLagu.aktif && !evalLagu.benar;
                    const bolehBunyi = !isLaguAktif() || (evalLagu.aktif && evalLagu.benar);
                    const objNada = konfigurasiLarasAktif.notes.find(n => n.id === idNada);

                    // Tambahkan riak, kilau hitbox, & partikel notasi melayang
                    daftarRiak.push({ x: koorTap.x, y: koorTap.y, radius: 10, opacity: 1.0, kecepatan: 5 });

                    if (objNada) {
                        const box = hitboxKeCanvas(objNada.hitbox);
                        daftarKilau.push({
                            cx: box.cx,
                            cy: box.cy,
                            rx: Math.max(22, box.w / 2 + 4),
                            ry: Math.max(22, box.h / 2 + 4),
                            scale: 1,
                            opacity: 1,
                            warna: salahLagu ? '#D9315C' : '#F2B437'
                        });
                    }

                    const labelNada = formatLabelKepatihan(ekstrakSimbolNada(idNada));
                    daftarPartikelNada.push({
                        x: koorTap.x,
                        y: koorTap.y - 12,
                        teks: `♪ ${labelNada}`,
                        opacity: 1,
                        vy: 1.7,
                        warna: salahLagu ? '#FFC2D1' : '#FFF6D9'
                    });

                    // Efek getar mikro pada overlay instrumen (hanya saat nada berbunyi)
                    if (overlayInstrumen && bolehBunyi) {
                        overlayInstrumen.classList.add('instrumen-pukul');
                        if (timerPukul) clearTimeout(timerPukul);
                        timerPukul = setTimeout(() => {
                            overlayInstrumen.classList.remove('instrumen-pukul');
                        }, 85);
                    }

                    // Mainkan Audio Tanpa Latensi (pada Mode Lagu, hanya nada target yang berbunyi)
                    if (objNada && bolehBunyi) {
                        const url = konfigurasiLarasAktif.audioPath + objNada.file;
                        const buffer = await muatAudio(url);
                        if (buffer) {
                            mainkanAudio(buffer);
                        }
                    }
                },
                { idNadaTerkunci }
            );

            const progres = hasilDwell ? hasilDwell.progres : 0;
            const baruBerbunyi = Boolean(hasilDwell && hasilDwell.baruBerbunyi);

            // Hover / Aim Ring + pengisian halus saat jari menahan di atas nada (sembunyikan jika terkunci)
            if (interaksiAktif && hasilDwell && hasilDwell.nadaHover && !hasilDwell.terkunci) {
                const box = hitboxKeCanvas(hasilDwell.nadaHover.hitbox);
                konteksUI.save();
                konteksUI.beginPath();
                konteksUI.ellipse(box.cx, box.cy, Math.max(20, box.w / 2 + 4), Math.max(20, box.h / 2 + 4), 0, 0, Math.PI * 2);
                if (progres > 0.05) {
                    konteksUI.fillStyle = `rgba(242, 180, 55, ${(progres * 0.25).toFixed(3)})`;
                    konteksUI.fill();
                }
                if (!baruBerbunyi) {
                    konteksUI.setLineDash([6, 4]);
                }
                konteksUI.strokeStyle = baruBerbunyi ? '#F2B437' : 'rgba(255, 253, 248, 0.88)';
                konteksUI.lineWidth = baruBerbunyi ? 3.5 : 2.5;
                konteksUI.stroke();
                konteksUI.restore();
            }

            // Kursor Tabuh pada ujung telunjuk (8) + lingkaran progres dwell
            konteksUI.beginPath();
            konteksUI.arc(x8, y8, baruBerbunyi ? radiusUtama + 9 : radiusUtama + 5, 0, 2 * Math.PI);
            konteksUI.fillStyle = baruBerbunyi ? 'rgba(242, 180, 55, 0.50)' : 'rgba(242, 180, 55, 0.28)';
            konteksUI.fill();

            // Cincin progres dwell: motif cakram pencon, dipakai sebagai keadaan
            if (progres > 0.02) {
                konteksUI.beginPath();
                konteksUI.arc(x8, y8, radiusUtama + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progres);
                konteksUI.strokeStyle = '#F2B437';
                konteksUI.lineWidth = 3.5;
                konteksUI.stroke();
            }

            konteksUI.beginPath();
            konteksUI.arc(x8, y8, radiusUtama, 0, 2 * Math.PI);
            konteksUI.fillStyle = baruBerbunyi ? '#FFF6D9' : '#F2B437';
            konteksUI.fill();
            konteksUI.lineWidth = 2.5;
            konteksUI.strokeStyle = '#FFFDF8';
            konteksUI.stroke();
        }
    }
}

function jalankanRenderLoop(now = performance.now()) {
    if (!arBerjalan) return;

    const adaTargetLagu = Boolean(
        gambarSiap &&
        dataInstrumenAktif &&
        konfigurasiLarasAktif &&
        modalPilihLaras.classList.contains('sembunyi') &&
        (!modalPilihLagu || modalPilihLagu.classList.contains('sembunyi')) &&
        getTargetNadaAktif(konfigurasiLarasAktif)
    );
    const perluGambar = (daftarTangan && daftarTangan.length > 0) ||
        daftarRiak.length > 0 ||
        daftarKilau.length > 0 ||
        daftarPartikelNada.length > 0 ||
        adaTargetLagu;

    if (perluGambar) {
        konteksUI.clearRect(0, 0, canvasUI.width, canvasUI.height);
        renderUIAR(now);
        canvasSudahBersih = false;
    } else if (!canvasSudahBersih) {
        konteksUI.clearRect(0, 0, canvasUI.width, canvasUI.height);
        resetEMA();
        canvasSudahBersih = true;
    }
    
    if (videoKamera.readyState >= 2 && !isPelacakSibuk() && videoKamera.currentTime !== waktuVideoTerakhir) { 
        waktuVideoTerakhir = videoKamera.currentTime;
        kirimFrameVideoKePekerja(videoKamera, now);
    }
    
    idRenderLoop = requestAnimationFrame(jalankanRenderLoop);
}

export async function mulaiAR() {
    if (arBerjalan) return;

    resetStateAR();
    daftarTangan = [];
    daftarRiak = [];
    pelacakGagal = false;
    pesanErrorPelacak = '';
    perbaruiIndikatorHUD();

    try {
        await muatDataInstrumen();
        await inisialisasiAudio();

        teksStatus.textContent = "Mengakses Kamera...";
        await mulaiKamera();

        teksStatus.textContent = "Menginisialisasi Pelacak Marker...";
        await inisialisasiMindAR(
            './aset/marker/targets.mind',
            saatMarkerDitemukan,
            saatMarkerHilang,
            saatMatrixUpdate
        );

        teksStatus.textContent = "Menginisialisasi AI Pelacak Tangan...";
        const pelacakSiap = await new Promise((resolve) => {
            inisialisasiPelacak(
                (sukses, detailError) => {
                    pesanErrorPelacak = sukses ? '' : (detailError || '');
                    resolve(Boolean(sukses));
                },
                (hasilTangan) => {
                    daftarTangan = hasilTangan || [];
                    perbaruiIndikatorHUD();
                }
            );
        });
        pelacakGagal = !pelacakSiap;
        perbaruiIndikatorHUD();

        arBerjalan = true;
        jalankanRenderLoop();
    } catch (e) {
        console.error("Gagal memulai AR:", e);
        berhentiAR();
        throw e;
    }
}

export function berhentiAR() {
    arBerjalan = false;
    if (idRenderLoop) {
        cancelAnimationFrame(idRenderLoop);
        idRenderLoop = null;
    }

    hentikanPelacak();
    hentikanKamera();
    bersihkanMindAR();

    daftarTangan = [];
    daftarRiak = [];
    daftarKilau = [];
    daftarPartikelNada = [];
    if (timerPukul) {
        clearTimeout(timerPukul);
        timerPukul = null;
    }
    pelacakGagal = false;
    pesanErrorPelacak = '';
    waktuVideoTerakhir = -1;
    canvasSudahBersih = true;
    keluarLagu();
    resetEMA();
    resetStateAR();

    konteksUI.clearRect(0, 0, canvasUI.width, canvasUI.height);
}

// Mulai inisialisasi navigasi SPA
inisialisasiNavigasi();
