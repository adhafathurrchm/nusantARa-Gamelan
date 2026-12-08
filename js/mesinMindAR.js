/**
 * Modul untuk menangani image tracking dengan MindAR (Core tanpa 3D engine).
 */

const MINDAR_LOKAL_URL = '../aset/mindar/mindar-image.prod.js';
const MINDAR_CDN_URL = 'https://cdn.jsdelivr.net/npm/mind-ar@1.2.5/dist/mindar-image.prod.js';

let mindarController = null;
let streamKamera = null;
let proxyRafId = null;
let canvasProxyAktif = null;
let ctxProxyAktif = null;
let dimensiProxy = { w: 0, h: 0 };
let proxyAktif = false;
let mindarSedangBerjalan = false;
let lastProxyTime = 0;
const INTERVAL_PROXY_MS = 66; // ~15 FPS sudah cukup untuk deteksi kartu tanpa membebani CPU
const videoElement = document.getElementById('videoKamera');

// Callback untuk memberitahu UI saat target terdeteksi / hilang
let onTargetDitemukan = null;
let onTargetHilang = null;
let onMatrixUpdate = null;

// Status tracking aktif per targetIndex
let targetAktif = new Map();

async function muatMindAR() {
    if (window.MINDAR && window.MINDAR.IMAGE) return;
    try {
        await import(MINDAR_LOKAL_URL);
    } catch (errLokal) {
        console.warn('[MindAR] Gagal memuat bundle lokal, mencoba CDN...', errLokal);
        await import(MINDAR_CDN_URL);
    }
    if (!window.MINDAR || !window.MINDAR.IMAGE) {
        throw new Error('MINDAR_LOAD_FAILED');
    }
}

/**
 * Meminta akses kamera dan mengatur resolusi video.
 */
export async function mulaiKamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('HTTPS_REQUIRED');
    }

    try {
        streamKamera = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: { ideal: 'user' },
                width: { ideal: 640 },
                height: { ideal: 480 },
                frameRate: { ideal: 60 }
            },
            audio: false
        });
        videoElement.srcObject = streamKamera;

        return new Promise((resolve, reject) => {
            let cekDimensi = null;
            const timeout = setTimeout(() => {
                if (cekDimensi) clearInterval(cekDimensi);
                reject(new Error('CAMERA_TIMEOUT'));
            }, 10000);

            videoElement.onloadedmetadata = () => {
                videoElement.play().catch(() => {});
                cekDimensi = setInterval(() => {
                    if (videoElement.videoWidth > 0 && videoElement.videoHeight > 0) {
                        clearInterval(cekDimensi);
                        clearTimeout(timeout);
                        resolve(true);
                    }
                }, 100);
            };
        });
    } catch (e) {
        console.error("Akses kamera ditolak atau gagal:", e);
        throw e;
    }
}

/**
 * Menghentikan aliran kamera.
 */
export function hentikanKamera() {
    if (streamKamera) {
        streamKamera.getTracks().forEach(track => track.stop());
        streamKamera = null;
        videoElement.srcObject = null;
    }
}

/**
 * Memuat marker (.mind) dan menginisialisasi MindAR Controller.
 */
