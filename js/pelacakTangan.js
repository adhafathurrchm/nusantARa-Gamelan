/**
 * Modul Pelacak Tangan MediaPipe dengan Web Worker dan fallback/mode utama Main-Thread (iOS Safari).
 */

const isIOS = typeof navigator !== 'undefined' && (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
);

const URL_BUNDLE_CDN_14 = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs';
const URL_WASM_CDN_14 = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const URL_BUNDLE_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/vision_bundle.mjs';
const URL_WASM_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm';
const URL_MODEL_CDN = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

let pekerja = null;
let pelacakMainThread = null;
let modeMainThread = false;
let canvasMainThread = null;
let ctxMainThread = null;
let timestampTerakhir = 0;
let timerFallbackWorker = null;
let sesiPelacakId = 0;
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
    sesiPelacakId++;
    if (timerFallbackWorker) {
        clearTimeout(timerFallbackWorker);
        timerFallbackWorker = null;
    }
    if (pekerja) {
        pekerja.terminate();
        pekerja = null;
    }
    if (pelacakMainThread) {
        try {
            pelacakMainThread.close?.();
        } catch (_) {}
        pelacakMainThread = null;
    }
    modeMainThread = false;
    canvasMainThread = null;
    ctxMainThread = null;
    timestampTerakhir = 0;
    sedangMemproses = false;
    callbackDeteksi = null;
    daftarTanganSebelumnya = [];
}

function bersihkanGlobalWasm() {
    try {
        self.ModuleFactory = undefined;
        self.Module = undefined;
    } catch (_) {}
}

async function inisialisasiPelacakMainThread(onSiap, sesiId) {
    try {
        const urlBundleLokal = new URL('../aset/mediapipe/vision_bundle.mjs', import.meta.url).href;
        const urlWasmLokal = new URL('../aset/mediapipe/wasm', import.meta.url).href;
        const urlModelLokal = new URL('../aset/mediapipe/hand_landmarker.task', import.meta.url).href;

        const daftarSumber = isIOS
            ? [
                { nama: 'cdn-0.10.14', bundleUrl: URL_BUNDLE_CDN_14, wasmUrl: URL_WASM_CDN_14 },
                { nama: 'lokal', bundleUrl: urlBundleLokal, wasmUrl: urlWasmLokal },
                { nama: 'cdn-0.10.3', bundleUrl: URL_BUNDLE_CDN, wasmUrl: URL_WASM_CDN }
            ]
            : [
                { nama: 'lokal', bundleUrl: urlBundleLokal, wasmUrl: urlWasmLokal },
                { nama: 'cdn-0.10.14', bundleUrl: URL_BUNDLE_CDN_14, wasmUrl: URL_WASM_CDN_14 },
                { nama: 'cdn-0.10.3', bundleUrl: URL_BUNDLE_CDN, wasmUrl: URL_WASM_CDN }
            ];

        const urutanDelegate = isIOS ? ['CPU', 'GPU'] : ['GPU', 'CPU'];
        const daftarModel = [urlModelLokal, URL_MODEL_CDN];

        let instansi = null;
        let errorTerakhir = null;

        for (const sumber of daftarSumber) {
            if (sesiId !== sesiPelacakId) return;
            try {
                const modul = await import(sumber.bundleUrl);
                if (sesiId !== sesiPelacakId) return;

                const vision = await modul.FilesetResolver.forVisionTasks(sumber.wasmUrl);
                if (sesiId !== sesiPelacakId) return;

                for (const modelAssetPath of daftarModel) {
                    for (const delegate of urutanDelegate) {
                        if (sesiId !== sesiPelacakId) return;
                        bersihkanGlobalWasm();
                        try {
                            instansi = await modul.HandLandmarker.createFromOptions(vision, {
                                baseOptions: { modelAssetPath, delegate },
                                runningMode: 'VIDEO',
                                numHands: 2,
                                minHandDetectionConfidence: 0.45,
                                minHandPresenceConfidence: 0.45,
                                minTrackingConfidence: 0.45
                            });
                            console.log(`MediaPipe Main-Thread berhasil (${sumber.nama}, delegate: ${delegate}).`);
                            break;
                        } catch (errCreate) {
                            errorTerakhir = errCreate;
                            console.warn(`MediaPipe Main-Thread gagal (${sumber.nama}, ${delegate}):`, errCreate);
                        }
                    }
                    if (instansi) break;
                }
            } catch (errSumber) {
                errorTerakhir = errSumber;
                console.warn(`Sumber MediaPipe ${sumber.nama} gagal dimuat:`, errSumber);
            }
            if (instansi) break;
        }

        if (sesiId !== sesiPelacakId) {
            instansi?.close?.();
            return;
        }

        if (!instansi) {
            throw errorTerakhir || new Error("Gagal membuat HandLandmarker di main thread.");
        }

        pelacakMainThread = instansi;
        modeMainThread = true;
        if (onSiap) onSiap(true);
    } catch (err) {
        if (sesiId !== sesiPelacakId) return;
        console.error("Inisialisasi MediaPipe Main-Thread gagal total:", err);
        modeMainThread = false;
        pelacakMainThread = null;
        const ringkasError = (err?.message || String(err || 'unknown')).slice(0, 100);
        if (onSiap) onSiap(false, ringkasError);
    }
}

