/** Benda bersama semua adegan: cahaya studio, tulisan, bentuk roda, dan susunan roda berpasak. */
import {
    CanvasTexture, CircleGeometry, Color, CylinderGeometry, DirectionalLight, DynamicDrawUsage, ExtrudeGeometry,
    HemisphereLight, InstancedMesh, LatheGeometry, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial,
    MeshStandardMaterial, Path, PlaneGeometry, RingGeometry, ShadowMaterial, Shape, SRGBColorSpace, Vector2,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const HURUF_MONO = '"Martian Mono Variable", ui-monospace, monospace';
export const HURUF_JUDUL = '"Bagel Fat One", sans-serif';
export const HURUF_ISI = '"Familjen Grotesk Variable", sans-serif';
export const WARNA = { konstanta: '#ffd400', key: '#1674e0', counter: '#00a663', nonce: '#ff4d9d', pesan: '#ff6420' };

export const R = 3, R_PASAK = 2.42, SELA = (Math.PI * 2) / 32;   // jari-jari roda, letak dan jarak sudut pasak
export const TEBAL = 1.1, KELUAR = 0.5, MASUK = -0.12;           // tinggi badan roda dan pasak
export const RUAS = 60;                                         // ubin cincin, habis dibagi 1 sampai 5

export const bitDi = (word, p) => (word >>> (31 - p)) & 1;
export const jepit = (t) => Math.max(0, Math.min(1, t));
export const halus = (t) => { t = jepit(t); return t * t * (3 - 2 * t); };
export const ruas = (u, a, b) => (u - a) / (b - a);

export const palet = (gelap) => Object.fromEntries(Object.entries({
    roda: gelap ? '#15113a' : '#2f2768', lubang: gelap ? '#04030d' : '#0d0a26', pasak: '#f7f3e6',
    hub: gelap ? '#2a2462' : '#3d3480', penunjuk: gelap ? '#f4f6f5' : '#241d52', meja: gelap ? '#2f2870' : '#d9dce8',
    kosong: gelap ? '#2a2460' : '#453c86', kepala: gelap ? '#6c5fc7' : '#2c2560', teks: gelap ? '#f4f6f5' : '#241d52',
    diam: gelap ? '#6a62a0' : '#8f88b8', kertas: gelap ? '#d6d2e6' : '#ffffff',
}).map(([k, v]) => [k, new Color(v)]));

/** Kanvas dan tekstur baru bisa dipakai setelah fontnya siap. */
export const fontSiap = () => Promise.all([
    document.fonts.load(`800 40px ${HURUF_MONO}`, '0'), document.fonts.load(`700 40px ${HURUF_ISI}`, 'A'), document.fonts.load(`400 40px ${HURUF_JUDUL}`, '3'),
]).catch(() => {});

export const bahan = (kasar, opsi) => new MeshStandardMaterial({ color: '#fff', roughness: kasar, metalness: 0, ...opsi });

/** Satu cahaya kiri atas dan lantai kertas yang hanya menerima bayangan. */
export function studio(scene) {
    const surya = new DirectionalLight('#fff', 2);
    surya.position.set(-22, 46, 16);
    surya.castShadow = true;
    surya.shadow.mapSize.set(2048, 2048);
    surya.shadow.radius = 3;
    surya.shadow.bias = -0.0006;
    surya.shadow.normalBias = 0.04;
    Object.assign(surya.shadow.camera, { left: -32, right: 32, top: 27, bottom: -30, near: 5, far: 100 });
    const lantai = new Mesh(new PlaneGeometry(220, 160).rotateX(-Math.PI / 2).translate(0, -0.88, 0), new ShadowMaterial({ opacity: 0.2 }));
    lantai.receiveShadow = true;
    scene.add(surya, surya.target, new HemisphereLight('#fff', '#8f89b8', 0.45), lantai);
    return lantai;
}

export function kotakTumpul(w, h, r) {
    const s = new Shape(), x = w / 2, y = h / 2;
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0);
    s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
    s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
    s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
    return s;
}

/** Panel tempat roda atau pita diletakkan; permukaannya di y = 0. */
export function buatMeja(w, h) {
    const m = new Mesh(new ExtrudeGeometry(kotakTumpul(w, h, 1.1), { depth: 0.7, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.16, bevelSegments: 3, curveSegments: 10 })
        .rotateX(-Math.PI / 2).translate(0, -0.86, 0), bahan(0.78));
    m.receiveShadow = m.castShadow = true;
    return m;
}

