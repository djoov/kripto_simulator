import { CatmullRomCurve3, Color, Group, Mesh, Scene, TubeGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kamera, titikPapan } from './camera.js';
import {
    bahan, bahanPita, bentukKepala, bitDi, buatMeja, dekati, halus, HURUF_ISI, HURUF_MONO, KELUAR, palet, R, R_PASAK, ruas,
    RUAS, SELA, studio, SusunanRoda, taruh, TEBAL, Tulisan, WARNA,
} from './benda.js';
import { toHex8 } from '../lib/trace.js';
import { kolomPita, simpanan } from '../lib/pita.js';

const SX = 10.2, SZ = 6.9;                                   // jarak antar roda
const BARIS_Y = 13, BARIS_X = 7.4, BARIS_Z = 8;                           // deretan kerja a, b, c, d
const BENAM = -1.02;
const PITA_Z = 17.1, PITA_T = 4.3, PITA_JARAK = 4.9;
const CAP = 512;
const NAMA = ['konstanta', 'key', 'counter', 'nonce', 'pesan'];
export const QR = [[0, 4, 8, 12], [1, 5, 9, 13], [2, 6, 10, 14], [3, 7, 11, 15], [0, 5, 10, 15], [1, 6, 11, 12], [2, 7, 8, 13], [3, 4, 9, 14]];

const petakX = (w) => ((w % 4) - 1.5) * SX - 2;
const petakZ = (w) => ((w >> 2) - 1.5) * SZ;

/**
 * ChaCha20 sebagai mesin sandi: 16 roda untuk 16 word, 32 pasak per roda untuk 32 bit.
 * Pasak keluar berarti 1. Bit tertinggi ada di penunjuk atas, urut searah jarum jam.
 */
export class RotorScene {
    constructor() {
        this.scene = new Scene();
        this.kamera = new Kamera({ miring: 0.56 });
        this.buatBenda();

        this.naik = new Float32Array(16);                    // 0 di petak, 1 di deretan kerja
        this.tujuNaik = new Float32Array(16);
        this.tempat = new Float32Array(16);                  // posisi 0..3 di deretan kerja
        this.angkat = new Float32Array(16);
        this.tujuAngkat = new Float32Array(16);
        this.terang = new Float32Array(16).fill(1);
        this.tujuTerang = new Float32Array(16).fill(1);
        this.tinta = new Uint8Array(16);
        this.pelat = Object.fromEntries(NAMA.map((n) => [n, true]));
        this.state = new Uint32Array(16);
        this.laju = 14;
        this.masukSampai = Infinity;
        this.gerak = null;
        this.pilih = this.sorot = -1;
        this.babak = 'petak';                                // petak, deret, atau pita
        this.kolom = [];
        this.lebarPita = 20;
        this.tema(false);
        this.kamera.bingkai(this.kotakPetak(), true);
    }

