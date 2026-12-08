/**
 * Panggung 3D Interaktif untuk Detail Sejarah Gamelan.
 * Menggunakan Three.js lokal (./aset/three/three.min.js) dengan geometri
 * prosedural untuk ke-8 instrumen gamelan Jawa, putar 360 derajat halus,
 * serta bunyi berurutan 1-per-1 per node saat tombol Bunyikan ditekan.
 */

import { inisialisasiAudio, muatAudio, mainkanAudio } from './mesinAudio.js';

let janjiThree = null;
let THREE = null;

let renderer = null;
let scene = null;
let camera = null;
let wadahEl = null;
let gambarFallbackEl = null;

let grupPedestal = null;
let grupInstrumen = null;
let cincinPedestal = null;
let daftarNode3D = [];
let nodeSorotAktif = null;
let energiSorotNode = 0;

let rafId = 0;
let resizeObserver = null;
let aktif = false;
let audioUrutanAktif = [];
let jedaBunyiAktif = 380;
let sedangBerbunyi = false;
const timerUrutan = [];

// State orbit kamera (spherical)
const SUDUT_Y_AWAL = 0.42;
const SUDUT_X_AWAL = 0.34;
const JARAK_AWAL = 4.8;

let targetYaw = SUDUT_Y_AWAL;
let targetPitch = SUDUT_X_AWAL;
let targetJarak = JARAK_AWAL;
let curYaw = SUDUT_Y_AWAL;
let curPitch = SUDUT_X_AWAL;
let curJarak = JARAK_AWAL;

let menyeret = false;
let gerakSeretTotal = 0;
let pointerX = 0;
let pointerY = 0;

// State animasi pukulan / getar
let energiGetar = 0;
let waktuTerakhir = 0;

function apakahGerakTerbatas() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function muatThreeJS() {
    if (window.THREE) return Promise.resolve(window.THREE);
    if (janjiThree) return janjiThree;

    janjiThree = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = './aset/three/three.min.js';
        script.async = true;
        script.onload = () => {
            if (window.THREE) resolve(window.THREE);
            else reject(new Error('THREE_NOT_FOUND'));
        };
        script.onerror = () => reject(new Error('THREE_LOAD_FAILED'));
        document.head.appendChild(script);
    });

    return janjiThree;
}

function buatMaterial(T) {
    return {
        kayuGelap: new T.MeshStandardMaterial({ color: 0x4a1d0b, roughness: 0.52, metalness: 0.08 }),
        kayuTerang: new T.MeshStandardMaterial({ color: 0x7a3414, roughness: 0.46, metalness: 0.1 }),
        ukirEmas: new T.MeshStandardMaterial({ color: 0xf2b437, roughness: 0.28, metalness: 0.85 }),
        perunggu: new T.MeshStandardMaterial({ color: 0xc98a2b, roughness: 0.26, metalness: 0.88 }),
        perungguGelap: new T.MeshStandardMaterial({ color: 0x5c3718, roughness: 0.45, metalness: 0.65 }),
        penconKilap: new T.MeshStandardMaterial({
            color: 0xffdc78,
            roughness: 0.16,
            metalness: 0.94,
            emissive: 0x3b1f04,
            emissiveIntensity: 0.22
        }),
        kulit: new T.MeshStandardMaterial({ color: 0xe6cb99, roughness: 0.72, metalness: 0.04 }),
        taliJanget: new T.MeshStandardMaterial({ color: 0xf6e6c2, roughness: 0.65, metalness: 0.05 }),
        pijak: new T.MeshStandardMaterial({ color: 0x2a0f06, roughness: 0.65, metalness: 0.2 })
    };
}

