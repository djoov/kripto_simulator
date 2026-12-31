import { Color, Scene } from 'three';
import { Kamera, titikPapan } from './camera.js';
import { bitDi, buatMeja, dekati, HURUF_ISI, palet, R, RUAS, studio, SusunanRoda, Tulisan, WARNA } from './benda.js';
import { QR } from './rotor-scene.js';

const S = 6.9, TENGAH = 15.4;                               // jarak roda, jarak mesin dari tengah
const RATA = 0.27;                                          // pasak berbeda yang bernilai 0: rata tetapi tetap tampak
const petak = (i) => [(i < 16 ? -TENGAH : TENGAH) + ((i % 4) - 1.5) * S, (((i % 16) >> 2) - 1.5) * S];

/** Avalanche: dua mesin yang inputnya beda 1 bit. Pasak yang berbeda berwarna pink di keduanya. */
export class BedaScene {
    constructor() {
        this.scene = new Scene();
        this.kamera = new Kamera({ miring: 0.5 });
        this.kamera.bingkai([-TENGAH - S * 2 - 0.9, TENGAH + S * 2 + 0.9, 0, 1.6, -S * 2 - 0.6, S * 2 + 3.6], true);
        this.roda = new SusunanRoda(this.scene, 32, (i) => i % 16);
        this.lantai = studio(this.scene);
        this.meja = [-TENGAH, TENGAH].map((x) => {
            const m = buatMeja(S * 4 + 0.9, S * 4 + 0.9);
            m.position.x = x;
            this.scene.add(m);
            return m;
        });
        this.nama = [-TENGAH, TENGAH].map((x) => {
            const t = new Tulisan(24, 2, 40);
            t.mesh.position.set(x, -0.5, S * 2 + 2.3);
            this.scene.add(t.mesh);
            return t;
        });
        this.beda = new Uint32Array(16);
        this.isi = new Float32Array(16);                    // bagian cincin yang terisi, 1 = ke-32 bit berbeda
        this.angkat = new Float32Array(16);
        this.pilih = this.sorot = -1;
        this.pink = new Color(WARNA.nonce);
        this.tema(false);
        this.setNama('Input asli', 'Input beda 1 bit');
    }

    tema(gelap) {
        this.w = this.roda.w = palet(gelap);
        this.meja.forEach((m) => m.material.color.copy(this.w.meja));
        this.nama.forEach((t) => t.bahan.color.copy(this.w.teks));
        this.lantai.material.opacity = gelap ? 0.4 : 0.2;
        this.panggung?.minta();
    }

    setNama(a, b) {
        [a, b].forEach((n, i) => this.nama[i].tulis(n, (x, W, H) => {
            x.textAlign = 'center';
            x.font = `700 ${H * 0.68}px ${HURUF_ISI}`;
            x.fillText(n, W / 2, H * 0.52);
        }));
    }

    /** a, b: 16 word tiap mesin. qr: nomor quarter round yang baru selesai, supaya kedua mesin ikut berputar. */
    tampil(a, b, qr = -1) {
        const { tujuPasak, sudut } = this.roda;
        for (let w = 0; w < 16; w++) {
            const d = this.beda[w] = (a[w] ^ b[w]) >>> 0;
            for (let p = 0; p < 32; p++) {
                const berbeda = bitDi(d, p);
                tujuPasak[w * 32 + p] = bitDi(a[w], p) || (berbeda ? RATA : 0);
                tujuPasak[(w + 16) * 32 + p] = bitDi(b[w], p) || (berbeda ? RATA : 0);
            }
        }
        if (qr >= 0 && !this.panggung?.kurangiGerak.matches) {
            const q = QR[qr % 8];
            for (const m of [0, 16]) { sudut[q[1] + m] += 19; sudut[q[3] + m] += 24; }
        }
        this.panggung?.minta();
    }

    perbarui(dt, camera) {
        const kaku = this.panggung.kurangiGerak.matches, { pasak, tujuPasak, sudut } = this.roda;
        let aktif = this.kamera.perbarui(dt, camera, kaku);
        const dekat = (l, i, t, laju) => { if (dekati(l, i, t, laju, dt, kaku)) aktif = true; };
        for (let i = 0; i < pasak.length; i++) dekat(pasak, i, tujuPasak[i], 20);
        for (let i = 0; i < 32; i++) dekat(sudut, i, 0, 9);
        for (let w = 0; w < 16; w++) {
            let n = 0;
            for (let d = this.beda[w]; d; d &= d - 1) n++;
            dekat(this.isi, w, n / 32, 14);
            dekat(this.angkat, w, w === this.sorot || w === this.pilih ? 0.45 : 0, 12);
        }
        for (let i = 0; i < 32; i++) {
            const w = i % 16, [x, z] = petak(i), penuh = this.isi[w] * RUAS;
            this.roda.tulis(i, [x, this.angkat[w], z], 1, (r) => (r < penuh - 0.01 ? this.pink : null), (p) => (bitDi(this.beda[w], p) ? this.pink : this.w.diam));
        }
        this.roda.unggah();
        return aktif;
    }

    tunjuk(e, canvas, camera) {
        const t = titikPapan(e, canvas, camera, 1);
        if (!t) return -1;
        const i = Array.from({ length: 32 }, (_, n) => petak(n)).findIndex(([x, z]) => Math.hypot(t.x - x, t.z - z) < R);
        return i < 0 ? -1 : i % 16;
    }

    setSorot(w) { if (this.sorot !== w) { this.sorot = w; this.panggung?.minta(); } }
    setPilih(w) { this.pilih = w; this.panggung?.minta(); }
}