/** Bingkai kepala baca yang berjalan di atas pita. */
export function bentukKepala(lebar, panjang) {
    const b = kotakTumpul(lebar + 0.38, panjang + 0.6, 0.25);
    b.holes.push(new Path(kotakTumpul(lebar, panjang, 0.12).getPoints(6)));
    return new ExtrudeGeometry(b, { depth: 0.4, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 2 }).rotateX(-Math.PI / 2);
}

/** Badan roda bergerigi. */
export function bentukGerigi(n, r, tebal, dalam = 0.2) {
    const s = new Shape(), a = (Math.PI * 2) / n;
    for (let i = 0; i < n; i++) {
        for (const [d, q] of [[-0.5, r - dalam], [-0.32, r], [0.32, r], [0.5, r - dalam]]) {
            const x = Math.sin((i + d) * a) * q, y = Math.cos((i + d) * a) * q;
            i === 0 && d === -0.5 ? s.moveTo(x, y) : s.lineTo(x, y);
        }
    }
    return new ExtrudeGeometry(s, { depth: tebal - 0.16, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 2, curveSegments: 1 })
        .rotateX(-Math.PI / 2).translate(0, 0.08, 0);
}

/** Bidang bertulisan di atas benda. */
export class Tulisan {
    constructor(w, h, ppu, bahanLain = null) {
        this.kanvas = Object.assign(document.createElement('canvas'), { width: Math.round(w * ppu), height: Math.round(h * ppu) });
        this.ctx = this.kanvas.getContext('2d');
        this.tekstur = new CanvasTexture(this.kanvas);
        this.tekstur.colorSpace = SRGBColorSpace;
        this.tekstur.anisotropy = 8;
        this.tekstur.minFilter = LinearMipmapLinearFilter;
        this.bahan = bahanLain ?? new MeshBasicMaterial({ transparent: true, depthWrite: false });
        this.bahan.map = this.tekstur;
        this.mesh = new Mesh(new PlaneGeometry(w, h).rotateX(-Math.PI / 2), this.bahan);
        this.mesh.renderOrder = 3;
        this.kunci = null;
    }

    tulis(kunci, gambar) {
        if (this.kunci === kunci) return;
        this.kunci = kunci;
        const { width: W, height: H } = this.kanvas;
        this.ctx.clearRect(0, 0, W, H);
        this.ctx.fillStyle = '#fff';
        this.ctx.textBaseline = 'middle';
        gambar(this.ctx, W, H);
        this.tekstur.needsUpdate = true;
    }
}

export const bahanPita = () => new MeshStandardMaterial({ roughness: 0.85, alphaTest: 0.5 });

/** InstancedMesh dengan warna per benda. */
export function banyak(scene, geometri, material, n, bayang = true) {
    const o = new InstancedMesh(geometri, material, n), putih = new Color('#fff');
    o.instanceMatrix.setUsage(DynamicDrawUsage);
    for (let i = 0; i < n; i++) o.setColorAt(i, putih);
    o.frustumCulled = false;
    o.castShadow = o.receiveShadow = bayang;
    scene.add(o);
    return o;
}

/** Letakkan satu benda di (x, y, z), diputar searah jarum jam sebesar a, dengan skala s. */
export function taruh(o, i, x, y, z, a = 0, s = 1) {
    const m = o.instanceMatrix.array, k = i * 16, co = Math.cos(a) * s, si = Math.sin(a) * s;
    m[k] = co; m[k + 1] = 0; m[k + 2] = si; m[k + 3] = 0;
    m[k + 4] = 0; m[k + 5] = s; m[k + 6] = 0; m[k + 7] = 0;
    m[k + 8] = -si; m[k + 9] = 0; m[k + 10] = co; m[k + 11] = 0;
    m[k + 12] = x; m[k + 13] = y; m[k + 14] = z; m[k + 15] = 1;
}

/**
 * n roda berisi 32 pasak. Pasak keluar berarti 1; bit tertinggi di penunjuk atas, searah jarum jam.
 * Dipakai mesin enkripsi (16 roda) dan avalanche (2 x 16 roda).
 */
