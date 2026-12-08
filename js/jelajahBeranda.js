/**
 * Modul Jelajah Beranda (Adaptasi JAWAA untuk NusantARa).
 * Menjalankan panggung dunia Pendopo Malam & Gapura Candi Bentar 2.5D pada kanvas
 * penuh layar yang bereaksi terhadap progres gulir, pergantian lapisan panggung
 * bawah (#fg-panggung-jawa), rel garis horizontal, dan audio Laras/Instrumen.
 *
 * Otomatis dijeda total saat pengguna masuk ke Sejarah atau Mode AR agar
 * kamera dan pelacakan tangan tetap berjalan tanpa beban GPU tambahan.
 */

import { inisialisasiAudio, muatAudio, mainkanAudio } from './mesinAudio.js';

const DAFTAR_LARAS_PUTAR = {
    slendro: [
        { label: '1 (ji)', url: './aset/audio/saron barung/Saron barung slendro 1.mp3' },
        { label: '2 (ro)', url: './aset/audio/saron barung/Saron barung slendro 2.mp3' },
        { label: '3 (lu)', url: './aset/audio/saron barung/Saron barung slendro 3.mp3' },
        { label: '5 (ma)', url: './aset/audio/saron barung/Saron barung slendro 5.mp3' },
        { label: '6 (nem)', url: './aset/audio/saron barung/Saron barung slendro 6.mp3' },
    ],
    pelog: [
        { label: '1 (ji)', url: './aset/audio/saron barung/Saron barung pelog 1.mp3' },
        { label: '2 (ro)', url: './aset/audio/saron barung/Saron barung pelog 2.mp3' },
        { label: '3 (lu)', url: './aset/audio/saron barung/Saron barung pelog 3.mp3' },
        { label: '4 (pat)', url: './aset/audio/saron barung/Saron barung pelog 4.mp3' },
        { label: '5 (ma)', url: './aset/audio/saron barung/Saron barung pelog 5.mp3' },
        { label: '6 (nem)', url: './aset/audio/saron barung/Saron barung pelog 6.mp3' },
        { label: '7 (pi)', url: './aset/audio/saron barung/Saron barung pelog 7.mp3' },
    ],
};

let aktif = false;
let animasiFrameId = null;
let resizeObserver = null;
let intersectionObserver = null;
let urutanTimerIds = [];
let tombolPutarAktif = null;
let babAktifSekarang = 0;

const reducedMotionQuery = typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
const hoverFineQuery = typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(hover: hover) and (pointer: fine)')
    : null;

function apakahGerakTerbatas() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
}

function bersihkanUrutanAudio() {
    urutanTimerIds.forEach((id) => clearTimeout(id));
    urutanTimerIds = [];
    document.querySelectorAll('.tombol-bilah.sedang-bunyi').forEach((btn) => {
        btn.classList.remove('sedang-bunyi');
    });
    if (tombolPutarAktif) {
        tombolPutarAktif.setAttribute('aria-pressed', 'false');
        const teksSpan = tombolPutarAktif.querySelector('[data-label-putar]');
        if (teksSpan) teksSpan.textContent = 'Putar urutan';
        tombolPutarAktif = null;
    }
}

async function bunyikanBerkas(url, tombolEl) {
    try {
        await inisialisasiAudio();
        const buf = await muatAudio(encodeURI(url));
        if (!buf) return false;
        mainkanAudio(buf);
        if (tombolEl) {
            tombolEl.classList.remove('sedang-bunyi');
            void tombolEl.offsetWidth;
            tombolEl.classList.add('sedang-bunyi');
            setTimeout(() => tombolEl.classList.remove('sedang-bunyi'), 240);
        }
        return true;
    } catch {
        return false;
    }
}

