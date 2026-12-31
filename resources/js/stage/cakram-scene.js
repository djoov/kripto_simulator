import { BoxGeometry, Color, CylinderGeometry, Mesh, Scene } from 'three';
import { Kamera, titikPapan } from './camera.js';
import { bahan, banyak, bentukGerigi, dekati, HURUF_JUDUL, HURUF_MONO, jepit, palet, studio, taruh, Tulisan, WARNA } from './benda.js';
import { ABJAD } from '../lib/caesar.js';

const SUDUT = (Math.PI * 2) / 26;
const LUAR = 14.3, DALAM = 10.35;                            // letak tombol huruf
const TINGGI_LUAR = 1.1, TINGGI_DALAM = 2;                   // permukaan kedua cakram

/** Cakram sandi Caesar: tombol biru huruf asli, tombol pink huruf sandi. Hurufnya selalu tegak. */
export class CakramScene {
    constructor({ saatGeser } = {}) {
        this.saatGeser = saatGeser;
        const s = this.scene = new Scene();
        this.kamera = new Kamera({ miring: 0.48 });
        this.kamera.papan(LUAR + 2.3, 2.4, LUAR + 2.3);
        this.lantai = studio(s);
        this.luar = new Mesh(bentukGerigi(26, LUAR + 2.1, TINGGI_LUAR, 0.35), bahan(0.45, { metalness: 0.3 }));
        this.dalam = new Mesh(bentukGerigi(26, DALAM + 1.65, TINGGI_DALAM, 0.3), bahan(0.42, { metalness: 0.35 }));
        this.poros = new Mesh(new CylinderGeometry(7.9, 8.1, 0.3, 96).translate(0, TINGGI_DALAM + 0.15, 0), bahan(0.5, { metalness: 0.3 }));
        for (const m of [this.luar, this.dalam, this.poros]) { m.castShadow = m.receiveShadow = true; s.add(m); }
        this.tombol = [[1.42, LUAR], [1.08, DALAM]].map(([r]) => banyak(s, new CylinderGeometry(r * 0.94, r, 0.55, 40).translate(0, 0.275, 0), bahan(0.4), 26));
        this.huruf = [2.3, 1.75].map((u) => [...ABJAD].map((h) => {
            const t = new Tulisan(u, u, 72);
            t.tulis(h, (x, W, H) => { x.textAlign = 'center'; x.font = `800 ${H * 0.72}px ${HURUF_MONO}`; x.fillText(h, W / 2, H * 0.54); });
            s.add(t.mesh);
            return t;
        }));
        // Jembatan menghubungkan huruf asli dengan huruf sandinya
        this.jembatan = new Mesh(new BoxGeometry(0.5, 0.3, 2.2), bahan(0.4));
        this.jembatan.castShadow = true;
        s.add(this.jembatan);
        this.pusat = new Tulisan(13, 9, 48);
        this.pusat.mesh.position.y = TINGGI_DALAM + 0.33;
        s.add(this.pusat.mesh);

        this.geseran = 0;
        this.tujuGeser = 3;
        this.n = 3;
        this.aktif = -1;                                     // indeks huruf asli yang sedang diproses
        this.angkat = new Float32Array(52);
        this.terang = new Float32Array(52).fill(1);
        this.muncul = 0;
        this.c = new Color();
        this.warna = [new Color(WARNA.key), new Color(WARNA.nonce)];
        this.tema(false);
        this.tulisPusat();
    }

    tema(gelap) {
        this.w = palet(gelap);
        this.luar.material.color.copy(this.w.roda);
        this.dalam.material.color.copy(this.w.hub);
        this.poros.material.color.copy(this.w.roda);
        this.jembatan.material.color.set(WARNA.konstanta);
        this.lantai.material.opacity = gelap ? 0.4 : 0.2;
        this.huruf[1].forEach((t) => t.bahan.color.set('#241d52'));
        this.panggung?.minta();
    }

    masuk() { this.muncul = this.panggung.kurangiGerak.matches ? 1 : 0; }

    setGeser(n) {
        // Ambil jalan putar terpendek
        this.tujuGeser = this.geseran + ((((n - this.geseran) % 26) + 39) % 26) - 13;
        this.n = ((n % 26) + 26) % 26;
        this.tulisPusat();
        this.panggung?.minta();
    }

    setAktif(i) { this.aktif = i; this.tulisPusat(); this.panggung?.minta(); }

