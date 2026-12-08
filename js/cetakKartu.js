/**
 * Modal Cetak Kartu Marker AR & Ekspor PDF siap cetak (A4, 2x2 per halaman).
 */

import { simpanDanPindahFokusModal, kembalikanFokusModal } from './modalAkses.js';

const DAFTAR_KARTU_AR = [
    { id: 'gong', nama: 'Gong Ageng', file: './aset/gambar/kartu/card_gong.webp' },
    { id: 'bonang-barung', nama: 'Bonang Barung', file: './aset/gambar/kartu/card_bonang_barung.webp' },
    { id: 'bonang-penerus', nama: 'Bonang Penerus', file: './aset/gambar/kartu/card_bonang_penerus.webp' },
    { id: 'kenong', nama: 'Kenong', file: './aset/gambar/kartu/card_kenong.webp' },
    { id: 'saron-barung', nama: 'Saron Barung', file: './aset/gambar/kartu/card_saron_barung.webp' },
    { id: 'saron-penerus', nama: 'Saron Penerus (Peking)', file: './aset/gambar/kartu/card_saron_penerus.webp' },
    { id: 'saron-panembung', nama: 'Saron Panembung (Demung)', file: './aset/gambar/kartu/card_saron_panembung.webp' },
    { id: 'kendang', nama: 'Kendang', file: './aset/gambar/kartu/card_kendang.webp' }
];

let kartuTerpilih = new Set(DAFTAR_KARTU_AR.map((k) => k.id));

function absolutUrl(relatif) {
    try {
        return new URL(relatif, window.location.href).href;
    } catch {
        return relatif;
    }
}

function renderDaftarKartu() {
    const wadah = document.getElementById('daftar-cetak-kartu');
    const infoJumlah = document.getElementById('info-jumlah-kartu');
    const tombolEkspor = document.getElementById('tombol-ekspor-pdf');
    if (!wadah) return;

    wadah.innerHTML = '';

    DAFTAR_KARTU_AR.forEach((kartu) => {
        const aktif = kartuTerpilih.has(kartu.id);
        const label = document.createElement('label');
        label.className = [
            'flex flex-col items-center gap-2 p-3 rounded-kartu border-2 cursor-pointer transition-colors text-center select-none',
            aktif
                ? 'bg-gading border-kuningan-400 shadow-duduk'
                : 'bg-pasir-100 border-pasir-300 opacity-75'
        ].join(' ');

        const topRow = document.createElement('div');
        topRow.className = 'w-full flex items-center justify-between gap-2';

        const namaEl = document.createElement('span');
        namaEl.className = 'font-display text-xs sm:text-sm font-bold text-tinta truncate';
        namaEl.textContent = kartu.nama;

        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = aktif;
        cb.className = 'w-4 h-4 accent-[#C14E15] cursor-pointer shrink-0';
        cb.setAttribute('aria-label', `Pilih kartu ${kartu.nama}`);
        cb.addEventListener('change', () => {
            if (cb.checked) kartuTerpilih.add(kartu.id);
            else kartuTerpilih.delete(kartu.id);
            renderDaftarKartu();
        });

        topRow.appendChild(namaEl);
        topRow.appendChild(cb);

        const img = document.createElement('img');
        img.src = kartu.file;
        img.alt = `Kartu AR ${kartu.nama}`;
        img.className = 'gambar-cetak-kartu w-full object-contain rounded-[10px] bg-white p-1 border border-pasir-200';

        label.appendChild(topRow);
        label.appendChild(img);
        wadah.appendChild(label);
    });

    if (infoJumlah) {
        infoJumlah.textContent = `${kartuTerpilih.size} dari ${DAFTAR_KARTU_AR.length} kartu dipilih`;
    }
    if (tombolEkspor) {
        tombolEkspor.disabled = kartuTerpilih.size === 0;
        tombolEkspor.classList.toggle('opacity-50', kartuTerpilih.size === 0);
        tombolEkspor.classList.toggle('cursor-not-allowed', kartuTerpilih.size === 0);
    }
}

