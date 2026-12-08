/**
 * Modul Mode Lagu Gamelan Jawa (Wait Mode / Panduan Langkah demi Langkah).
 * Memetakan notasi Kepatihan netral ke hitbox SEMUA instrumen gamelan aktif (8 instrumen).
 */

let daftarLagu = [];
let laguAktif = null;
let indeksFrasa = 0;
let indeksNada = 0;
let laguSelesai = false;
let konfigurasiLarasTerakhir = null;
let idNadaTerkunci = null;

const pitaLagu = document.getElementById('pita-lagu');
const judulLaguAktifEl = document.getElementById('judul-lagu-aktif');
const badgeLarasLaguEl = document.getElementById('badge-laras-lagu');
const progresLaguEl = document.getElementById('progres-lagu');
const barProgresLaguEl = document.getElementById('bar-progres-lagu');
const daftarChipNotasiEl = document.getElementById('daftar-chip-notasi');
const lirikFrasaAktifEl = document.getElementById('lirik-frasa-aktif');
const bannerSelesaiLaguEl = document.getElementById('banner-selesai-lagu');

export async function muatDataLagu() {
    if (daftarLagu.length > 0) return daftarLagu;
    try {
        const res = await fetch('./data/lagu.json');
        daftarLagu = await res.json();
    } catch (e) {
        console.error('Gagal memuat data lagu:', e);
        daftarLagu = [];
    }
    return daftarLagu;
}

export function getDaftarLagu() {
    return daftarLagu;
}

export function isLaguAktif() {
    return laguAktif !== null;
}

export function getLaguAktif() {
    return laguAktif;
}

/**
 * Mengekstrak token notasi Kepatihan dari ID nada pada instrumen.json.
 * Contoh: "bonang barung pelog .1" -> ".1", "Saron barung pelog 3" -> "3"
 */
export function ekstrakSimbolNada(noteId) {
    if (!noteId) return '';
    return noteId.trim().split(/\s+/).slice(-1)[0];
}

/**
 * Format simbol Kepatihan agar ramah dibaca anak (mis. ".1" -> "1̇", ".6" -> "6̣", "chees" -> "★").
 */
export function formatLabelKepatihan(simbol) {
    if (!simbol) return '';
    if (simbol === 'chees') return '★';
    if (simbol === 'kiri') return '2';
    if (simbol === '.6') return '6̣';
    if (simbol.startsWith('..')) return `${simbol.slice(2)}̈`;
    if (simbol.startsWith('.')) return `${simbol.slice(1)}̇`;
    return simbol;
}

function ekstrakDigitDasar(token) {
    if (!token) return '';
    if (token === 'kiri') return '2';
    return token.replace(/[().]/g, '');
}

/**
 * Mencari objek nada pada konfigurasiLaras yang paling cocok dengan simbol target.
 * Mendukung seluruh 8 instrumen (Saron, Bonang, Gong, Kenong, Kendang).
 * Urutan prioritas:
 * 1) Token persis sama (misal ".6" -> ".6", "3" -> "3")
 * 2) Kelas nada sama lintas oktaf/kurung (misal "1" -> ".1" / "(1)" / "kendang 1")
 * 3) Substitusi nada terdekat jika instrumen tidak punya bilah/pencon tsb (mis. "4"->"3", "7"->"6")
 * 4) Fallback aman ke nada pertama instrumen
 */
export function cariNadaCocok(notes, simbolTarget) {
    if (!Array.isArray(notes) || notes.length === 0 || !simbolTarget) return null;

    // 1. Exact match
    const exact = notes.find(n => ekstrakSimbolNada(n.id) === simbolTarget);
    if (exact) return exact;

    const digitDasar = ekstrakDigitDasar(simbolTarget);

    // 2. Base digit match (termasuk .1, (1), kendang 1..7, dll.)
    if (simbolTarget === '1') {
        const dot1 = notes.find(n => ekstrakSimbolNada(n.id) === '.1');
        if (dot1) return dot1;
    }
    if (simbolTarget === '.1') {
        const plain1 = notes.find(n => ekstrakSimbolNada(n.id) === '1');
        if (plain1) return plain1;
    }
    if (simbolTarget === '.6') {
        const plain6 = notes.find(n => ekstrakSimbolNada(n.id) === '6');
        if (plain6) return plain6;
    }

    const baseMatch = notes.find(n => ekstrakDigitDasar(ekstrakSimbolNada(n.id)) === digitDasar);
    if (baseMatch) return baseMatch;

    // 3. Nearest-note substitution untuk instrumen dengan jumlah pencon lebih sedikit (Gong/Kenong Pelog)
    const substitusi = {
        '4': ['3', '5', '2'],
        '7': ['6', '1', '5'],
        '2': ['3', '1'],
        '6': ['5', '7', '1'],
        '5': ['6', '3'],
        '3': ['2', '5'],
        '1': ['2', '6']
    };
    const kandidat = substitusi[digitDasar] || [];
    for (const alt of kandidat) {
        const found = notes.find(n => ekstrakDigitDasar(ekstrakSimbolNada(n.id)) === alt);
        if (found) return found;
    }

    // 4. Final fallback agar tidak pernah buntu
    return notes[0];
}