    buatBenda() {
        const s = this.scene;
        this.roda = new SusunanRoda(s, 16, (w) => w, 32);
        this.lantai = studio(s);
        this.meja = buatMeja(SX * 4 + 1.6, SZ * 4 + 0.9);
        s.add(this.meja);

        // Kabel menghubungkan empat roda yang sedang bekerja, seperti papan colok
        this.bahanKabel = bahan(0.5, { transparent: true });
        this.kabel = QR.map((q) => {
            const g = mergeGeometries([[q[0], q[1]], [q[1], q[2]], [q[2], q[3]]].map(([a, b]) => {
                const A = new Vector3(petakX(a), 1.3, petakZ(a)), B = new Vector3(petakX(b), 1.3, petakZ(b)), d = A.distanceTo(B);
                const naik = (t, k) => A.clone().lerp(B, t).setY(1.3 + k * Math.min(5, 1.1 + d * 0.11));
                return new TubeGeometry(new CatmullRomCurve3([A, naik(0.12, 0.72), naik(0.5, 1), naik(0.88, 0.72), B]), 40, 0.17, 8);
            }));
            const m = new Mesh(g, this.bahanKabel);
            m.visible = false;
            m.castShadow = true;
            s.add(m);
            return m;
        });

        this.jendela = Array.from({ length: 16 }, (_, w) => {
            const t = new Tulisan(3.5, 2.7, 72);
            t.mesh.position.set(petakX(w) + R + 2.2, 0.03, petakZ(w));
            s.add(t.mesh);
            return t;
        });
        this.papanDeret = Array.from({ length: 4 }, (_, n) => {
            const t = new Tulisan(7.4, 1.9, 80);
            t.mesh.position.set((n - 1.5) * BARIS_X, BARIS_Y + 0.5, BARIS_Z + R + 1.35);
            t.mesh.renderOrder = 5;
            s.add(t.mesh);
            return t;
        });

        // Pita pesan, keystream, dan hasil
        this.kelompokPita = new Group();
        s.add(this.kelompokPita);
        this.pita = [0, 1, 2].map((n) => {
            const t = new Tulisan(38, PITA_T, 66, bahanPita());
            t.mesh.position.set(0, -0.3, PITA_Z + n * PITA_JARAK);
            t.mesh.castShadow = t.mesh.receiveShadow = true;
            this.kelompokPita.add(t.mesh);
            const l = new Tulisan(8, 1.5, 64);
            this.kelompokPita.add(l.mesh);
            t.nama = l;
            return t;
        });
        this.kepala = new Mesh(undefined, bahan(0.5));
        this.kepala.castShadow = true;
        this.kepala.visible = false;
        this.kelompokPita.add(this.kepala);
    }

    tema(gelap) {
        const w = this.w = this.roda.w = palet(gelap);
        this.meja.material.color.copy(w.meja);
        this.bahanKabel.color.set(gelap ? '#a79df0' : '#6c5fc7');
        this.kepala.material.color.copy(w.kepala);
        this.lantai.material.opacity = gelap ? 0.4 : 0.2;
        for (const t of this.pita) t.bahan.color.copy(w.kertas);
        for (const t of [...this.jendela, ...this.papanDeret, ...this.pita.map((p) => p.nama)]) t.bahan.color.copy(w.teks);
        this.warnaTinta = NAMA.map((n) => new Color(WARNA[n]));
        this.panggung?.minta();
    }

    setPelat(p) { this.pelat = { ...p }; this.tampakPita(); this.panggung?.minta(); }

    /* ---------- bingkai kamera ---------- */

    kotakPetak() { return [-SX * 2 - 0.9, SX * 2 + 0.9, 0, 1.6, -SZ * 2 - 0.5, PITA_Z + PITA_T / 2]; }
    kotakDeret() { return [-BARIS_X * 2 - 0.2, BARIS_X * 2 + 0.2, BARIS_Y, BARIS_Y + 2, BARIS_Z - R - 1.4, BARIS_Z + R + 2.3]; }
    kotakPita() { const x = this.lebarPita / 2; return [-x - 7.6, x + 2.4, -0.3, 1.2, PITA_Z - PITA_T / 2 - 0.6, PITA_Z + PITA_JARAK * 2 + PITA_T / 2 + 0.4]; }

    /* ---------- data ---------- */

    /** Dipanggil sekali per jejak baru: menyiapkan isi ketiga pita. */
    pasangPesan(akhir, pesan) {
        this.gerak = null;
        this.kolom = kolomPita(akhir.state, pesan);
        this.arah = pesan.arah;
        const n = Math.max(1, this.kolom.length);
        this.cw = Math.min(1.4, 36 / n);
        this.lebarPita = n * this.cw + 1.2;
        const nama = this.arah === 'dekripsi' ? ['Ciphertext', 'Keystream', 'Plaintext'] : ['Pesan', 'Keystream', 'Ciphertext'];
        this.pita.forEach((t, i) => {
            t.nama.tulis(nama[i], (x, W, H) => { x.textAlign = 'right'; x.font = `700 ${H * 0.62}px ${HURUF_ISI}`; x.fillText(nama[i], W - 6, H * 0.52); });
            t.nama.mesh.position.set(-this.lebarPita / 2 - 4.5, -0.28, PITA_Z + i * PITA_JARAK);
        });
        this.kepala.geometry.dispose();
        this.kepala.geometry = bentukKepala(this.cw + 0.12, PITA_JARAK * 2 + PITA_T + 0.1);
        this.kepala.position.set(0, 0, PITA_Z + PITA_JARAK);
        this.gambarPita(0, 'masuk', this.kolom.length);
        this.gambarPita(1, 'kunci', this.kolom.length);
        this.gambarPita(2, 'keluar', 0);
    }