function buatPotPencon(T, mat, skala = 1, berLeher = true) {
    const g = new T.Group();

    const badan = new T.Mesh(
        new T.CylinderGeometry(0.18 * skala, 0.145 * skala, (berLeher ? 0.15 : 0.12) * skala, 28),
        mat.perunggu
    );
    badan.position.y = 0.07 * skala;
    g.add(badan);

    const bahu = new T.Mesh(
        new T.SphereGeometry(0.18 * skala, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.45),
        mat.perunggu
    );
    bahu.scale.y = 0.42;
    bahu.position.y = (berLeher ? 0.14 : 0.12) * skala;
    g.add(bahu);

    const pencon = new T.Mesh(
        new T.SphereGeometry(0.068 * skala, 24, 16),
        mat.penconKilap.clone()
    );
    pencon.scale.y = 0.85;
    pencon.position.y = (berLeher ? 0.21 : 0.18) * skala;
    g.add(pencon);

    return { grup: g, pencon };
}

function bangunGong(T, mat) {
    const g = new T.Group();
    const nodes = [];

    [-1.12, 1.12].forEach((x) => {
        const alas = new T.Mesh(new T.BoxGeometry(0.26, 0.16, 0.72), mat.kayuGelap);
        alas.position.set(x, 0.08, 0);
        g.add(alas);

        const tiang = new T.Mesh(new T.CylinderGeometry(0.075, 0.09, 2.15, 16), mat.kayuGelap);
        tiang.position.set(x, 1.15, 0);
        g.add(tiang);

        const gelang = new T.Mesh(new T.TorusGeometry(0.092, 0.024, 10, 20), mat.ukirEmas);
        gelang.rotation.x = Math.PI / 2;
        gelang.position.set(x, 1.75, 0);
        g.add(gelang);
    });

    const palang = new T.Mesh(new T.BoxGeometry(2.65, 0.15, 0.18), mat.kayuGelap);
    palang.position.set(0, 2.24, 0);
    g.add(palang);

    const mahkota = new T.Mesh(new T.BoxGeometry(1.15, 0.16, 0.2), mat.ukirEmas);
    mahkota.position.set(0, 2.38, 0);
    g.add(mahkota);

    [-0.24, 0.24].forEach((x) => {
        const tali = new T.Mesh(new T.CylinderGeometry(0.016, 0.016, 0.44, 10), mat.taliJanget);
        tali.position.set(x, 2.02, 0);
        g.add(tali);
    });

    const gong = new T.Group();
    gong.position.set(0, 1.18, 0);

    const piringan = new T.Mesh(new T.CylinderGeometry(0.76, 0.76, 0.22, 40), mat.perunggu);
    piringan.rotation.x = Math.PI / 2;
    gong.add(piringan);

    const bibir = new T.Mesh(new T.TorusGeometry(0.74, 0.08, 16, 40), mat.perungguGelap);
    gong.add(bibir);

    const cekung = new T.Mesh(new T.CylinderGeometry(0.56, 0.56, 0.25, 36), mat.perunggu);
    cekung.rotation.x = Math.PI / 2;
    gong.add(cekung);

    const penconDepan = new T.Mesh(new T.SphereGeometry(0.21, 28, 20), mat.penconKilap.clone());
    penconDepan.scale.z = 0.68;
    penconDepan.position.z = 0.14;
    gong.add(penconDepan);

    const cincinDepan = new T.Mesh(new T.TorusGeometry(0.26, 0.022, 10, 32), mat.ukirEmas);
    cincinDepan.position.z = 0.125;
    gong.add(cincinDepan);

    nodes.push({ obj: gong, mat: penconDepan.material });
    g.add(gong);
    g.scale.setScalar(0.76);
    g.position.y = -0.78;
    return { model: g, nodes };
}