function hitungTotalNada(lagu) {
    return lagu.frasa.reduce((acc, f) => acc + f.notasi.length, 0);
}

function hitungNadaSelesai() {
    if (!laguAktif) return 0;
    if (laguSelesai) return hitungTotalNada(laguAktif);
    let total = 0;
    for (let i = 0; i < indeksFrasa; i++) {
        total += laguAktif.frasa[i].notasi.length;
    }
    return total + indeksNada;
}

function renderPitaLagu() {
    if (!pitaLagu) return;

    if (!laguAktif) {
        pitaLagu.classList.add('sembunyi');
        return;
    }

    pitaLagu.classList.remove('sembunyi');

    if (judulLaguAktifEl) judulLaguAktifEl.textContent = laguAktif.judul;
    if (badgeLarasLaguEl) {
        const isPelog = laguAktif.laras === 'pelog';
        badgeLarasLaguEl.textContent = isPelog ? 'Pelog' : 'Slendro';
        badgeLarasLaguEl.className = isPelog
            ? 'px-2.5 py-0.5 rounded-full text-xs font-bold bg-pelog-100 text-pelog-800 shrink-0'
            : 'px-2.5 py-0.5 rounded-full text-xs font-bold bg-slendro-100 text-slendro-800 shrink-0';
    }

    const total = hitungTotalNada(laguAktif);
    const selesaiCount = hitungNadaSelesai();
    const persen = total > 0 ? Math.round((selesaiCount / total) * 100) : 0;

    if (progresLaguEl) progresLaguEl.textContent = `${selesaiCount}/${total}`;
    if (barProgresLaguEl) barProgresLaguEl.style.width = `${persen}%`;

    if (laguSelesai) {
        if (daftarChipNotasiEl) daftarChipNotasiEl.classList.add('hidden');
        if (lirikFrasaAktifEl) lirikFrasaAktifEl.classList.add('hidden');
        if (bannerSelesaiLaguEl) bannerSelesaiLaguEl.classList.remove('hidden');
        return;
    }

    if (bannerSelesaiLaguEl) bannerSelesaiLaguEl.classList.add('hidden');
    if (daftarChipNotasiEl) daftarChipNotasiEl.classList.remove('hidden');
    if (lirikFrasaAktifEl) lirikFrasaAktifEl.classList.remove('hidden');

    const frasa = laguAktif.frasa[indeksFrasa];
    if (!frasa) return;

    if (lirikFrasaAktifEl) {
        lirikFrasaAktifEl.textContent = `"${frasa.lirik}"`;
    }

    if (daftarChipNotasiEl) {
        daftarChipNotasiEl.innerHTML = frasa.notasi.map((simbol, idx) => {
            const matched = konfigurasiLarasTerakhir ? cariNadaCocok(konfigurasiLarasTerakhir.notes, simbol) : null;
            const simbolTampil = matched ? ekstrakSimbolNada(matched.id) : simbol;
            const label = formatLabelKepatihan(simbolTampil);
            // Sudah dilewati: tembaga padat. Target: kuningan dengan cincin.
            // Belum dimainkan: pasir tenang. Ketiganya beda nilai, bukan cuma beda warna.
            if (idx < indeksNada) {
                return `<span class="min-w-[2rem] h-8 md:min-w-[2.5rem] md:h-10 px-1.5 rounded-kontrol bg-tembaga-700 text-gading font-bold text-sm md:text-base flex items-center justify-center">${label}</span>`;
            }
            if (idx === indeksNada) {
                return `<span id="chip-target-aktif" class="min-w-[2.25rem] h-9 md:min-w-[2.75rem] md:h-11 px-2 rounded-kontrol bg-kuningan-400 text-tinta font-bold text-base md:text-lg flex items-center justify-center ring-4 ring-kuningan-200 scale-110 transition-transform">${label}</span>`;
            }
            return `<span class="min-w-[2rem] h-8 md:min-w-[2.5rem] md:h-10 px-1.5 rounded-kontrol bg-pasir-100 text-sogan-800 font-bold text-sm md:text-base flex items-center justify-center border border-pasir-300">${label}</span>`;
        }).join('');
    }
}