export function inisialisasiPelacak(onSiap, onDeteksi) {
    if (pekerja || pelacakMainThread || timerFallbackWorker) {
        hentikanPelacak();
    }

    const sesiId = sesiPelacakId;
    callbackDeteksi = onDeteksi;

    if (isIOS) {
        console.log("Perangkat iOS terdeteksi, menjalankan MediaPipe di main thread.");
        inisialisasiPelacakMainThread(onSiap, sesiId);
        return;
    }

    let sudahSiap = false;
    const alihkanKeMainThread = (alasan) => {
        if (sudahSiap || sesiId !== sesiPelacakId) return;
        sudahSiap = true;
        if (timerFallbackWorker) {
            clearTimeout(timerFallbackWorker);
            timerFallbackWorker = null;
        }
        if (pekerja) {
            pekerja.terminate();
            pekerja = null;
        }
        console.warn(`Web Worker MediaPipe ${alasan}, beralih ke mode main thread.`);
        inisialisasiPelacakMainThread(onSiap, sesiId);
    };

    try {
        // Memulai Web Worker sebagai Classic Worker kembali karena MediaPipe membutuhkan 'importScripts' secara internal
        pekerja = new Worker('js/pekerjaMediaPipe.js');
    } catch (errWorker) {
        console.warn("Gagal membuat Web Worker MediaPipe:", errWorker);
        inisialisasiPelacakMainThread(onSiap, sesiId);
        return;
    }

    timerFallbackWorker = setTimeout(() => {
        alihkanKeMainThread("melebihi batas waktu inisialisasi");
    }, 12000);

    pekerja.onmessage = (event) => {
        if (sesiId !== sesiPelacakId) return;
        const pesan = event.data;

        if (pesan.tipe === 'SIAP') {
            if (sudahSiap) return;
            sudahSiap = true;
            if (timerFallbackWorker) {
                clearTimeout(timerFallbackWorker);
                timerFallbackWorker = null;
            }
            console.log("Web Worker MediaPipe berhasil diinisialisasi.");
            if (onSiap) onSiap(true);
        } else if (pesan.tipe === 'SIAP_GAGAL') {
            alihkanKeMainThread("gagal menginisialisasi MediaPipe");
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
        alihkanKeMainThread("mengalami error");
    };
}

export async function kirimFrameVideoKePekerja(elemenVideo, timestamp) {
    if ((!pekerja && !(modeMainThread && pelacakMainThread)) || sedangMemproses) return;
    
    try {
        sedangMemproses = true; // Kunci antrean sampai deteksi selesai
        
        const vw = elemenVideo.videoWidth;
        const vh = elemenVideo.videoHeight;
        if (!vw || !vh) {
            sedangMemproses = false;
            return;
        }

        const ts = Math.max(timestampTerakhir + 1, Math.round(timestamp || performance.now()));
        timestampTerakhir = ts;

        if (modeMainThread && pelacakMainThread) {
            try {
                const skala = Math.min(1, 256 / vw);
                const targetW = Math.max(128, Math.round(vw * skala));
                const targetH = Math.max(96, Math.round(vh * skala));

                if (!canvasMainThread) {
                    canvasMainThread = document.createElement('canvas');
                    ctxMainThread = canvasMainThread.getContext('2d', { willReadFrequently: true });
                }
                if (canvasMainThread.width !== targetW || canvasMainThread.height !== targetH) {
                    canvasMainThread.width = targetW;
                    canvasMainThread.height = targetH;
                }

                ctxMainThread.drawImage(elemenVideo, 0, 0, targetW, targetH);
                const hasil = pelacakMainThread.detectForVideo(canvasMainThread, ts);

                const daftarTangan = [];
                if (hasil && hasil.landmarks) {
                    for (const tangan of hasil.landmarks) {
                        daftarTangan.push(tangan.map((lm) => ({ x: lm.x, y: lm.y })));
                    }
                }

                const posisiHalus = terapkanEMA(daftarTangan);
                if (callbackDeteksi) {
                    callbackDeteksi(posisiHalus);
                }
            } catch (errMain) {
                console.error("Error deteksi MediaPipe main thread:", errMain);
            } finally {
                sedangMemproses = false;
            }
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
            timestamp: ts,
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