function bangunBonang(T, mat, skalaPot = 1) {
    const g = new T.Group();
    const nodes = [];

    const panjang = 2.65;
    const lebar = 0.92;
    const tinggi = 0.52;

    const rangka = new T.Mesh(new T.BoxGeometry(panjang, tinggi, lebar), mat.kayuGelap);
    rangka.position.y = tinggi * 0.5 + 0.1;
    g.add(rangka);

    const lisEmas = new T.Mesh(new T.BoxGeometry(panjang + 0.04, 0.06, lebar + 0.04), mat.ukirEmas);
    lisEmas.position.y = tinggi + 0.1;
    g.add(lisEmas);

    [-1.12, 1.12].forEach((x) => {
        [-0.36, 0.36].forEach((z) => {
            const kaki = new T.Mesh(new T.CylinderGeometry(0.065, 0.05, 0.14, 12), mat.kayuTerang);
            kaki.position.set(x, 0.07, z);
            g.add(kaki);
        });
    });

    const kolom = 7;
    const jarakX = (panjang - 0.52) / (kolom - 1);
    [-0.22, 0.22].forEach((z, barisIdx) => {
        for (let i = 0; i < kolom; i++) {
            const x = -((kolom - 1) * jarakX) * 0.5 + i * jarakX;
            const s = (0.86 - (i % 3) * 0.04) * skalaPot;
            const { grup, pencon } = buatPotPencon(T, mat, s, true);
            grup.position.set(x, tinggi + 0.12, z);
            g.add(grup);
            if (barisIdx === 0) {
                nodes.push({ obj: grup, mat: pencon.material });
            }
        }
    });

    g.position.y = -0.78;
    return { model: g, nodes };
}

function bangunKenong(T, mat) {
    const g = new T.Group();
    const nodes = [];

    const kotak = new T.Mesh(new T.BoxGeometry(1.55, 0.56, 1.55), mat.kayuGelap);
    kotak.position.y = 0.34;
    g.add(kotak);

    const lis = new T.Mesh(new T.BoxGeometry(1.62, 0.07, 1.62), mat.ukirEmas);
    lis.position.y = 0.62;
    g.add(lis);

    [-0.38, 0.38].forEach((x) => {
        const { grup, pencon } = buatPotPencon(T, mat, 1.9, true);
        grup.position.set(x, 0.65, 0);
        g.add(grup);
        nodes.push({ obj: grup, mat: pencon.material });
    });

    g.position.y = -0.78;
    return { model: g, nodes };
}

function bangunSaron(T, mat, skalaBilah = 1) {
    const g = new T.Group();
    const nodes = [];

    const panjang = 2.45 * skalaBilah;
    const lebar = 0.64 * skalaBilah;

    const badan = new T.Mesh(new T.BoxGeometry(panjang, 0.36, lebar), mat.kayuGelap);
    badan.position.y = 0.28;
    g.add(badan);

    const alas = new T.Mesh(new T.BoxGeometry(panjang * 0.88, 0.12, lebar * 0.85), mat.kayuTerang);
    alas.position.y = 0.06;
    g.add(alas);

    [-1, 1].forEach((arah) => {
        const ujung = new T.Mesh(new T.BoxGeometry(0.18, 0.52, lebar * 0.92), mat.ukirEmas);
        ujung.position.set(arah * (panjang * 0.5 + 0.06), 0.34, 0);
        g.add(ujung);
    });

    const jumlahBilah = 7;
    const rentangX = panjang - 0.42;
    for (let i = 0; i < jumlahBilah; i++) {
        const t = i / (jumlahBilah - 1);
        const x = -rentangX * 0.5 + t * rentangX;
        const pBilah = (0.48 - t * 0.12) * skalaBilah;
        const lBilah = (rentangX / jumlahBilah) * 0.78;
        const tBilah = 0.042 * (1.06 - t * 0.15);

        const bilah = new T.Mesh(new T.BoxGeometry(lBilah, tBilah, pBilah), mat.penconKilap.clone());
        bilah.position.set(x, 0.50, 0);
        g.add(bilah);
        nodes.push({ obj: bilah, mat: bilah.material });

        [-pBilah * 0.32, pBilah * 0.32].forEach((pz) => {
            const pasak = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.06, 8), mat.ukirEmas);
            pasak.position.set(x, 0.515, pz);
            g.add(pasak);
        });
    }

    g.scale.setScalar(1.06);
    g.position.y = -0.78;
    return { model: g, nodes };
}

