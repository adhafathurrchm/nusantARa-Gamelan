/**
 * Modul deteksi Quick Dwell (Tunjuk & Tahan ~0.5 detik).
 * Bebas gestur rumit, bebas salah pukul saat menggeser tangan, dan tetap pas dengan tempo lagu.
 */

const DWELL_MS = 500;         // Durasi tahan untuk pukulan pertama (ms)
const REPEAT_DWELL_MS = 750;  // Durasi tahan lanjutan (~80 BPM) jika user menahan di nada sama (ms)
const MAX_HOLD_MOVE_PX = 12;  // Batas gerak per frame agar geseran tidak memicu dwell

const stateTangan = {};       // { [pointerId]: { nadaId, mulaiDwell, durasiTarget, lastX, lastY } }

/**
 * Mereset state dwell saat tangan hilang dari kamera.
 */
export function resetEMA(pointerId = null) {
    if (pointerId !== null) {
        delete stateTangan[pointerId];
    } else {
        for (const key in stateTangan) delete stateTangan[key];
    }
}

function cariHitboxDiTitik(titik, daftarHitbox, posisiInstrumen) {
    if (!titik || !Array.isArray(daftarHitbox) || !posisiInstrumen || !posisiInstrumen.w || !posisiInstrumen.h) {
        return null;
    }
    for (const nada of daftarHitbox) {
        const { hitbox } = nada;
        const absXMin = posisiInstrumen.x + ((1 - hitbox.xMax) * posisiInstrumen.w);
        const absXMax = posisiInstrumen.x + ((1 - hitbox.xMin) * posisiInstrumen.w);
        const absYMin = posisiInstrumen.y + (hitbox.yMin * posisiInstrumen.h);
        const absYMax = posisiInstrumen.y + (hitbox.yMax * posisiInstrumen.h);

        if (titik.x >= absXMin && titik.x <= absXMax && titik.y >= absYMin && titik.y <= absYMax) {
            return nada;
        }
    }
    return null;
}

/**
 * Deteksi apakah ujung jari telunjuk menunjuk dan menahan sebentar di atas hitbox nada.
 *
 * @param {Number|String} pointerId - ID unik tangan (0, 1)
 * @param {Object} titikUjung - { x, y } ujung telunjuk (landmark 8 dalam piksel kanvas)
 * @param {Array|null} daftarHitbox - Daftar nada instrumen aktif
 * @param {Object} posisiInstrumen - { x, y, w, h }
 * @param {Function} cbInteraksi - Callback saat dwell penuh: (idNada, titikUjung)
 */
export function deteksiDwell(pointerId, titikUjung, daftarHitbox, posisiInstrumen, cbInteraksi, opsi = {}) {
    if (!titikUjung) {
        resetEMA(pointerId);
        return null;
    }

    if (!stateTangan[pointerId]) {
        stateTangan[pointerId] = {
            nadaId: null,
            mulaiDwell: 0,
            durasiTarget: DWELL_MS,
            lastX: null,
            lastY: null,
        };
    }

    const st = stateTangan[pointerId];
    const sekarang = performance.now();
    const gerak = st.lastX !== null ? Math.hypot(titikUjung.x - st.lastX, titikUjung.y - st.lastY) : 0;
    st.lastX = titikUjung.x;
    st.lastY = titikUjung.y;

    const nadaHover = cariHitboxDiTitik(titikUjung, daftarHitbox, posisiInstrumen);

    if (!nadaHover) {
        st.nadaId = null;
        st.mulaiDwell = 0;
        st.durasiTarget = DWELL_MS;
        return { nadaHover: null, progres: 0, baruBerbunyi: false, terkunci: false };
    }

    if (opsi && opsi.idNadaTerkunci && nadaHover.id === opsi.idNadaTerkunci) {
        st.nadaId = null;
        st.mulaiDwell = 0;
        st.durasiTarget = DWELL_MS;
        return { nadaHover, progres: 0, baruBerbunyi: false, terkunci: true };
    }

    if (nadaHover.id !== st.nadaId) {
        st.nadaId = nadaHover.id;
        st.mulaiDwell = sekarang;
        st.durasiTarget = DWELL_MS;
        return { nadaHover, progres: 0, baruBerbunyi: false, terkunci: false };
    }

    if (gerak > MAX_HOLD_MOVE_PX) {
        st.mulaiDwell = sekarang;
        return { nadaHover, progres: 0, baruBerbunyi: false, terkunci: false };
    }

    const elapsed = sekarang - st.mulaiDwell;
    const progres = Math.min(1, elapsed / st.durasiTarget);

    if (elapsed >= st.durasiTarget) {
        if (cbInteraksi) cbInteraksi(nadaHover.id, { x: titikUjung.x, y: titikUjung.y });
        st.mulaiDwell = sekarang;
        st.durasiTarget = REPEAT_DWELL_MS;
        return { nadaHover, progres: 1, baruBerbunyi: true, terkunci: false };
    }

    return { nadaHover, progres, baruBerbunyi: false, terkunci: false };
}