    kolomX(j) { return (j - (this.kolom.length - 1) / 2) * this.cw; }

    /** Pita kertas dengan huruf atau hex di atas dan 8 lubang bit di bawahnya, bit 7 paling atas. */
    gambarPita(n, sumber, sampai) {
        this.pita[n].tulis(`${this.kolom.map((k) => k[sumber]).join()}|${sampai}|${this.arah}`, (x, W, H) => {
            const u = W / 38, cx = (j) => W / 2 + this.kolomX(j) * u, w = this.lebarPita * u, kiri = (W - w) / 2;
            // Oranye selalu berarti pesan asli: pita atas saat enkripsi, pita bawah saat dekripsi
            const asli = n === (this.arah === 'dekripsi' ? 2 : 0);
            x.fillStyle = asli ? '#ffcfb0' : n === 1 ? '#e9e6f4' : '#ffffff';
            x.fillRect(kiri, 0, w, H);
            x.textAlign = 'center';
            for (let j = 0; j < sampai; j++) {
                const k = this.kolom[j], b = k[sumber], huruf = sumber === 'masuk' ? k.hurufMasuk : sumber === 'keluar' ? k.hurufKeluar : null;
                x.fillStyle = '#241d52';
                if (huruf === ' ') x.fillRect(cx(j) - this.cw * u * 0.22, H * 0.25, this.cw * u * 0.44, u * 0.07);
                else {
                    x.font = `${huruf ? 800 : 600} ${Math.min(huruf ? 1.15 : 0.74, this.cw * (huruf ? 0.95 : 0.6)) * u}px ${HURUF_MONO}`;
                    x.fillText(huruf ?? b.toString(16).padStart(2, '0'), cx(j), H * 0.175);
                }
                const jari = Math.min(0.145, this.cw * 0.3) * u;
                for (let i = 0; i < 8; i++) {
                    const ada = (b >> (7 - i)) & 1;
                    x.beginPath();
                    x.arc(cx(j), H * 0.365 + i * 0.345 * u, ada ? jari : jari * 0.3, 0, Math.PI * 2);
                    x.fillStyle = ada ? (asli ? '#c43a00' : '#241d52') : '#b9b4cf';
                    x.fill();
                }
            }
        });
    }

    pasangState(state, tinta, hanya = null) {
        for (let w = 0; w < 16; w++) {
            if (hanya !== null && hanya !== w) continue;
            for (let p = 0; p < 32; p++) this.roda.tujuPasak[w * 32 + p] = bitDi(state[w], p);
            this.state[w] = state[w];
            this.tinta[w] = tinta[w];
            const hex = toHex8(state[w]);
            this.jendela[w].tulis(hex, (x, W, H) => {
                x.font = `700 ${H * 0.4}px ${HURUF_MONO}`;
                x.fillText(hex.slice(0, 4), 2, H * 0.29);
                x.fillText(hex.slice(4), 2, H * 0.75);
            });
        }
    }

    tulisDeret(words, state) {
        words.forEach((w, n) => {
            const hex = toHex8(state[w]);
            this.papanDeret[n].tulis(`${n}${hex}`, (x, W, H) => {
                x.textAlign = 'center';
                x.font = `700 ${H * 0.5}px ${HURUF_MONO}`;
                x.fillText(`${'abcd'[n]} ${hex}`, W / 2, H * 0.5);
            });
        });
    }