function inisialisasiAudioLaras() {
    const statusEl = document.getElementById('status-audio-laras');
    document.querySelectorAll('.tombol-bilah[data-audio]').forEach((btn) => {
        btn.addEventListener('click', async () => {
            bersihkanUrutanAudio();
            const url = btn.getAttribute('data-audio');
            const label = btn.getAttribute('data-label-nada') || btn.textContent.trim();
            if (!url) return;
            if (statusEl) statusEl.textContent = `Membunyikan Saron Barung nada ${label}.`;
            const ok = await bunyikanBerkas(url, btn);
            if (!ok && statusEl) {
                statusEl.textContent = 'Audio tidak dapat diputar. Pastikan halaman dibuka lewat server web.';
            }
        });
    });

    document.querySelectorAll('[data-putar-laras]').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const jenis = btn.getAttribute('data-putar-laras');
            const daftar = DAFTAR_LARAS_PUTAR[jenis];
            if (!daftar) return;

            const samaSedangJalan = tombolPutarAktif === btn;
            bersihkanUrutanAudio();
            if (samaSedangJalan) {
                if (statusEl) statusEl.textContent = 'Pemutaran urutan dihentikan.';
                return;
            }

            tombolPutarAktif = btn;
            btn.setAttribute('aria-pressed', 'true');
            const teksSpan = btn.querySelector('[data-label-putar]');
            if (teksSpan) teksSpan.textContent = 'Hentikan';

            const namaLaras = jenis === 'slendro' ? 'Slendro' : 'Pelog';
            if (statusEl) statusEl.textContent = `Memuat suara laras ${namaLaras}...`;

            await inisialisasiAudio().catch(() => {});
            const buffers = await Promise.all(daftar.map((item) => muatAudio(encodeURI(item.url))));
            if (!aktif || tombolPutarAktif !== btn) return;

            const panel = btn.closest('.panel-laras');
            const bilahPanel = panel ? panel.querySelectorAll('.tombol-bilah') : [];

            daftar.forEach((item, idx) => {
                const tid = setTimeout(() => {
                    if (!aktif || tombolPutarAktif !== btn) return;
                    if (buffers[idx]) mainkanAudio(buffers[idx]);
                    const targetBilah = bilahPanel[idx];
                    if (targetBilah) {
                        targetBilah.classList.remove('sedang-bunyi');
                        void targetBilah.offsetWidth;
                        targetBilah.classList.add('sedang-bunyi');
                        setTimeout(() => targetBilah.classList.remove('sedang-bunyi'), 240);
                    }
                    if (statusEl) statusEl.textContent = `${namaLaras}: membunyikan nada ${item.label}.`;
                }, idx * 420);
                urutanTimerIds.push(tid);
            });

            const selesaiTid = setTimeout(() => {
                if (tombolPutarAktif === btn) {
                    bersihkanUrutanAudio();
                    if (statusEl) statusEl.textContent = `Urutan nada ${namaLaras} selesai diputar.`;
                }
            }, daftar.length * 420 + 250);
            urutanTimerIds.push(selesaiTid);
        });
    });
}

function inisialisasiKeluargaInstrumen(onBukaSejarahFilter) {
    document.querySelectorAll('.tombol-dengar-keluarga[data-audio]').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const url = btn.getAttribute('data-audio');
            const kartu = btn.closest('.kartu-keluarga');
            const gambar = kartu ? kartu.querySelector('.gambar-keluarga') : null;
            if (!url) return;

            const ok = await bunyikanBerkas(url, null);
            if (ok && gambar) {
                gambar.classList.remove('kartu-bunyi-aktif');
                void gambar.offsetWidth;
                gambar.classList.add('kartu-bunyi-aktif');
                setTimeout(() => gambar.classList.remove('kartu-bunyi-aktif'), 160);
            }
        });
    });

    document.querySelectorAll('[data-buka-sejarah-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const filter = btn.getAttribute('data-buka-sejarah-filter') || 'semua';
            if (typeof onBukaSejarahFilter === 'function') {
                onBukaSejarahFilter(filter);
            }
        });
    });
}

/* ===========================================================================
   DUNIA PENDOPO MALAM & GAPURA CANDI BENTAR 2.5D (ADAPTASI KAGE / JAWAA)
   ========================================================================= */