export async function inisialisasiMindAR(pathMarker, cbDitemukan, cbHilang, cbMatrix) {
    await muatMindAR();

    onTargetDitemukan = cbDitemukan;
    onTargetHilang = cbHilang;
    onMatrixUpdate = cbMatrix;

    const vw = videoElement.videoWidth;
    const vh = videoElement.videoHeight;

    if (vw === 0 || vh === 0) {
        throw new Error(`[MindAR] Dimensi video tidak valid (${vw}x${vh}). Kamera belum siap.`);
    }

    // Perkecil resolusi input MindAR (maks lebar 480px) agar deteksi kartu jauh lebih ringan
    const skalaMindAR = Math.min(1, 480 / vw);
    const mw = Math.max(160, Math.round(vw * skalaMindAR));
    const mh = Math.max(120, Math.round(vh * skalaMindAR));
    dimensiProxy = { w: mw, h: mh };
    console.log(`[MindAR] Inisialisasi Controller. Video: ${vw}x${vh}, Proxy MindAR: ${mw}x${mh}`);

    mindarController = new window.MINDAR.IMAGE.Controller({
        inputWidth: mw,
        inputHeight: mh,
        maxTrack: 1,
        warmupTolerance: 0,
        missTolerance: 10,
        onUpdate: (data) => {
            if (data.type === 'updateMatrix') {
                const index = data.targetIndex;
                const matrix = data.worldMatrix;

                if (matrix !== null) {
                    if (!targetAktif.has(index)) {
                        targetAktif.set(index, true);
                        if (onTargetDitemukan) onTargetDitemukan(index);
                    }
                    if (onMatrixUpdate) onMatrixUpdate(index, matrix);
                } else {
                    if (targetAktif.has(index)) {
                        targetAktif.delete(index);
                        if (onTargetHilang) onTargetHilang(index);
                    }
                }
            }
        }
    });

    // Muat file .mind dan setup tracker
    console.log("[MindAR] Memuat targets.mind...");
    const result = await mindarController.addImageTargets(pathMarker);
    console.log(`[MindAR] Target terload: ${result.dimensions?.length ?? result.imageList?.length ?? JSON.stringify(result)}`);

    // Canvas proxy downscaled untuk tf.browser.fromPixels agar ringan & stabil lintas browser
    canvasProxyAktif = document.createElement('canvas');
    canvasProxyAktif.width = mw;
    canvasProxyAktif.height = mh;
    ctxProxyAktif = canvasProxyAktif.getContext('2d', { willReadFrequently: true });

    if (videoElement.readyState >= 2) {
        ctxProxyAktif.drawImage(videoElement, 0, 0, mw, mh);
    }

    try {
        await mindarController.dummyRun(canvasProxyAktif);
    } catch (e) {
        console.warn("[MindAR] dummyRun dilewati:", e.message);
    }

    lanjutkanMindAR();
    console.log("[MindAR] processVideo loop dimulai.");
}

function updateProxy(now = 0) {
    if (!proxyAktif || !ctxProxyAktif || !canvasProxyAktif) return;
    if (now - lastProxyTime >= INTERVAL_PROXY_MS && videoElement.readyState >= 2) {
        lastProxyTime = now;
        ctxProxyAktif.drawImage(videoElement, 0, 0, dimensiProxy.w, dimensiProxy.h);
    }
    proxyRafId = requestAnimationFrame(updateProxy);
}

/**
 * Menjeda pelacakan kartu MindAR (misalnya saat instrumen sudah aktif / mode manual)
 * agar CPU/GPU fokus ke pelacakan tangan.
 */
export function jedaMindAR() {
    proxyAktif = false;
    if (proxyRafId !== null) {
        cancelAnimationFrame(proxyRafId);
        proxyRafId = null;
    }
    if (mindarController && mindarSedangBerjalan) {
        try {
            mindarController.stopProcessVideo();
        } catch (e) { /* abaikan */ }
    }
    mindarSedangBerjalan = false;
}

/**
 * Melanjutkan kembali pelacakan kartu MindAR saat kembali ke mode Auto scan.
 */
export function lanjutkanMindAR() {
    if (!mindarController || !canvasProxyAktif || mindarSedangBerjalan) return;
    proxyAktif = true;
    lastProxyTime = 0;
    if (proxyRafId === null) {
        proxyRafId = requestAnimationFrame(updateProxy);
    }
    mindarSedangBerjalan = true;
    mindarController.processVideo(canvasProxyAktif);
}

export function bersihkanMindAR() {
    jedaMindAR();
    if (mindarController) {
        try {
            if (typeof mindarController.dispose === 'function') {
                mindarController.dispose();
            } else {
                mindarController.stopProcessVideo();
            }
        } catch (e) { /* abaikan jika belum berjalan */ }
        mindarController = null;
    }
    canvasProxyAktif = null;
    ctxProxyAktif = null;
    dimensiProxy = { w: 0, h: 0 };
    targetAktif.clear();
}