export class SusunanRoda {
    constructor(scene, n, nomor, cadangan = 0) {
        this.n = n;
        this.pasak = new Float32Array(n * 32);          // 0 masuk, 1 keluar
        this.tujuPasak = new Float32Array(n * 32);
        this.lonjak = new Float32Array(n * 32);
        this.sudut = new Float32Array(n);               // sisa putaran, dalam satuan pasak
        this.c = new Color();

        const lubang = mergeGeometries(Array.from({ length: 32 }, (_, p) => new CircleGeometry(0.225, 16).rotateX(-Math.PI / 2)
            .translate(Math.sin(p * SELA) * R_PASAK, TEBAL + 0.006, -Math.cos(p * SELA) * R_PASAK)));
        const pasak = new LatheGeometry([[0.21, -0.95], [0.21, -0.09], [0.18, -0.03], [0.13, -0.005], [0, 0]].map(([x, y]) => new Vector2(x, y)), 14);
        const segitiga = new Shape([new Vector2(-0.24, 0.42), new Vector2(0.24, 0.42), new Vector2(0, 0)]);
        this.roda = banyak(scene, bentukGerigi(32, R, TEBAL), bahan(0.42, { metalness: 0.35 }), n);
        this.lubang = banyak(scene, lubang, new MeshBasicMaterial(), n, false);
        this.batang = banyak(scene, pasak, bahan(0.28, { metalness: 0.45 }), n * 32 + cadangan);
        this.hub = banyak(scene, new CylinderGeometry(1.36, 1.44, 0.24, 48).translate(0, TEBAL + 0.12, 0), bahan(0.4, { metalness: 0.4 }), n);
        this.ubin = banyak(scene, new RingGeometry(1.5, 2.04, 3, 1, -SELA, (Math.PI * 2) / RUAS + 0.004).rotateX(-Math.PI / 2).translate(0, TEBAL + 0.02, 0), bahan(0.6), n * RUAS);
        this.ubin.castShadow = false;
        this.penunjuk = banyak(scene, new ExtrudeGeometry(segitiga, { depth: TEBAL + 0.12, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, 0, -R - 0.1), bahan(0.6), n);
        this.semua = [this.roda, this.lubang, this.batang, this.hub, this.ubin, this.penunjuk];
        this.nomor = Array.from({ length: n }, (_, w) => {
            const t = new Tulisan(1.9, 1.3, 90);
            t.tulis(w, (x, W, H) => { x.textAlign = 'center'; x.font = `700 ${H * 0.72}px ${HURUF_MONO}`; x.fillText(String(nomor(w)), W / 2, H * 0.54); });
            scene.add(t.mesh);
            return t;
        });
    }

    warnai(o, i, dasar, t) { this.c.copy(this.w.meja).lerp(dasar, t).toArray(o.instanceColor.array, i * 3); }

    /** cincin(r) memberi warna ubin ke-r, warnaPasak(p) warna pasak ke-p; tegak 1 = pasak setinggi biasa. */
    tulis(w, [x, y, z], t, cincin, warnaPasak = null, tegak = 1) {
        const W = this.w, a = this.sudut[w] * SELA;
        taruh(this.roda, w, x, y, z, a); this.warnai(this.roda, w, W.roda, t);
        taruh(this.lubang, w, x, y, z, a); this.warnai(this.lubang, w, W.lubang, t);
        taruh(this.hub, w, x, y, z); this.warnai(this.hub, w, W.hub, t);
        taruh(this.penunjuk, w, x, y, z); this.warnai(this.penunjuk, w, W.penunjuk, t);
        this.nomor[w].mesh.position.set(x, y + TEBAL + 0.26, z);
        this.nomor[w].bahan.opacity = Math.max(0, (t - 0.22) / 0.78);
        for (let r = 0; r < RUAS; r++) {
            taruh(this.ubin, w * RUAS + r, x, y, z, a + (r / RUAS) * Math.PI * 2);
            this.warnai(this.ubin, w * RUAS + r, cincin(r) ?? W.kosong, t);
        }
        for (let p = 0; p < 32; p++) {
            const i = w * 32 + p, f = p * SELA + a, h = MASUK + (KELUAR - MASUK) * this.pasak[i] * tegak + this.lonjak[i] * 0.7;
            taruh(this.batang, i, x + Math.sin(f) * R_PASAK, y + TEBAL + h, z - Math.cos(f) * R_PASAK);
            this.warnai(this.batang, i, warnaPasak?.(p) ?? W.pasak, t);
        }
    }

    unggah() { for (const o of this.semua) { o.instanceMatrix.needsUpdate = true; o.instanceColor.needsUpdate = true; } }
}

/** Dekati nilai tujuan secara eksponensial; mengembalikan true selama masih bergerak. */
export function dekati(larik, i, t, laju, dt, kaku = false) {
    const d = t - larik[i];
    if (Math.abs(d) < 0.003) { larik[i] = t; return false; }
    larik[i] += kaku ? d : d * (1 - Math.exp(-dt * laju));
    return true;
}