function gambarGapuraBelah(ctx, xTengah, yDasar, tinggi, lebar, arahKiri, faktor) {
    ctx.save();
    ctx.translate(xTengah, yDasar);
    ctx.scale(arahKiri * faktor, faktor);

    // Profil bertingkat khas Candi Bentar Jawa
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(lebar, 0);
    ctx.lineTo(lebar, -tinggi * 0.24);
    ctx.lineTo(lebar * 0.86, -tinggi * 0.28);
    ctx.lineTo(lebar * 0.84, -tinggi * 0.56);
    ctx.lineTo(lebar * 0.68, -tinggi * 0.60);
    ctx.lineTo(lebar * 0.66, -tinggi * 0.78);
    ctx.lineTo(lebar * 0.44, -tinggi * 0.88);
    ctx.lineTo(lebar * 0.18, -tinggi);
    ctx.lineTo(0, -tinggi * 0.96);
    ctx.closePath();

    const gradBatu = ctx.createLinearGradient(0, 0, lebar, -tinggi);
    gradBatu.addColorStop(0, '#5C220E');
    gradBatu.addColorStop(0.5, '#7A2E12');
    gradBatu.addColorStop(1, '#3E1508');
    ctx.fillStyle = gradBatu;
    ctx.fill();

    // Tepi cahaya emas tajam di sisi dalam celah gapura
    ctx.strokeStyle = 'rgba(255, 224, 148, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -tinggi * 0.96);
    ctx.lineTo(lebar * 0.18, -tinggi);
    ctx.stroke();

    // Garis profil & relief bata terakota bertingkat
    ctx.strokeStyle = 'rgba(255, 214, 140, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(lebar * 0.12, -tinggi * 0.52, lebar * 0.58, tinggi * 0.16);
    ctx.strokeRect(lebar * 0.10, -tinggi * 0.22, lebar * 0.70, tinggi * 0.14);
    ctx.beginPath();
    ctx.moveTo(lebar * 0.08, -tinggi * 0.72);
    ctx.lineTo(lebar * 0.56, -tinggi * 0.72);
    ctx.stroke();
    ctx.restore();
}