export function mulaiLagu(lagu, konfigurasiLaras = null) {
    if (!lagu || !Array.isArray(lagu.frasa) || lagu.frasa.length === 0) return;
    laguAktif = lagu;
    if (konfigurasiLaras) konfigurasiLarasTerakhir = konfigurasiLaras;
    indeksFrasa = 0;
    indeksNada = 0;
    laguSelesai = false;
    idNadaTerkunci = null;
    renderPitaLagu();
}

export function ulangLagu(konfigurasiLaras = null) {
    if (!laguAktif) return;
    if (konfigurasiLaras) konfigurasiLarasTerakhir = konfigurasiLaras;
    indeksFrasa = 0;
    indeksNada = 0;
    laguSelesai = false;
    idNadaTerkunci = null;
    renderPitaLagu();
}

export function perbaruiTampilanLagu(konfigurasiLaras = null) {
    if (konfigurasiLaras) konfigurasiLarasTerakhir = konfigurasiLaras;
    idNadaTerkunci = null;
    if (laguAktif) renderPitaLagu();
}

export function keluarLagu() {
    laguAktif = null;
    indeksFrasa = 0;
    indeksNada = 0;
    laguSelesai = false;
    idNadaTerkunci = null;
    renderPitaLagu();
}

/**
 * Mengembalikan ID nada yang terkunci agar tidak dapat diketuk ulang,
 * kecuali jika nada berikutnya pada lagu memang nada tersebut lagi.
 */
export function getIdNadaTerkunci(konfigurasiLaras = null) {
    if (!laguAktif || !idNadaTerkunci) return null;
    if (!laguSelesai && konfigurasiLaras) {
        const target = getTargetNadaAktif(konfigurasiLaras);
        if (target && target.noteObj && target.noteObj.id === idNadaTerkunci) {
            return null;
        }
    }
    return idNadaTerkunci;
}

/**
 * Mengembalikan { simbol, label, noteObj } untuk nada yang harus dipukul saat ini.
 */
export function getTargetNadaAktif(konfigurasiLaras) {
    if (!laguAktif || laguSelesai || !konfigurasiLaras) return null;
    konfigurasiLarasTerakhir = konfigurasiLaras;
    const frasa = laguAktif.frasa[indeksFrasa];
    if (!frasa) return null;
    const simbol = frasa.notasi[indeksNada];
    const noteObj = cariNadaCocok(konfigurasiLaras.notes, simbol);
    if (!noteObj) return null;
    return {
        simbol,
        label: formatLabelKepatihan(ekstrakSimbolNada(noteObj.id)),
        noteObj,
    };
}

/**
 * Mengevaluasi pukulan user pada mode Wait Mode.
 */
export function evaluasiPukulanLagu(idNadaDipukul, konfigurasiLaras) {
    if (!laguAktif || laguSelesai || !konfigurasiLaras) {
        return { aktif: false };
    }
    konfigurasiLarasTerakhir = konfigurasiLaras;

    const target = getTargetNadaAktif(konfigurasiLaras);
    if (!target) return { aktif: false };

    const cocokExact = idNadaDipukul === target.noteObj.id;

    if (cocokExact) {
        const frasa = laguAktif.frasa[indeksFrasa];
        indeksNada++;
        if (indeksNada >= frasa.notasi.length) {
            indeksFrasa++;
            indeksNada = 0;
            if (indeksFrasa >= laguAktif.frasa.length) {
                laguSelesai = true;
            }
        }
        const targetBerikut = getTargetNadaAktif(konfigurasiLaras);
        idNadaTerkunci = (targetBerikut && targetBerikut.noteObj && targetBerikut.noteObj.id === idNadaDipukul)
            ? null
            : idNadaDipukul;
        renderPitaLagu();
        return { aktif: true, benar: true, selesai: laguSelesai };
    }

    // Nada salah: kunci nada tersebut selama bukan target berikutnya agar tidak terketuk ulang
    idNadaTerkunci = (target.noteObj && target.noteObj.id === idNadaDipukul) ? null : idNadaDipukul;

    // Nada salah: beri animasi getar ringan di chip target (tetap menunggu nada benar)
    const chipAktif = document.getElementById('chip-target-aktif');
    if (chipAktif) {
        chipAktif.classList.remove('anim-chip-salah');
        void chipAktif.offsetWidth;
        chipAktif.classList.add('anim-chip-salah');
    }

    return { aktif: true, benar: false, selesai: false };
}
