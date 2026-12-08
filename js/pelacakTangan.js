/**
 * Modul Pelacak Tangan yang berkomunikasi dengan Web Worker MediaPipe.
 */

let pekerja = null;
let callbackDeteksi = null;

const EMA_MIN = 0.45; // Stabil saat jari diam untuk dwell
const EMA_MAX = 0.92; // Sangat responsif saat tangan bergerak cepat (minim delay)
const DELTA_DIAM = 0.003;
const DELTA_CEPAT = 0.015;
let daftarTanganSebelumnya = []; 
let sedangMemproses = false;

export function isPelacakSibuk() {
    return sedangMemproses;
}

export function hentikanPelacak() {
    if (pekerja) {
        pekerja.terminate();
        pekerja = null;
    }
    sedangMemproses = false;
    callbackDeteksi = null;
    daftarTanganSebelumnya = [];
}

export function inisialisasiPelacak(onSiap, onDeteksi) {
    if (pekerja) {
        hentikanPelacak();
    }

    callbackDeteksi = onDeteksi;
    let sudahSiap = false;
    
    // Memulai Web Worker sebagai Classic Worker kembali karena MediaPipe membutuhkan 'importScripts' secara internal
    pekerja = new Worker('js/pekerjaMediaPipe.js');
    
    pekerja.onmessage = (event) => {
        const pesan = event.data;
        
        if (pesan.tipe === 'SIAP') {
            sudahSiap = true;
            console.log("Web Worker MediaPipe berhasil diinisialisasi.");
            if (onSiap) onSiap(true);
        } else if (pesan.tipe === 'SIAP_GAGAL') {
            sudahSiap = true;
            console.error("Web Worker gagal menginisialisasi MediaPipe sepenuhnya.");
            if (onSiap) onSiap(false); // Tetap resolve agar UI tidak hang selamanya
        } else if (pesan.tipe === 'HASIL_DETEKSI') {
            const posisiMentah = pesan.tangan;
            const posisiHalus = terapkanEMA(posisiMentah); 
            
            if (callbackDeteksi) {
                callbackDeteksi(posisiHalus);
            }
            sedangMemproses = false; // Buka kunci antrean frame
        } else if (pesan.tipe === 'ERROR_DETEKSI') {
            sedangMemproses = false; // Buka kunci antrean jika error
        }
    };
    
    pekerja.onerror = (error) => {
        console.error("Terjadi masalah pada Web Worker Pelacak:", error.message);
        sedangMemproses = false;
        if (!sudahSiap) {
            sudahSiap = true;
            if (onSiap) onSiap(false);
        }
    };
}

export async function kirimFrameVideoKePekerja(elemenVideo, timestamp) {
    if (!pekerja || sedangMemproses) return;
    
    try {
        sedangMemproses = true; // Kunci antrean sampai worker merespons
        
        const vw = elemenVideo.videoWidth;
        const vh = elemenVideo.videoHeight;
        if (!vw || !vh) {
            sedangMemproses = false;
            return;
        }

        // Perkecil frame ke lebar maks 320px agar transfer & inferensi MediaPipe super cepat
        const skala = Math.min(1, 320 / vw);
        const targetW = Math.max(160, Math.round(vw * skala));
        const targetH = Math.max(120, Math.round(vh * skala));

        let frameData = null;
        let isImageData = false;
        
        try {
            if (skala < 1) {
                try {
                    frameData = await createImageBitmap(elemenVideo, {
                        resizeWidth: targetW,
                        resizeHeight: targetH,
                        resizeQuality: 'low'
                    });
                } catch (_) {
                    frameData = await createImageBitmap(elemenVideo);
                }
            } else {
                frameData = await createImageBitmap(elemenVideo);
            }
        } catch (errBitmap) {
            // Fallback iOS Safari lama yang tidak mendukung createImageBitmap untuk elemen video
            if (!window.canvasFallback) {
                window.canvasFallback = document.createElement('canvas');
                window.ctxFallback = window.canvasFallback.getContext('2d', { willReadFrequently: true });
            }
            window.canvasFallback.width = targetW;
            window.canvasFallback.height = targetH;
            window.ctxFallback.drawImage(elemenVideo, 0, 0, targetW, targetH);
            frameData = window.ctxFallback.getImageData(0, 0, targetW, targetH);
            isImageData = true;
        }

        let transferList = [];
        if (!isImageData) {
            transferList = [frameData]; // Transfer ImageBitmap untuk zero-copy
        } // Jika ImageData, biarkan dikloning otomatis agar aman di Safari

        pekerja.postMessage({ 
            tipe: 'PROSES_FRAME', 
            frame: frameData,
            timestamp: timestamp,
            isImageData: isImageData
        }, transferList); 
        
        // Jangan atur sedangMemproses = false di sini. 
        // Biarkan diatur saat pekerja merespons dengan HASIL_DETEKSI.
    } catch (e) {
        console.error("Gagal mentransfer frame ke worker", e);
        sedangMemproses = false;
    }
}

// Logika Velocity-Adaptive EMA Smoothing untuk multi-tangan (responsif saat bergerak, stabil saat diam)
export function terapkanEMA(daftarTanganBaru) {
    if (!Array.isArray(daftarTanganBaru) || daftarTanganBaru.length === 0) {
        daftarTanganSebelumnya = [];
        return daftarTanganBaru;
    }

    if (daftarTanganBaru.length !== daftarTanganSebelumnya.length) {
        daftarTanganSebelumnya = daftarTanganBaru.map(tangan =>
            tangan.map(titik => ({ x: titik.x, y: titik.y }))
        );
        return daftarTanganSebelumnya;
    }

    for (let i = 0; i < daftarTanganBaru.length; i++) {
        const tanganBaru = daftarTanganBaru[i];
        const tanganLama = daftarTanganSebelumnya[i];

        for (let j = 0; j < tanganBaru.length; j++) {
            const dx = tanganBaru[j].x - tanganLama[j].x;
            const dy = tanganBaru[j].y - tanganLama[j].y;
            const delta = Math.hypot(dx, dy);

            let alpha = EMA_MIN;
            if (delta >= DELTA_CEPAT) {
                alpha = EMA_MAX;
            } else if (delta > DELTA_DIAM) {
                const t = (delta - DELTA_DIAM) / (DELTA_CEPAT - DELTA_DIAM);
                alpha = EMA_MIN + t * (EMA_MAX - EMA_MIN);
            }

            tanganLama[j].x = (alpha * tanganBaru[j].x) + ((1 - alpha) * tanganLama[j].x);
            tanganLama[j].y = (alpha * tanganBaru[j].y) + ((1 - alpha) * tanganLama[j].y);
        }
    }

    return daftarTanganSebelumnya;
}