function gambarBlencong(ctx, x, y, skala, waktu, fase) {
    const kedip = 0.82 + 0.10 * Math.sin(waktu * 4.2 + fase) + 0.08 * Math.cos(waktu * 7.7 + fase * 1.9);
    const rHalo = 54 * skala * kedip;

    const halo = ctx.createRadialGradient(x, y, 2, x, y, rHalo);
    halo.addColorStop(0, `rgba(255, 246, 206, ${0.92 * kedip})`);
    halo.addColorStop(0.32, `rgba(247, 152, 54, ${0.50 * kedip})`);
    halo.addColorStop(1, 'rgba(226, 101, 31, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, rHalo, 0, Math.PI * 2);
    ctx.fill();

    // Tiang & sangkar lentera
    const w = 10 * skala;
    const h = 15 * skala;
    ctx.fillStyle = '#331208';
    ctx.fillRect(x - w * 0.18, y + h * 0.45, w * 0.36, 26 * skala);
    ctx.fillStyle = `rgba(255, 240, 178, ${0.95 * kedip})`;
    ctx.fillRect(x - w * 0.5, y - h * 0.5, w, h);
    ctx.strokeStyle = '#F2B437';
    ctx.lineWidth = Math.max(1, 1.5 * skala);
    ctx.strokeRect(x - w * 0.5, y - h * 0.5, w, h);
}

function inisialisasiDuniaJawa(layarMulai) {
    const canvas = document.getElementById('kanvas-dunia-jawa');
    if (!canvas) return { mulai: () => {}, hentikan: () => {}, gambarSekali: () => {} };

    const ctx = canvas.getContext('2d');
    if (!ctx) return { mulai: () => {}, hentikan: () => {}, gambarSekali: () => {} };

    const nadaAngka = ['1', '2', '3', '5', '6'];
    const baraList = [];
    for (let i = 0; i < 28; i++) {
        const isNada = i >= 22;
        baraList.push({
            isNada,
            teks: isNada ? nadaAngka[i % nadaAngka.length] : '',
            rx: Math.random(),
            ry: Math.random(),
            r: isNada ? 13 + Math.random() * 5 : 1.4 + Math.random() * 2.2,
            vx: (Math.random() - 0.5) * 0.00018,
            vy: -0.00018 - Math.random() * 0.00028,
            alpha: isNada ? 0.08 + Math.random() * 0.06 : 0.20 + Math.random() * 0.32,
        });
    }

    let lebar = 1280;
    let tinggi = 800;
    let curScroll = 0;
    let targetScroll = 0;
    let mx = 0;
    let my = 0;
    let tx = 0;
    let ty = 0;
    let tMulai = performance.now();

    const perbaruiTargetScroll = () => {
        const maks = Math.max(1, layarMulai.scrollHeight - layarMulai.clientHeight);
        targetScroll = Math.max(0, Math.min(1, layarMulai.scrollTop / maks));
    };

    const aturUkuran = () => {
        const rect = layarMulai.getBoundingClientRect();
        lebar = Math.max(320, Math.round(rect.width || window.innerWidth));
        tinggi = Math.max(320, Math.round(rect.height || window.innerHeight));
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.round(lebar * dpr);
        canvas.height = Math.round(tinggi * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    if (hoverFineQuery && hoverFineQuery.matches) {
        window.addEventListener('pointermove', (e) => {
            if (!aktif || apakahGerakTerbatas()) return;
            tx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
            ty = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
        }, { passive: true });
    }

    const gambarFrame = (now) => {
        perbaruiTargetScroll();
        if (apakahGerakTerbatas()) {
            curScroll = targetScroll;
            mx = 0;
            my = 0;
        } else {
            curScroll += (targetScroll - curScroll) * 0.10;
            mx += (tx - mx) * 0.08;
            my += (ty - my) * 0.08;
        }

        const p = curScroll;
        const waktu = (now - tMulai) * 0.001;
        const w = lebar;
        const h = tinggi;
        const cx = w * 0.5 - mx * 16;
        const horizon = h * (0.62 - p * 0.04) - my * 10;

        // 1. Langit Senja Emas Besalen (terakota hangat menuju cakrawala keemasan)
        const langit = ctx.createLinearGradient(0, 0, 0, h);
        langit.addColorStop(0, '#45180A');
        langit.addColorStop(0.38, '#7A2C10');
        langit.addColorStop(0.72, '#B84B18');
        langit.addColorStop(1, '#E4882E');
        ctx.fillStyle = langit;
        ctx.fillRect(0, 0, w, h);

        // 2. Cakram Surya Pencon Emas Raksasa + Berkas Sinar Diagonal Tajam
        const sempit = w < 768;
        const bx = w * (sempit ? 0.80 : 0.65) - mx * 10;
        const by = h * ((sempit ? 0.23 : 0.29) - p * 0.08) - my * 8;
        const rBulan = Math.min(w, h) * (sempit ? 0.13 : 0.155);

        ctx.save();
        for (let rIdx = 0; rIdx < 5; rIdx++) {
            const sudut = -0.35 + rIdx * 0.24;
            const sinar = ctx.createLinearGradient(bx, by, bx - Math.cos(sudut) * w * 0.9, by + Math.sin(sudut) * h * 0.9);
            sinar.addColorStop(0, 'rgba(255, 232, 158, 0.14)');
            sinar.addColorStop(1, 'rgba(255, 232, 158, 0)');
            ctx.fillStyle = sinar;
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(bx - Math.cos(sudut - 0.06) * w, by + Math.sin(sudut - 0.06) * h);
            ctx.lineTo(bx - Math.cos(sudut + 0.06) * w, by + Math.sin(sudut + 0.06) * h);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();

        const haloBulan = ctx.createRadialGradient(bx, by, rBulan * 0.25, bx, by, rBulan * 3.4);
        haloBulan.addColorStop(0, 'rgba(255, 224, 130, 0.56)');
        haloBulan.addColorStop(0.42, 'rgba(247, 146, 52, 0.24)');
        haloBulan.addColorStop(1, 'rgba(226, 101, 31, 0)');
        ctx.fillStyle = haloBulan;
        ctx.beginPath();
        ctx.arc(bx, by, rBulan * 3.4, 0, Math.PI * 2);
        ctx.fill();

        const cakramBulan = ctx.createRadialGradient(bx - rBulan * 0.18, by - rBulan * 0.18, rBulan * 0.08, bx, by, rBulan);
        cakramBulan.addColorStop(0, '#FFF9E2');
        cakramBulan.addColorStop(0.55, '#FBD87A');
        cakramBulan.addColorStop(1, '#E67B24');
        ctx.fillStyle = cakramBulan;
        ctx.beginPath();
        ctx.arc(bx, by, rBulan, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 240, 184, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(bx, by, rBulan * 1.22, 0, Math.PI * 2);
        ctx.stroke();

        // 3. Pegunungan Jawa Berlapis dengan Tepi Cahaya Keemasan
        ctx.fillStyle = '#6D2710';
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, horizon - 4);
        ctx.lineTo(w * 0.18, horizon - 54);
        ctx.lineTo(w * 0.42, horizon - 20);
        ctx.lineTo(w * 0.72, horizon - 62);
        ctx.lineTo(w, horizon - 10);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#4D1B0B';
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, horizon + 12);
        ctx.lineTo(w * 0.24, horizon - 32);
        ctx.lineTo(w * 0.50, horizon - 8);
        ctx.lineTo(w * 0.78, horizon - 40);
        ctx.lineTo(w, horizon + 8);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 224, 148, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, horizon + 12);
        ctx.lineTo(w * 0.24, horizon - 32);
        ctx.lineTo(w * 0.50, horizon - 8);
        ctx.lineTo(w * 0.78, horizon - 40);
        ctx.lineTo(w, horizon + 8);
        ctx.stroke();

        const skalaPendopo = 0.90 + p * 0.65;
        const px = cx + w * 0.04;
        const py = horizon + 14 * skalaPendopo;
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(skalaPendopo, skalaPendopo);

        // Atap Tajug Pendopo bertingkat dengan lis emas & mustaka
        const pw = Math.min(430, w * 0.45);
        ctx.fillStyle = '#331208';
        ctx.beginPath();
        ctx.moveTo(-pw * 0.56, 0);
        ctx.lineTo(-pw * 0.42, -52);
        ctx.lineTo(-pw * 0.14, -76);
        ctx.lineTo(0, -122);
        ctx.lineTo(pw * 0.14, -76);
        ctx.lineTo(pw * 0.42, -52);
        ctx.lineTo(pw * 0.56, 0);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(242, 180, 55, 0.65)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-pw * 0.56, 0);
        ctx.lineTo(-pw * 0.42, -52);
        ctx.lineTo(-pw * 0.14, -76);
        ctx.lineTo(0, -122);
        ctx.lineTo(pw * 0.14, -76);
        ctx.lineTo(pw * 0.42, -52);
        ctx.lineTo(pw * 0.56, 0);
        ctx.stroke();

        // Mustaka puncak pendopo
        ctx.fillStyle = '#F2B437';
        ctx.fillRect(-2, -134, 4, 14);
        ctx.beginPath();
        ctx.arc(0, -136, 4.5, 0, Math.PI * 2);
        ctx.fill();

        // Pendar jendela Pendopo hangat berderet + tiang soko guru
        const jumlahJendela = 7;
        const lebarJendela = 16;
        const tinggiJendela = 24;
        const rentangJendela = pw * 0.72;
        for (let i = 0; i < jumlahJendela; i++) {
            const jx = -rentangJendela * 0.5 + (i / (jumlahJendela - 1)) * rentangJendela - lebarJendela * 0.5;
            const kedipJendela = 0.72 + 0.15 * Math.sin(waktu * 1.4 + i * 1.1);
            ctx.fillStyle = `rgba(255, 232, 156, ${kedipJendela})`;
            ctx.fillRect(jx, -36, lebarJendela, tinggiJendela);
            ctx.fillStyle = 'rgba(242, 180, 55, 0.32)';
            ctx.fillRect(jx - 3, -39, 2, tinggiJendela + 6);
        }
        ctx.restore();

        // 4. Wordmark Arsitektural "NUSANTARA" halus agar teks depan tetap terbaca jelas
        const batasWordmark = sempit ? 0.10 : 0.18;
        const alphaWordmark = Math.max(0.04, batasWordmark - p * 0.24);
        ctx.save();
        ctx.font = `700 ${Math.round(w * 0.155)}px Fredoka, Quicksand, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const wg = ctx.createLinearGradient(0, horizon - 50, 0, horizon + 80);
        wg.addColorStop(0, `rgba(255, 249, 226, ${alphaWordmark})`);
        wg.addColorStop(1, `rgba(242, 180, 55, ${alphaWordmark * 0.55})`);
        ctx.fillStyle = wg;
        ctx.fillText('NUSANTARA', cx, horizon + 12 + p * 60);
        ctx.restore();

        // 5. Undakan Tangga Batu Perspektif + Gapura Candi Bentar Berbelah saat Gulir
        const dasarTangga = h;
        const puncakTangga = horizon + 22;
        const lebAtas = 90 + p * 110;
        const lebBawah = 280 + p * 340;
        const gradTangga = ctx.createLinearGradient(0, puncakTangga, 0, dasarTangga);
        gradTangga.addColorStop(0, '#4A1B0B');
        gradTangga.addColorStop(1, '#2B0F06');
        ctx.fillStyle = gradTangga;
        ctx.beginPath();
        ctx.moveTo(cx - lebAtas, puncakTangga);
        ctx.lineTo(cx + lebAtas, puncakTangga);
        ctx.lineTo(cx + lebBawah, dasarTangga);
        ctx.lineTo(cx - lebBawah, dasarTangga);
        ctx.closePath();
        ctx.fill();

        // Garis anak tangga batu tajam
        ctx.strokeStyle = 'rgba(255, 224, 160, 0.22)';
        ctx.lineWidth = 1.2;
        for (let s = 1; s <= 12; s++) {
            const t = s / 12;
            const sy = puncakTangga + (dasarTangga - puncakTangga) * (t * t);
            const sw = lebAtas + (lebBawah - lebAtas) * (t * t);
            ctx.beginPath();
            ctx.moveTo(cx - sw, sy);
            ctx.lineTo(cx + sw, sy);
            ctx.stroke();
        }

        // Gapura Candi Bentar: membelah dan melebar ke tepi layar ketika pengguna gulir masuk
        const jalanMasuk = 1.0 + p * 1.15;
        const bukaan = (58 + p * 310) * Math.min(1.5, w / 920);
        const yGapura = horizon + 115 + p * 110;
        const tinggiGapura = Math.min(260, h * 0.34);
        const lebarGapura = Math.min(110, w * 0.11);

        gambarGapuraBelah(ctx, cx - bukaan, yGapura, tinggiGapura, lebarGapura, -1, jalanMasuk);
        gambarGapuraBelah(ctx, cx + bukaan, yGapura, tinggiGapura, lebarGapura, 1, jalanMasuk);

        // Lentera Blencong hangat di sisi kiri dan kanan undakan
        const skL1 = 0.72 * jalanMasuk;
        gambarBlencong(ctx, cx - bukaan - 24 * jalanMasuk, yGapura - 48 * jalanMasuk, skL1, waktu, 0.4);
        gambarBlencong(ctx, cx + bukaan + 24 * jalanMasuk, yGapura - 48 * jalanMasuk, skL1, waktu, 2.1);
        gambarBlencong(ctx, cx - lebAtas * 1.12, puncakTangga + 14, 0.56, waktu, 3.7);
        gambarBlencong(ctx, cx + lebAtas * 1.12, puncakTangga + 14, 0.56, waktu, 5.2);

        // 6. Siluet tanah kanan-kiri hangat dengan lis emas
        ctx.fillStyle = '#2D1007';
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, horizon + 95);
        ctx.quadraticCurveTo(w * 0.22, horizon + 65, cx - lebBawah * 0.85, h);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(w, h);
        ctx.lineTo(w, horizon + 85);
        ctx.quadraticCurveTo(w * 0.78, horizon + 55, cx + lebBawah * 0.85, h);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(242, 180, 55, 0.26)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, horizon + 95);
        ctx.quadraticCurveTo(w * 0.22, horizon + 65, cx - lebBawah * 0.85, h);
        ctx.moveTo(w, horizon + 85);
        ctx.quadraticCurveTo(w * 0.78, horizon + 55, cx + lebBawah * 0.85, h);
        ctx.stroke();

        // 7. Kabut emas tipis & partikel cahaya + notasi Kepatihan cerah
        const kabut = ctx.createLinearGradient(0, horizon - 40, 0, horizon + 120);
        kabut.addColorStop(0, 'rgba(247, 152, 54, 0)');
        kabut.addColorStop(0.5, 'rgba(251, 216, 122, 0.18)');
        kabut.addColorStop(1, 'rgba(122, 46, 18, 0)');
        ctx.fillStyle = kabut;
        ctx.fillRect(0, horizon - 40, w, 160);

        for (let i = 0; i < baraList.length; i++) {
            const b = baraList[i];
            if (!apakahGerakTerbatas()) {
                b.rx = (b.rx + b.vx + 1) % 1;
                b.ry += b.vy;
                if (b.ry < -0.05) {
                    b.ry = 1.04;
                    b.rx = Math.random();
                }
            }
            const bxP = b.rx * w;
            const byP = b.ry * h;
            if (b.isNada) {
                ctx.font = `700 ${Math.round(b.r)}px Quicksand, sans-serif`;
                ctx.fillStyle = `rgba(255, 240, 184, ${Math.min(0.45, b.alpha * 1.9)})`;
                ctx.fillText(b.teks, bxP, byP);
            } else {
                ctx.beginPath();
                ctx.arc(bxP, byP, b.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255, 232, 160, ${Math.min(0.85, b.alpha * 1.5)})`;
                ctx.fill();
            }
        }
    };

    const loop = (now) => {
        if (!aktif || apakahGerakTerbatas() || document.hidden) {
            animasiFrameId = null;
            return;
        }
        gambarFrame(now);
        animasiFrameId = requestAnimationFrame(loop);
    };

    const mulai = () => {
        aturUkuran();
        if (!aktif || document.hidden) return;
        if (apakahGerakTerbatas()) {
            gambarFrame(performance.now());
            return;
        }
        if (!animasiFrameId) {
            animasiFrameId = requestAnimationFrame(loop);
        }
    };

    const hentikan = () => {
        if (animasiFrameId) {
            cancelAnimationFrame(animasiFrameId);
            animasiFrameId = null;
        }
    };

    const gambarSekali = () => {
        if (!aktif) return;
        gambarFrame(performance.now());
    };

    if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => {
            if (aktif) {
                aturUkuran();
                if (apakahGerakTerbatas()) gambarSekali();
            }
        });
        resizeObserver.observe(layarMulai);
    }

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) hentikan();
        else if (aktif) mulai();
    });

    if (reducedMotionQuery && reducedMotionQuery.addEventListener) {
        reducedMotionQuery.addEventListener('change', () => {
            if (apakahGerakTerbatas()) {
                hentikan();
                gambarSekali();
            } else if (aktif) {
                mulai();
            }
        });
    }

    return { mulai, hentikan, gambarSekali };
}

