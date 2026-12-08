/**
 * Helper aksesibilitas modal: pemindahan fokus, focus trap (Tab), dan pengembalian fokus saat ditutup.
 */

const fokusSebelumnya = new WeakMap();
const modalTerpasang = new WeakSet();

function modalTerbuka(modalEl) {
    return Boolean(
        modalEl &&
        !modalEl.classList.contains('sembunyi') &&
        !modalEl.classList.contains('hidden')
    );
}

function ambilElemenFokus(modalEl) {
    if (!modalEl) return [];
    const kandidat = modalEl.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    return Array.from(kandidat).filter((el) => el.offsetParent !== null);
}

export function pasangFocusTrapModal(modalEl) {
    if (!modalEl || modalTerpasang.has(modalEl)) return;
    modalTerpasang.add(modalEl);

    modalEl.addEventListener('keydown', (e) => {
        if (e.key !== 'Tab' || !modalTerbuka(modalEl)) return;
        const daftar = ambilElemenFokus(modalEl);
        if (daftar.length === 0) return;

        const pertama = daftar[0];
        const terakhir = daftar[daftar.length - 1];

        if (e.shiftKey && document.activeElement === pertama) {
            e.preventDefault();
            terakhir.focus();
        } else if (!e.shiftKey && document.activeElement === terakhir) {
            e.preventDefault();
            pertama.focus();
        }
    });
}

export function simpanDanPindahFokusModal(modalEl) {
    if (!modalEl) return;
    pasangFocusTrapModal(modalEl);
    if (document.activeElement instanceof HTMLElement) {
        fokusSebelumnya.set(modalEl, document.activeElement);
    }
    requestAnimationFrame(() => {
        if (!modalTerbuka(modalEl)) return;
        const daftar = ambilElemenFokus(modalEl);
        if (daftar.length > 0) {
            daftar[0].focus();
        }
    });
}

export function kembalikanFokusModal(modalEl) {
    if (!modalEl) return;
    const target = fokusSebelumnya.get(modalEl);
    fokusSebelumnya.delete(modalEl);
    if (target && document.contains(target) && typeof target.focus === 'function') {
        target.focus();
    }
}