    aturBabak(babak, words = null) {
        this.babak = babak;
        for (let w = 0; w < 16; w++) {
            const n = words ? words.indexOf(w) : -1;
            this.tujuNaik[w] = babak === 'deret' && n >= 0 ? 1 : 0;
            if (this.tujuNaik[w]) this.tempat[w] = n;
            // Roda yang tidak bekerja terbenam ke panel supaya deretan kerja terbaca bersih
            this.tujuAngkat[w] = babak === 'petak' ? (n >= 0 ? 0.35 : 0) : babak === 'deret' && n < 0 ? BENAM : 0;
            this.tujuTerang[w] = babak === 'pita' ? 0.22 : words && n < 0 ? (babak === 'deret' ? 0.1 : 0.45) : 1;
        }
        this.kamera.bingkai(babak === 'deret' ? this.kotakDeret() : babak === 'pita' ? this.kotakPita() : this.kotakPetak(), !!this.panggung?.kurangiGerak.matches);
        this.tampakPita();
        this.kepala.visible = babak === 'pita';
        this.tujuTepi = babak === 'petak' ? 0 : 1;
    }

    tampakPita() {
        this.pita.forEach((t, n) => {
            const asli = n === (this.arah === 'dekripsi' ? 2 : 0);
            t.mesh.visible = (n === 0 || this.babak === 'pita') && (!asli || this.pelat.pesan);
            t.nama.mesh.visible = this.babak === 'pita';
        });
    }

    /**
     * cara: 'lompat' langsung, 'cepat' per quarter round, 'op' satu operasi ARX lengkap.
     * sela: jeda antar frame dalam ms, dipakai untuk memutuskan apakah kabel sempat terbaca.
     */
    tampil(frame, sebelumnya, cara = 'lompat', durasi = 1.1, sela = 999) {
        this.selesaikan();
        const kaku = this.panggung?.kurangiGerak.matches;
        const words = frame.kind === 'op' ? Object.values(frame.indices) : null;
        const pelan = sela >= 150;
        this.laju = pelan ? 15 : 24;
        this.kabel.forEach((k) => { k.visible = false; });

        if (frame.kind === 'pesan') {
            this.pasangState(sebelumnya.state, sebelumnya.tinta);        // roda tetap memegang keystream
            this.aturBabak('pita');
            if (kaku || cara === 'lompat') this.jalankanKepala(1);
            else { this.jalankanKepala(0); this.gerak = { jenis: 'pita', frame, u: 0, durasi: 3.4 }; }
        } else if (words && (cara === 'op' || (cara === 'lompat' && frame.micro !== 11))) {
            this.aturBabak('deret', words);
            if (cara === 'op' && !kaku) {
                this.pasangState(sebelumnya.state, sebelumnya.tinta);
                this.tulisDeret(words, sebelumnya.state);
                this.gerak = { jenis: frame.op === 'ROT' ? 'putar' : 'cap', frame, lama: sebelumnya, u: 0, durasi };
            } else {
                this.pasangState(frame.state, frame.tinta);
                this.tulisDeret(words, frame.state);
            }
        } else {
            this.aturBabak('petak', pelan ? words : null);
            // Dalam satu quarter round word b berputar 12 + 7 dan word d berputar 16 + 8
            if (words && cara === 'cepat' && !kaku) { this.roda.sudut[words[1]] += 19; this.roda.sudut[words[3]] += 24; }
            this.pasangState(frame.state, frame.tinta);
            if (words && pelan) this.kabel[QR.findIndex((q) => words.every((w, i) => w === q[i]))].visible = true;
        }
        this.panggung?.minta();
    }

    /** Pembukaan: state awal diisikan ke mesin, roda demi roda. */
    isi() {
        if (this.panggung?.kurangiGerak.matches) return;
        this.roda.pasak.fill(0);
        this.masukSampai = -2;
        this.panggung?.minta();
    }

    selesaikan() {
        const g = this.gerak;
        if (!g) return;
        this.gerak = null;
        this.roda.sudut.fill(0);
        this.sembunyikanCap();
        if (g.jenis === 'pita') { this.jalankanKepala(1); return; }
        this.pasangState(g.frame.state, g.frame.tinta);
        this.tulisDeret(Object.values(g.frame.indices), g.frame.state);
    }

    sembunyikanCap() { this.roda.batang.instanceMatrix.array.fill(0, CAP * 16); }