function bangunKendang(T, mat) {
    const g = new T.Group();
    const nodes = [];

    [-0.65, 0.65].forEach((x) => {
        const kakiA = new T.Mesh(new T.BoxGeometry(0.1, 0.85, 0.1), mat.kayuGelap);
        kakiA.position.set(x, 0.38, 0);
        kakiA.rotation.x = 0.42;
        g.add(kakiA);

        const kakiB = new T.Mesh(new T.BoxGeometry(0.1, 0.85, 0.1), mat.kayuGelap);
        kakiB.position.set(x, 0.38, 0);
        kakiB.rotation.x = -0.42;
        g.add(kakiB);
    });

    const palangBawah = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 1.45, 12), mat.kayuTerang);
    palangBawah.rotation.z = Math.PI / 2;
    palangBawah.position.y = 0.25;
    g.add(palangBawah);

    const badanGrup = new T.Group();
    badanGrup.position.set(0, 0.78, 0);
    badanGrup.rotation.z = -0.14;

    const sisiKiri = new T.Mesh(new T.CylinderGeometry(0.56, 0.44, 1.05, 32), mat.kayuTerang);
    sisiKiri.rotation.z = Math.PI / 2;
    sisiKiri.position.x = -0.48;
    badanGrup.add(sisiKiri);

    const sisiKanan = new T.Mesh(new T.CylinderGeometry(0.36, 0.56, 1.05, 32), mat.kayuTerang);
    sisiKanan.rotation.z = Math.PI / 2;
    sisiKanan.position.x = 0.48;
    badanGrup.add(sisiKanan);

    const sabuk = new T.Mesh(new T.TorusGeometry(0.56, 0.035, 12, 32), mat.ukirEmas);
    sabuk.rotation.y = Math.PI / 2;
    badanGrup.add(sabuk);

    const kulitKiri = new T.Mesh(new T.CylinderGeometry(0.43, 0.43, 0.06, 32), mat.kulit.clone());
    kulitKiri.rotation.z = Math.PI / 2;
    kulitKiri.position.x = -1.01;
    badanGrup.add(kulitKiri);

    const bingkaiKiri = new T.Mesh(new T.TorusGeometry(0.44, 0.045, 12, 32), mat.kayuGelap);
    bingkaiKiri.rotation.y = Math.PI / 2;
    bingkaiKiri.position.x = -0.99;
    badanGrup.add(bingkaiKiri);

    const kulitKanan = new T.Mesh(new T.CylinderGeometry(0.35, 0.35, 0.06, 32), mat.kulit.clone());
    kulitKanan.rotation.z = Math.PI / 2;
    kulitKanan.position.x = 1.01;
    badanGrup.add(kulitKanan);

    const bingkaiKanan = new T.Mesh(new T.TorusGeometry(0.36, 0.04, 12, 32), mat.kayuGelap);
    bingkaiKanan.rotation.y = Math.PI / 2;
    bingkaiKanan.position.x = 0.99;
    badanGrup.add(bingkaiKanan);

    const jumlahTali = 10;
    for (let i = 0; i < jumlahTali; i++) {
        const a1 = (i / jumlahTali) * Math.PI * 2;
        const a2 = ((i + 0.5) / jumlahTali) * Math.PI * 2;
        const p1 = new T.Vector3(-0.98, Math.sin(a1) * 0.44, Math.cos(a1) * 0.44);
        const p2 = new T.Vector3(0.98, Math.sin(a2) * 0.36, Math.cos(a2) * 0.36);
        const jarakTali = p1.distanceTo(p2);
        const tali = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, jarakTali, 6), mat.taliJanget);
        tali.position.copy(p1).add(p2).multiplyScalar(0.5);
        tali.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), p2.clone().sub(p1).normalize());
        badanGrup.add(tali);
    }

    nodes.push({ obj: kulitKiri, mat: kulitKiri.material });
    nodes.push({ obj: kulitKanan, mat: kulitKanan.material });

    g.add(badanGrup);
    g.position.y = -0.77;
    return { model: g, nodes };
}

