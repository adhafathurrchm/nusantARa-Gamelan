/**
 * Efek tombol terinspirasi finktheartist/sakuga-vfx dalam palet besalen Jawa.
 * Saat tombol ditekan, tombol mengalami squash-and-stretch + kilat emas 1-frame
 * + pantulan pegas, sementara kanvas overlay global memercikkan asap/bara
 * dan cincin kuningan di belakang tombol.
 */

const SELEKTOR_TOMBOL = [
    '.tombol-taktil',
    '.tombol-dengar-keluarga',
    '.tombol-putar-laras',
    '.tombol-buka-galeri-bab',
    '#tombol-baca-selengkapnya',
    '#tombol-sejarah-bawah'
].join(', ');

const PALET_BESALEN = ['#F2B437', '#FFA463', '#FFE9A8', '#FFFDF8', '#E2651F'];

let kanvas = null;
let ctx = null;
let partikel = [];
let cincin = [];
let garisKilat = [];
let rafId = 0;

function apakahGerakTerbatas() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function pastikanKanvas() {
    if (kanvas && ctx) return true;
    if (typeof document === 'undefined') return false;

    kanvas = document.getElementById('kanvas-sakuga-vfx');
    if (!kanvas) {
        kanvas = document.createElement('canvas');
        kanvas.id = 'kanvas-sakuga-vfx';
        kanvas.setAttribute('aria-hidden', 'true');
        kanvas.style.cssText = [
            'position: fixed',
            'inset: 0',
            'width: 100%',
            'height: 100%',
            'pointer-events: none',
            'z-index: 95'
        ].join(';');
        document.body.appendChild(kanvas);
    }

    ctx = kanvas.getContext('2d');
    if (!ctx) return false;

    const sesuaikan = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        kanvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
        kanvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    sesuaikan();
    window.addEventListener('resize', sesuaikan, { passive: true });
    return true;
}

function picuAnimasiDOM(tombol) {
    tombol.classList.remove('sakuga-tekan');
    void tombol.offsetWidth;
    tombol.classList.add('sakuga-tekan');
}

function semburVFX(tombol, clientX, clientY) {
    if (!pastikanKanvas()) return;

    const rect = tombol.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const cx = Number.isFinite(clientX) && clientX > 0 ? clientX : rect.left + rect.width * 0.5;
    const cy = Number.isFinite(clientY) && clientY > 0 ? clientY : rect.top + rect.height * 0.5;

    // 1. Cincin gelombang halus (warna kuningan hangat)
    cincin.push({
        x: cx,
        y: cy,
        radius: Math.min(rect.width, rect.height) * 0.34,
        radiusMax: Math.max(rect.width, rect.height) * 0.62 + 16,
        alpha: 0.42,
        warna: '#F2B437'
    });

    // 2. Garis impak pendek dan halus
    const jumlahGaris = 5;
    for (let i = 0; i < jumlahGaris; i++) {
        const sudut = (Math.PI * 2 * i) / jumlahGaris + (Math.random() - 0.5) * 0.25;
        const jarakAwal = Math.min(rect.width, rect.height) * 0.28;
        garisKilat.push({
            x: cx,
            y: cy,
            sudut,
            jarak: jarakAwal,
            kecepatan: 3.0 + Math.random() * 2.5,
            panjang: 7 + Math.random() * 8,
            alpha: 0.50,
            warna: i % 2 === 0 ? '#FFE9A8' : '#FFA463'
        });
    }

    // 3. Percik bara emas kecil secukupnya
    for (let i = 0; i < 6; i++) {
        const px = cx + (Math.random() - 0.5) * rect.width * 0.55;
        const py = cy + (Math.random() - 0.5) * rect.height * 0.45;
        const dx = px - (rect.left + rect.width * 0.5);
        const dy = py - (rect.top + rect.height * 0.5);
        const sudut = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.6;
        const laju = 1.2 + Math.random() * 2.0;

        partikel.push({
            x: px,
            y: py,
            vx: Math.cos(sudut) * laju,
            vy: Math.sin(sudut) * laju - 0.15,
            r: 1.8 + Math.random() * 1.8,
            alpha: 0.62,
            peluruhan: 0.048,
            warna: PALET_BESALEN[i % PALET_BESALEN.length],
            asap: false
        });
    }

    if (!rafId) {
        rafId = requestAnimationFrame(gambarFrame);
    }
}

function gambarFrame() {
    if (!ctx || !kanvas) {
        rafId = 0;
        return;
    }

    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (let i = cincin.length - 1; i >= 0; i--) {
        const c = cincin[i];
        c.radius += (c.radiusMax - c.radius) * 0.22;
        c.alpha -= 0.055;
        if (c.alpha <= 0.02) {
            cincin.splice(i, 1);
            continue;
        }
        ctx.save();
        ctx.globalAlpha = c.alpha;
        ctx.strokeStyle = c.warna;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    for (let i = garisKilat.length - 1; i >= 0; i--) {
        const g = garisKilat[i];
        g.jarak += g.kecepatan;
        g.alpha -= 0.075;
        if (g.alpha <= 0.02) {
            garisKilat.splice(i, 1);
            continue;
        }
        const x1 = g.x + Math.cos(g.sudut) * g.jarak;
        const y1 = g.y + Math.sin(g.sudut) * g.jarak;
        const x2 = g.x + Math.cos(g.sudut) * (g.jarak + g.panjang);
        const y2 = g.y + Math.sin(g.sudut) * (g.jarak + g.panjang);
        ctx.save();
        ctx.globalAlpha = g.alpha;
        ctx.strokeStyle = g.warna;
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.restore();
    }

    for (let i = partikel.length - 1; i >= 0; i--) {
        const p = partikel[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.94;
        p.vy *= 0.94;
        if (p.asap) p.r += 0.35;
        p.alpha -= p.peluruhan;
        if (p.alpha <= 0.02) {
            partikel.splice(i, 1);
            continue;
        }
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.warna;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    if (partikel.length > 0 || cincin.length > 0 || garisKilat.length > 0) {
        rafId = requestAnimationFrame(gambarFrame);
    } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        rafId = 0;
    }
}

export function inisialisasiEfekTombolSakuga() {
    if (typeof document === 'undefined') return;

    document.addEventListener('pointerdown', (e) => {
        if (apakahGerakTerbatas()) return;
        const tombol = e.target?.closest?.(SELEKTOR_TOMBOL);
        if (!tombol || tombol.disabled) return;
        picuAnimasiDOM(tombol);
        semburVFX(tombol, e.clientX, e.clientY);
    }, { passive: true });
}