    /** Kepala baca berjalan di atas pita; hasil terlubang tepat setelah dilewati. */
    jalankanKepala(u) {
        const n = this.kolom.length, x = this.kolomX(0) - this.cw + u * (n + 1.6) * this.cw;
        this.kepala.position.x = x;
        this.gambarPita(2, 'keluar', u >= 1 ? n : Math.max(0, Math.min(n, Math.floor((x - this.kolomX(0)) / this.cw + 0.5))));
    }

    /* ---------- per frame ---------- */

    perbarui(dt, camera) {
        const kaku = this.panggung.kurangiGerak.matches;
        let aktif = this.kamera.perbarui(dt, camera, kaku) || !!this.gerak;
        const dekat = (larik, i, t, laju) => { if (dekati(larik, i, t, laju, dt, kaku)) aktif = true; };
        const { sudut, pasak, tujuPasak, lonjak } = this.roda;
        if (this.masukSampai < 17) { this.masukSampai += dt * 15; aktif = true; } else this.masukSampai = Infinity;

        for (let w = 0; w < 16; w++) {
            dekat(this.naik, w, this.tujuNaik[w], 9);
            dekat(this.angkat, w, this.tujuAngkat[w] + (this.babak !== 'pita' && (w === this.sorot || w === this.pilih) ? 0.45 : 0), 12);
            dekat(this.terang, w, this.tujuTerang[w], 10);
            if (this.gerak?.jenis !== 'putar') dekat(sudut, w, 0, 9);
        }
        for (let i = 0; i < 512; i++) {
            if ((i >> 5) <= this.masukSampai) dekat(pasak, i, tujuPasak[i], this.laju);
            dekat(lonjak, i, 0, 9);
        }
        const { tepi } = this.panggung;
        this.tepi ??= [0];
        dekat(this.tepi, 0, this.tujuTepi ?? 0, 8);
        tepi.value = this.tepi[0];
        if (this.gerak) this.jalankan(dt);
        this.tulisBenda();
        return aktif;
    }

    letak(w) {
        const s = halus(this.naik[w]), busur = Math.sin(s * Math.PI) * 1.5;
        return [
            petakX(w) + ((this.tempat[w] - 1.5) * BARIS_X - petakX(w)) * s,
            BARIS_Y * s + this.angkat[w] + busur,
            petakZ(w) + (BARIS_Z - petakZ(w)) * s,
        ];
    }

    tulisBenda() {
        for (let w = 0; w < 16; w++) {
            const t = this.terang[w];
            const asal = [0, 1, 2, 3, 4].filter((k) => (this.tinta[w] >> k) & 1 && this.pelat[NAMA[k]]);
            this.roda.tulis(w, this.letak(w), t, (r) => (asal.length ? this.warnaTinta[asal[Math.floor((r / RUAS) * asal.length)]] : null),
                null, 1 - Math.max(0, Math.min(1, this.angkat[w] / BENAM)) * 0.85);
            this.jendela[w].bahan.opacity = Math.max(0, (t - 0.22) / 0.78) * (1 - this.naik[w]);
        }
        const nampak = this.babak === 'deret' ? Math.min(...[0, 1, 2, 3].map((n) => Math.max(...this.naik.filter((_, w) => this.tujuNaik[w] && this.tempat[w] === n), 0))) : 0;
        this.papanDeret.forEach((t) => { t.bahan.opacity = nampak; t.mesh.visible = nampak > 0.02; });
        this.roda.unggah();
    }