function bangunModelInstrumen(T, id, mat) {
    switch (id) {
        case 'gong': return bangunGong(T, mat);
        case 'bonang-barung': return bangunBonang(T, mat, 1.0);
        case 'bonang-penerus': return bangunBonang(T, mat, 0.78);
        case 'kenong': return bangunKenong(T, mat);
        case 'saron-barung': return bangunSaron(T, mat, 1.0);
        case 'saron-peking': return bangunSaron(T, mat, 0.84);
        case 'saron-demung': return bangunSaron(T, mat, 1.12);
        case 'kendang': return bangunKendang(T, mat);
        default: return bangunGong(T, mat);
    }
}

function perbaruiKamera() {
    if (!camera) return;
    const x = curJarak * Math.cos(curPitch) * Math.sin(curYaw);
    const y = curJarak * Math.sin(curPitch) + 0.04;
    const z = curJarak * Math.cos(curPitch) * Math.cos(curYaw);
    camera.position.set(x, y, z);
    camera.lookAt(0, -0.02, 0);
}

function sesuaikanUkuran() {
    if (!renderer || !camera || !wadahEl) return;
    const rect = wadahEl.getBoundingClientRect();
    const w = Math.max(120, Math.round(rect.width));
    const h = Math.max(120, Math.round(rect.height));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
}

function bersihkanGrup(grup) {
    if (!grup) return;
    grup.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
    });
    grup.clear();
}

function perbaruiLabelTombol(putar) {
    const labelEl = document.querySelector('#tombol-bunyi-detail-3d [data-label-bunyi-3d]');
    if (labelEl) labelEl.textContent = putar ? 'Hentikan' : 'Bunyikan';
}

function hentikanUrutanBunyi() {
    while (timerUrutan.length > 0) {
        clearTimeout(timerUrutan.pop());
    }
    sedangBerbunyi = false;
    if (nodeSorotAktif && nodeSorotAktif.mat) {
        nodeSorotAktif.mat.emissive?.setHex(0x3b1f04);
        nodeSorotAktif.mat.emissiveIntensity = 0.22;
        nodeSorotAktif.obj?.scale.set(1, 1, 1);
    }
    nodeSorotAktif = null;
    energiSorotNode = 0;
    perbaruiLabelTombol(false);
}

function sorotNode3D(indeks) {
    if (nodeSorotAktif && nodeSorotAktif.mat) {
        nodeSorotAktif.mat.emissive?.setHex(0x3b1f04);
        nodeSorotAktif.mat.emissiveIntensity = 0.22;
        nodeSorotAktif.obj?.scale.set(1, 1, 1);
    }
    if (daftarNode3D.length === 0) return;
    nodeSorotAktif = daftarNode3D[indeks % daftarNode3D.length];
    energiSorotNode = 1.0;
}