    tulisPusat() {
        const { n, aktif: i } = this;
        this.pusat.tulis(`${n}|${i}`, (x, W, H) => {
            x.textAlign = 'center';
            if (i >= 0) {
                x.font = `800 ${H * 0.32}px ${HURUF_MONO}`;
                x.fillText(ABJAD[i], W * 0.31, H * 0.42);
                x.fillText(ABJAD[(i + n) % 26], W * 0.69, H * 0.42);
                x.strokeStyle = '#fff';
                x.lineWidth = H * 0.04;
                x.beginPath();
                x.moveTo(W * 0.445, H * 0.42); x.lineTo(W * 0.55, H * 0.42);
                x.moveTo(W * 0.515, H * 0.36); x.lineTo(W * 0.555, H * 0.42); x.lineTo(W * 0.515, H * 0.48);
                x.stroke();
            } else {
                x.font = `${H * 0.52}px ${HURUF_JUDUL}`;
                x.fillText(`+${n}`, W / 2, H * 0.42);
            }
            x.font = `600 ${H * 0.095}px ${HURUF_MONO}`;
            x.fillText(i >= 0 ? `(${i} + ${n}) mod 26 = ${(i + n) % 26}` : 'geseran', W / 2, H * 0.78);
        });
    }

    perbarui(dt, camera) {
        const kaku = this.panggung.kurangiGerak.matches;
        let sisa = this.kamera.perbarui(dt, camera, kaku);
        const d = this.tujuGeser - this.geseran;
        if (Math.abs(d) < 0.002) this.geseran = this.tujuGeser; else { this.geseran += d * (kaku ? 1 : 1 - Math.exp(-dt * 11)); sisa = true; }
        if (this.muncul < 1) { this.muncul = Math.min(1, this.muncul + dt / 0.9); sisa = true; }
        this.dalam.rotation.y = this.geseran * SUDUT;

        const pasangan = this.aktif >= 0 ? (this.aktif + this.n) % 26 : -1;
        for (let k = 0; k < 2; k++) {
            const r = k ? DALAM : LUAR, alas = k ? TINGGI_DALAM : TINGGI_LUAR;
            for (let i = 0; i < 26; i++) {
                const j = k * 26 + i, aktif = i === (k ? pasangan : this.aktif), a = (i - (k ? this.geseran : 0)) * SUDUT;
                if (dekati(this.angkat, j, aktif ? (k ? 0.7 : 1.6) : 0, 18, dt, kaku)) sisa = true;
                if (dekati(this.terang, j, this.aktif < 0 || aktif ? 1 : 0.45, 14, dt, kaku)) sisa = true;
                const m = 1 - (1 - jepit(this.muncul * 2.2 - (i / 26) * 1.2)) ** 3;
                const x = Math.sin(a) * r, z = -Math.cos(a) * r, y = alas + this.angkat[j] + (1 - m) * 5;
                taruh(this.tombol[k], i, x, y, z, 0, m > 0.01 ? 1 : 0);
                this.c.copy(k ? this.w.hub : this.w.roda).lerp(this.warna[k], this.terang[j]).toArray(this.tombol[k].instanceColor.array, i * 3);
                const t = this.huruf[k][i];
                t.mesh.position.set(x, y + 0.57, z);
                t.bahan.opacity = m * this.terang[j];
            }
            this.tombol[k].instanceMatrix.needsUpdate = this.tombol[k].instanceColor.needsUpdate = true;
        }
        const tampak = this.aktif >= 0 ? jepit(this.angkat[this.aktif] / 1.6) : 0, a = this.aktif * SUDUT, tengah = (LUAR + DALAM) / 2 + 0.1;
        this.jembatan.visible = tampak > 0.3;
        this.jembatan.position.set(Math.sin(a) * tengah, TINGGI_DALAM + 0.75, -Math.cos(a) * tengah);
        this.jembatan.rotation.y = -a;
        return sisa;
    }

    /** Seret cakram untuk memutar geseran. */
    pegang(e, canvas, camera) {
        const t = titikPapan(e, canvas, camera, TINGGI_DALAM);
        if (!t || Math.hypot(t.x, t.z) < 6 || Math.hypot(t.x, t.z) > LUAR + 2.4) return false;
        this.genggam = { a: Math.atan2(t.x, -t.z), g: this.geseran };
        return true;
    }

    tarik(e, canvas, camera) {
        const t = titikPapan(e, canvas, camera, TINGGI_DALAM);
        if (!t || !this.genggam) return;
        const a = Math.atan2(t.x, -t.z);
        let d = a - this.genggam.a;
        if (d > Math.PI) d -= Math.PI * 2;
        if (d < -Math.PI) d += Math.PI * 2;
        this.genggam.a = a;
        this.genggam.g -= d / SUDUT;
        this.geseran = this.tujuGeser = this.genggam.g;
        const n = ((Math.round(this.geseran) % 26) + 26) % 26;
        if (n !== this.n) { this.n = n; this.tulisPusat(); this.saatGeser?.(n); }
        this.panggung.minta();
    }

    lepasGenggam() {
        if (!this.genggam) return;
        this.genggam = null;
        this.tujuGeser = Math.round(this.geseran);
        this.panggung.minta();
    }
}