    jalankan(dt) {
        const g = this.gerak, f = g.frame, t = f.target;
        // Tunggu empat roda sampai di deretan kerja sebelum operasinya dimulai
        if (g.jenis !== 'pita' && Object.values(f.indices).some((w) => this.naik[w] < 0.97)) {
            if (g.jenis === 'putar') this.siapPutar(g);
            return;
        }
        g.u = Math.min(1, g.u + dt / g.durasi);
        const u = g.u, words = g.jenis === 'pita' ? null : Object.values(f.indices);

        if (g.jenis === 'pita') this.jalankanKepala(halus(ruas(u, 0.2, 0.92)));
        else if (g.jenis === 'putar') {
            // Pasak sudah bernilai baru tetapi rodanya masih di posisi lama, lalu berputar ke kiri per gigi
            this.siapPutar(g);
            const k = Math.max(0, Math.min(1, ruas(u, 0.08, 0.86))) * f.shift, gigi = Math.floor(k);
            this.roda.sudut[t] = f.shift - Math.min(f.shift, gigi + halus((k - gigi) * 1.5));
        } else this.jalankanCap(g, u, words);
        if (u >= 1) this.selesaikan();
    }

    siapPutar(g) {
        if (g.siap) return;
        g.siap = true;
        const t = g.frame.target;
        this.pasangState(g.frame.state, g.frame.tinta, t);
        for (let p = 0; p < 32; p++) this.roda.pasak[t * 32 + p] = this.roda.tujuPasak[t * 32 + p];
        this.roda.sudut[t] = g.frame.shift;
        this.tulisDeret(Object.values(g.frame.indices), g.lama.state);
    }

    /** Salinan pasak word sumber dibawa ke word tujuan lalu ditekan masuk. */
    jalankanCap(g, u, words) {
        const f = g.frame, s = f.source, t = f.target, jumlah = f.op === 'ADD';
        const [sx, sy, sz] = this.letak(s), [tx, ty, tz] = this.letak(t);
        const jalan = halus(ruas(u, 0.1, 0.46)), tekan = halus(ruas(u, 0.46, 0.58));
        const x = sx + (tx - sx) * jalan, z = sz + (tz - sz) * jalan;
        const y = sy + (ty - sy) * jalan + TEBAL + KELUAR + halus(ruas(u, 0, 0.16)) * 2.6 - tekan * 2.1;
        const b = this.roda.batang;
        // XOR membalik semua bit sekaligus; penjumlahan merambat dari bit 0 ke bit 31
        const sapu = jumlah ? ruas(u, 0.56, 0.9) * 32 : u > 0.57 ? 32 : 0;
        if (jumlah && !g.simpan) g.simpan = simpanan(f.sebelum, f.operand);
        for (let p = 0; p < 32; p++) {
            const i = CAP + p, bit = bitDi(g.lama.state[s], p), kena = 31 - p < sapu;
            if (bit && !kena) taruh(b, i, x + Math.sin(p * SELA) * R_PASAK, y, z - Math.cos(p * SELA) * R_PASAK);
            else b.instanceMatrix.array.fill(0, i * 16, i * 16 + 16);
            this.w.pasak.toArray(b.instanceColor.array, i * 3);
            const j = t * 32 + p;
            if (kena && !(g.sudah >>> p & 1)) {
                g.sudah = (g.sudah | (1 << p)) >>> 0;
                this.roda.tujuPasak[j] = bitDi(f.sesudah, p);
                if (jumlah && bitDi(g.simpan, p)) this.roda.lonjak[j] = 1;
            }
        }
        if (sapu >= 32 && !g.kena) { g.kena = true; this.pasangState(f.state, f.tinta, t); this.tulisDeret(words, f.state); }
    }

    /* ---------- interaksi ---------- */

    tunjuk(e, canvas, camera) {
        if (this.babak === 'pita') return -1;
        if (this.babak === 'deret') {
            const t = titikPapan(e, canvas, camera, BARIS_Y + 1);
            return t ? [...this.naik.keys()].find((w) => this.tujuNaik[w] && Math.hypot(t.x - (this.tempat[w] - 1.5) * BARIS_X, t.z - BARIS_Z) < R) ?? -1 : -1;
        }
        const t = titikPapan(e, canvas, camera, 1);
        return t ? [...this.naik.keys()].find((w) => t.x > petakX(w) - R && t.x < petakX(w) + R + 3.8 && Math.abs(t.z - petakZ(w)) < R) ?? -1 : -1;
    }

    setSorot(w) { if (this.sorot !== w) { this.sorot = w; this.panggung?.minta(); } }
    setPilih(w) { this.pilih = w; this.panggung?.minta(); }
}