function loop(now) {
    if (!aktif || !renderer || !scene || !camera) {
        rafId = 0;
        return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - (waktuTerakhir || now)) * 0.001));
    waktuTerakhir = now;

    // Putar perlahan agar detail instrumen nyaman diamati
    if (!menyeret && !apakahGerakTerbatas()) {
        targetYaw += dt * 0.12;
    }

    curYaw += (targetYaw - curYaw) * 0.12;
    curPitch += (targetPitch - curPitch) * 0.12;
    curJarak += (targetJarak - curJarak) * 0.12;
    perbaruiKamera();

    if (grupInstrumen) {
        grupInstrumen.scale.set(1, 1, 1);
        grupInstrumen.rotation.z = 0;
    }

    if (energiGetar > 0.002) {
        energiGetar *= 0.88;
    } else {
        energiGetar = 0;
    }

    if (nodeSorotAktif) {
        if (energiSorotNode > 0.02) {
            const s = 1 + energiSorotNode * 0.05;
            nodeSorotAktif.obj?.scale.set(s, s, s);
            if (nodeSorotAktif.mat?.emissive) {
                nodeSorotAktif.mat.emissive.setHex(0xffc940);
                nodeSorotAktif.mat.emissiveIntensity = 0.22 + energiSorotNode * 0.40;
            }
            energiSorotNode *= 0.88;
        } else {
            nodeSorotAktif.obj?.scale.set(1, 1, 1);
            if (nodeSorotAktif.mat?.emissive) {
                nodeSorotAktif.mat.emissive.setHex(0x3b1f04);
                nodeSorotAktif.mat.emissiveIntensity = 0.22;
            }
            energiSorotNode = 0;
        }
    }

    if (cincinPedestal) {
        const denyut = 1 + energiGetar * 0.04;
        cincinPedestal.scale.set(denyut, denyut, 1);
    }

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(loop);
}

function pasangKontrolPointer(el) {
    el.addEventListener('pointerdown', (e) => {
        menyeret = true;
        gerakSeretTotal = 0;
        pointerX = e.clientX;
        pointerY = e.clientY;
        try {
            el.setPointerCapture(e.pointerId);
        } catch {
            // Abaikan bila tidak didukung
        }
    });

    el.addEventListener('pointermove', (e) => {
        if (!menyeret) return;
        const dx = e.clientX - pointerX;
        const dy = e.clientY - pointerY;
        gerakSeretTotal += Math.hypot(dx, dy);
        pointerX = e.clientX;
        pointerY = e.clientY;

        targetYaw -= dx * 0.011;
        targetPitch = Math.max(-0.22, Math.min(1.05, targetPitch + dy * 0.008));
    });

    const lepas = () => {
        if (!menyeret) return;
        menyeret = false;
        if (gerakSeretTotal < 7) {
            picuBunyiInstrumen3D();
        }
    };

    el.addEventListener('pointerup', lepas);
    el.addEventListener('pointercancel', lepas);

    el.addEventListener('wheel', (e) => {
        e.preventDefault();
        targetJarak = Math.max(2.6, Math.min(6.2, targetJarak + e.deltaY * 0.003));
    }, { passive: false });
}

async function pastikanScene() {
    if (renderer) return true;

    wadahEl = document.getElementById('wadah-3d-sejarah');
    gambarFallbackEl = document.getElementById('gambar-detail-sejarah');
    if (!wadahEl) return false;

    try {
        THREE = await muatThreeJS();
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
        if (THREE.ACESFilmicToneMapping !== undefined) {
            renderer.toneMapping = THREE.ACESFilmicToneMapping;
            renderer.toneMappingExposure = 1.15;
        }
        renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;';
        wadahEl.innerHTML = '';
        wadahEl.appendChild(renderer.domElement);

        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(38, 1.25, 0.1, 40);

        const ambien = new THREE.HemisphereLight(0xffe9b5, 0x3b1709, 1.05);
        scene.add(ambien);

        const utama = new THREE.DirectionalLight(0xfff5dc, 2.2);
        utama.position.set(3.5, 5.2, 4.0);
        scene.add(utama);

        const pengisi = new THREE.DirectionalLight(0xf78c34, 0.95);
        pengisi.position.set(-4.0, 2.2, -3.2);
        scene.add(pengisi);

        const belakang = new THREE.PointLight(0xffcf60, 1.6, 14);
        belakang.position.set(0, 2.8, -3.6);
        scene.add(belakang);

        const mat = buatMaterial(THREE);
        grupPedestal = new THREE.Group();
        const alas = new TMeshPijak(THREE, mat);
        grupPedestal.add(alas.pijak);
        cincinPedestal = alas.cincin;
        grupPedestal.add(cincinPedestal);
        scene.add(grupPedestal);

        grupInstrumen = new THREE.Group();
        scene.add(grupInstrumen);

        pasangKontrolPointer(wadahEl);

        if (typeof ResizeObserver !== 'undefined') {
            resizeObserver = new ResizeObserver(() => {
                if (aktif) sesuaikanUkuran();
            });
            resizeObserver.observe(wadahEl);
        } else {
            window.addEventListener('resize', sesuaikanUkuran, { passive: true });
        }

        return true;
    } catch (err) {
        console.warn('Viewer 3D fallback ke 2D:', err);
        renderer = null;
        return false;
    }
}