function inisialisasiKursorBeranda(layarMulai) {
    const kursor = document.getElementById('kursor-beranda');
    if (!kursor || !hoverFineQuery || !hoverFineQuery.matches || apakahGerakTerbatas()) return;

    layarMulai.addEventListener('pointermove', (e) => {
        if (!aktif) return;
        kursor.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
        kursor.classList.add('kursor-tampak');
        const diAtasKontrol = e.target && e.target.closest('button, a, .kartu-keluarga');
        kursor.classList.toggle('kursor-aktif', Boolean(diAtasKontrol));
    }, { passive: true });

    layarMulai.addEventListener('pointerleave', () => {
        kursor.classList.remove('kursor-tampak');
    });
}

export function inisialisasiJelajahBeranda({ onBukaSejarahFilter, onMulaiAR } = {}) {
    const layarMulai = document.getElementById('layar-mulai');
    if (!layarMulai) return;

    aktif = !layarMulai.classList.contains('sembunyi');

    const babList = Array.from(layarMulai.querySelectorAll('.bab-cerita'));
    const relButtons = Array.from(document.querySelectorAll('#rel-bab-beranda .titik-bab'));
    const fgLayers = Array.from(document.querySelectorAll('#fg-panggung-jawa .fg-lapis'));

    const setelBabAktif = (indeks) => {
        if (indeks === babAktifSekarang && relButtons[indeks]?.classList.contains('titik-bab-aktif')) return;
        babAktifSekarang = indeks;

        relButtons.forEach((btn, i) => {
            const tepat = i === indeks;
            btn.classList.toggle('titik-bab-aktif', tepat);
            if (tepat) btn.setAttribute('aria-current', 'location');
            else btn.removeAttribute('aria-current');
        });

        fgLayers.forEach((lapis) => {
            const babId = Number(lapis.getAttribute('data-fg-bab'));
            const sedangAktif = babId === indeks;
            lapis.classList.toggle('fg-lapis-aktif', sedangAktif);
        });
    };

    if (typeof IntersectionObserver !== 'undefined') {
        intersectionObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('bab-terlihat');
                    if (entry.intersectionRatio >= 0.30) {
                        const idx = Number(entry.target.getAttribute('data-bab'));
                        if (Number.isFinite(idx)) setelBabAktif(idx);
                    }
                }
            });
        }, {
            root: layarMulai,
            threshold: [0.12, 0.35],
        });

        babList.forEach((bab) => intersectionObserver.observe(bab));
    } else {
        babList.forEach((bab) => bab.classList.add('bab-terlihat'));
    }

    // Semua pintasan gulir ke bab: rel kanan, cip indeks hero, dan link footer
    document.querySelectorAll('[data-target-bab]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const targetId = btn.getAttribute('data-target-bab');
            const targetEl = targetId ? document.getElementById(targetId) : null;
            if (!targetEl) return;
            targetEl.scrollIntoView({
                behavior: apakahGerakTerbatas() ? 'auto' : 'smooth',
                block: 'start',
            });

            // IntersectionObserver menyegarkan state saat bab menempati cukup
            // ruang di viewport. Untuk bab terakhir yang pendek, ambang 30%
            // bisa tidak pernah terlewati. Setel state langsung agar rel dan
            // foreground tetap selaras dengan tujuan tombol yang baru diklik.
            const idx = Number(targetEl.getAttribute('data-bab'));
            if (Number.isFinite(idx)) setelBabAktif(idx);
        });
    });

    const tombolKeAtas = document.getElementById('tombol-ke-atas');
    if (tombolKeAtas) {
        tombolKeAtas.addEventListener('click', () => {
            layarMulai.scrollTo({
                top: 0,
                behavior: apakahGerakTerbatas() ? 'auto' : 'smooth',
            });
        });
    }

    const tombolMulaiBawah = document.getElementById('tombol-mulai-bawah');
    if (tombolMulaiBawah && typeof onMulaiAR === 'function') {
        tombolMulaiBawah.addEventListener('click', onMulaiAR);
    }

    const tombolSejarahBawah = document.getElementById('tombol-sejarah-bawah');
    if (tombolSejarahBawah && typeof onBukaSejarahFilter === 'function') {
        tombolSejarahBawah.addEventListener('click', () => onBukaSejarahFilter('semua'));
    }

    const duniaJawa = inisialisasiDuniaJawa(layarMulai);
    layarMulai._duniaJawa = duniaJawa;

    layarMulai.addEventListener('scroll', () => {
        if (aktif && apakahGerakTerbatas() && layarMulai._duniaJawa) {
            layarMulai._duniaJawa.gambarSekali();
        }
    }, { passive: true });

    inisialisasiAudioLaras();
    inisialisasiKeluargaInstrumen(onBukaSejarahFilter);
    inisialisasiKursorBeranda(layarMulai);

    setelBabAktif(0);
    if (aktif) duniaJawa.mulai();
}

export function jedaJelajahBeranda() {
    aktif = false;
    bersihkanUrutanAudio();
    const layarMulai = document.getElementById('layar-mulai');
    if (layarMulai && layarMulai._duniaJawa) {
        layarMulai._duniaJawa.hentikan();
    }
}

export function lanjutkanJelajahBeranda() {
    const layarMulai = document.getElementById('layar-mulai');
    aktif = Boolean(layarMulai && !layarMulai.classList.contains('sembunyi'));
    if (aktif && layarMulai && layarMulai._duniaJawa) {
        layarMulai._duniaJawa.mulai();
    }
}