function eksporKartuKePDF() {
    const dipilih = DAFTAR_KARTU_AR.filter((k) => kartuTerpilih.has(k.id));
    if (dipilih.length === 0) return;

    const kartuHtml = dipilih.map((k) => `
        <div class="kartu">
            <img src="${absolutUrl(k.file)}" alt="${k.nama}">
            <div class="nama">${k.nama}</div>
            <div class="sub">Gunting di garis putus-putus, lalu pindai dengan kamera NusantARa</div>
        </div>
    `).join('');

    const htmlCetak = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<title>Kartu AR Gamelan NusantARa</title>
<style>
  @page { size: A4 portrait; margin: 14mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 16px;
    font-family: 'Quicksand', 'Segoe UI', sans-serif;
    color: #2C1A12;
    background: #FFFFFF;
  }
  .bar-aksi {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    max-width: 780px;
    margin: 0 auto 14px;
    padding: 10px 14px;
    border-radius: 12px;
    background: #FFF6DF;
    border: 1px solid #F2B437;
  }
  .bar-aksi button {
    border: 0;
    border-radius: 9999px;
    padding: 10px 18px;
    font-weight: 700;
    font-size: 13px;
    background: #F2B437;
    color: #2C1A12;
    cursor: pointer;
  }
  @media print {
    body { padding: 0; }
    .bar-aksi { display: none; }
  }
  .judul {
    text-align: center;
    margin-bottom: 10mm;
  }
  .judul h1 {
    font-size: 16pt;
    margin: 0 0 3px;
    color: #7A2E12;
  }
  .judul p {
    font-size: 9.5pt;
    margin: 0;
    color: #5C3A28;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 8mm;
  }
  .kartu {
    border: 1.5pt dashed #9B3C11;
    border-radius: 10px;
    padding: 5mm;
    text-align: center;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .kartu img {
    width: 100%;
    height: 74mm;
    object-fit: contain;
    display: block;
    margin: 0 auto 3mm;
  }
  .nama {
    font-weight: 700;
    font-size: 11.5pt;
    color: #2C1A12;
    margin-bottom: 1.5mm;
  }
  .sub {
    font-size: 8pt;
    color: #5C3A28;
  }
</style>
</head>
<body>
  <div class="bar-aksi">
    <span>Pilih <strong>Save as PDF / Simpan sebagai PDF</strong> di dialog cetak.</span>
    <button type="button" onclick="window.print()">Cetak / Simpan PDF</button>
  </div>
  <div class="judul">
    <h1>Kartu Marker AR NusantARa Gamelan</h1>
    <p>Cetak di kertas HVS/Art Carton, gunting rapi, lalu arahkan ke kamera Studio AR.</p>
  </div>
  <div class="grid">${kartuHtml}</div>
</body>
</html>`;

    // Gunakan tab baru agar print preview selalu bersih; fallback ke iframe tersembunyi jika popup diblokir.
    const jendela = window.open('', '_blank', 'width=920,height=760');
    if (jendela) {
        jendela.document.open();
        jendela.document.write(htmlCetak);
        jendela.document.close();

        const pemicuPrintTab = () => {
            jendela.focus();
            jendela.print();
        };

        const imgs = Array.from(jendela.document.images);
        if (imgs.length === 0) {
            setTimeout(pemicuPrintTab, 120);
            return;
        }
        let selesai = 0;
        let dipicu = false;
        const cek = () => {
            selesai += 1;
            if (selesai >= imgs.length && !dipicu) {
                dipicu = true;
                setTimeout(pemicuPrintTab, 180);
            }
        };
        imgs.forEach((im) => {
            if (im.complete) cek();
            else {
                im.addEventListener('load', cek, { once: true });
                im.addEventListener('error', cek, { once: true });
            }
        });
        setTimeout(() => {
            if (!dipicu) {
                dipicu = true;
                pemicuPrintTab();
            }
        }, 2500);
        return;
    }

    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc || !iframe.contentWindow) {
        iframe.remove();
        return;
    }

    doc.open();
    doc.write(htmlCetak);
    doc.close();

    const bersihkan = () => {
        setTimeout(() => {
            if (iframe.parentNode) iframe.remove();
        }, 1200);
    };

    const mulaiCetak = () => {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
        bersihkan();
    };

    const imgs = Array.from(doc.images);
    if (imgs.length === 0) {
        mulaiCetak();
        return;
    }

    let selesai = 0;
    let sudahDipicu = false;
    const cek = () => {
        selesai += 1;
        if (selesai >= imgs.length && !sudahDipicu) {
            sudahDipicu = true;
            setTimeout(mulaiCetak, 120);
        }
    };
    imgs.forEach((im) => {
        if (im.complete) cek();
        else {
            im.addEventListener('load', cek, { once: true });
            im.addEventListener('error', cek, { once: true });
        }
    });
    setTimeout(() => {
        if (!sudahDipicu) {
            sudahDipicu = true;
            mulaiCetak();
        }
    }, 2500);
}

export function bukaModalCetakKartu() {
    const modal = document.getElementById('modal-cetak-kartu');
    if (!modal) return;
    renderDaftarKartu();
    modal.classList.remove('sembunyi');
    simpanDanPindahFokusModal(modal);
}

export function tutupModalCetakKartu() {
    const modal = document.getElementById('modal-cetak-kartu');
    if (!modal || modal.classList.contains('sembunyi')) return;
    modal.classList.add('sembunyi');
    kembalikanFokusModal(modal);
}

export function inisialisasiCetakKartu() {
    const modal = document.getElementById('modal-cetak-kartu');
    if (!modal) return;

    const tutupBtn = document.getElementById('tombol-tutup-cetak-kartu');
    const pilihSemuaBtn = document.getElementById('tombol-pilih-semua-kartu');
    const eksporBtn = document.getElementById('tombol-ekspor-pdf');

    if (tutupBtn) tutupBtn.addEventListener('click', tutupModalCetakKartu);
    if (pilihSemuaBtn) {
        pilihSemuaBtn.addEventListener('click', () => {
            if (kartuTerpilih.size === DAFTAR_KARTU_AR.length) {
                kartuTerpilih.clear();
            } else {
                kartuTerpilih = new Set(DAFTAR_KARTU_AR.map((k) => k.id));
            }
            renderDaftarKartu();
        });
    }
    if (eksporBtn) eksporBtn.addEventListener('click', eksporKartuKePDF);

    modal.addEventListener('click', (e) => {
        if (e.target === modal) tutupModalCetakKartu();
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !modal.classList.contains('sembunyi')) {
            tutupModalCetakKartu();
        }
    });
}