function TMeshPijak(T, mat) {
    const pijak = new T.Mesh(new T.CylinderGeometry(1.55, 1.68, 0.08, 40), mat.pijak);
    pijak.position.y = -0.82;
    const cincin = new T.Mesh(new T.TorusGeometry(1.58, 0.024, 12, 48), mat.ukirEmas);
    cincin.rotation.x = Math.PI / 2;
    cincin.position.y = -0.775;
    return { pijak, cincin };
}

export async function tampilkanInstrumen3D(id, audioUrutan = [], jedaMs = 380) {
    hentikanUrutanBunyi();
    audioUrutanAktif = Array.isArray(audioUrutan) ? audioUrutan.slice() : [];
    jedaBunyiAktif = jedaMs;

    wadahEl = document.getElementById('wadah-3d-sejarah');
    gambarFallbackEl = document.getElementById('gambar-detail-sejarah');

    const ok = await pastikanScene();
    if (!ok || !THREE || !grupInstrumen) {
        if (wadahEl) wadahEl.classList.add('hidden');
        if (gambarFallbackEl) gambarFallbackEl.classList.remove('hidden');
        return;
    }

    if (gambarFallbackEl) gambarFallbackEl.classList.add('hidden');
    if (wadahEl) wadahEl.classList.remove('hidden');

    bersihkanGrup(grupInstrumen);
    const mat = buatMaterial(THREE);
    const { model, nodes } = bangunModelInstrumen(THREE, id, mat);
    grupInstrumen.add(model);
    daftarNode3D = nodes || [];

    // Pramuat semua nada urutan agar pemutaran 1-per-1 rapat tanpa jeda jaringan
    audioUrutanAktif.forEach((p) => muatAudio(encodeURI(p)).catch(() => {}));

    targetYaw = SUDUT_Y_AWAL;
    targetPitch = SUDUT_X_AWAL;
    targetJarak = JARAK_AWAL;
    aktif = true;
    sesuaikanUkuran();
    perbaruiKamera();

    if (!rafId) {
        waktuTerakhir = performance.now();
        rafId = requestAnimationFrame(loop);
    }
}

export async function picuBunyiInstrumen3D() {
    if (sedangBerbunyi) {
        hentikanUrutanBunyi();
        return;
    }
    if (audioUrutanAktif.length === 0) return;

    sedangBerbunyi = true;
    perbaruiLabelTombol(true);

    try {
        await inisialisasiAudio();
    } catch {
        // Lanjut coba putar
    }

    audioUrutanAktif.forEach((path, indeks) => {
        const idTimer = setTimeout(async () => {
            if (!sedangBerbunyi) return;
            energiGetar = 1.0;
            sorotNode3D(indeks);
            try {
                const buf = await muatAudio(encodeURI(path));
                if (buf && sedangBerbunyi) {
                    mainkanAudio(buf);
                }
            } catch {
                // Abaikan jika gagal memuat nada
            }

            if (indeks === audioUrutanAktif.length - 1) {
                const selesaiId = setTimeout(() => {
                    hentikanUrutanBunyi();
                }, Math.max(450, jedaBunyiAktif));
                timerUrutan.push(selesaiId);
            }
        }, indeks * jedaBunyiAktif);
        timerUrutan.push(idTimer);
    });
}

export function jedaPanggung3D() {
    hentikanUrutanBunyi();
    aktif = false;
    if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
    }
}
